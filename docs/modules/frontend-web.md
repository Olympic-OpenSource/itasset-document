# Giao diện Web H-P-D-I, Docker/Vercel & Metabase BI (`itasset-dxos-frontend`)

Lớp 2 của hệ sinh thái gồm **Cổng web React 19 + TypeScript + Vite 8** thiết kế theo 4 không gian nghiệp vụ **H-P-D-I**, container Nginx gắn mạng `dxos-net`, **Metabase BI Open Source** chỉ đọc và bộ mẫu tích hợp **Telegram Bot** qua n8n.

---

## 1. Kiến trúc Frontend & Bảo mật Phía Trình duyệt

- **Công nghệ (`frontend/package.json`):** React `19.3`, TypeScript `~7.0`, Vite `8.4`, Tailwind CSS `v4`, React Router `v7`, Axios, `keycloak-js` `26.2` (`PKCE S256`), Lucide React, Vitest `5.1` + React Testing Library + Oxlint.
- **Xác thực không lưu Web Storage:** `frontend/src/auth/keycloak.ts` khởi tạo singleton `keycloak-js` (chống gọi `init()` hai lần trong React StrictMode, kiểm tra kết nối OIDC trước khi chuyển hướng) với `pkceMethod: 'S256'`. Token nằm trong bộ nhớ runtime, tự làm mới trước khi hết hạn `30s` (`ensureFreshToken`) và đính kèm tự động qua Axios interceptor (`frontend/src/api/client.ts`).
- **Chuẩn hóa lỗi API (`normalizeApiError`):** Phân loại rõ `401` (hết phiên), `403` (vượt quyền), `422` (ràng buộc Poka-yoke / ngân sách từ FastAPI), `429` (rate-limit APISIX), timeout và lỗi mạng.
- **Đóng gói & Triển khai:**
  - **Docker (`docker-compose.yml` + `frontend/Dockerfile`):** Multi-stage `node:22-alpine` → `nginx:1.27-alpine`, cổng `${FRONTEND_PORT:-3000}:80`, gắn mạng `dxos-net`, `nginx.conf` bật SPA fallback `try_files $uri $uri/ /index.html`.
  - **Vercel (`vercel.json` & `frontend/vercel.json`):** Cấu hình SPA rewrite `/(.*) -> /index.html` và security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`).

---

## 2. Chức năng theo Không gian Nghiệp vụ (H-P-D-I)

### Trang chủ Tổng quan (`/`)
- **Đối tượng:** Tất cả vai trò đã đăng nhập.
- **`HomePage.tsx`:** Hiển thị thông tin phiên đăng nhập, số liệu thực theo vai trò từ `GET /api/v1/dashboard/summary` (tài sản, đơn chờ duyệt, ngân sách phòng ban, tiết kiệm) và thẻ điều hướng vào các phân hệ được cấp quyền.

### `[H]` Cổng Cá nhân — Self-Service (`/self-service`)
- **Đối tượng:** `Staff`, `Lead`, `IT_Admin`.
- **Tài sản của tôi (`MyAssets.tsx` & `ttl.ts`):** Bảng hiển thị Sandbox/VM và SaaS License kèm nhãn trạng thái hạn dùng TTL (`EXPIRING` < 2 ngày, `EXPIRED`), **nút Toggle tức thì `[Tất cả | Tài sản của tôi]`** (`?mine=true`) kèm badge đếm số lượng cho `Lead`, `IT_Admin`, `FinOps` (ẩn hoàn toàn với `Staff`), hỗ trợ tìm kiếm, lọc loại tài sản và gửi **yêu cầu gia hạn TTL** trực tiếp từ tài sản đang giữ.
- **Biểu mẫu Xin cấp tài nguyên (`RequestForm.tsx`):**
  - Tự động gọi `GET /api/v1/sandbox/quote` để hiển thị báo giá theo `vCPU`, `RAM`, `TTL` từ bảng `cloud_pricing` và kiểm tra ngưỡng ngân sách trước khi gửi.
  - Kiểm tra quy chuẩn Poka-yoke (`<= 4 vCPU`, `<= 4096 MB RAM`, `<= 14 ngày TTL`, lý do `>= 5` ký tự); nếu vi phạm (`HTTP 422`), hiển thị cảnh báo đỏ và giữ nguyên dữ liệu đã nhập.

### `[P]` Quy trình & Nhân sự — Process & People (`/process`)
- **Đối tượng:** `Lead`, `IT_Admin` (riêng thao tác Offboard chỉ cho phép `IT_Admin`).
- **Phê duyệt đơn (`Approvals.tsx`):** Xem các đơn `PENDING` trong phạm vi RLS, phê duyệt hoặc từ chối kèm ghi chú (`POST /api/v1/requests/{id}/decision`).
- **HR Offboarding (`StaffOffboard.tsx`):** `IT_Admin` chọn nhân sự từ `GET /api/v1/users` và kích hoạt thu hồi định danh/tài sản (`POST /api/v1/hr/offboard/{user_id}`).
- **Sổ cái Kiểm toán SHA-256 (`AuditLedger.tsx`):** Tra cứu nhật ký `asset_audit_trail` và xác minh chuỗi băm trực tiếp qua `GET /api/v1/audit/verify`.

### `[D]` Phân tích Chi phí — FinOps Analytics (`/analytics`) & Metabase BI
- **Đối tượng:** `FinOps`.
- **Tổng quan thực chứng từ API (`AnalyticsPage.tsx` & `analyticsMetrics.ts`):**
  - Không tự quy đổi tỷ giá giả; tách bạch rõ theo từng đơn vị tiền tệ gốc (`USD`, `VND`, ...).
  - Loại bỏ tài sản `REVOKED`/`EXPIRED` khỏi chi phí vận hành hiện hành; phân loại tài sản bất thường (`Orphaned`, `Offboarded owner`, `Shadow IT`).
  - Phân biệt rõ **Projected Savings (`OPEN`)** và **Actual Savings (`EXECUTED`)**.
- **Metabase BI Signed Embedding (`bi/metabase/`, `analyticsService.ts`, `EmbedToolbar.tsx`):**
  - Nhúng trực tiếp dashboard qua URL đã ký JWT HS256 từ `GET /api/v1/analytics/embedded-url` (tự gia hạn trước 10 phút, Skeleton Loading, thông báo lỗi thân thiện kèm nút **Thử kết nối lại**, thanh công cụ **Làm mới dữ liệu** & **Mở toàn màn hình** qua Fullscreen API; không lộ secret key xuống trình duyệt).
  - Khởi động bằng `bi/metabase/docker-compose.metabase.yml` (`metabase/metabase:v0.50.33`) và nạp tự động 4 nhóm biểu đồ (8 truy vấn chỉ đọc `readonly_user` trong `queries.sql`) kèm tự động bật Static Signed Embedding qua `provision_metabase.py`:
    1. **Chart 1 & 1B:** Tổng chi phí Cloud/SaaS theo phòng ban và toàn hệ thống.
    2. **Chart 2 & 2B:** Tỷ lệ tài nguyên nhàn rỗi (`AVG(cpu_utilization_percent) < 5%`) và danh sách chi tiết.
    3. **Chart 3 & 3B:** Phân rã tài sản vô chủ / Shadow IT / Offboarded.
    4. **Chart 4 & 4B:** Đối chiếu tiết kiệm dự kiến (`OPEN`) và thực tế đã xác nhận (`EXECUTED`).

### `[I]` Trung tâm FinOps AI — FinOps Intelligence (`/finops-ai`)
- **Đối tượng:** `FinOps`, `IT_Admin`.
- **Giám sát, Xuất CSV & Thu hồi (`FinOpsDashboard.tsx`, `RecommendationDetailPanel.tsx`, `recommendationsCsv.ts`):** Polling mỗi `3s` trạng thái plugin (`ONLINE` / `OFFLINE`), nút **Quét ngay (Scan Now)** (`timeout: 180_000ms`), bộ lọc cục bộ, nút **Xuất CSV** khuyến nghị `OPEN` (`GET /api/v1/finops/recommendations/export`) và hộp thoại xác nhận trước khi thực thi thu hồi 1 chạm (`POST /api/v1/finops/execute/{rec_id}`).
- **Tab Hóa đơn & Bảng kê FinOps QĐ 1450 (`InvoiceBillingTab.tsx`, `PokaYokeAlertModal.tsx`, `printInvoice.ts`, `api/invoices.ts`):** Chọn Kỳ tính cước / Phòng ban / MST, xem trước bảng kê khớp dữ liệu API với trạng thái trung thực **`CHƯA KÝ SỐ`** (`signature_status: "UNSIGNED"`), khóa cứng nút xuất khi chưa `POKA_YOKE_VERIFIED` hoặc khi dính lỗi `HTTP 422` (hiển thị chi tiết trong `PokaYokeAlertModal`), hỗ trợ **In hóa đơn** khổ A4 sạch và **Xuất PDF (MinIO)** mở trực tiếp Presigned URL hạn 2 giờ.
- **Trợ lý Hội thoại (`FinOpsChatbot.tsx`):** Hỏi đáp kèm lịch sử hội thoại và ngữ cảnh khuyến nghị đang chọn (`POST /api/v1/chatbot/ask`, `timeout: 45_000ms`), hiển thị Markdown, nguồn trích dẫn và công cụ sử dụng.

---

## 3. Tích hợp Kênh Phê duyệt Chat-Bot (`integrations/chat-bot/`)

Thư mục `integrations/chat-bot/` cung cấp hướng dẫn thiết lập (`bot_setup_guide.md`) và mẫu thẻ Inline Keyboard (`message_templates.json`) để kết nối Telegram Bot với n8n webhook (`01_dxos_event_router.json` và `02_dxos_alert_dispatcher.json`) khi cấu hình `TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID`.
