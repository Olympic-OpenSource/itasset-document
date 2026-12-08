# FinOps AI Cục bộ (`plugin-finops-ai` — Offline RAG) & Chatbot RBAC

Phân hệ FinOps Intelligence (`[I]`) hỗ trợ phát hiện tài nguyên Cloud/SaaS lãng phí, đối chiếu điều khoản quy chế nội bộ bằng **RAG (Retrieval-Augmented Generation)** cục bộ và thực thi thu hồi có kiểm soát (**Human-in-the-Loop**).

---

## 1. Kiến trúc Offline RAG trong Mạng `dxos-net`

Chu trình quét và phát hiện lãng phí (`plugin-finops-ai`) vận hành hoàn toàn trong mạng nội bộ `dxos-net`, không gửi dữ liệu cấu hình máy chủ hay hóa đơn Cloud/SaaS ra dịch vụ LLM bên ngoài:

```mermaid
flowchart LR
    BE["itasset-backend (:8000)\nPOST /api/v1/finops/scan"] -->|"POST /analyze"| FIN["plugin-finops-ai (:8003)"]
    PG[("PostgreSQL 16 (:5432)\nassets, telemetry_metrics, users")] -->|"app_user"| FIN
    FIN -->|"1. Tính toán theo SQL/Python"| CALC["Tier-1 Findings\n(Zombie VM / Orphaned / SaaS)"]
    CALC -->|"2. FastEmbed\nBAAI/bge-small-en-v1.5"| QD[("Qdrant Vector DB (:6333)\nCollection: itasset_policies")]
    QD -->|"Top-2 điều khoản trích dẫn"| FIN
    FIN -->|"3. Sinh giải trình ngắn"| OL["Ollama (:11434)\nModel: qwen2.5:1.5b"]
    OL -->|"Rationale + Policy Citation"| FIN
    FIN -->|"4. Ghi chống trùng OPEN"| REC[("finops_recommendations")]
```

### Nguyên tắc "SQL/Python tính số — AI giải trình theo quy chế"

1. **Tính toán xác định bằng SQL/Python:** Toàn bộ ngưỡng phát hiện và ước tính tiết kiệm (`estimated_monthly_savings`, `confidence_score`) được tính trực tiếp bằng truy vấn SQL và logic Python trong `plugins/finops-ai/main.py`:
   - **Máy ảo nhàn rỗi (Zombie VM — `TERMINATE_IDLE`):** `AVG(metric_value) < 5.0%` trên `metric_name = 'cpu_utilization_percent'` trong tối thiểu **`>= 14` ngày** đo khác nhau (`COUNT(DISTINCT DATE(...)) >= 14`).
   - **Tài sản vô chủ / Nhân sự nghỉ việc (`RECLAIM_ORPHANED`):** `assets.status = 'ORPHANED'` hoặc gắn với nhân sự có `users.is_active = FALSE`.
   - **Bản quyền SaaS không sử dụng (`REVOKE_UNUSED_SAAS`):** `asset_type = 'SAAS_LICENSE'` có `specs->>'last_login_at'` quá **`30 ngày`**.
2. **Truy xuất quy chế từ Qdrant + FastEmbed:** `plugin-finops-ai` khởi tạo singleton `TextEmbedding("BAAI/bge-small-en-v1.5")` truy vấn Top-2 đoạn quy chế từ collection `itasset_policies` trên Qdrant (nạp từ 6 tệp `data/policies/*.md` qua `scripts/ingest_policies.py`).
3. **Diễn giải cục bộ với Ollama (`qwen2.5:1.5b`):** Tạo câu giải trình cô đọng kèm trích dẫn quy chế; có cơ chế fallback về chuỗi chuẩn hóa khi Ollama chưa sẵn sàng hoặc đang tải mô hình.
4. **Hoạt động ngoại tuyến sau khi tải trọng số:** Sau khi kéo image và chạy `ollama pull qwen2.5:1.5b` lần đầu, toàn bộ chu trình quét FinOps AI (`plugin-finops-ai` + Qdrant + Ollama) chạy 100% offline.

---

## 2. Cơ chế Cắm / Rút nóng (`profile: plugin-finops`)

Các dịch vụ AI (`qdrant`, `ollama`, `plugin-finops-ai`) được khai báo với `profiles: ["plugin-finops"]` trong `itasset-dxos-backend/docker-compose.yml`:

