# Đóng góp, Chuẩn PoF & Nhóm Phát triển

Dự án **ITAsset & FinOps DX-OS** được xây dựng theo định hướng phần mềm nguồn mở chuẩn mực, minh bạch về pháp lý giấy phép và sẵn sàng để cộng đồng tiếp tục mở rộng.

---

## 1. Tuân thủ Pháp lý Mở & Tiêu chuẩn PoF (OLP PMNM 2026)

1. **Giấy phép thống nhất Apache License 2.0:** Toàn bộ mã nguồn tự viết, cấu hình hạ tầng, câu lệnh SQL, test và tài liệu thuộc 4 kho `Olympic-OpenSource/itasset-*` đều phát hành theo **Apache-2.0**.
2. **Thẻ bản quyền SPDX bắt buộc:** Mỗi tệp mã nguồn/cấu hình phải mang thẻ `SPDX-License-Identifier: Apache-2.0` (kiểm tra tự động bằng `scripts/check_spdx.sh` trong cả 3 kho Core, Backend, Frontend và header YAML/Markdown trong `itasset-document`).
3. **Minh bạch nguồn dữ liệu mở & thành phần bên thứ ba:**
   - Bộ dữ liệu mẫu tại `itasset-dxos-backend/data/` ghi công đầy đủ giấy phép gốc **CC-BY 4.0** (Azure Public Dataset v1, FinOps Foundation Framework), **MIT** (Vantage Cloud Pricing) và **Public Domain** (NIST SP 800-53 AC-2) tại `DATA_LICENSES.md`.
   - Các dịch vụ bên thứ ba (PostgreSQL, Keycloak, Apache APISIX, `pgsty/minio`, n8n, Qdrant, Ollama, Metabase) chạy độc lập dưới dạng container chuẩn giao tiếp qua API/HTTP, giữ ranh giới pháp lý rõ ràng theo ghi chú trong tệp `NOTICE`.

---

## 2. Quy trình Đóng góp & Chuẩn Kiểm định

Nếu bạn muốn đóng góp mã nguồn hoặc bổ sung tài liệu mới:

1. **Tạo nhánh từ `dev`:** Không commit thẳng vào `main` hoặc `dev`. Sử dụng tiền tố `feat/`, `fix/`, `docs/`, `chore/`.
2. **Kiểm tra định dạng tệp:** Đảm bảo tệp dùng mã hóa **UTF-8 (No BOM)** và kết thúc dòng **Unix LF (`\n`)**.
3. **Chạy cổng kiểm định cục bộ trước khi tạo PR:**
   - Đối với **Core / Backend / Frontend:** chạy `bash scripts/check_spdx.sh`, test tự động (`pytest -v` hoặc `npm test -- --run`) và `docker compose config -q`.
   - Đối với **Tài liệu (`itasset-document`):** chạy `mkdocs build --strict` và đảm bảo 0 lỗi, 0 cảnh báo.

Chi tiết quy tắc ứng xử và quy trình báo cáo lỗ hổng bảo mật xem trực tiếp tại các tệp gốc của kho lưu trữ: `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md` và `NOTICE`.

---

## 3. Nhóm Phát triển (`Olympic-OpenSource`)

Dự án được phát triển bởi đội thi **Olympic Tin học Sinh viên Việt Nam – Hạng mục Phần mềm Nguồn mở 2026 (`Olympic-OpenSource`)**, tổ chức điều phối chuyên trách theo 4 phân hệ:

- **Kiến trúc Lõi, Backend Core, Plugins & Điều phối Tích hợp:** Phụ trách `itasset-dxos-core`, FastAPI Domain Core, `plugin-iam-lifecycle`, `plugin-infra-provisioner`, `plugin-finops-ai` và CI/CD.
- **Giao diện Web H-P-D-I & Metabase BI:** Phụ trách `itasset-dxos-frontend` (React 19, Keycloak PKCE S256, MyAssets, Analytics, FinOps Dashboard/Assistant, Metabase SQL Provisioner).
- **Kỹ thuật Dữ liệu Mở, Chatbot RBAC & Kho tri thức RAG:** Phụ trách chuẩn hóa Open Data (`DATA_LICENSES.md`), bộ quy chế Markdown RAG, API Chatbot phân quyền lọc PII và kiểm thử.
- **Tài liệu Kỹ thuật & Chuẩn Mở:** Tổng hợp, đối chiếu mã nguồn và duy trì hệ thống tài liệu `itasset-document`.
