# Hướng dẫn Đóng góp (Contributing Guide)

Cảm ơn bạn đã quan tâm và đóng góp cho hệ sinh thái **ITAsset & FinOps DX-OS** (`Olympic-OpenSource`). Tài liệu này quy định quy trình làm việc thống nhất trên cả 4 kho lưu trữ (`itasset-dxos-core`, `itasset-dxos-backend`, `itasset-dxos-frontend`, `itasset-document`).

## 1. Quy trình nhánh Git & Pull Request

1. **Tạo nhánh từ `dev`:** Luôn rẽ nhánh mới từ `origin/dev` mới nhất, đặt tên theo chuẩn `<loai>/<mo-ta-ngan>` (ví dụ: `feat/docs-finops-rag`, `fix/ci-node-version`, `docs/update-api-matrix`).
2. **Không đẩy trực tiếp lên `main` hoặc `dev`:** Mọi thay đổi bắt buộc đi qua Pull Request vào `dev` và vượt qua đầy đủ cổng kiểm định tự động (GitHub Actions CI).
3. **Chuẩn Conventional Commits:**
   - `feat(...)`: bổ sung tính năng hoặc trang tài liệu mới.
   - `fix(...)`: sửa lỗi mã nguồn, cấu hình CI hoặc sai lệch hợp đồng API.
   - `docs(...)`: cập nhật tài liệu hướng dẫn, sơ đồ Mermaid.
   - `chore(...)`: bảo trì cấu hình, chuẩn hóa định dạng tệp.

## 2. Tuân thủ Pháp lý & Vệ sinh Mã nguồn (Apache-2.0)

Mọi đóng góp vào dự án phải tuân thủ **Apache License 2.0**:
- **Header SPDX:** Các tệp mã nguồn, SQL, script, YAML cấu hình và workflow CI phải có chú thích bản quyền trong 3 dòng đầu:
  ```text
  # Copyright 2026 Olympic-OpenSource
  # SPDX-License-Identifier: Apache-2.0
  ```
- **Mã hóa & Kết thúc dòng:** Sử dụng **UTF-8 (No BOM)** và kết thúc dòng **Unix LF (`\n`)**.
- **Không rò rỉ bí mật:** Tuyệt đối không commit tệp `.env`, mật khẩu thật, khóa bí mật (API key, JWT signing secret) hay dữ liệu cá nhân thật (PII).
- **Chính xác với mã nguồn:** Tài liệu kỹ thuật trong `itasset-document` phải phản ánh đúng các cổng mạng, API endpoint, bảng SQL và cơ chế bảo mật đang chạy thực tế trong 3 kho mã nguồn.

## 3. Kiểm tra trước khi mở Pull Request cho Tài liệu

```bash
pip install -r requirements.txt
bash scripts/check_spdx.sh
mkdocs build --strict
```

Pull Request chỉ được chấp nhận khi `scripts/check_spdx.sh` và `mkdocs build --strict` chạy thành công với **0 lỗi** và **0 cảnh báo** (bao gồm kiểm tra header SPDX, liên kết nội bộ, cấu trúc điều hướng và file tài nguyên).
