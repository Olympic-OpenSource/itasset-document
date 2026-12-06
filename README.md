<!-- Copyright 2026 Olympic-OpenSource -->
<!-- SPDX-License-Identifier: Apache-2.0 -->

# ITAsset & FinOps DX-OS — Kho Tài liệu Kỹ thuật (`itasset-document`)

[![License](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](LICENSE)
[![Material for MkDocs](https://img.shields.io/badge/Docs-Material%20for%20MkDocs-526CFE.svg)](https://olympic-opensource.github.io/itasset-document/)

Kho tài liệu kỹ thuật chính thức của hệ sinh thái **ITAsset & FinOps DX-OS** (Olympic Tin học Sinh viên Việt Nam – Hạng mục Phần mềm Nguồn mở / VFOSSA 2026), xây dựng bằng **Material for MkDocs** và đối chiếu trực tiếp từ nhánh `main` của 3 kho mã nguồn thuộc tổ chức `Olympic-OpenSource`.

- **Trang tài liệu trực tuyến (GitHub Pages):** https://olympic-opensource.github.io/itasset-document/
- **Hệ sinh thái 4 kho lưu trữ:**
  - [`itasset-dxos-core`](https://github.com/Olympic-OpenSource/itasset-dxos-core) — Lớp 1 (Headless Open-Core: PostgreSQL 16, Keycloak 25, Apache APISIX 3.9, MinIO, n8n)
  - [`itasset-dxos-frontend`](https://github.com/Olympic-OpenSource/itasset-dxos-frontend) — Lớp 2 (React 19 H-P-D-I Portal, Nginx Docker, Metabase BI & Telegram Bot templates)
  - [`itasset-dxos-backend`](https://github.com/Olympic-OpenSource/itasset-dxos-backend) — Lớp 3 (FastAPI Domain API, Plugins IAM/Infra/FinOps AI, Qdrant + Ollama, bộ dữ liệu mở)
  - [`itasset-document`](https://github.com/Olympic-OpenSource/itasset-document) — Kho tài liệu kỹ thuật MkDocs (kho này)

## Cấu trúc thư mục

```text
itasset-document/
├── .github/workflows/deploy-docs.yml  # CI: Gitleaks, SPDX, mkdocs build --strict | CD: gh-pages (main)
├── docs/
│   ├── index.md                       # Trang chủ hệ sinh thái, 4 trụ cột & sơ đồ 3 tầng
│   ├── getting-started/
│   │   ├── local-setup.md             # Cài đặt cục bộ trên Windows & Linux/macOS
│   │   └── accounts-iam.md            # Chính sách No Self-Registration, RBAC & tài khoản mẫu
│   ├── architecture/
│   │   ├── overview.md                # Kiến trúc 3 tầng, mạng dxos-net, cổng & ERD 8 bảng
│   │   └── security-rls-audit.md      # OIDC PKCE S256, APISIX, PostgreSQL RLS & SHA-256 Ledger
│   ├── core/dxos-core.md              # Chi tiết Lớp 1 Open-Core
│   ├── modules/
│   │   ├── backend-api.md             # FastAPI APIs, Poka-yoke, plugin IAM & Infra Provisioner
│   │   ├── finops-ai.md               # Offline RAG (Qdrant, FastEmbed, Ollama) & Chatbot RBAC
│   │   └── frontend-web.md            # Giao diện H-P-D-I, Docker/Vercel & Metabase BI
│   ├── operations/
│   │   ├── testing-cicd.md            # GitHub Actions CI/CD 4 kho & Kịch bản kiểm chứng TC-01..TC-05
│   │   └── community.md               # Đóng góp, tuân thủ SPDX/PoF, bảo mật & nhóm phát triển
│   ├── assets/images/                 # logo.png, hero-bg.png và danh mục ảnh (README.md)
│   ├── javascripts/landing.js         # Tương tác trang chủ
│   └── stylesheets/extra.css          # Tùy biến giao diện bảng, card & Mermaid
├── scripts/
│   └── check_spdx.sh                  # Kiểm tra header SPDX-License-Identifier: Apache-2.0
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
# Windows PowerShell: .\.venv\Scripts\Activate.ps1
# Linux / macOS:      source .venv/bin/activate
pip install -r requirements.txt

# 2. Chạy máy chủ xem trước tại http://127.0.0.1:8000
mkdocs serve

# 3. Kiểm tra SPDX & build chặt chẽ (khớp GitHub Actions CI)
bash scripts/check_spdx.sh
mkdocs build --strict
```
