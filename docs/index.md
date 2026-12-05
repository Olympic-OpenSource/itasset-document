# ITAsset & FinOps DX-OS

**Nền tảng Quản trị Tài sản CNTT, Kiểm soát Vòng đời Danh tính & Tối ưu Chi phí AI Cục bộ** theo kiến trúc **Open-Core 3 kho lưu trữ** và mô hình không gian nghiệp vụ **H-P-D-I** (*Human – Process – Data – Intelligence*).

!!! tip "Dành cho Ban Giám khảo OLP PMNM 2026 — Kiểm chứng nhanh trong 5–10 phút"
    - **Dựng hệ thống 1 chạm:** Đi thẳng tới [Cài đặt & Khởi chạy cục bộ](getting-started/local-setup.md) để chạy `scripts/start-all.ps1` / `scripts/start-all.sh` và xác thực tài khoản mẫu tại [Tài khoản mẫu & Chính sách IAM](getting-started/accounts-iam.md).
    - **Kịch bản kiểm chứng thực tế (TC-01 → TC-05):** Thực hiện trực tiếp các bài test cô lập **PostgreSQL RLS**, khóa tài khoản tức thì khi **Offboarding**, phát hiện giả mạo sổ cái **SHA-256**, và chạy **FinOps AI Offline RAG** khi ngắt Internet tại [Kiểm thử, CI/CD & Kịch bản Giám khảo](operations/testing-cicd.md).

---

## Bài toán doanh nghiệp & Giải pháp của DX-OS

Trong thực tế vận hành hạ tầng Cloud/SaaS và môi trường nội bộ, các tổ chức thường đối mặt với 3 lỗ hổng nghiêm trọng:

1. **Lãng phí ngầm ("Zombie" Resources & Shadow IT):** Máy ảo thử nghiệm, container sandbox và bản quyền SaaS sau khi dự án kết thúc không được thu hồi đúng hạn, tiếp tục phát sinh chi phí hàng tháng.
2. **Rò rỉ quyền truy cập khi nhân sự nghỉ việc:** Quy trình khóa tài khoản rời rạc giữa phòng Nhân sự và IT dẫn đến tình trạng nhân sự đã nghỉ vẫn còn phiên đăng nhập SSO hoặc nắm giữ tài sản CNTT (`ORPHANED`).
3. **Rủi ro gửi dữ liệu nội bộ ra AI đám mây bên thứ ba:** Việc đẩy bảng kê tài sản, chi phí phòng ban hoặc nhật ký hệ thống lên các API LLM công cộng làm mất chủ quyền dữ liệu.

**ITAsset & FinOps DX-OS** giải quyết đồng bộ cả 3 bài toán bằng kiến trúc mô-đun thuần mã nguồn mở, tách bạch hoàn toàn lớp lõi bảo mật khỏi lớp nghiệp vụ và AI cục bộ.

---

## 4 Trụ cột Năng lực Cốt lõi

<div class="grid cards" markdown>

-   :material-docker:{ .lg .middle } **Cấp phát & Thu hồi Sandbox Docker thật**

    ---

    `plugin-infra-provisioner` giao tiếp trực tiếp với Docker daemon qua `/var/run/docker.sock` để khởi tạo container thật (`nginx:alpine` trên mạng `dxos-net`), giới hạn tài nguyên (`<= 4 vCPU`, `<= 4096 MB RAM`), gắn nhãn chủ sở hữu và tự động quét thu hồi khi hết hạn **TTL** (`<= 14 ngày`).

    [:octicons-arrow-right-24: Xem kiến trúc Backend & Plugins](modules/backend-api.md)

-   :material-shield-lock:{ .lg .middle } **Bảo mật Đa tầng: Keycloak + APISIX + RLS + SHA-256**

    ---

    Từ chối tự đăng ký công khai (`No Self-Registration`), xác thực OIDC **PKCE S256**, kiểm soát ngưỡng lưu lượng ở **Apache APISIX**, cách ly dữ liệu theo dòng **PostgreSQL RLS** fail-closed (`app_user`), và ghi sổ cái kiểm toán chuỗi băm **SHA-256** chống sửa/xóa (`asset_audit_trail`).

    [:octicons-arrow-right-24: Xem chi tiết cơ chế bảo mật](architecture/security-rls-audit.md)

-   :material-brain:{ .lg .middle } **FinOps AI 100% Cục bộ (Offline RAG)**

    ---

    Vận hành hoàn toàn nội bộ bằng **Ollama (`qwen2.5:1.5b`)**, **Qdrant** và **FastEmbed (`BAAI/bge-small-en-v1.5`)** — tính toán tiết kiệm xác định bằng Python/SQL, đối chiếu quy chế FinOps/ISO từ Qdrant và giải trình khuyến nghị mà không cần kết nối Internet. Hỗ trợ **cắm/rút nóng** (`--with-finops`).

    [:octicons-arrow-right-24: Xem kiến trúc FinOps AI](modules/finops-ai.md)

-   :material-layers-triple:{ .lg .middle } **Kiến trúc Open-Core 3 Kho & Giao diện H-P-D-I**

    ---

    Tách biệt rõ **Lớp 1 Core** (`itasset-dxos-core`), **Lớp 2 Frontend & BI** (`itasset-dxos-frontend`) và **Lớp 3 Backend & Plugins** (`itasset-dxos-backend`). Cổng web React 19 phân tách không gian theo 4 vai trò (`Staff`, `Lead`, `IT_Admin`, `FinOps`) kết hợp **Metabase BI** chỉ đọc (`readonly_user`).

    [:octicons-arrow-right-24: Xem sơ đồ tổng thể 3 Repo](architecture/overview.md)

