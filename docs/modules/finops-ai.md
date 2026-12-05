# FinOps AI Cục bộ (`plugin-finops-ai` — 100% Offline RAG)

Phân hệ FinOps Intelligence (`[I]`) giúp doanh nghiệp phát hiện tài nguyên Cloud/SaaS lãng phí, đối chiếu chính sách nội bộ bằng công nghệ **RAG (Retrieval-Augmented Generation)** và giải trình bằng ngôn ngữ tự nhiên **hoàn toàn ngoại tuyến trên hạ tầng nội bộ**.

---

## 1. Kiến trúc Offline RAG: An toàn Chủ quyền Dữ liệu

Thay vì đẩy danh sách máy chủ, cấu hình tài sản và hóa đơn Cloud/SaaS lên các API LLM đám mây bên ngoài, **ITAsset & FinOps DX-OS** vận hành trọn vẹn chuỗi phân tích AI trong mạng nội bộ `dxos-net`:

```mermaid
flowchart LR
    BE["itasset-backend (:8000)\nPOST /api/v1/finops/scan"] -->|POST /analyze| FIN["plugin-finops-ai (:8003)"]
    PG[("PostgreSQL 16 (:5432)\nassets, telemetry_metrics, users")] -->|app_user| FIN
    FIN -->|1. Tính toán trực tiếp theo công thức SQL/Python| CALC["Tier-1 Findings\n(Zombie VM / Orphaned / SaaS)"]
    CALC -->|2. Embed truy vấn FastEmbed\nBAAI/bge-small-en-v1.5| QD[("Qdrant Vector DB (:6333)\nCollection: itasset_policies")]
    QD -->|Top-2 điều khoản trích dẫn| FIN
    FIN -->|3. Sinh giải trình ngắn <= 35 từ| OL["Ollama (:11434)\nModel: qwen2.5:1.5b"]
    OL -->|Rationale kèm Policy Citation| FIN
    FIN -->|4. Ghi chống trùng OPEN| REC[("finops_recommendations")]
```

### Nguyên tắc "Python/SQL tính số — AI giải trình có căn cứ"
1. **Không để LLM tự bịa con số tiết kiệm:** Toàn bộ logic phát hiện và phép tính tiền tệ (`estimated_monthly_savings`, `confidence_score`) được **tính toán trực tiếp theo công thức SQL/Python (không để AI tự đoán số)** trong `_collect_tier1_findings()` của `plugins/finops-ai/main.py`:
   - **Máy chủ nhàn rỗi (Zombie VM — `TERMINATE_IDLE`):** Trung bình `cpu_utilization_percent < 5.0%` trên `telemetry_metrics`.
   - **Tài sản vô chủ / Nhân sự nghỉ việc (`RECLAIM_ORPHANED`):** `assets.status = 'ORPHANED'` hoặc thuộc nhân sự `users.is_active = FALSE`.
   - **Bản quyền SaaS bỏ không (`REVOKE_UNUSED_SAAS`):** `asset_type = 'SAAS_LICENSE'` không đăng nhập `> 30 ngày`.
2. **Truy xuất dẫn chứng từ Qdrant + FastEmbed:** `plugin-finops-ai` khởi tạo singleton `TextEmbedding("BAAI/bge-small-en-v1.5")` truy vấn Top-2 đoạn quy chế từ collection `itasset_policies` trên Qdrant (được nạp từ `data/policies/*.md` qua `scripts/ingest_policies.py`).
3. **Diễn giải cục bộ với Ollama (`qwen2.5:1.5b`):** Tạo câu giải trình cô đọng kèm mã điều khoản chính sách (ví dụ `FINOPS-IDLE-RESOURCES`, `NIST-SP800-53-AC2`, `SAAS-LICENSE-GOVERNANCE`), và có cơ chế fallback an toàn về chuỗi mẫu chuẩn xác nếu Ollama đang bận tải mô hình.
4. **Không phụ thuộc kết nối Internet:** Sau khi kéo image và `ollama pull qwen2.5:1.5b` lần đầu, toàn bộ chu trình quét RAG, đối chiếu quy chế và hỏi đáp Chatbot vận hành 100% offline.

---

## 2. Cơ chế Cắm / Rút nóng (`profile: plugin-finops`)

Các dịch vụ nặng về AI (`qdrant`, `ollama`, `plugin-finops-ai`) được gán nhãn **`profiles: ["plugin-finops"]`** trong `itasset-dxos-backend/docker-compose.yml`:

- **Chế độ Core tiêu chuẩn (không bật FinOps):** Hệ thống tiêu thụ ít RAM (~3 GB). Backend `GET /api/v1/finops/status` chủ động thăm dò `PLUGIN_FINOPS_URL/health` trong `2.0s`; nếu plugin không chạy sẽ trả JSON an toàn:
  ```json
  { "online": false, "total_savings_usd": 0, "items": [] }
  ```
  Giao diện Web vẫn hoạt động bình thường cho `[H]`, `[P]`, `[D]` và hiển thị banner thân thiện `OFFLINE • Chưa gắn Plugin`.
- **Cách bật nóng FinOps AI (`--with-finops`):**

=== "Windows (PowerShell)"

    ```powershell
    cd itasset-dxos-core
    .\scripts\start-all.ps1 -WithFinOps

    # Nạp model & vector chính sách (chạy 1 lần đầu)
    cd ..\itasset-dxos-backend
    docker exec itasset-ollama ollama pull qwen2.5:1.5b
    python scripts\ingest_policies.py
    ```

=== "Linux / macOS (Bash)"

    ```bash
    cd itasset-dxos-core
    bash scripts/start-all.sh --with-finops

    # Nạp model & vector chính sách (chạy 1 lần đầu)
    cd ../itasset-dxos-backend
    docker exec itasset-ollama ollama pull qwen2.5:1.5b
    python scripts/ingest_policies.py
    ```

---

## 3. Thu hồi 1 chạm & Bộ lọc PII Chatbot (`app/chatbot.py`)

- **Thu hồi 1 chạm (`POST /api/v1/finops/execute/{rec_id}`):** Khi `FinOps` hoặc `IT_Admin` xác nhận thu hồi trên UI, Backend dùng giao dịch `FOR UPDATE` để chuyển khuyến nghị sang `EXECUTED` (chống bấm lặp trả `409 Conflict`), chuyển tài sản sang `REVOKED` và ghi bản ghi `FINOPS_RECOMMENDATION_EXECUTED` vào sổ cái **SHA-256**.
- **Chatbot nội bộ an toàn (`POST /api/v1/chatbot/ask`):** Kiểm tra phân quyền RBAC trước khi truy vấn DB tổng hợp và áp dụng bộ lọc `sanitize_output()` loại bỏ email, số điện thoại, CCCD và đường dẫn kho mã nguồn trước khi trả lời người dùng.
