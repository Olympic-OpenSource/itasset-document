# Hạ tầng Lõi (`itasset-dxos-core` — Lớp 1)

`itasset-dxos-core` là **Lớp 1 (Headless Open-Core)** cung cấp hạ tầng cơ sở dữ liệu, định danh tập trung, API Gateway, lưu trữ đối tượng và điều phối sự kiện cho hệ thống **ITAsset & FinOps DX-OS**.

---

## 1. Cấu trúc Thư mục `itasset-dxos-core` (nhánh `main`)

```text
itasset-dxos-core/
├── .github/
│   ├── CODEOWNERS
│   └── workflows/ci.yml                 # Core CI: Gitleaks, SPDX, Compose config, JSON/YAML & SQL checks
├── apisix/
│   ├── config.yaml                      # Chế độ standalone (enable_admin: false)
│   └── apisix.yaml                      # Route /health, chặn /api/v1/internal/*, JWT JWKS, limit-count
├── docs/
│   ├── ARCHITECTURE.md                  # Kiến trúc chi tiết Lớp 1
│   ├── METABASE_EMBED_SECURITY.md       # Bảo mật tuyến metabase-embed & CSP frame-ancestors
│   └── screenshots/                     # Ảnh chụp 4 không gian H-P-D-I
├── keycloak/
│   └── realm-export.json                # Realm itasset-core (4 roles, 2 clients, 4 user mẫu, PKCE S256)
├── n8n/
│   ├── import-workflows.sh              # Entrypoint import & publish workflow trước khi chạy n8n start
│   └── workflows/
│       ├── 01_dxos_event_router.json    # Router sự kiện Backend -> Plugins / Telegram
│       └── 02_dxos_alert_dispatcher.json# Điều phối cảnh báo bảo mật & FinOps
├── postgres/
│   ├── 01_schema.sql                    # pgcrypto, schema keycloak, 8 bảng nghiệp vụ + index
│   ├── 02_audit_trail.sql               # Khóa tuần tự + trigger SHA-256 append-only
│   └── 03_rls_and_roles.sql             # Roles itasset_admin, app_user, readonly_user + FORCE RLS
├── qa/spdx_audit_report.md              # Báo cáo kiểm tra SPDX
├── scripts/
│   ├── check_spdx.sh                    # Kiểm tra header SPDX-License-Identifier: Apache-2.0
│   ├── start-all.ps1                    # Điều phối khởi động/dừng 3 lớp (Windows PowerShell)
│   ├── start-all.sh                     # Điều phối khởi động/dừng 3 lớp (Linux/macOS Bash)
│   └── verify_core.ps1                  # Kịch bản kiểm chứng nhanh Core (Windows)
├── .env.example
├── .gitattributes
├── CHANGELOG.md
├── CONTRIBUTING.md
├── THIRD_PARTY_LICENSES.md
├── docker-compose.yml                   # 6 services + 3 Named Volumes + bridge dxos-net
├── LICENSE
└── README.md
```

---

## 2. Chi tiết 6 Dịch vụ Lõi

### PostgreSQL 16 (`postgres:16-alpine`)
- Kích hoạt extension `pgcrypto` và tách schema `keycloak` khỏi schema nghiệp vụ `public`.
- Khởi tạo **8 bảng nghiệp vụ** trong `postgres/01_schema.sql`: `departments`, `users`, `assets`, `asset_requests`, `telemetry_metrics`, `cloud_pricing`, `finops_recommendations` và `asset_audit_trail`.
- Lưu dữ liệu trên Named Volume `itasset_dxos_pg_data` và mount 3 tệp SQL chỉ đọc (`:ro`) vào `/docker-entrypoint-initdb.d/`.

### Keycloak 25 (`quay.io/keycloak/keycloak:25.0`)
- Chạy `start-dev --import-realm`, lưu dữ liệu vào schema `keycloak` của PostgreSQL.
- Nạp `keycloak/realm-export.json` tạo realm `itasset-core`, bật `KC_HOSTNAME_BACKCHANNEL_DYNAMIC=true` để trình duyệt truy cập `http://localhost:8080` trong khi APISIX trong Docker lấy JWKS qua `http://keycloak:8080`.
- Khóa tự đăng ký công khai (`registrationAllowed: false`, `resetPasswordAllowed: false`).

