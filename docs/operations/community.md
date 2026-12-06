# Đóng góp, Bảo mật & Liên hệ

Hệ sinh thái **ITAsset & FinOps DX-OS** được phát triển theo tinh thần phần mềm nguồn mở chuẩn mực (**Apache License 2.0**), minh bạch về pháp lý giấy phép và luôn chào đón đóng góp từ cộng đồng.

## 1. Thông tin Liên hệ Chính thức

| Kênh thông tin | Địa chỉ |
| :--- | :--- |
| **Trang Tài liệu Chính thức** | [https://olympic-opensource.github.io/itasset-document/](https://olympic-opensource.github.io/itasset-document/) |
| **Tổ chức GitHub** | [https://github.com/Olympic-OpenSource](https://github.com/Olympic-OpenSource) |
| **Báo cáo Lỗi & Góp ý** | [GitHub Issues — Olympic-OpenSource](https://github.com/Olympic-OpenSource/itasset-document/issues) |
| **Báo cáo Lỗ hổng Bảo mật** | [GitHub Security Advisories](https://github.com/Olympic-OpenSource/itasset-dxos-core/security/advisories/new) |

## 2. Quy trình Đóng góp & Tuân thủ Pháp lý Mở (PoF)

1. **Fork & Tạo nhánh từ `dev`:**
    - Nhánh `dev` là nhánh tích hợp chính cho tính năng và bản sửa lỗi; nhánh `main` luôn giữ trạng thái ổn định để phát hành và xuất bản tài liệu.
    - Không commit thẳng vào `main` hoặc `dev`. Đặt tên nhánh theo tiền tố `feat/`, `fix/`, `docs/`, `chore/`.
2. **Tuân thủ Tiêu chuẩn Mã nguồn, Giấy phép & Dữ liệu Mở:**
    - Toàn bộ mã nguồn, cấu hình hạ tầng, SQL, test và tài liệu thuộc 4 kho `Olympic-OpenSource/itasset-*` phát hành thống nhất theo **Apache License 2.0**.
    - Mọi tệp mới phải gắn thẻ `SPDX-License-Identifier: Apache-2.0` (kiểm tra tự động qua `scripts/check_spdx.sh`), dùng bảng mã **UTF-8 (No BOM)** và kết thúc dòng **Unix LF (`\n`)**.
    - Bộ dữ liệu mẫu tại `itasset-dxos-backend/data/` ghi công đầy đủ giấy phép gốc **CC-BY 4.0** (Azure Public Dataset v1, FinOps Foundation Framework), **MIT** (Vantage Cloud Pricing) và **Public Domain** (NIST SP 800-53 AC-2) tại `DATA_LICENSES.md`.
    - Các dịch vụ bên thứ ba (PostgreSQL, Keycloak, Apache APISIX, `pgsty/minio`, n8n, Qdrant, Ollama, Metabase) chạy độc lập dạng container chuẩn giao tiếp qua API/HTTP theo ghi chú pháp lý tại `NOTICE`.
3. **Kiểm thử & Gửi Pull Request:**
    - Đối với **Core / Backend / Frontend:** chạy pass `bash scripts/check_spdx.sh`, test tự động (`pytest -v` hoặc `npm test -- --run`) và `docker compose config -q`.
    - Đối với **Tài liệu (`itasset-document`):** chạy `bash scripts/check_spdx.sh` và `mkdocs build --strict` đảm bảo 0 lỗi, 0 cảnh báo.
    - Viết commit theo chuẩn **Conventional Commits** và gửi Pull Request về nhánh `dev`.

## 3. Chính sách Bảo mật (Security Policy)

Chúng tôi duy trì và cập nhật bảo mật cho nhánh phát hành ổn định (`main`) và nhánh tích hợp hiện tại (`dev`).

Nếu bạn phát hiện lỗ hổng bảo mật (ví dụ: rò rỉ `X-Internal-Token`, vượt qua kiểm tra JWT/Keycloak hoặc Apache APISIX, vượt cô lập **PostgreSQL RLS**, thao tác trái phép với Docker socket tại `plugin-infra-provisioner`, hay rò rỉ PII qua Chatbot), vui lòng **không mở Issue công khai** mà gửi báo cáo trực tiếp qua:

- **GitHub Security Advisories** ("Report a vulnerability") tại kho lưu trữ tương ứng trong tổ chức `Olympic-OpenSource` (xem chi tiết tại tệp `SECURITY.md`).

**Cam kết phản hồi:**

1. Xác nhận tiếp nhận báo cáo trong vòng **48 giờ**.
2. Đánh giá mức độ nghiêm trọng và tái hiện trong vòng **7 ngày**.
3. Triển khai bản vá cho các lỗ hổng đã xác nhận trong vòng **14 ngày** (hoặc sớm hơn tùy mức độ nghiêm trọng).

## 4. Quy tắc Ứng xử (Code of Conduct)

Dự án áp dụng **Contributor Covenant v2.1** (xem toàn văn tại `CODE_OF_CONDUCT.md`): mọi thành viên và người đóng góp cần giữ thái độ tôn trọng, văn minh, tiếp thu phản hồi mang tính xây dựng và không có hành vi quấy rối dưới mọi hình thức.

## 5. Đội ngũ Phát triển (`Olympic-OpenSource`)

Dự án được phát triển bởi đội thi **Olympic Tin học Sinh viên Việt Nam – Hạng mục Phần mềm Nguồn mở (OLP PMNM 2026)**:

| Thành viên | Phụ trách chính | GitHub |
| :--- | :--- | :--- |
| **Bùi Minh Thuận** | Kiến trúc Lõi (`dxos-core`), Backend API, Plugins & CI/CD | [Matthew-dz](https://github.com/Matthew-dz) |
| **Nguyễn Hải Khoa** | Giao diện Web H-P-D-I (`dxos-frontend`) & Metabase BI | [khoacuoiia](https://github.com/khoacuoiia) |
| **Vũ Quốc Trung** | Backend, Dữ liệu Mở (`DATA_LICENSES.md`), Chatbot RBAC, RAG & Tài liệu | [Palaleatac](https://github.com/Palaleatac) |    