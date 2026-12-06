# Tài khoản Mẫu & Chính sách IAM (Keycloak)

Hệ thống quản lý danh tính tập trung qua **Keycloak 25** tại realm **`itasset-core`** (cấu hình trong `itasset-dxos-core/keycloak/realm-export.json`) kết hợp đồng bộ hồ sơ phòng ban ở bảng `users` trong PostgreSQL.

---

## 1. Chính sách IAM Nghiêm ngặt: Không Tự Đăng ký Công khai

!!! warning "Chính sách No Public Self-Registration"
    **ITAsset & FinOps DX-OS tuyệt đối KHÔNG cho phép người dùng tự đăng ký tài khoản công khai** (`registrationAllowed: false`, `resetPasswordAllowed: false` trong `keycloak/realm-export.json`).

Trong môi trường doanh nghiệp, mọi danh tính truy cập đều là tài sản kiểm soát chặt chẽ theo nguyên tắc **Zero Trust**:

1. **Tạo & Cấp phát Tập trung:** Mọi tài khoản nhân sự mới bắt buộc do **`IT_Admin`** tạo và gắn vai trò + phòng ban hợp lệ thông qua quy trình Onboarding nội bộ hoặc đồng bộ từ hệ thống nhân sự (`scripts/seed_data.py`).
2. **Không lưu thuộc tính phòng ban nhạy cảm trong Keycloak Token:** Realm `itasset-core` giữ token gọn nhẹ với `realmRoles`; ánh xạ `department_id` và trạng thái làm việc `is_active` được Backend tra cứu trực tiếp từ PostgreSQL tại hàm `get_auth_context()` trước khi nạp ngữ cảnh **Row-Level Security (RLS)**.
3. **Kill-Switch tức thì khi Offboarding:** Khi nhân sự nghỉ việc, `plugin-iam-lifecycle` gọi Keycloak Admin API để đặt `enabled: false` và gọi endpoint `/logout` chấm dứt toàn bộ phiên đăng nhập hiện hành ngay lập tức (tham chiếu ISO/IEC 27001 A.9.2.6 & NIST SP 800-53 AC-2).

---

## 2. Cấu hình OIDC Clients (`itasset-core`)

| Client ID | Loại Client | Luồng xác thực & Chuẩn bảo mật | Redirect URIs hợp lệ | Vai trò sử dụng |
| :--- | :--- | :--- | :--- | :--- |
| **`frontend-web`** | Public (`publicClient: true`) | Authorization Code Flow + bắt buộc **PKCE `S256`**, không lưu `client_secret` trên trình duyệt | `http://localhost:5173/*`, `http://localhost:3000/*` | Ứng dụng Web React 19 (`keycloak-js`) |
| **`backend-service`** | Confidential (`publicClient: false`) | `serviceAccountsEnabled: true` (`client_credentials`), xác thực JWT JWKS | Nội bộ `dxos-net` | Apache APISIX `openid-connect` (`bearer_only: true`) & `plugin-iam-lifecycle` |

---

## 3. Ma trận Phân quyền RBAC theo Không gian H-P-D-I

| Vai trò (`realmRoles`) | Không gian `[H]` Self-Service | Không gian `[P]` Process & People | Không gian `[D]` Analytics BI | Không gian `[I]` FinOps AI & Chatbot | Phạm vi dữ liệu PostgreSQL (RLS) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`Staff`** | Xem tài sản của mình/phòng ban; gửi đơn xin Sandbox/SaaS (Poka-yoke) | Không truy cập (HTTP `403` / ẩn menu) | Không truy cập | Không truy cập màn hình FinOps; chỉ hỏi Chatbot quy chế & đơn cá nhân | Giới hạn `assigned_to` hoặc `department_id` của bản thân |
| **`Lead`** | Đầy đủ quyền `[H]` | Xem nhân sự phòng ban; **Duyệt / Từ chối** đơn cấp phát của phòng ban; xem Audit Ledger | Không truy cập màn hình Analytics riêng (API `/analytics/costs/summary` trả phạm vi phòng ban) | Không truy cập màn hình FinOps Center | Giới hạn chặt theo `department_id` (`app.current_department_id`) |
| **`IT_Admin`** | Đầy đủ quyền `[H]` + tạo tài sản trực tiếp (`POST /api/v1/assets`) | Duyệt / Từ chối mọi đơn; thực thi **HR Offboarding Kill-Switch**; xem & xác minh Audit SHA-256 | Truy cập API tổng hợp & `/users` toàn cục | Quét FinOps (`/finops/scan`), thực thi thu hồi (`/finops/execute/*`) & Chatbot toàn cục | Toàn cục (`app.current_role = 'IT_Admin'`) |
| **`FinOps`** | Chuyên trách kiểm toán tài chính (ẩn menu `[H]`) | Xem Audit Ledger (`/audit/trail`, `/audit/verify`) | Toàn quyền Analytics Dashboard đa tiền tệ & Metabase BI | Toàn quyền FinOps AI Center, scan RAG, thu hồi 1 chạm & Chatbot FinOps | Toàn cục đọc/phân tích chi phí (`app.current_role = 'FinOps'`) |

---

## 4. Danh sách Tài khoản Seed Mẫu (Kiểm thử Cục bộ)

Sau khi khởi động Keycloak (`realm-export.json`) và chạy `python scripts/seed_data.py`, hệ thống có sẵn **4 tài khoản đại diện cho 4 vai trò chính thức** (cùng mật khẩu mặc định chỉ dùng cho demo cục bộ là **`123456`**):

| Username | Mật khẩu | Email | Họ tên hiển thị | Vai trò | Phòng ban mặc định (`seed_data.py`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`staff01`** | `123456` | `staff01@itasset.local` | `Staff User` | `Staff` | `ENG` (Engineering) |
| **`lead01`** | `123456` | `lead01@itasset.local` | `Department Lead` | `Lead` | `ENG` (Engineering) |
| **`admin01`** | `123456` | `admin01@itasset.local` | `IT Admin` | `IT_Admin` | `ENG` (Engineering) |
| **`finops01`** | `123456` | `finops01@itasset.local` | `FinOps Analyst` | `FinOps` | `FIN` (Finance) |

Ngoài 4 tài khoản trên, `seed_data.py` còn khởi tạo 46 nhân sự tổng hợp (`Faker(seed=2026)`) thuộc 5 phòng ban (`ENG` — ngân sách `$20,000`, `MKT` — `$12,000`, `SALES` — `$12,000`, `HR` — `$11,000`, `FIN` — `$12,000`), trong đó có 2 tài khoản ở trạng thái đã nghỉ việc (`staff_offboard_01` và `staff_offboard_02`, `is_active = FALSE`) nắm giữ tài sản `ORPHANED` để phục vụ kiểm thử phát hiện lãng phí và Shadow IT.

!!! danger "Cảnh báo khi đưa vào môi trường vận hành thật"
    Tuyệt đối thay đổi toàn bộ mật khẩu mẫu `123456`, mật khẩu quản trị Keycloak (`changeme_keycloak_admin_password`) và `client_secret` của `backend-service` (`changeme_keycloak_client_secret`) trước khi công bố hệ thống ra mạng ngoài localhost.
