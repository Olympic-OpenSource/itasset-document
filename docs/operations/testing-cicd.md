# Kiểm thử, CI/CD & Bộ Kịch bản Kiểm chứng Ban Giám khảo

Trang này tổng hợp hệ thống kiểm định tự động (**GitHub Actions CI**) trên cả 4 kho lưu trữ và **5 kịch bản kiểm chứng thực tế (TC-01 → TC-05)** giúp Ban Giám khảo xác thực trực tiếp toàn bộ cam kết kỹ thuật của **ITAsset & FinOps DX-OS** trong 5–10 phút.

---

## 1. Tổng quan Hệ thống GitHub Actions CI/CD

| Kho lưu trữ | Workflow CI | Các cổng kiểm định tự động (Quality Gates) |
| :--- | :--- | :--- |
| **`itasset-dxos-core`** | `.github/workflows/ci.yml` | `scripts/check_spdx.sh` → `docker compose config -q` → kiểm tra JSON (`realm-export.json`) & YAML (`apisix.yaml`, `config.yaml`) → kiểm tra đủ tệp SQL + `bash -n scripts/start-all.sh` |
| **`itasset-dxos-backend`** | `.github/workflows/ci.yml` | `scripts/check_spdx.sh` → Python 3.12 `pytest -v` (Poka-yoke, Analytics API, Chatbot RBAC & PII sanitization) → `docker compose config -q` → `docker build` cho Backend & 3 Plugins |
| **`itasset-dxos-frontend`** | `.github/workflows/ci.yml` | `scripts/check_spdx.sh` → Node.js `npm ci`, `oxlint`, `tsc --noEmit`, `vitest run`, `vite build` → kiểm thử Python `bi/metabase/test_*.py` |
| **`itasset-document`** | `.github/workflows/deploy-docs.yml` | Python 3.12 + `mkdocs build --strict` trên mọi PR/`dev`/`main` → tự động xuất bản `gh-pages` khi merge vào `main` |

---

## 2. Bộ Kịch bản Kiểm chứng Thực tế cho Ban Giám khảo (TC-01 → TC-05)

!!! info "Điều kiện chuẩn bị trước khi chạy kiểm chứng"
    Hệ thống đã chạy qua `scripts/start-all.ps1 -WithFinOps` (hoặc `start-all.sh --with-finops`), đã chạy `python scripts/seed_data.py` và `python scripts/ingest_policies.py`. Xem chi tiết tại [Cài đặt & Khởi chạy cục bộ](../getting-started/local-setup.md).

### TC-01: Kiểm chứng Cổng bảo mật APISIX & Không cho phép Tự đăng ký (No Self-Registration)

| Bước | Thao tác / Câu lệnh | Kết quả kỳ vọng |
| :---: | :--- | :--- |
| **1** | Truy cập màn hình đăng nhập Keycloak qua Web `http://localhost:5173` (bấm *Đăng nhập qua Keycloak SSO*) | Trang đăng nhập Keycloak realm `itasset-core` **không có liên kết Register / Forgot Password** (`registrationAllowed: false`, `resetPasswordAllowed: false`). |
| **2** | Thử gọi trực tiếp API nghiệp vụ không có Bearer JWT:<br>`curl -i http://localhost:9080/api/v1/assets` | APISIX trả về **`HTTP 401 Unauthorized`**. |
| **3** | Thử gọi đường dẫn nội bộ qua cổng công khai:<br>`curl -i http://localhost:9080/api/v1/internal/requests/00000000-0000-0000-0000-000000000000/decision` | Tuyến `block-internal-api` (`priority: 100`) chặn ngay tại biên với **`HTTP 403 Forbidden`**. |

### TC-02: Kiểm chứng Cô lập Dữ liệu PostgreSQL RLS (`app_user` Fail-Closed)

| Bước | Thao tác / Câu lệnh | Kết quả kỳ vọng |
| :---: | :--- | :--- |
| **1** | Kết nối trực tiếp PostgreSQL bằng tài khoản ứng dụng `app_user` **không nạp biến GUC**:<br>`docker exec itasset-postgres psql -U app_user -d itasset_dxos -c "SELECT COUNT(*) FROM assets;"` | Trả về **`count = 0`** (chế độ **fail-closed** của `FORCE ROW LEVEL SECURITY`, chặn rò rỉ dữ liệu dù không qua API). |
| **2** | Chạy truy vấn có nạp GUC của `Lead` phòng `ENG` và đối chiếu với `IT_Admin`:<br>`docker exec itasset-postgres psql -U app_user -d itasset_dxos -c "BEGIN; SELECT set_config('app.current_role','Lead',true); SELECT set_config('app.current_department_id', (SELECT id::text FROM departments WHERE code='ENG'), true); SELECT COUNT(*) FROM assets; COMMIT;"` | Tài khoản `Lead` chỉ thấy số tài sản thuộc phòng `ENG`, nhỏ hơn tổng `120` tài sản toàn hệ thống khi chạy với `app.current_role = 'IT_Admin'`. |

