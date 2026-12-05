# Kiến trúc Tổng thể 3 Kho Lưu trữ (Open-Core)

**ITAsset & FinOps DX-OS** áp dụng kiến trúc **Open-Core phân tầng thành 3 kho lưu trữ tách biệt**, liên kết chặt chẽ với nhau qua mạng Docker bridge **`dxos-net`** và các hợp đồng giao tiếp chuẩn hóa (OIDC JWT, REST `/api/v1/*`, Internal Webhook `X-Internal-Token`).

---

## 1. Phân tách 3 Lớp (3-Layer Modular Architecture)

| Lớp | Kho lưu trữ | Vai trò kiến trúc | Công nghệ chính |
| :--- | :--- | :--- | :--- |
| **Lớp 1 — Hạ tầng Lõi** | `itasset-dxos-core` | Cung cấp hạ tầng danh tính, cổng bảo mật API Gateway, lưu trữ quan hệ kèm RLS & Ledger SHA-256, lưu trữ đối tượng và bộ định tuyến sự kiện | PostgreSQL 16 (`pgcrypto`), Keycloak 25, Apache APISIX 3.9, MinIO (`pgsty/*`), n8n |
| **Lớp 2 — Giao diện & BI** | `itasset-dxos-frontend` | Cung cấp cổng Web nghiệp vụ theo 4 không gian H-P-D-I và Dashboard phân tích chi phí BI đọc trực tiếp bằng tài khoản `readonly_user` | React 19, TypeScript, Vite, Tailwind CSS v4, `keycloak-js` (PKCE S256), Metabase |
| **Lớp 3 — Domain API & Plugins** | `itasset-dxos-backend` | Cài đặt toàn bộ logic nghiệp vụ Poka-yoke, xác minh Audit SHA-256, Chatbot RBAC, và 3 plugin cắm/rút nóng giao tiếp Docker/Keycloak/Ollama/Qdrant | FastAPI (`0.115.6`), `psycopg` v3, Docker SDK, FastEmbed, Qdrant, Ollama (`qwen2.5:1.5b`) |

!!! note "Khẳng định kiến trúc Backend thuần FastAPI"
    Hệ thống **KHÔNG sử dụng Hasura** hay GraphQL engine tự sinh. Toàn bộ API nghiệp vụ, nạp ngữ cảnh PostgreSQL RLS (`app.current_role`, `app.current_department_id`) và xác minh chuỗi băm **SHA-256** trên `asset_audit_trail` được viết trực tiếp bằng **FastAPI** và **PL/pgSQL**.

---

## 2. Sơ đồ Kết nối Dịch vụ trên Mạng `dxos-net`

```mermaid
flowchart TB
    subgraph ClientLayer["Lớp Trình duyệt & BI (Host)"]
        Browser["Trình duyệt người dùng"]
        FE["React SPA (:5173)"]
        MB["Metabase BI (:3002 -> :3000)"]
    end

    subgraph CoreNet["Lớp 1: itasset-dxos-core [dxos-net]"]
        KC["keycloak (:8080)"]
        AP["apisix (:9080)"]
        PG[("postgres (:5432)\nRLS + SHA-256 Ledger")]
        MN[("minio (:9000 / :9001)\nbuckets: policies, finops-reports")]
        N8N["n8n (:5678)\n01_event_router & 02_alert_dispatcher"]
    end

    subgraph BackendNet["Lớp 3: itasset-dxos-backend [dxos-net]"]
        BE["itasset-backend (:8000)"]
        IAM["plugin-iam-lifecycle (:8001)"]
        INF["plugin-infra-provisioner (:8002)"]
        FIN["plugin-finops-ai (:8003) [profile: plugin-finops]"]
        QD[("qdrant (:6333) [profile: plugin-finops]")]
        OL["ollama (:11434) [profile: plugin-finops]"]
    end

    Browser --> FE
    FE -->|OIDC PKCE S256| KC
    FE -->|REST + Bearer JWT| AP
    AP -->|JWKS Verify| KC
    AP -->|Proxy /api/v1/*| BE

    BE -->|app_user + SET LOCAL| PG
    BE -->|POST webhook| N8N
    N8N -->|hr.employee.offboarded| IAM
    N8N -->|asset.provision.approved| INF
    IAM -->|Admin API Disable & Logout| KC
    IAM -->|X-Internal-Token| BE
    INF -->|"/var/run/docker.sock"| DK["Docker Host (dxos-sb-*)"]
    INF -->|X-Internal-Token| BE

    BE -->|GET /health, POST /analyze| FIN
    FIN -->|app_user| PG
    FIN -->|Query Top-2 Policy| QD
    FIN -->|Generate Rationale| OL
    MB -->|readonly_user SELECT| PG
    MN -.->|Lưu tài liệu quy chế| FIN
```

