# Danh mục Tài nguyên Hình ảnh Minh họa (`docs/assets/images/`)

Thư mục này lưu trữ các tệp ảnh chụp màn hình và nhận diện trực quan phục vụ cho bộ tài liệu **ITAsset & FinOps DX-OS**. Hiện tại biểu tượng thanh tiêu đề trên `mkdocs.yml` sử dụng icon chuẩn Material (`material/shield-check-outline`) để đảm bảo kiểm tra `mkdocs build --strict` luôn sạch sẽ trước khi bổ sung ảnh thực tế.

## Danh sách tệp ảnh quy chuẩn khi bổ sung

| Tên tệp dự kiến | Kích thước / Định dạng gợi ý | Trang tài liệu sử dụng | Nội dung minh họa |
| :--- | :--- | :--- | :--- |
| `logo.png` | PNG trong suốt, `256x256` px | `mkdocs.yml` (`theme.logo`) | Biểu trưng chính thức của dự án ITAsset & FinOps DX-OS |
| `dashboard.png` | PNG, `1440x900` px | `docs/index.md`, `docs/modules/frontend-web.md` | Màn hình Tổng quan & Cổng điều hướng H-P-D-I sau khi đăng nhập Keycloak |
| `selfservice-modal.png` | PNG, `1440x900` px | `docs/modules/frontend-web.md` | Bảng `MyAssets` và hộp thoại xin cấp phát Sandbox tuân thủ Poka-yoke |
| `rls-demo.png` | PNG, `1440x900` px | `docs/architecture/security-rls-audit.md` | Minh họa cô lập dữ liệu PostgreSQL RLS (`app_user`) và sổ cái SHA-256 |
| `metabase-bi.png` | PNG, `1440x900` px | `docs/modules/frontend-web.md` | Dashboard `ITAsset & FinOps — Cost Analytics` với 4 biểu đồ đọc bằng `readonly_user` |
| `finops-ai.png` | PNG, `1440x900` px | `docs/modules/finops-ai.md` | Màn hình FinOps AI Center với plugin `ONLINE`, khuyến nghị RAG và thu hồi 1 chạm |
| `offboard-flow.png` | PNG, `1440x900` px | `docs/modules/backend-api.md` | Màn hình Quy trình Offboarding (`[P]`) khóa phiên Keycloak & thu hồi sandbox tức thì |
