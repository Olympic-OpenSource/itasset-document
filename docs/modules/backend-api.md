# Backend API & Provisioning Plugins (`itasset-dxos-backend`)

`itasset-dxos-backend` đảm nhiệm **Lớp 3 (Domain API, Plugins & Open Datasets)** — cài đặt toàn bộ logic nghiệp vụ **ITAM / H-P-D-I**, kiểm tra giới hạn **Poka-yoke**, nạp ngữ cảnh PostgreSQL RLS, xác minh sổ cái **SHA-256** và điều phối 3 microservice plugin chuyên trách.

---

## 1. Cấu trúc FastAPI Core (`app/`)

Backend được phát triển thuần bằng **Python 3.12 + FastAPI (`0.115.6`) + `psycopg` (`3.2.3`)** (kết nối PostgreSQL bằng `app_user` có kiểm soát RLS, **không dùng Hasura**):

| Mô-đun (`app/`) | Trách nhiệm kỹ thuật |
| :--- | :--- |
| `app/auth.py` | Giải mã JWT Bearer từ Keycloak, ánh xạ `AuthContext` (`user_id`, `username`, `role`, `department_id`), chặn tài khoản `is_active = FALSE` và thực thi `apply_rls_context(cur, auth)` |
| `app/main.py` | Khai báo các nhóm endpoint `/api/v1/*`, kiểm tra giới hạn Poka-yoke (`HTTP 422`), ghi sổ cái SHA-256, phát webhook sang `n8n` (hoặc gọi thẳng plugin khi `DIRECT_PLUGIN_DISPATCH=true`) và cung cấp API nội bộ `/api/v1/internal/*` bảo vệ bằng `X-Internal-Token` |
| `app/pricing.py` | Tính báo giá sandbox thời gian thực từ bảng `cloud_pricing` (`GET /api/v1/sandbox/quote`) và kiểm tra vượt hạn mức ngân sách phòng ban |
| `app/ttl.py` | Tính trạng thái hạn dùng TTL (`NONE`, `ACTIVE`, `EXPIRING` < 2 ngày, `EXPIRED`) từ timestamp thực lưu trên tài sản |
| `app/analytics.py` | Tổng hợp chi phí đa tiền tệ theo phòng ban, nhận diện Shadow IT / tài sản vô chủ và hỗ trợ ký nhúng Metabase tương thích `v1.0` |
| `app/routers/analytics_embed.py` | Cung cấp endpoint chuẩn `v1.1.0` `GET /api/v1/analytics/embedded-url` ký JWT HS256 (`exp = 600s`) bằng `METABASE_EMBEDDING_SECRET`, khóa phạm vi phòng ban cho `Lead` và chặn `Staff` (`403`) |
| `plugins/invoice_compliance/` | Plugin đóng gói độc lập cho Hóa đơn FinOps QĐ 1450/QĐ-TCT: rào chắn Poka-yoke (`HTTP 422`), xuất XML kèm SHA-256 & đọc số tiền bằng chữ tiếng Việt, xuất PDF Unicode (`fonts-dejavu-core`) lên MinIO trả Presigned URL 2 giờ (`signature_status: "UNSIGNED"`) |
| `app/finops_csv.py` | Định dạng luồng xuất CSV các khuyến nghị FinOps đang ở trạng thái `OPEN` (`GET /api/v1/finops/recommendations/export`) |
| `app/chatbot.py` | Trợ lý hỏi đáp quy chế & FinOps (`GET /api/v1/chatbot/capabilities`, `POST /api/v1/chatbot/ask`, `POST /api/v1/finops/chat`) với phân quyền RBAC 3 lớp, Groq tool-calling agent (`query_itasset_data`, `search_policies`, hỗ trợ tiếng Việt không dấu) / Ollama cục bộ / fallback xác định và bộ lọc PII (`sanitize_output`) |

### Danh mục API Endpoints Công khai (nhánh `main`)

