# Bảo mật OIDC, PostgreSQL RLS & Sổ cái SHA-256

Hệ thống thiết kế cơ chế **Phòng thủ theo chiều sâu (Defense-in-Depth)** gồm 4 lớp bảo vệ độc lập: Xác thực PKCE S256 tại Keycloak, Kiểm soát biên tại Apache APISIX, Cô lập dòng dữ liệu bằng PostgreSQL Row-Level Security (RLS) và Sổ cái kiểm toán bất biến SHA-256.

---

## 1. Luồng Xác thực OIDC (PKCE S256) & Kiểm soát API Gateway

Trình duyệt người dùng không bao giờ giữ `client_secret` hay lưu JWT vào `localStorage`/`sessionStorage`. Token truy cập được quản lý trong bộ nhớ của `keycloak-js` và kiểm tra kép tại cả Apache APISIX lẫn FastAPI Backend.

```mermaid
sequenceDiagram
    autonumber
    actor User as Người dùng
    participant FE as React UI (frontend-web)
    participant KC as Keycloak 25 (:8080)
    participant AP as Apache APISIX (:9080)
    participant BE as FastAPI Backend (:8000)
    participant PG as PostgreSQL 16 (:5432)

    User->>FE: Truy cập cổng Web (http://localhost:5173 hoặc :3000)
    FE->>KC: Redirect Authorization Code + PKCE (S256)
    User->>KC: Đăng nhập (staff01 / lead01 / admin01 / finops01)
    KC-->>FE: Cấp Access Token JWT (realm_access.roles)
    FE->>AP: GET /api/v1/assets (Header: Authorization Bearer JWT)

    alt Truy cập đường dẫn /api/v1/internal/*
        AP-->>FE: HTTP 403 Forbidden (Route priority 100 chặn từ biên)
    else Vượt ngưỡng 100 request / 60 giây
        AP-->>FE: HTTP 429 Too Many Requests (limit-count)
    else JWT hợp lệ qua JWKS Discovery
        AP->>BE: Chuyển tiếp request kèm Bearer Token
        BE->>BE: Xác thực JWT + tra cứu user_id, role, department_id
        BE->>PG: Kết nối app_user + SET LOCAL app.current_role & department_id
        PG-->>BE: Chỉ trả các dòng thỏa chính sách RLS
        BE-->>FE: JSON Response + audit_hash (nếu ghi dữ liệu)
    end
```

### Quy tắc chặn tại biên (`apisix/apisix.yaml`)
- **Chặn API nội bộ (`block-internal-api`):** Tuyến `/api/v1/internal/*` có `priority: 100` ở pha `access` trả về ngay HTTP `403` (`"Internal API is not accessible via public gateway"`). Các đường dẫn nội bộ này chỉ nhận gọi trực tiếp trong mạng `dxos-net` khi có header `X-Internal-Token` khớp `INTERNAL_API_TOKEN` (so sánh hằng thời gian bằng `secrets.compare_digest` trong `app/main.py`).
- **Giới hạn tần suất & CORS (`backend-api-v1`):** Tuyến `/api/v1/*` bật `limit-count` (**100 request / 60 giây** theo `remote_addr`), `cors` (`http://localhost:5173,http://localhost:3000`), và `openid-connect` (`bearer_only: true`, `use_jwks: true`).

---

## 2. Cô lập Dữ liệu Cấp dòng — PostgreSQL Row-Level Security (RLS)

Tệp `itasset-dxos-core/postgres/03_rls_and_roles.sql` tách bạch chặt chẽ 3 tài khoản cơ sở dữ liệu:

| Tài khoản PostgreSQL | Thuộc tính quyền | Mục đích sử dụng |
| :--- | :--- | :--- |
| **`itasset_admin`** | Superuser / Quản trị lược đồ | Khởi tạo schema (`01_schema.sql`–`03_rls_and_roles.sql`) và quản trị hệ thống |
| **`app_user`** | **`NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS`** | Tài khoản bắt buộc của Backend FastAPI (`app/auth.py`). Chỉ được `SELECT, INSERT` trên `asset_audit_trail` (bị thu hồi `UPDATE, DELETE, TRUNCATE`) |
| **`readonly_user`** | Chỉ đọc (`SELECT` trên schema `public`) | Dành riêng cho **Metabase BI**; bị thu hồi toàn bộ quyền `INSERT, UPDATE, DELETE, TRUNCATE, CREATE` |

### Cơ chế Fail-Closed trên `assets` và `asset_requests`

