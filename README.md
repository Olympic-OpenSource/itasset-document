<!-- Copyright 2026 Olympic-OpenSource -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

# ITAsset & FinOps DX-OS — Kho Tài liệu Kỹ thuật (`itasset-document`)

[![License](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](LICENSE)
[![Material for MkDocs](https://img.shields.io/badge/Docs-Material%20for%20MkDocs-526CFE.svg)](https://olympic-opensource.github.io/itasset-document/)

Kho tài liệu kỹ thuật chính thức cho hệ sinh thái **ITAsset & FinOps DX-OS** (dự thi **Olympic Tin học Sinh viên Việt Nam – Hạng mục Phần mềm Nguồn mở / VFOSSA 2026**), biên soạn bằng **Material for MkDocs** và đối chiếu trực tiếp từ mã nguồn 3 kho lưu trữ cốt lõi thuộc tổ chức `Olympic-OpenSource`.

- **Trang tài liệu trực tuyến (GitHub Pages):** https://olympic-opensource.github.io/itasset-document/
- **Các kho mã nguồn hệ thống:**
  - `itasset-dxos-core` (Lớp 1 — Headless Open-Core: PostgreSQL 16, Keycloak 25, Apache APISIX 3.9, MinIO, n8n)
  - `itasset-dxos-backend` (Lớp 3 — FastAPI Core API, Plugins IAM/Infra/FinOps AI, Offline RAG Ollama + Qdrant)
  - `itasset-dxos-frontend` (Lớp 2 — React 19 H-P-D-I Portal & Metabase BI)

## Cấu trúc thư mục

```text
itasset-document/
├── .github/workflows/deploy-docs.yml  # CI kiểm tra mkdocs build --strict & deploy gh-pages
├── docs/
│   ├── index.md                       # Trang chủ hệ sinh thái & 4 trụ cột giá trị
│   ├── getting-started/
│   │   ├── local-setup.md             # Dựng 1 chạm trên Windows & Linux/macOS
│   │   └── accounts-iam.md            # Chính sách No Self-Registration & tài khoản RBAC
│   ├── architecture/
│   │   ├── overview.md                # Kiến trúc 3 repo, cổng & mạng dxos-net
│   │   └── security-rls-audit.md      # OIDC PKCE S256, PostgreSQL RLS & SHA-256 Ledger
│   ├── core/dxos-core.md              # Chi tiết Lớp 1 Open-Core
│   ├── modules/
│   │   ├── backend-api.md             # FastAPI APIs, plugin-infra-provisioner & plugin-iam-lifecycle
│   │   ├── finops-ai.md               # Offline RAG (Ollama qwen2.5:1.5b, Qdrant, FastEmbed)
│   │   └── frontend-web.md            # Giao diện H-P-D-I & Metabase BI
│   ├── operations/
│   │   ├── testing-cicd.md            # GitHub Actions CI & Kịch bản kiểm chứng Ban Giám khảo
│   │   └── community.md               # Đóng góp, chuẩn SPDX/Commit & thông tin nhóm
│   ├── assets/images/README.md        # Danh mục ảnh chụp màn hình phục vụ tài liệu
│   └── stylesheets/extra.css          # Tùy biến giao diện bảng, card & Mermaid
├── mkdocs.yml                         # Cấu hình Material for MkDocs
├── requirements.txt                   # Thư viện Python cho MkDocs
├── CHANGELOG.md
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
├── LICENSE
├── NOTICE
└── SECURITY.md
```

## Chạy và kiểm tra tài liệu cục bộ

```bash
# 1. Tạo môi trường ảo và cài đặt thư viện
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# Linux / macOS:      source .venv/bin/activate
pip install -r requirements.txt

# 2. Chạy server xem trước trực tiếp tại http://127.0.0.1:8000
mkdocs serve

# 3. Kiểm tra chặt chẽ không lỗi/cảnh báo (giống GitHub Actions)
mkdocs build --strict
```
