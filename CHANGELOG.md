# Changelog

Tất cả các thay đổi đáng chú ý của kho tài liệu kỹ thuật **ITAsset & FinOps DX-OS (`itasset-document`)** được ghi nhận theo chuẩn [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) và đánh số phiên bản theo [Semantic Versioning](https://semver.org/).

## [0.2.0] - 2026-12-06

### Changed
- Đối chiếu và chuẩn hóa toàn bộ tài liệu theo mã nguồn thực tế trên nhánh `main` của 4 kho (`itasset-dxos-core`, `itasset-dxos-backend`, `itasset-dxos-frontend`, `itasset-document`).
- Cập nhật kiến trúc tổng thể (`docs/architecture/overview.md`): bổ sung dịch vụ container `itasset-frontend` (`:3000 -> :80`) trên mạng `dxos-net` và sơ đồ ERD 8 bảng PostgreSQL bằng Mermaid.
- Đồng bộ danh mục API Backend (`docs/modules/backend-api.md`), ngưỡng FinOps AI & Chatbot RBAC (`docs/modules/finops-ai.md`), tính năng Frontend mới nhất (`docs/modules/frontend-web.md`), số liệu seed thực tế (`110` tài sản gồm 100 VM + 10 SaaS) và hệ thống CI/CD 4 kho kèm Gitleaks/Buildx (`docs/operations/testing-cicd.md`).
- Chuẩn hóa mô tả hình ảnh (`docs/assets/images/README.md`), hướng dẫn đóng góp (`CONTRIBUTING.md`) và kênh báo cáo (`CODE_OF_CONDUCT.md`).

## [0.1.0] - 2026-12-05

### Added
- Khởi tạo cấu trúc tài liệu chuẩn **Material for MkDocs** (`mkdocs.yml`, `requirements.txt`, `extra.css`) cho hệ sinh thái 3 repo `itasset-dxos-core`, `itasset-dxos-backend`, và `itasset-dxos-frontend`.
- Bổ sung workflow GitHub Actions (`.github/workflows/deploy-docs.yml`) kiểm định `mkdocs build --strict` trên `dev`/`main`/PR và tự động triển khai lên GitHub Pages khi merge vào `main`.
- Hoàn thiện bộ tài liệu tiếng Việt đối chiếu trực tiếp từ mã nguồn thực tế:
  - Trang chủ giá trị, 4 trụ cột năng lực và điều hướng nhanh cho Ban Giám khảo (`docs/index.md`).
  - Hướng dẫn cài đặt 1 chạm đa nền tảng và xử lý sự cố (`docs/getting-started/local-setup.md`).
  - Chính sách IAM không tự đăng ký công khai, ma trận RBAC và tài khoản seed (`docs/getting-started/accounts-iam.md`).
  - Kiến trúc tổng thể 3 lớp, sơ đồ Mermaid kết nối dịch vụ và bảng cổng mạng `dxos-net` (`docs/architecture/overview.md`).
  - Kiến trúc bảo mật OIDC/JWKS, PostgreSQL RLS fail-closed với `app_user` và sổ cái SHA-256 bất biến (`docs/architecture/security-rls-audit.md`).
  - Tài liệu chuyên sâu cho Lớp 1 Core (`docs/core/dxos-core.md`), Backend & Plugins Docker/IAM (`docs/modules/backend-api.md`), FinOps AI Offline RAG (`docs/modules/finops-ai.md`) và Frontend H-P-D-I + Metabase BI (`docs/modules/frontend-web.md`).
  - Bộ kịch bản kiểm chứng thực tế `TC-01` đến `TC-05` cho Ban Giám khảo & tổng quan CI/CD 3 kho (`docs/operations/testing-cicd.md`).
- Bổ sung bộ hồ sơ chuẩn dự án mã nguồn mở theo giấy phép Apache License 2.0: `README.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `NOTICE`.