---

## 3. Bảng Ánh xạ Cổng (Ports), Container & Giới hạn Tài nguyên

Tất cả các container đều giao tiếp nội bộ bằng tên service DNS trong mạng bridge `dxos-net` và được giới hạn bộ nhớ (`deploy.resources.limits.memory`) để chạy ổn định trên máy cá nhân:

| Service (`docker-compose`) | Tên Container | Cổng Host → Container | Giới hạn RAM | Hồ sơ / Volume chính |
| :--- | :--- | :--- | :--- | :--- |
| `postgres` | `itasset-postgres` | `5432` → `5432` | `512M` | Volume `itasset_dxos_pg_data` |
| `keycloak` | `itasset-keycloak` | `8080` → `8080` | `768M` | Lưu dữ liệu vào schema `keycloak` của PostgreSQL |
| `apisix` | `itasset-apisix` | `9080` → `9080` | `256M` | Standalone YAML (`enable_admin: false`) |
| `minio` | `itasset-minio` | `9000` (API), `9001` (UI) | `256M` | Volume `itasset_dxos_minio_data` |
| `minio-init` | `itasset-minio-init` | — | `128M` | Tạo bucket `policies`, `finops-reports` rồi thoát (`Exit 0`) |
| `n8n` | `itasset-n8n` | `5678` → `5678` | `512M` | Volume `itasset_dxos_n8n_data` + auto-import workflow |
| `itasset-backend` | `itasset-backend` | `8000` → `8000` | `512M` | FastAPI Domain Core API |
| `plugin-iam-lifecycle` | `itasset-plugin-iam-lifecycle` | `8001` → `8001` | `256M` | Offboarding kill-switch |
| `plugin-infra-provisioner` | `itasset-plugin-infra-provisioner` | `8002` → `8002` | `256M` | Mount `/var/run/docker.sock` |
| `qdrant` | `itasset-qdrant` | `6333` → `6333` | `512M` | Profile `plugin-finops`, volume `qdrant_data` |
| `ollama` | `itasset-ollama` | `11434` → `11434` | `2560M` | Profile `plugin-finops`, volume `ollama_data` |
| `plugin-finops-ai` | `itasset-plugin-finops-ai` | `8003` → `8003` | `1024M` | Profile `plugin-finops` |
| `metabase` *(Frontend BI)* | `itasset-metabase` | `3002` → `3000` | `768M` | Volume `metabase_data` (`JAVA_TOOL_OPTIONS="-Xmx512m"`) |

---

## 4. Kiến trúc Ngăn xếp Dữ liệu & Named Volumes

Để bảo đảm tính ổn định khi chạy trên Windows (NTFS) cũng như Linux/macOS, hệ thống áp dụng **Docker Named Volumes** cho toàn bộ dữ liệu có trạng thái (`pg_data`, `minio_data`, `n8n_data`, `qdrant_data`, `ollama_data`, `metabase_data`), chỉ dùng bind-mount chỉ đọc (`:ro`) cho các tệp cấu hình nguồn (`postgres/*.sql`, `apisix/*.yaml`, `keycloak/realm-export.json`, `n8n/workflows/`).