</div>

---

## Tổng quan Kiến trúc Hệ sinh thái

```mermaid
flowchart LR
    U["Người dùng (Staff / Lead / IT_Admin / FinOps)"] -->|OIDC PKCE S256| KC["Keycloak 25 (:8080)"]
    U -->|Giao diện Web H-P-D-I| FE["Frontend React 19 (:5173)"]
    FE -->|Bearer JWT| AP["Apache APISIX Gateway (:9080)"]
    AP -->|Xác thực JWKS & Chặn /internal/*| BE["FastAPI Backend Core (:8000)"]

    BE -->|app_user + RLS & SHA-256| PG["PostgreSQL 16 (:5432)"]
    BE -->|S3 API| MN["MinIO Storage (:9000)"]
    BE -->|Webhook sự kiện| N8N["n8n Automation (:5678)"]

    N8N -->|Offboard Kill-Switch| IAM["plugin-iam-lifecycle (:8001)"]
    N8N -->|Provision / Revoke| INF["plugin-infra-provisioner (:8002)"]
    INF -->|Docker Socket| DK["Sandbox Containers (dxos-sb-*)"]

    BE -->|Cắm/rút nóng FinOps| FIN["plugin-finops-ai (:8003)"]
    FIN -->|Vector RAG| QD["Qdrant (:6333)"]
    FIN -->|Suy luận nội bộ| OL["Ollama qwen2.5:1.5b (:11434)"]
    MB["Metabase BI (:3002)"] -->|readonly_user SELECT| PG
```

---

## Liên kết nhanh Hệ thống 4 Kho Lưu trữ (`Olympic-OpenSource`)

| Kho lưu trữ | Lớp kiến trúc | Vai trò chính | Liên kết GitHub |
| :--- | :--- | :--- | :--- |
| **`itasset-dxos-core`** | Lớp 1 — Headless Open-Core | PostgreSQL 16 (RLS + SHA-256 Ledger), Keycloak 25, Apache APISIX 3.9, MinIO (`pgsty/*`), n8n, script `start-all.*` | [Olympic-OpenSource/itasset-dxos-core](https://github.com/Olympic-OpenSource/itasset-dxos-core) |
| **`itasset-dxos-backend`** | Lớp 3 — Domain API & Plugins | FastAPI Backend Core (`app/`), 3 plugin (`iam-lifecycle`, `infra-provisioner`, `finops-ai`), Qdrant + Ollama, bộ dữ liệu mở & RAG corpus | [Olympic-OpenSource/itasset-dxos-backend](https://github.com/Olympic-OpenSource/itasset-dxos-backend) |
| **`itasset-dxos-frontend`** | Lớp 2 — Web Portal & BI | Ứng dụng React 19 + TypeScript (không gian H-P-D-I), Metabase BI provisioner (`queries.sql` + `provision_metabase.py`) | [Olympic-OpenSource/itasset-dxos-frontend](https://github.com/Olympic-OpenSource/itasset-dxos-frontend) |
| **`itasset-document`** | Tài liệu Kỹ thuật | Kho tài liệu Material for MkDocs & GitHub Pages chính thức của dự án | [Olympic-OpenSource/itasset-document](https://github.com/Olympic-OpenSource/itasset-document) |

---

## Trình diễn Hệ thống (Demo Walkthrough)

Hệ thống hỗ trợ kịch bản vận hành hoàn chỉnh theo 4 chặng khép kín (có thể kiểm chứng trực tiếp theo từng bước tại [Kịch bản Kiểm chứng Giám khảo](operations/testing-cicd.md)):

1. **Chặng `[H]` Self-Service:** Nhân viên (`staff01`) đăng nhập Keycloak SSO, xem tài sản được cấp phát và gửi đơn xin Sandbox container (kiểm tra Poka-yoke `<= 4 vCPU`, `<= 4096 MB`, `<= 14 ngày TTL`).
2. **Chặng `[P]` Process & Kill-Switch:** Trưởng bộ phận (`lead01`) duyệt đơn kích hoạt `plugin-infra-provisioner` tạo container thật; khi `admin01` thực hiện HR Offboarding, `plugin-iam-lifecycle` vô hiệu hóa phiên Keycloak ngay lập tức, `plugin-infra-provisioner` thu hồi sandbox và sổ cái `asset_audit_trail` ghi nhận chuỗi băm **SHA-256** mới.
3. **Chặng `[D]` Analytics BI:** Chuyên viên tài chính (`finops01`) theo dõi tổng chi phí đa tiền tệ theo phòng ban và 4 biểu đồ Metabase kết nối bằng `readonly_user`.
4. **Chặng `[I]` FinOps AI Offline:** Kích hoạt hồ sơ `plugin-finops` (`qdrant` + `ollama` + `plugin-finops-ai`) để quét máy ảo nhàn rỗi (`CPU < 5%`), tài sản `ORPHANED`, bản quyền SaaS bỏ không (`> 30 ngày`), hỏi đáp Chatbot có kiểm soát RBAC và thực thi thu hồi 1 chạm.
