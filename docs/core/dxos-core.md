# Hạ tầng Lõi (`itasset-dxos-core` — Lớp 1)

`itasset-dxos-core` là **Lớp 1 (Headless Open-Core)** cung cấp toàn bộ hạ tầng nền tảng về cơ sở dữ liệu, quản lý danh tính, API Gateway, lưu trữ đối tượng và điều phối sự kiện bất đồng bộ cho toàn bộ hệ thống **ITAsset & FinOps DX-OS**.

---

## 1. Cấu trúc Thư mục `itasset-dxos-core`

```text
itasset-dxos-core/
├── .github/workflows/ci.yml             # Core CI: SPDX, Compose config, JSON/YAML & SQL checks
├── apisix/
│   ├── config.yaml                      # Chế độ standalone (enable_admin: false)
│   └── apisix.yaml                      # Route /health, chặn /api/v1/internal/*, JWT JWKS, limit-count
├── keycloak/
│   └── realm-export.json                # Realm itasset-core (4 roles, 4 seed users, PKCE S256)
├── n8n/
│   ├── import-workflows.sh              # Tự động import workflow khi container n8n khởi động
│   └── workflows/
│       ├── 01_dxos_event_router.json    # Router sự kiện Backend -> Plugins / Telegram
│       └── 02_dxos_alert_dispatcher.json# Điều phối cảnh báo bảo mật & FinOps
├── postgres/
│   ├── 01_schema.sql                    # pgcrypto, schema keycloak, 8 bảng domain + index
│   ├── 02_audit_trail.sql               # Khóa tuần tự + trigger SHA-256 append-only
│   └── 03_rls_and_roles.sql             # Roles itasset_admin, app_user, readonly_user + FORCE RLS
├── scripts/
│   ├── check_spdx.sh                    # Kiểm tra header SPDX-License-Identifier: Apache-2.0
│   ├── start-all.ps1                    # Điều phối khởi động/dừng 3 lớp (Windows PowerShell)
│   ├── start-all.sh                     # Điều phối khởi động/dừng 3 lớp (Linux/macOS Bash)
│   └── verify_core.ps1                  # Kịch bản kiểm chứng nhanh E2E-01
├── .env.example
└── docker-compose.yml                   # 6 services + 3 Named Volumes + bridge dxos-net
```

---

## 2. Chi tiết 6 Thành phần Dịch vụ Lõi

### PostgreSQL 16 (`postgres:16-alpine`)
- Kích hoạt extension `pgcrypto` và tách riêng schema `keycloak` khỏi schema nghiệp vụ `public`.
- Quản lý **8 bảng nghiệp vụ** trong `postgres/01_schema.sql`:
  `departments`, `users`, `assets`, `asset_requests`, `telemetry_metrics`, `cloud_pricing`, `finops_recommendations`, và `asset_audit_trail`.
- Khởi tạo dữ liệu trên Named Volume `itasset_dxos_pg_data` và gắn 3 tệp SQL theo chế độ chỉ đọc (`:ro`) vào `/docker-entrypoint-initdb.d/`.

### Keycloak 25 (`quay.io/keycloak/keycloak:25.0`)
- Chạy `start-dev --import-realm`, lưu dữ liệu vào schema `keycloak` của PostgreSQL.
- Nạp tự động `keycloak/realm-export.json` tạo realm `itasset-core`, bật `KC_HOSTNAME_BACKCHANNEL_DYNAMIC=true` để trình duyệt gọi `http://localhost:8080` trong khi APISIX inside Docker lấy JWKS qua `http://keycloak:8080`.
- Khóa cứng `registrationAllowed: false` (chỉ `IT_Admin` hoặc onboarding nội bộ mới được cấp tài khoản).

### Apache APISIX 3.9 (`apache/apisix:3.9.1-debian`)
- Vận hành theo chế độ **Declarative Standalone** (`apisix/config.yaml`, tắt Admin API `enable_admin: false`, không mở cổng `9180` ra host).
- Cấu hình 3 tuyến chính trong `apisix/apisix.yaml`:
  1. `health-check` (`GET /health`): trả `200 {"status": "ok", "service": "itasset-apisix"}`.
  2. `block-internal-api` (`/api/v1/internal/*`, `priority: 100`): chặn ở pha `access`, trả `HTTP 403`.
  3. `backend-api-v1` (`/api/v1/*`): gắn lần lượt plugin `cors`, `limit-count` (`100` req/`60s` → `429`), và `openid-connect` (`bearer_only: true`, `use_jwks: true`).

### MinIO Object Storage (`pgsty/minio` & `pgsty/mc`)
- Lưu trữ tài liệu quy chế nội bộ (bucket `policies`) và báo cáo FinOps (bucket `finops-reports`), khởi tạo tự động qua service `minio-init` rồi thoát (`Exit 0`).
- **Ghi chú minh bạch image:** Sử dụng image build cộng đồng `pgsty/minio:RELEASE.2026-08-04T00-00-00Z` và `pgsty/mc:RELEASE.2026-11-12T00-00-00Z` do kho công khai `minio/minio` trên Docker Hub đã ngừng phân phối. MinIO chạy hoàn toàn qua S3 API / CLI ở container riêng, không nhúng mã nguồn vào sản phẩm Apache-2.0.

### n8n Workflow Engine (`n8nio/n8n:2.49.7`)
- Tự động import 2 workflow từ `n8n/workflows/` qua `n8n/import-workflows.sh` khi khởi động:
  - `01_dxos_event_router.json` (`POST /webhook/itasset-events`): định tuyến sự kiện `asset.provision.approved` sang `plugin-infra-provisioner:8002`, `hr.employee.offboarded` sang `plugin-iam-lifecycle:8001` và sự kiện tạo đơn sang Telegram (tùy chọn).
  - `02_dxos_alert_dispatcher.json` (`POST /webhook/itasset-alerts`): gửi cảnh báo bảo mật/FinOps sang Telegram nếu có `TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID`, hoặc log sạch khi chạy offline (`NoOp Alert Logged`).

---

## 3. Quy trình Đồng bộ Cấu hình & Khởi tạo lại An toàn

1. **Khi thay đổi mật khẩu hoặc `client_secret`:**
   - Cập nhật đồng bộ trong `itasset-dxos-core/.env`, `itasset-dxos-core/apisix/apisix.yaml` (`client_secret` của `backend-service`), và `itasset-dxos-backend/.env`.
2. **Khi cập nhật cấu trúc SQL InitDB (`postgres/*.sql`):**
   - Vì PostgreSQL bỏ qua `/docker-entrypoint-initdb.d/` nếu volume `itasset_dxos_pg_data` đã tồn tại, hãy chạy lệnh dựng lại sạch hoàn toàn:

```bash
cd itasset-dxos-core
docker compose down -v && docker compose up -d
```

3. **Kiểm tra hợp lệ cấu hình trước khi commit (`itasset-dxos-core`):**

```bash
bash scripts/check_spdx.sh
docker compose config -q
bash -n scripts/start-all.sh
```
