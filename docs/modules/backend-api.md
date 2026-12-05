# Backend API & Provisioning Plugins (`itasset-dxos-backend`)

`itasset-dxos-backend` đảm nhiệm **Lớp 3 (Domain API & Event Plugins)** — cài đặt toàn bộ logic nghiệp vụ **H-P-D-I**, kiểm tra giới hạn **Poka-yoke**, nạp ngữ cảnh PostgreSQL RLS, xác minh sổ cái **SHA-256**, và điều phối 3 plugin chuyên trách.

---

## 1. Kiến trúc FastAPI Core (`app/`)

Backend được phát triển thuần bằng **FastAPI (`0.115.6`) + `psycopg` v3** (kết nối PostgreSQL bằng `app_user` có kiểm soát RLS, **không dùng Hasura**):

- `app/auth.py`: Giải mã & xác thực JWT từ Keycloak, ánh xạ `AuthContext` (`user_id`, `username`, `role`, `department_id`), và thực thi `apply_rls_context(cur, auth)`.
- `app/main.py`: Tập hợp các nhóm endpoint nghiệp vụ `/api/v1/*`, validate Poka-yoke, phát sự kiện webhook sang `n8n` (hoặc gọi thẳng plugin khi bật `DIRECT_PLUGIN_DISPATCH=true`) và cung cấp các endpoint nội bộ `/api/v1/internal/*` bảo vệ bằng `X-Internal-Token`.
- `app/analytics.py`: Tổng hợp chi phí đa tiền tệ, phát hiện tài nguyên nhàn rỗi (`avg cpu_utilization_percent < 5.0`), Shadow IT (`assigned_to IS NULL` và `status != 'AVAILABLE'`), và ký JWT HS256 phía server cho **Metabase Signed Embedding** (`GET /api/v1/analytics/metabase/embed`).
- `app/chatbot.py`: Bộ máy hỏi đáp nội bộ có kiểm soát phân quyền **RBAC PDP** 3 lớp (`GET /api/v1/chatbot/capabilities`, `POST /api/v1/chatbot/ask`) — chặn truy vấn PII, chặn tiết lộ URL repository và khử thông tin nhạy cảm trước khi trả lời.

### Danh mục API Endpoints Công khai (`/api/v1/*`)