### TC-03: Kiểm chứng Poka-yoke, Cấp phát Container Docker thật & Offboarding Kill-Switch

| Bước | Thao tác / Câu lệnh | Kết quả kỳ vọng |
| :---: | :--- | :--- |
| **1** | Đăng nhập Web bằng `staff01` (`123456`) → `[H] Cổng Cá nhân` → *Xin cấp tài nguyên*, thử nhập `TTL = 30` hoặc `CPU = 8` | Form client chặn ngay theo quy chế (`<= 4 vCPU`, `<= 4096 MB`, `<= 14 ngày`), giữ lại dữ liệu nhập; gửi đơn hợp lệ (`1 vCPU`, `512 MB`, `7 ngày`) nhận trạng thái `PENDING`. |
| **2** | Đăng xuất, đăng nhập bằng `lead01` (`123456`) → `[P] Quy trình & Nhân sự` → bấm **Phê duyệt** đơn vừa tạo | Chạy `docker ps --filter "label=managed-by=itasset-dxos"` thấy container thật **`dxos-sb-...` (`nginx:alpine`)** đang chạy trên mạng `dxos-net` với giới hạn CPU/RAM và `expires_at`. |
| **3** | Đăng nhập bằng `admin01` (`123456`) → tab *Nhân sự & Offboard* → thực thi Offboard `staff01` | Keycloak vô hiệu hóa tài khoản `staff01` (`enabled: false`) và ngắt phiên ngay lập tức; tài sản của `staff01` chuyển sang `ORPHANED`. *(Có thể bật lại `staff01` trong Keycloak Admin `:8080` nếu muốn test lại nhiều lần).* |

### TC-04: Kiểm chứng Sổ cái Bất biến & Phát hiện Giả mạo Chuỗi băm SHA-256

| Bước | Thao tác / Câu lệnh | Kết quả kỳ vọng |
| :---: | :--- | :--- |
| **1** | Thử chạy lệnh xóa nhật ký trong PostgreSQL:<br>`docker exec itasset-postgres psql -U itasset_admin -d itasset_dxos -c "DELETE FROM asset_audit_trail;"` | Bị từ chối ngay bởi trigger `trg_audit_trail_immutable` với thông báo **`asset_audit_trail is append-only and immutable: DELETE operations are forbidden`**. |
| **2** | Trên giao diện `[P]` → tab *Sổ cái Kiểm toán SHA-256*, bấm **Xác minh chuỗi băm** (hoặc gọi `GET /api/v1/audit/verify` kèm JWT) | Trả về `"valid": true`, `"broken_ids": []`, xác nhận chuỗi nối từ `'GENESIS'` tới `last_hash` hoàn toàn khớp `ENCODE(DIGEST(..., 'sha256'), 'hex')`. |

### TC-05: Kiểm chứng FinOps AI Cục bộ Offline RAG & Cắm/Rút nóng

| Bước | Thao tác / Câu lệnh | Kết quả kỳ vọng |
| :---: | :--- | :--- |
| **1** | Đăng nhập bằng `finops01` (`123456`) → `[I] Trợ lý FinOps AI` (khi bật `--with-finops`), ngắt kết nối Internet trên máy hoặc chặn ra ngoài | Banner hiển thị **`ONLINE • Đang hoạt động`**; bấm **Quét ngay (Scan Now)** gọi `plugin-finops-ai` dùng FastEmbed + Qdrant + Ollama `qwen2.5:1.5b` tạo khuyến nghị có trích dẫn quy chế (`FINOPS-IDLE-RESOURCES`, `NIST-SP800-53-AC2`). |
| **2** | Bấm chọn một khuyến nghị `OPEN` → **Thực thi thu hồi 1 chạm** → Xác nhận | Trạng thái khuyến nghị chuyển ngay sang `EXECUTED`, tài sản chuyển `REVOKED` và trả về mã băm `audit_hash` SHA-256. |
| **3** | Thử rút nóng plugin FinOps (`docker stop itasset-plugin-finops-ai`) rồi F5 trang | Trang FinOps AI chuyển mượt sang **`OFFLINE • Chưa gắn Plugin`**, khóa nút Scan mà không sập web; các tab `[H]`, `[P]`, `[D]` vẫn hoạt động bình thường. |