- **Chế độ mặc định (tắt FinOps AI):** Giảm tiêu thụ RAM cho máy cá nhân. Backend `GET /api/v1/finops/status` thăm dò `PLUGIN_FINOPS_URL/health`; nếu plugin không chạy sẽ trả JSON an toàn `{ "online": false, ... }`. Các không gian `[H]`, `[P]`, `[D]` vẫn hoạt động bình thường; giao diện `[I]` hiển thị `OFFLINE • Chưa gắn Plugin` và khóa nút quét.
- **Kích hoạt FinOps AI (`--with-finops`):**

=== "Windows (PowerShell)"

    ```powershell
    cd itasset-dxos-core
    .\scripts\start-all.ps1 -WithFinOps

    # Tải model & nạp 6 quy chế vào MinIO/Qdrant (chạy lần đầu)
    cd ..\itasset-dxos-backend
    docker exec itasset-ollama ollama pull qwen2.5:1.5b
    $env:MINIO_ENDPOINT = "localhost:9000"
    $env:QDRANT_URL = "http://localhost:6333"
    python scripts\ingest_policies.py
    ```

=== "Linux / macOS (Bash)"

    ```bash
    cd itasset-dxos-core
    bash scripts/start-all.sh --with-finops

    # Tải model & nạp 6 quy chế vào MinIO/Qdrant (chạy lần đầu)
    cd ../itasset-dxos-backend
    docker exec itasset-ollama ollama pull qwen2.5:1.5b
    MINIO_ENDPOINT=localhost:9000 QDRANT_URL=http://localhost:6333 python scripts/ingest_policies.py
    ```

---

## 3. Thu hồi 1 chạm, Xuất CSV & Chatbot RBAC (`app/chatbot.py`)

- **Xuất CSV khuyến nghị (`GET /api/v1/finops/recommendations/export`):** Cho phép `FinOps` và `IT_Admin` tải danh sách toàn bộ đề xuất đang ở trạng thái `OPEN` phục vụ đối soát.
- **Thu hồi 1 chạm có kiểm soát (`POST /api/v1/finops/execute/{rec_id}`):** Backend khóa bản ghi bằng `FOR UPDATE` để chuyển khuyến nghị sang `EXECUTED` (chống bấm lặp bằng `HTTP 409`), chuyển tài sản sang `REVOKED` và ghi bản ghi vào sổ cái **SHA-256**.
- **Hóa đơn & Bảng kê FinOps chuẩn QĐ 1450 (`plugins/invoice_compliance/`):** Tích hợp ngay trong không gian `[I]` cho `FinOps`, `IT_Admin` (và `Lead` theo phòng ban) với rào chắn **Poka-yoke `HTTP 422`** (MST 10/13 số, thuế suất hợp lệ, chặn tài sản `ORPHANED` và đơn `PENDING`), xuất XML QĐ 1450 kèm SHA-256 và xuất PDF tiếng Việt Unicode (`fonts-dejavu-core`) lên MinIO trả Presigned URL 2 giờ (`signature_status: "UNSIGNED"`).
- **Trợ lý hội thoại RBAC (`POST /api/v1/chatbot/ask`, `POST /api/v1/finops/chat`):** Kiểm tra quyền truy cập theo vai trò trước khi truy vấn CSDL tổng hợp, áp dụng bộ lọc `sanitize_output()` loại bỏ PII (email, số điện thoại, định danh cá nhân) và đường dẫn kho mã nguồn. Chế độ sinh câu trả lời hỗ trợ **Groq tool-calling agent** (tùy chọn khi cấu hình `GROQ_API_KEY`, mặc định `openai/gpt-oss-120b`, gọi tool `query_itasset_data` / `search_policies` với kiểm tra RBAC phía server và nhận diện câu hỏi nối tiếp + tiếng Việt không dấu), **Ollama cục bộ** (khi bật), và tự động chuyển sang **fallback xác định cục bộ** khi không có kết nối LLM.

---

## 4. Định hướng phát triển (Roadmap)

Các hạng mục sau **chưa có trên nhánh `main`**:

- Tự động thực thi thu hồi không cần bước xác nhận thủ công (hiện bắt buộc *Human-in-the-Loop*).
- Phân trang và lọc phía máy chủ cho danh sách khuyến nghị FinOps quy mô lớn.
