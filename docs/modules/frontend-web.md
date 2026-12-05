# Giao diện Web H-P-D-I & Metabase BI (`itasset-dxos-frontend`)

Lớp 2 của hệ sinh thái gồm **Cổng web React 19 + TypeScript + Vite** thiết kế theo kiến trúc 4 không gian **H-P-D-I** và **Metabase BI Open Source** phục vụ phân tích chi phí chuyên sâu.

---

## 1. Kiến trúc Frontend & Bảo mật Phía Trình duyệt

- **Công nghệ:** React 19, TypeScript (strict), Tailwind CSS v4, React Router v7, Axios, `keycloak-js` (`PKCE S256`), Lucide React, Vitest + React Testing Library + Oxlint.
- **Xác thực không lưu Web Storage:** `frontend/src/auth/keycloak.ts` khởi tạo singleton `keycloak-js` với `pkceMethod: 'S256'`. Token nằm trong bộ nhớ runtime, tự động làm mới trước khi hết hạn `30s` (`ensureFreshToken`) và đính kèm qua Axios interceptor (`frontend/src/api/client.ts`).
- **Chuẩn hóa ngoại lệ API (`normalizeApiError`):** Bóc tách lỗi `401` (refresh/đăng nhập lại), `403` (vượt quyền), `422` (mảng lỗi FastAPI/Pydantic + quy luật Poka-yoke), `429` (rate-limit APISIX), timeout (`TIMEOUT`) và mất kết nối mạng (`NETWORK_ERROR`).

---

## 2. Hướng dẫn Sử dụng theo 4 Không gian Nghiệp vụ (H-P-D-I)

### `[H]` Cổng Cá nhân — Self-Service (`/self-service`)
- **Đối tượng:** `Staff`, `Lead`, `IT_Admin`.
- **Tài sản của tôi (`MyAssets.tsx`):** Bảng hiển thị Sandbox/VM và SaaS License đang nắm giữ trong khung cuộn cố định chiều cao (`max-h-[440px]`) với cột **Trạng thái** giữ cố định (`sticky right-0`), hỗ trợ tìm kiếm theo tên/mã và lọc loại tài sản.
- **Biểu mẫu Xin cấp tài nguyên (`RequestForm.tsx` trong Modal):** Bấm **Xin cấp tài nguyên** để mở hộp thoại gửi yêu cầu mới (hỗ trợ đóng bằng `ESC`, nút `X` hoặc click nền). Hệ thống kiểm tra tức thì quy chuẩn Poka-yoke phía Client trước khi gọi `POST /api/v1/requests`:
  - Số vCPU: `> 0` và `<= 4 vCPU`
  - RAM: `> 0` và `<= 4096 MB`
  - Thời hạn TTL: số nguyên dương `<= 14 ngày`
  - Lý do nghiệp vụ: tối thiểu `5 ký tự`
  - Nếu vi phạm ngân sách phòng ban (`HTTP 422`), khung cảnh báo đỏ hiển thị nguyên văn lý do từ Backend và **giữ nguyên dữ liệu đã nhập** để người dùng điều chỉnh.

### `[P]` Quy trình & Nhân sự — Process & People (`/process`)
- **Đối tượng:** `Lead`, `IT_Admin` (riêng thao tác Offboard chỉ hiện/cho phép `IT_Admin`).
- **Phê duyệt đơn (`Approvals.tsx`):** Xem các đơn `PENDING` trong phạm vi RLS, bấm **Phê duyệt** hoặc **Từ chối** kèm ghi chú (`POST /api/v1/requests/{id}/decision`).
- **HR Offboarding (`StaffOffboard.tsx`):** `IT_Admin` chọn nhân sự từ `GET /api/v1/users`, nhập lý do nghỉ việc và kích hoạt Kill-Switch (`POST /api/v1/hr/offboard/{user_id}`) để khóa tài khoản Keycloak và đưa tài sản sang `ORPHANED`.
- **Sổ cái Kiểm toán SHA-256 (`AuditLedger.tsx`):** Tra cứu nhật ký bất biến và bấm nút **Xác minh chuỗi băm SHA-256** (`GET /api/v1/audit/verify`).

### `[D]` Phân tích Chi phí — FinOps Analytics (`/analytics`) & Metabase BI
- **Đối tượng:** `FinOps`.
- **Tổng quan thực chứng từ API (`AnalyticsPage.tsx` & `analyticsMetrics.ts`):**
  - Tải song song `/assets`, `/users`, `/finops/recommendations` qua `Promise.allSettled`.
  - **Không tự quy đổi tỷ giá giả:** Tách bạch rõ `USD`, `VND` hoặc các loại tiền tệ khác.
  - Tự động loại bỏ tài sản `REVOKED`/`EXPIRED` khỏi chi phí vận hành hiện hành.
  - Phân nhóm tài sản bất thường: `Orphaned (Offboarded owner)`, `Orphaned`, `Offboarded owner`, `Unassigned (Shadow IT)`, `Unassigned (Available Pool)`.
  - Hiển thị trung thực **Projected Savings (`OPEN`)** và chỉ ghi nhận **Actual Savings (`EXECUTED`)** khi đã thực sự xác nhận thu hồi trên hệ thống.
- **Metabase BI (cổng `:3002`, tài khoản chỉ đọc `readonly_user`):**
  - Khởi động Metabase từ `itasset-dxos-frontend/bi/metabase/docker-compose.metabase.yml` và nạp tự động 4 nhóm biểu đồ (8 cards) bằng `bi/metabase/provision_metabase.py` đọc từ `bi/metabase/queries.sql`:
    1. **Chart 1 & 1B:** Tổng chi phí Cloud/SaaS theo phòng ban & toàn hệ thống (không nhân bản dòng khi join telemetry).
    2. **Chart 2 & 2B:** Tỷ lệ tài nguyên nhàn rỗi (`AVG(cpu_utilization_percent) < 5%`) & bảng chi tiết máy ảo tiêu thụ thấp.
    3. **Chart 3 & 3B:** Phân rã tài sản vô chủ / Shadow IT / Offboarded.
    4. **Chart 4 & 4B:** Đối chiếu tiết kiệm dự kiến (`OPEN`) và thực tế đã xác nhận (`EXECUTED`).

### `[I]` Trung tâm FinOps AI — FinOps Intelligence (`/finops-ai`)
- **Đối tượng:** `FinOps` *(và `IT_Admin` sau bản vá RBAC hợp nhất Backend/Frontend)*.
- **Giám sát & Thu hồi (`FinOpsDashboard.tsx`, `RecommendationDetailPanel.tsx`):** Polling mỗi `3s` trạng thái plugin (`ONLINE` / `OFFLINE`), nút **Quét ngay (Scan Now)** với `timeout: 180_000ms`, bộ lọc theo trạng thái/mức ưu tiên/loại đề xuất, khung chi tiết 4 phần (`Summary`, `Impact`, `Evidence + Policy RAG`, `Suggested Action`) và hộp thoại xác nhận trước khi **Thực thi thu hồi 1 chạm** (`POST /api/v1/finops/execute/{rec_id}`).
- **Trợ lý Hội thoại (`FinOpsChatbot.tsx`):** Giao diện hỏi đáp hỗ trợ Markdown bảng biểu, 6 câu hỏi gợi ý nhanh, giữ ngữ cảnh đề xuất đang chọn, sao chép/đánh giá câu trả lời và hiển thị `Nguồn` + `Công cụ` trả về từ Backend.
