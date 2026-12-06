# Danh mục Tài nguyên Hình ảnh (`docs/assets/images/`)

Thư mục này lưu trữ các tài nguyên nhận diện và ảnh chụp màn hình phục vụ cho cổng tài liệu **ITAsset & FinOps DX-OS**.

## Tệp hiện có trên nhánh `main`

| Tên tệp | Sử dụng tại | Mô tả |
| :--- | :--- | :--- |
| `logo.png` | `mkdocs.yml` (`theme.logo`, `theme.favicon`) | Biểu trưng chính thức của dự án ITAsset & FinOps DX-OS |
| `hero-bg.png` | `docs/stylesheets/extra.css` | Ảnh nền phần Hero trên trang chủ tài liệu |

## Danh sách ảnh chụp màn hình mở rộng (tùy chọn bổ sung)

Ảnh chụp 4 không gian giao diện hiện đã được lưu tại `itasset-dxos-core/docs/screenshots/` (`space-h-selfservice.png`, `space-p-process.png`, `space-d-analytics.png`, `space-i-finops-ai.png`). Khi bổ sung ảnh trực tiếp vào thư mục này cho từng trang tài liệu, sử dụng quy ước đặt tên sau:

| Tên tệp gợi ý | Trang tài liệu | Nội dung minh họa |
| :--- | :--- | :--- |
| `dashboard.png` | `docs/modules/frontend-web.md` | Trang chủ tổng quan & điều hướng H-P-D-I sau khi đăng nhập Keycloak |
| `selfservice-modal.png` | `docs/modules/frontend-web.md` | Bảng `MyAssets` (TTL) và hộp thoại xin cấp phát Sandbox tuân thủ Poka-yoke |
| `rls-demo.png` | `docs/architecture/security-rls-audit.md` | Minh họa cô lập dữ liệu PostgreSQL RLS (`app_user`) và sổ cái SHA-256 |
| `metabase-bi.png` | `docs/modules/frontend-web.md` | Dashboard `ITAsset & FinOps — Cost Analytics` với 4 nhóm biểu đồ (`readonly_user`) |
| `finops-ai.png` | `docs/modules/finops-ai.md` | Màn hình FinOps AI Center với plugin `ONLINE`, khuyến nghị RAG và thu hồi 1 chạm |
| `offboard-flow.png` | `docs/modules/backend-api.md` | Màn hình Quy trình Offboarding (`[P]`) khóa phiên Keycloak & đánh dấu `ORPHANED` |