| Nhóm nghiệp vụ | Method & Endpoint | Quyền cho phép | Mô tả chức năng & Ràng buộc chính |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /health` | Công khai | Kiểm tra trạng thái Backend và kết nối PostgreSQL (`database_connected`) |
| **Tài sản (`[H]`)** | `GET /api/v1/assets` | `Staff`, `Lead`, `IT_Admin`, `FinOps` | Liệt kê tài sản theo RLS; `Staff` chỉ thấy tài sản của mình hoặc phòng ban |
| **Tài sản (`[P]`)** | `POST /api/v1/assets` | `IT_Admin` | Khởi tạo trực tiếp tài sản mới, kiểm tra trùng `asset_tag` và ghi `ASSET_CREATED` |
| **Nhân sự (`[P]`/`[D]`)** | `GET /api/v1/users` | Tất cả (theo scope) | Danh bạ nhân sự kèm `department_name`, `is_active`, `active_asset_count` |
| **Yêu cầu (`[H]`)** | `GET /api/v1/requests`<br>`POST /api/v1/requests` | `Staff`, `Lead`, `IT_Admin` | Gửi đơn xin Sandbox/SaaS, kiểm tra **Poka-yoke** (`ttl_days <= 14`, `cpu <= 4`, `memory_mb <= 4096`, `reason >= 5` ký tự) và kiểm tra trần `budget_limit` phòng ban (`HTTP 422`) |
| **Phê duyệt (`[P]`)** | `POST /api/v1/requests/{request_id}/decision` | `Lead`, `IT_Admin` | Duyệt (`APPROVE`) hoặc Từ chối (`REJECT`) đơn; phát sự kiện `asset.provision.approved` |
| **Offboarding (`[P]`)** | `POST /api/v1/hr/offboard/{user_id}` | `IT_Admin` | Kích hoạt Kill-Switch thu hồi danh tính & tài sản khi nhân sự nghỉ việc |
| **Kiểm toán (`[P]`)** | `GET /api/v1/audit/trail`<br>`GET /api/v1/audit/verify` | Đã xác thực | Đọc nhật ký `asset_audit_trail` và xác minh tính toàn vẹn chuỗi băm **SHA-256** |
| **Analytics (`[D]`)** | `GET /api/v1/analytics/costs/summary`<br>`GET /api/v1/analytics/metabase/embed` | `FinOps`, `IT_Admin`, `Lead` | Tổng hợp chi phí đa tiền tệ theo phòng ban & cấp URL nhúng Metabase có chữ ký |
| **FinOps AI (`[I]`)** | `GET /api/v1/finops/status`<br>`GET /api/v1/finops/recommendations` | Đã xác thực | Kiểm tra plugin FinOps (trả `online: false` an toàn khi rút plugin) & đọc đề xuất |
| **FinOps Action (`[I]`)** | `POST /api/v1/finops/scan`<br>`POST /api/v1/finops/execute/{rec_id}` | `FinOps`, `IT_Admin` | Kích hoạt quét RAG (`timeout=180s`) và thực thi thu hồi 1 chạm (`REVOKED` + audit SHA-256) |
| **Chatbot RBAC (`[I]`)** | `GET /api/v1/chatbot/capabilities`<br>`POST /api/v1/chatbot/ask` | Tất cả (theo intent RBAC) | Đánh giá intent → RBAC PDP → RLS/Policy QA → lọc PII (`sanitize_output`) |

> Các endpoint nội bộ `POST /api/v1/internal/requests/{request_id}/decision`, `POST /api/v1/internal/users/{user_id}/orphan-assets`, `PATCH /api/v1/internal/assets/{asset_id}/provisioned` và `PATCH /api/v1/internal/assets/{asset_id}/revoked` chỉ phục vụ giao tiếp container nội bộ qua header `X-Internal-Token` và bị APISIX chặn hoàn toàn từ bên ngoài (`HTTP 403`).

---

## 2. Cơ chế `plugin-infra-provisioner` & Docker Socket (`/var/run/docker.sock`)

`plugin-infra-provisioner` (`:8002`) biến quy trình phê duyệt cấp phát trên giấy thành **hạ tầng container Docker thực tế**:

1. Mount `/var/run/docker.sock` để sử dụng **Docker SDK for Python** khởi tạo container thật từ image `nginx:alpine` trên mạng `dxos-net` (tên dạng `dxos-sb-<8hex>`).
2. Áp đặt cứng giới hạn CPU và bộ nhớ (`nano_cpus = cpu_limit * 1e9`, `mem_limit = <memory_mb>m`) và **không bind port ra host** nhằm loại bỏ xung đột cổng.
3. Gắn đủ **5 nhãn quản trị bắt buộc** trên mỗi container: `managed-by=itasset-dxos`, `owner`, `expires_at` (ISO-8601 UTC), `asset_id`, `request_id`.
4. Vòng lặp nền (`SWEEP_INTERVAL_SECONDS=60`) và endpoint `POST /jobs/sweep-expired` tự động dừng, xóa các container quá hạn TTL (`now >= expires_at`) và gọi `PATCH /api/v1/internal/assets/{asset_id}/revoked` để cập nhật PostgreSQL + sổ cái SHA-256.

---

## 3. Luồng Onboarding Cấp phát Sandbox & Offboarding Kill-Switch

```mermaid
sequenceDiagram
    autonumber
    actor Staff as Staff / Lead / IT_Admin
    participant BE as FastAPI Backend (:8000)
    participant N8N as n8n Router (:5678)
    participant INF as plugin-infra-provisioner (:8002)
    participant IAM as plugin-iam-lifecycle (:8001)
    participant KC as Keycloak (:8080)
    participant DK as Docker Daemon
    participant PG as PostgreSQL (RLS + SHA-256)

    rect rgb(235, 245, 255)
        Note over Staff,PG: Luồng 1: Cấp phát Sandbox thật sau khi duyệt đơn (Onboarding / Self-Service)
        Staff->>BE: POST /api/v1/requests/{id}/decision (APPROVE)
        BE->>PG: Cập nhật APPROVED + INSERT ASSET_REQUEST_APPROVED
        BE->>N8N: Webhook asset.provision.approved
        N8N->>INF: POST /webhooks/provision-approved
        INF->>DK: Tạo container dxos-sb-* (nginx:alpine, nano_cpus, mem_limit, 5 labels)
        INF->>BE: PATCH /api/v1/internal/assets/{asset_id}/provisioned (X-Internal-Token)
        BE->>PG: Cập nhật PROVISIONED + INSERT ASSET_PROVISIONED (SHA-256)
    end

    rect rgb(255, 240, 240)
        Note over Staff,PG: Luồng 2: HR Offboarding Kill-Switch tức thì (ISO 27001 A.9.2.6)
        Staff->>BE: POST /api/v1/hr/offboard/{user_id}
        BE->>PG: INSERT HR_OFFBOARD_INITIATED (SHA-256)
        BE->>N8N: Webhook hr.employee.offboarded
        N8N->>IAM: POST /webhooks/hr-offboard
        IAM->>KC: Disable user (enabled=false) & Terminate all sessions
        IAM->>BE: POST /api/v1/internal/users/{user_id}/orphan-assets (X-Internal-Token)
        BE->>PG: Đặt is_active=FALSE & tài sản -> ORPHANED (SHA-256)
    end
```
