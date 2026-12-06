# Kiến trúc Tổng thể Hệ sinh thái (Open-Core 3 Tầng)

**ITAsset & FinOps DX-OS** tách biệt kiến trúc thành **3 tầng mã nguồn độc lập** (kèm 1 kho tài liệu kỹ thuật), liên kết qua mạng Docker bridge **`dxos-net`** và các hợp đồng giao tiếp chuẩn hóa (OIDC JWT PKCE S256, REST `/api/v1/*`, Internal Webhook `X-Internal-Token`).

---

## 1. Phân tách 3 Tầng & 4 Kho lưu trữ

| Lớp | Kho lưu trữ | Vai trò kiến trúc | Công nghệ chính (nhánh `main`) |
| :--- | :--- | :--- | :--- |
| **Lớp 1 — Hạ tầng Lõi** | [`itasset-dxos-core`](https://github.com/Olympic-OpenSource/itasset-dxos-core) | Định danh tập trung (IAM), cổng bảo mật API Gateway, CSDL quan hệ kèm RLS & sổ cái SHA-256, lưu trữ đối tượng và điều phối sự kiện | PostgreSQL 16 (`pgcrypto`), Keycloak 25, Apache APISIX 3.9, MinIO (`pgsty/*`), n8n 2.49.7 |
| **Lớp 2 — Giao diện & BI** | [`itasset-dxos-frontend`](https://github.com/Olympic-OpenSource/itasset-dxos-frontend) | Cổng Web nghiệp vụ theo 4 không gian H-P-D-I (Vite dev hoặc Nginx container), Dashboard Metabase BI (`readonly_user`) và mẫu Telegram Bot | React 19.3, TypeScript 7, Vite 8, Tailwind CSS v4, `keycloak-js` 26, Nginx 1.27, Metabase `v0.50.33` |
| **Lớp 3 — Domain API & Plugins** | [`itasset-dxos-backend`](https://github.com/Olympic-OpenSource/itasset-dxos-backend) | Logic nghiệp vụ ITAM, kiểm soát Poka-yoke, báo giá sandbox, xác minh Audit SHA-256, Chatbot RBAC và 3 plugin cắm/rút nóng | Python 3.12, FastAPI `0.115.6`, `psycopg` `3.2.3`, Docker SDK `7.1.0`, FastEmbed `0.6.0`, Qdrant `v1.13.4`, Ollama `0.5.13` (`qwen2.5:1.5b`) |
| **Tài liệu** | [`itasset-document`](https://github.com/Olympic-OpenSource/itasset-document) | Hồ sơ kỹ thuật, sơ đồ kiến trúc và kịch bản kiểm chứng | Material for MkDocs, GitHub Pages, GitHub Actions CI/CD |

!!! note "Kiến trúc Backend thuần FastAPI + PL/pgSQL"
    Hệ thống **không sử dụng Hasura** hay tầng GraphQL tự sinh. Toàn bộ API nghiệp vụ, nạp ngữ cảnh PostgreSQL RLS (`app.current_role`, `app.current_department_id`) và xác minh chuỗi băm **SHA-256** trên `asset_audit_trail` được viết trực tiếp bằng **FastAPI** và **PL/pgSQL**.

---

## 2. Sơ đồ Kết nối Dịch vụ trên Mạng `dxos-net`

```mermaid
flowchart TB
    subgraph ClientLayer["Lớp 2: itasset-dxos-frontend (Host / dxos-net)"]
        Browser["Trình duyệt người dùng"]
        FE["itasset-frontend (Nginx :3000 -> :80 / Vite :5173)"]
        MB["itasset-metabase (:3002 -> :3000)"]
    end

    subgraph CoreNet["Lớp 1: itasset-dxos-core [dxos-net]"]
        KC["itasset-keycloak (:8080)"]
        AP["itasset-apisix (:9080)"]
        PG[("itasset-postgres (:5432)\nRLS + SHA-256 Ledger")]
        MN[("itasset-minio (:9000 / :9001)\npolicies, finops-reports")]
        N8N["itasset-n8n (:5678)\n01_event_router & 02_alert_dispatcher"]
    end

    subgraph BackendNet["Lớp 3: itasset-dxos-backend [dxos-net]"]
        BE["itasset-backend (:8000)"]
        IAM["itasset-plugin-iam-lifecycle (:8001)"]
        INF["itasset-plugin-infra-provisioner (:8002)"]
        FIN["itasset-plugin-finops-ai (:8003) [profile: plugin-finops]"]
        QD[("itasset-qdrant (:6333) [profile: plugin-finops]")]
        OL["itasset-ollama (:11434) [profile: plugin-finops]"]
    end

    Browser --> FE
    FE -->|"OIDC PKCE S256"| KC
    FE -->|"REST + Bearer JWT"| AP
    AP -->|"JWKS Verify"| KC
    AP -->|"Proxy /api/v1/*"| BE

    BE -->|"app_user + SET LOCAL"| PG
    BE -->|"POST webhook"| N8N
    N8N -->|"hr.employee.offboarded"| IAM
    N8N -->|"asset.provision.approved"| INF
    IAM -->|"Admin API Disable & Logout"| KC
    IAM -->|"X-Internal-Token"| BE
    INF -->|"/var/run/docker.sock"| DK["Docker Host (dxos-sb-*)"]
    INF -->|"X-Internal-Token"| BE

    BE -.->|"GET /health, POST /analyze"| FIN
    FIN -->|"app_user"| PG
    FIN -->|"Query Top-2 Policy"| QD
    FIN -->|"Generate Rationale"| OL
    MB -->|"readonly_user SELECT"| PG
    MN -.->|"Lưu tài liệu quy chế"| FIN
```

---

## 3. Bảng Ánh xạ Cổng, Container & Giới hạn Tài nguyên

Tất cả container giao tiếp nội bộ qua DNS service trên mạng `dxos-net` và giới hạn bộ nhớ qua `deploy.resources.limits.memory`:

| Service (`docker-compose`) | Tên Container | Cổng Host → Container | Giới hạn RAM | Hồ sơ / Volume chính |
| :--- | :--- | :--- | :--- | :--- |
| `postgres` | `itasset-postgres` | `5432` → `5432` | `512M` | Volume `itasset_dxos_pg_data` |
| `keycloak` | `itasset-keycloak` | `8080` → `8080` | `768M` | Lưu dữ liệu vào schema `keycloak` của PostgreSQL |
| `apisix` | `itasset-apisix` | `9080` → `9080` | `256M` | Standalone YAML (`enable_admin: false`) |
| `minio` | `itasset-minio` | `9000` (API), `9001` (UI) | `256M` | Volume `itasset_dxos_minio_data` |
| `minio-init` | `itasset-minio-init` | — | `128M` | Tạo bucket `policies`, `finops-reports` rồi thoát (`Exit 0`) |
| `n8n` | `itasset-n8n` | `5678` → `5678` | `512M` | Volume `itasset_dxos_n8n_data` + auto-import workflow |
| `itasset-backend` | `itasset-backend` | `8000` → `8000` | `512M` | FastAPI Domain Core API |
| `plugin-iam-lifecycle` | `itasset-plugin-iam-lifecycle` | `8001` → `8001` | `256M` | Offboarding kill-switch (Keycloak Admin REST) |
| `plugin-infra-provisioner` | `itasset-plugin-infra-provisioner` | `8002` → `8002` | `256M` | Mount `/var/run/docker.sock`, quét TTL `60s` |
| `qdrant` | `itasset-qdrant` | `6333` → `6333` | `512M` | Profile `plugin-finops`, volume `qdrant_data` |
| `ollama` | `itasset-ollama` | `11434` → `11434` | `2560M` | Profile `plugin-finops`, volume `ollama_data` |
| `plugin-finops-ai` | `itasset-plugin-finops-ai` | `8003` → `8003` | `1024M` | Profile `plugin-finops`, FastEmbed + Qdrant + Ollama |
| `itasset-frontend` | `itasset-frontend` | `${FRONTEND_PORT:-3000}` → `80` | `128M` | Nginx SPA (`frontend/Dockerfile`, gắn `dxos-net`) |
| `metabase` *(Frontend BI)* | `itasset-metabase` | `${METABASE_PORT:-3002}` → `3000` | `768M` | Volume `metabase_data` (`JAVA_TOOL_OPTIONS="-Xmx512m"`) |

---

## 4. Mô hình Dữ liệu Quan hệ (PostgreSQL Schema `public`)

8 bảng nghiệp vụ được khởi tạo trong `itasset-dxos-core/postgres/01_schema.sql` (tách biệt với schema `keycloak`):

```mermaid
erDiagram
    departments ||--o{ users : "belongs_to"
    departments ||--o{ assets : "owns"
    departments ||--o{ asset_requests : "budget_scope"
    users ||--o{ assets : "assigned_to"
    users ||--o{ asset_requests : "requester_id"
    users ||--o{ asset_requests : "approver_id"
    assets ||--o{ asset_requests : "asset_id"
    assets ||--o{ telemetry_metrics : "recorded_for"
    assets ||--o{ finops_recommendations : "targets"
    assets ||--o{ asset_audit_trail : "audited_asset"
    users ||--o{ asset_audit_trail : "actor_id"

    departments {
        uuid id PK
        varchar code UK
        varchar name
        numeric budget_limit
    }
    users {
        uuid id PK
        varchar keycloak_sub UK
        varchar username UK
        varchar email UK
        varchar role
        uuid department_id FK
        boolean is_active
    }
    assets {
        uuid id PK
        varchar asset_tag UK
        varchar asset_type
        varchar status
        uuid department_id FK
        uuid assigned_to FK
        jsonb specs
        numeric monthly_cost
        varchar currency
    }
    asset_requests {
        uuid id PK
        uuid requester_id FK
        uuid department_id FK
        uuid asset_id FK
        varchar request_type
        jsonb requested_specs
        varchar status
        uuid approver_id FK
    }
    telemetry_metrics {
        bigserial id PK
        uuid asset_id FK
        varchar metric_name
        double metric_value
        timestamptz recorded_at
    }
    cloud_pricing {
        uuid id PK
        varchar provider
        varchar region
        varchar instance_type
        integer vcpu
        numeric memory_gb
        numeric monthly_price
    }
    finops_recommendations {
        uuid id PK
        uuid asset_id FK
        varchar recommendation_type
        numeric estimated_monthly_savings
        varchar status
        timestamptz resolved_at
    }
    asset_audit_trail {
        bigserial id PK
        uuid event_id
        uuid asset_id FK
        uuid actor_id FK
        varchar action
        varchar prev_hash
        varchar current_hash UK
        timestamptz created_at
    }
```

---

## 5. Kiến trúc Lưu trữ & Named Volumes

Để tránh lỗi quyền tệp NTFS trên Windows và bảo đảm PostgreSQL `initdb` hoạt động nhất quán trên Linux/macOS/Windows, hệ thống dùng **Docker Named Volumes** cho toàn bộ dữ liệu có trạng thái (`pg_data`, `minio_data`, `n8n_data`, `qdrant_data`, `ollama_data`, `metabase_data`), chỉ dùng bind-mount chỉ đọc (`:ro`) cho tệp cấu hình nguồn (`postgres/*.sql`, `apisix/*.yaml`, `keycloak/realm-export.json`, `n8n/workflows/`).