Cả hai bảng `assets` và `asset_requests` đều bật `ENABLE ROW LEVEL SECURITY` và **`FORCE ROW LEVEL SECURITY`**. Trong mỗi giao dịch PostgreSQL, Backend gọi `apply_rls_context(cur, auth)`:

```sql
SELECT set_config('app.current_role', '<Staff|Lead|IT_Admin|FinOps|System>', true);
SELECT set_config('app.current_department_id', '<department-uuid>', true);
```

Chính sách RLS (`assets_department_isolation` & `asset_requests_department_isolation`) hoạt động theo nguyên tắc **fail-closed**:
- Nếu người gọi có `app.current_role` thuộc `'IT_Admin'`, `'FinOps'`, `'System'` → được truy cập xuyên phòng ban theo đúng nghiệp vụ API.
- Nếu là `'Staff'` hoặc `'Lead'` → **bắt buộc** `department_id = NULLIF(current_setting('app.current_department_id', true), '')::UUID`.
- Nếu kết nối trực tiếp bằng `app_user` mà **không thiết lập biến phiên GUC** → biểu thức `NULLIF(..., '')::UUID` trả về `NULL`, câu truy vấn trả về **0 dòng** (từ chối mặc định, chống rò rỉ dữ liệu nếu có lỗ hổng tầng ứng dụng).

---

## 3. Sổ cái Kiểm toán Bất biến Chuỗi băm SHA-256 (`asset_audit_trail`)

Mọi sự kiện quan trọng (`ASSET_CREATED`, `ASSET_REQUEST_CREATED`, `ASSET_REQUEST_APPROVED`, `ASSET_REQUEST_REJECTED`, `HR_OFFBOARD_INITIATED`, `FINOPS_RECOMMENDATION_EXECUTED`, `ASSET_PROVISIONED`, `ASSET_REVOKED`) đều được ghi vào bảng `asset_audit_trail` và bảo vệ trực tiếp ở tầng **PostgreSQL (`02_audit_trail.sql`)** bằng 2 trigger:

### Trigger 1: `trg_audit_trail_compute_hash` (Tính chuỗi băm nối tiếp)
1. Gọi `PERFORM pg_advisory_xact_lock(hashtext('asset_audit_trail_hash_chain'));` để **tuần tự hóa các giao dịch ghi đồng thời**, loại bỏ hoàn toàn nguy cơ phân nhánh chuỗi băm.
2. Đọc `current_hash` của bản ghi mới nhất làm `prev_hash` (bản ghi đầu tiên nhận `'GENESIS'`).
3. Nối chuỗi chuẩn hóa phân tách bằng `|` (`CONCAT_WS('|', prev_hash, event_id, asset_id, actor_id, actor_username, action, entity_type, entity_id, payload, created_at_utc)`) và tính `current_hash` bằng hàm **`ENCODE(DIGEST(..., 'sha256'), 'hex')`** của extension `pgcrypto`.

### Trigger 2: `trg_audit_trail_immutable` (Khóa bất biến Append-Only)
- Chặn mọi lệnh `UPDATE` hoặc `DELETE` trên `asset_audit_trail` (`BEFORE UPDATE OR DELETE FOR EACH STATEMENT`) với lỗi `insufficient_privilege`:
  `asset_audit_trail is append-only and immutable: <OP> operations are forbidden`.
- Ngay cả khi `itasset_admin` (hoặc kịch bản kiểm thử của Giám khảo) cố tình chạy `DELETE FROM asset_audit_trail;`, PostgreSQL sẽ từ chối ngay lập tức.

### Xác minh toàn vẹn chuỗi băm qua API
Endpoint `GET /api/v1/audit/verify` trên Backend thực thi câu lệnh SQL window function `LAG(current_hash) OVER (ORDER BY id ASC)` để đối chiếu lại toàn bộ chuỗi `prev_hash` và tính lại `expected_hash` SHA-256 cho từng dòng trong `asset_audit_trail`, trả về:

```json
{
  "valid": true,
  "total_records": 15,
  "broken_ids": [],
  "last_hash": "a94a8fe5ccb19ba61c4c0873d391e987982fbbd3..."
}
```

Nếu một bản ghi trong lịch sử bị sửa trực tiếp ngoài quy trình chuẩn (ví dụ khi tắt trigger để kiểm thử giả lập tấn công), `GET /api/v1/audit/verify` sẽ trả về `"valid": false` cùng danh sách chính xác `broken_ids` bị đứt gãy chuỗi băm.
