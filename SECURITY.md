# Chính sách Bảo mật (Security Policy)

Dự án **ITAsset & FinOps DX-OS** áp dụng kiến trúc phòng thủ đa tầng (Keycloak OIDC PKCE S256, Apache APISIX JWT/Rate-Limit, PostgreSQL Row-Level Security fail-closed, sổ cái kiểm toán bất biến SHA-256 và AI cục bộ Offline RAG). Chúng tôi hoan nghênh mọi báo cáo có trách nhiệm về lỗ hổng bảo mật.

## Phiên bản được hỗ trợ

| Nhánh / Phiên bản | Trạng thái hỗ trợ bảo mật |
| --- | --- |
| `main` (bản phát hành ổn định) | Đang hỗ trợ |
| `dev` (nhánh tích hợp hiện tại) | Đang hỗ trợ |

## Cách báo cáo lỗ hổng bảo mật

**Tuyệt đối không mở Public GitHub Issue** cho các lỗ hổng bảo mật đang có khả năng khai thác (rò rỉ JWT, vượt qua PostgreSQL RLS, chèn lệnh Docker socket ở `plugin-infra-provisioner`, lộ bí mật cấu hình).

Vui lòng gửi báo cáo bảo mật qua tính năng **GitHub Security Advisories** ("Report a vulnerability") tại kho lưu trữ tương ứng thuộc tổ chức `Olympic-OpenSource`, hoặc gửi trực tiếp cho nhóm duy trì qua email quản trị kỹ thuật (`buithuan112006@gmail.com`) kèm thông tin:
- Mô tả ngắn gọn loại lỗ hổng và repo/tệp bị ảnh hưởng.
- Các bước tái hiện tối thiểu (Proof of Concept an toàn trên môi trường cục bộ).
- Mức độ tác động dự kiến và hướng khắc phục đề xuất (nếu có).

## Lưu ý triển khai thực tế (Production Hardening)

Các giá trị mật khẩu mặc định dạng `changeme_*` và tài khoản mẫu `123456` trong `.env.example` / `keycloak/realm-export.json` **chỉ phục vụ môi trường kiểm thử cục bộ**. Trước khi triển khai thật, quản trị viên bắt buộc phải thay toàn bộ thông số bí mật, bật TLS/HTTPS và giới hạn quyền truy cập mạng Docker socket.