| Nhóm nghiệp vụ | Method & Endpoint | Quyền cho phép | Mô tả chức năng & Ràng buộc chính |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /health` | Công khai | Kiểm tra trạng thái Backend và kết nối PostgreSQL (`database_connected`) |
| **Tổng quan** | `GET /api/v1/dashboard/summary` | Đã đăng nhập (có bản ghi `users`) | Số liệu tổng quan theo vai trò (tài sản, đơn chờ duyệt, ngân sách, tiết kiệm) |
| **Tài sản (`[H]`)** | `GET /api/v1/assets` *(hỗ trợ `?mine=true`)* | `Staff`, `Lead`, `IT_Admin`, `FinOps` | Liệt kê tài sản kèm nhãn TTL theo RLS; tham số `mine=true` lọc riêng tài sản gán cho người gọi (`assigned_to == user_id`) mà vẫn giữ nguyên RLS cho `Staff` |
| **Tài sản (`[P]`)** | `POST /api/v1/assets` | `IT_Admin` | Khởi tạo trực tiếp tài sản mới, kiểm tra trùng `asset_tag` và ghi sổ cái SHA-256 |
| **Nhân sự (`[P]`/`[D]`)** | `GET /api/v1/users` | Đã đăng nhập (theo scope) | Danh bạ nhân sự kèm `department_name`, `is_active`, số tài sản đang giữ |
| **Báo giá (`[H]`)** | `GET /api/v1/sandbox/quote` | Đã đăng nhập | Trả báo giá sandbox (`cpu`, `memory_mb`, `ttl_days`) từ bảng `cloud_pricing` |
| **Yêu cầu (`[H]`)** | `GET /api/v1/requests`<br>`POST /api/v1/requests` | Đã đăng nhập (có bản ghi `users`) | Xem đơn và gửi yêu cầu cấp phát/gia hạn Sandbox hoặc SaaS; chặn **Poka-yoke** (`ttl_days` ∈ `(0,14]`, `cpu` ∈ `(0,4]`, `memory_mb` ∈ `(0,4096]`, `reason >= 5` ký tự) và chặn vượt `budget_limit` (`HTTP 422`) |
| **Phê duyệt (`[P]`)** | `POST /api/v1/requests/{request_id}/decision` | `Lead`, `IT_Admin` | Phê duyệt (`APPROVE`) hoặc Từ chối (`REJECT`); phát sự kiện `asset.provision.approved` |
| **Offboarding (`[P]`)** | `POST /api/v1/hr/offboard/{user_id}` | `IT_Admin` | Khởi tạo quy trình khóa định danh & đánh dấu tài sản `ORPHANED` |
| **Kiểm toán (`[P]`)** | `GET /api/v1/audit/trail`<br>`GET /api/v1/audit/verify` | Đã đăng nhập | Tra cứu `asset_audit_trail` và xác minh chuỗi băm **SHA-256** trực tiếp bằng SQL |
| **Analytics (`[D]`)** | `GET /api/v1/analytics/costs/summary`<br>`GET /api/v1/analytics/embedded-url`<br>`GET /api/v1/analytics/metabase/embed` | `FinOps`, `IT_Admin`, `Lead` (có phạm vi phòng ban) | Tổng hợp chi phí đa tiền tệ theo phòng ban & cấp URL nhúng Metabase ký HS256 hạn `600s` (không lộ secret ra Frontend; `Staff` nhận `403`) |
| **FinOps AI (`[I]`)** | `GET /api/v1/finops/status`<br>`GET /api/v1/finops/recommendations` | Đã đăng nhập | Kiểm tra trạng thái plugin FinOps (trả `online: false` khi rút plugin) & đọc đề xuất |
| **FinOps Action (`[I]`)** | `GET /api/v1/finops/recommendations/export`<br>`POST /api/v1/finops/scan`<br>`POST /api/v1/finops/execute/{rec_id}` | `FinOps`, `IT_Admin` | Xuất CSV đề xuất `OPEN`; kích hoạt quét RAG (`timeout=180s`, trả `503` nếu offline); thực thi thu hồi 1 chạm (`REVOKED` + audit SHA-256) |
| **Hóa đơn QĐ 1450 (`[I]`)** | `POST /api/v1/invoices/validate`<br>`POST /api/v1/invoices/export-xml`<br>`POST /api/v1/invoices/generate-pdf` | `FinOps`, `IT_Admin`, `Lead` (theo phòng ban) | Kiểm soát Poka-yoke `HTTP 422` (MST 10/13 số, thuế suất `{10%,8%,5%,0%,KCT}`, chặn `ORPHANED`/`PENDING`), xuất XML QĐ 1450 kèm SHA-256 & đọc số tiền bằng chữ tiếng Việt, xuất PDF Unicode (`fonts-dejavu-core`) lên MinIO bucket `invoices` trả Presigned URL 2 giờ (`signature_status: "UNSIGNED"`) |
| **Chatbot RBAC (`[I]`)** | `GET /api/v1/chatbot/capabilities`<br>`POST /api/v1/chatbot/ask`<br>`POST /api/v1/finops/chat` | Theo RBAC trong `chatbot.py` | Đánh giá intent (có tiếng Việt không dấu & câu hỏi nối tiếp) → RBAC PDP → Groq tool-calling agent / RLS / Policy QA → lọc PII (`sanitize_output`) |

> Các endpoint nội bộ `POST /api/v1/internal/requests/{request_id}/decision`, `POST /api/v1/internal/users/{user_id}/orphan-assets`, `PATCH /api/v1/internal/assets/{asset_id}/provisioned` và `PATCH /api/v1/internal/assets/{asset_id}/revoked` yêu cầu header `X-Internal-Token` và bị APISIX chặn `HTTP 403` từ bên ngoài.

---

## 2. Cơ chế `plugin-infra-provisioner` & Docker Socket (`/var/run/docker.sock`)

`plugin-infra-provisioner` (`:8002`) thực thi vòng đời hạ tầng sandbox bằng container Docker thật:

1. Mount `/var/run/docker.sock` và dùng **Docker SDK for Python (`docker==7.1.0`)** tạo container từ image `SANDBOX_IMAGE` (`nginx:alpine`) trên mạng `dxos-net` (tên dạng `dxos-sb-<8hex>`).
2. Áp đặt cứng giới hạn CPU và bộ nhớ (`nano_cpus = cpu_limit * 1e9`, `mem_limit = <memory_mb>m`) và **không bind cổng ra host** để tránh xung đột cổng.
3. Gắn đủ **5 nhãn quản trị bắt buộc**: `managed-by=itasset-dxos`, `owner`, `expires_at` (ISO-8601 UTC), `asset_id`, `request_id`.
4. Vòng lặp nền (`SWEEP_INTERVAL_SECONDS=60`) cùng endpoint `POST /jobs/sweep-expired` tự động dừng, xóa container hết hạn TTL (`now >= expires_at`) và gọi `PATCH /api/v1/internal/assets/{asset_id}/revoked` để cập nhật PostgreSQL và ghi sổ cái SHA-256.

---

## 3. Luồng Cấp phát Sandbox, Thu hồi TTL & Offboarding Kill-Switch

```mermaid
sequenceDiagram
    autonumber
    actor Actor as Staff / Lead / IT_Admin
    participant BE as FastAPI Backend (:8000)
    participant N8N as n8n Router (:5678)
    participant INF as plugin-infra-provisioner (:8002)
    participant IAM as plugin-iam-lifecycle (:8001)
    participant KC as Keycloak (:8080)
    participant DK as Docker Daemon
    participant PG as PostgreSQL (RLS + SHA-256)

    rect rgb(235, 245, 255)
        Note over Actor,PG: Luồng 1 — Cấp phát Sandbox & Tự động thu hồi khi hết hạn TTL
        Actor->>BE: POST /api/v1/requests/{id}/decision (APPROVE)
        BE->>PG: Cập nhật APPROVED + ghi asset_audit_trail
        BE->>N8N: Webhook asset.provision.approved
        N8N->>INF: POST /webhooks/provision-approved
        INF->>DK: Tạo container dxos-sb-* (nginx:alpine, CPU/RAM limit, 5 labels)
        INF->>BE: PATCH /api/v1/internal/assets/{asset_id}/provisioned (X-Internal-Token)
        BE->>PG: Cập nhật PROVISIONED + ghi sổ cái SHA-256
        INF->>DK: Quét định kỳ 60s -> xóa container quá hạn expires_at
        INF->>BE: PATCH /api/v1/internal/assets/{asset_id}/revoked (X-Internal-Token)
        BE->>PG: Cập nhật REVOKED + ghi sổ cái SHA-256
    end

    rect rgb(255, 240, 240)
        Note over Actor,PG: Luồng 2 — HR Offboarding Kill-Switch (ISO/IEC 27001 A.9.2.6)
        Actor->>BE: POST /api/v1/hr/offboard/{user_id}
        BE->>PG: Ghi HR_OFFBOARD_INITIATED (SHA-256)
        BE->>N8N: Webhook hr.employee.offboarded
        N8N->>IAM: POST /webhooks/hr-offboard
        IAM->>KC: PUT enabled=false & POST /logout chấm dứt phiên OIDC
        IAM->>BE: POST /api/v1/internal/users/{user_id}/orphan-assets (X-Internal-Token)
        BE->>PG: Đặt is_active=FALSE & chuyển tài sản -> ORPHANED (SHA-256)
    end
```