### Apache APISIX 3.9 (`apache/apisix:3.9.1-debian`)
- Vận hành theo chế độ **Declarative Standalone** (`apisix/config.yaml`, `enable_admin: false`, không mở cổng Admin `9180` ra host).
- Cấu hình **4 tuyến chính** trong `apisix/apisix.yaml`:
  1. `health-check` (`GET /health`): trả `200 {"status": "ok", "service": "itasset-apisix"}`.
  2. `block-internal-api` (`/api/v1/internal/*`, `priority: 100`): chặn ở pha `access`, trả `HTTP 403`.
  3. `backend-api-v1` (`/api/v1/*`): áp dụng `cors` (`http://localhost:5173`, `http://localhost:3000`, `https://103.82.27.179.nip.io`), `limit-count` (`100` req/`60s` → `429`), và `openid-connect` (`bearer_only: true`, `use_jwks: true`).
  4. `metabase-embed` (`/embed/*`, `/app/*`, `/api/embed/*`, `/api/session/properties`, chỉ `GET`/`HEAD`): proxy tới `itasset-metabase:3000` và thu hẹp `Content-Security-Policy: frame-ancestors *` về đúng danh sách origin Frontend hợp lệ; không mở trang quản trị hay `/public/*`.

### MinIO Object Storage (`pgsty/minio` & `pgsty/mc`)
- Lưu trữ tài liệu quy chế (bucket `policies`), báo cáo FinOps (bucket `finops-reports`, khởi tạo tự động qua `minio-init`) và hóa đơn PDF QĐ 1450 (bucket `invoices` do Backend tự khởi tạo khi xuất hóa đơn kèm Presigned URL hạn 2 giờ).
- **Minh bạch image:** Dùng image build cộng đồng `pgsty/minio:RELEASE.2026-08-04T00-00-00Z` và `pgsty/mc:RELEASE.2026-11-12T00-00-00Z` sau khi kho `minio/minio` trên Docker Hub ngừng phân phối công khai. MinIO chạy ở container độc lập và giao tiếp qua S3 API / CLI.

### n8n Workflow Engine (`n8nio/n8n:2.49.7`)
- Entrypoint `n8n/import-workflows.sh` tự động nhập và kích hoạt 2 workflow trước khi chạy `n8n start`:
  - `01_dxos_event_router.json` (`POST /webhook/itasset-events`): định tuyến `asset.provision.approved` sang `plugin-infra-provisioner:8002`, `hr.employee.offboarded` sang `plugin-iam-lifecycle:8001` và sự kiện tạo đơn sang Telegram (tùy chọn).
  - `02_dxos_alert_dispatcher.json` (`POST /webhook/itasset-alerts`): chuyển cảnh báo tới Telegram khi có `TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID`, hoặc ghi nhận qua nhánh `NoOp Alert Logged` khi chạy offline.

---

## 3. Quy trình Đồng bộ Cấu hình & Khởi tạo lại An toàn

1. **Khi thay đổi mật khẩu hoặc `client_secret`:**
   - Cập nhật đồng bộ trong `itasset-dxos-core/.env`, `itasset-dxos-core/apisix/apisix.yaml` (`client_secret` của `backend-service`) và `itasset-dxos-backend/.env`.
2. **Khi cập nhật cấu trúc SQL InitDB (`postgres/*.sql`):**
   - PostgreSQL bỏ qua `/docker-entrypoint-initdb.d/` nếu volume `itasset_dxos_pg_data` đã tồn tại. Để chạy lại sạch:

```bash
cd itasset-dxos-core
docker compose down -v && docker compose up -d
```

3. **Kiểm tra cấu hình cục bộ trước khi commit:**

```bash
bash scripts/check_spdx.sh
docker compose config -q
bash -n scripts/start-all.sh
```
