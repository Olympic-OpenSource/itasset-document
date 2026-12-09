# Kiểm thử, CI/CD & Bộ Kịch bản Kiểm chứng Ban Giám khảo

Trang này tổng hợp hệ thống kiểm định tự động (**GitHub Actions CI/CD**) trên cả 4 kho lưu trữ và **7 kịch bản kiểm chứng thực tế (TC-01 → TC-07)** giúp Ban Giám khảo xác thực trực tiếp các cơ chế kỹ thuật của **ITAsset & FinOps DX-OS `v1.1.0`** trên nhánh `main`.

---

## 1. Tổng quan Hệ thống GitHub Actions CI/CD (4 Kho)

Toàn bộ workflow áp dụng quyền tối thiểu (`permissions: contents: read` ở cấp workflow, chỉ cấp quyền ghi hẹp cho riêng job deploy), khối `concurrency` chống chạy chồng chéo trên PR/nhánh phụ và bước quét bí mật **Gitleaks**.

| Kho lưu trữ | Workflow | Tên Status Check Jobs (Branch Protection) | Cổng kiểm định tự động (Quality Gates) |
| :--- | :--- | :--- | :--- |
| **`itasset-dxos-core`** | `.github/workflows/ci.yml` | `Secret Scan (Gitleaks)`<br>`Validate Core Infrastructure` | Gitleaks → `scripts/check_spdx.sh` → `docker compose config -q` → kiểm tra JSON (`realm-export.json`, `n8n/workflows/*.json`) & YAML (`apisix/*.yaml`, `docker-compose.yml`) → đủ tệp SQL/script + `bash -n` |
| **`itasset-dxos-backend`** | `.github/workflows/ci.yml` | `Secret Scan (Gitleaks)`<br>`Validate Backend & Open Data`<br>`Docker Build Smoke Check` | Gitleaks (`.gitleaks.toml`) → `scripts/check_spdx.sh` (**44/44**) → `scripts/audit_nv18_csv.py` → cài `fonts-dejavu-core` → `pytest -v` (**9 bộ / 143 test**) → `docker compose config -q` → Buildx build (no push, cache `type=gha`) cho Backend & 3 Plugins |
| **`itasset-dxos-frontend`** | `.github/workflows/ci.yml` | `Secret Scan (Gitleaks)`<br>`Lint, Typecheck, Test & Build`<br>`Docker Build Smoke Check` | Gitleaks → `scripts/check_spdx.sh` (**84/84**) → Node 24 (`npm ci`, `oxlint`, `tsc --noEmit`, `vitest run` **16 file / 105 test**, `vite build`) → `unittest` cho `bi/metabase/` → Buildx build `frontend/Dockerfile` (`push: false`). Job CD `Deploy Frontend to Vercel` chỉ chạy trên `main` khi có `VERCEL_TOKEN`. |
| **`itasset-document`** | `.github/workflows/deploy-docs.yml` | `Secret Scan (Gitleaks)`<br>`Validate MkDocs Strict Build` | Gitleaks → `scripts/check_spdx.sh` → `mkdocs build --strict`. Job CD `Deploy to GitHub Pages` tách riêng, chỉ chạy trên `main` sau khi CI đạt PASS. |

---

## 2. Bộ Kịch bản Kiểm chứng Thực tế cho Ban Giám khảo (TC-01 → TC-07)

!!! info "Điều kiện chuẩn bị trước khi chạy kiểm chứng"
    Hệ thống đã chạy qua `scripts/start-all.ps1 -WithFinOps` (hoặc `start-all.sh --with-finops`), đã chạy `python scripts/seed_data.py` (nạp 5 phòng ban, 50 nhân sự, **110 tài sản** gồm 100 VM + 10 SaaS) và `python scripts/ingest_policies.py`. Xem chi tiết tại [Cài đặt & Khởi chạy cục bộ](../getting-started/local-setup.md).

### TC-01: Kiểm chứng Cổng bảo mật APISIX & Không cho phép Tự đăng ký (No Self-Registration)

| Bước | Thao tác / Câu lệnh | Kết quả kỳ vọng |
| :---: | :--- | :--- |
| **1** | Truy cập cổng Web `http://localhost:3000` (Docker) hoặc `http://localhost:5173` (Vite dev) và bấm *Đăng nhập qua Keycloak SSO* | Trang đăng nhập Keycloak realm `itasset-core` **không có liên kết Register / Forgot Password** (`registrationAllowed: false`, `resetPasswordAllowed: false`). |
| **2** | Thử gọi trực tiếp API nghiệp vụ không có Bearer JWT:<br>`curl -i http://localhost:9080/api/v1/assets` | APISIX trả về **`HTTP 401 Unauthorized`**. |
| **3** | Thử gọi đường dẫn nội bộ qua cổng công khai:<br>`curl -i http://localhost:9080/api/v1/internal/requests/00000000-0000-0000-0000-000000000000/decision` | Tuyến `block-internal-api` (`priority: 100`) chặn ngay tại biên với **`HTTP 403 Forbidden`**. |

### TC-02: Kiểm chứng Cô lập Dữ liệu PostgreSQL RLS (`app_user` Fail-Closed)

| Bước | Thao tác / Câu lệnh | Kết quả kỳ vọng |
| :---: | :--- | :--- |
| **1** | Kết nối trực tiếp PostgreSQL bằng `app_user` **không nạp biến GUC**:<br>`docker exec itasset-postgres psql -U app_user -d itasset_dxos -c "SELECT COUNT(*) FROM assets;"` | Trả về **`count = 0`** (chế độ **fail-closed** của `FORCE ROW LEVEL SECURITY`, chặn rò rỉ dữ liệu dù truy vấn trực tiếp không qua API). |
| **2** | Chạy truy vấn có nạp GUC của `Lead` phòng `ENG` và đối chiếu với `IT_Admin`:<br>`docker exec itasset-postgres psql -U app_user -d itasset_dxos -c "BEGIN; SELECT set_config('app.current_role','Lead',true); SELECT set_config('app.current_department_id', (SELECT id::text FROM departments WHERE code='ENG'), true); SELECT COUNT(*) FROM assets; COMMIT;"` | Tài khoản `Lead` chỉ thấy tài sản thuộc phòng `ENG` (32 tài sản theo dữ liệu seed mặc định), nhỏ hơn tổng **110** tài sản toàn hệ thống khi chạy với `app.current_role = 'IT_Admin'`. |

### TC-03: Kiểm chứng Poka-yoke, Cấp phát Container Docker thật & Offboarding Kill-Switch

| Bước | Thao tác / Câu lệnh | Kết quả kỳ vọng |
| :---: | :--- | :--- |
| **1** | Đăng nhập Web bằng `staff01` (`123456`) → `[H] Cổng Cá nhân` → *Xin cấp tài nguyên*, thử nhập `TTL = 30` hoặc `CPU = 8` | Giao diện chặn theo quy chế (`<= 4 vCPU`, `<= 4096 MB`, `<= 14 ngày`) và hiển thị báo giá từ `cloud_pricing`; gửi đơn hợp lệ (`1 vCPU`, `512 MB`, `7 ngày`) nhận trạng thái `PENDING`. |
| **2** | Đăng xuất, đăng nhập bằng `lead01` (`123456`) → `[P] Quy trình & Nhân sự` → bấm **Phê duyệt** đơn vừa tạo | Chạy `docker ps --filter "label=managed-by=itasset-dxos"` thấy container thật **`dxos-sb-...` (`nginx:alpine`)** đang chạy trên mạng `dxos-net` với giới hạn CPU/RAM và nhãn `expires_at`. |
| **3** | Đăng nhập bằng `admin01` (`123456`) → tab *Nhân sự & Offboard* → thực thi Offboard `staff01` | Keycloak vô hiệu hóa tài khoản `staff01` (`enabled: false`) và chấm dứt phiên ngay lập tức; tài sản của `staff01` chuyển sang `ORPHANED`. *(Có thể bật lại `staff01` trong Keycloak Admin `:8080` khi cần kiểm thử lặp lại).* |

### TC-04: Kiểm chứng Sổ cái Bất biến & Xác minh Chuỗi băm SHA-256

| Bước | Thao tác / Câu lệnh | Kết quả kỳ vọng |
| :---: | :--- | :--- |
| **1** | Thử chạy lệnh xóa nhật ký trong PostgreSQL:<br>`docker exec itasset-postgres psql -U itasset_admin -d itasset_dxos -c "DELETE FROM asset_audit_trail;"` | Bị từ chối ngay bởi trigger `trg_audit_trail_immutable` với lỗi **`asset_audit_trail is append-only and immutable: DELETE operations are forbidden`**. |
| **2** | Trên giao diện `[P]` → tab *Sổ cái Kiểm toán SHA-256*, bấm **Xác minh chuỗi băm** (hoặc gọi `GET /api/v1/audit/verify` kèm JWT) | Trả về `"valid": true`, `"broken_ids": []`, xác nhận toàn bộ chuỗi nối từ `'GENESIS'` tới `last_hash` khớp `ENCODE(DIGEST(..., 'sha256'), 'hex')`. |

### TC-05: Kiểm chứng FinOps AI Cục bộ Offline RAG & Cắm/Rút nóng

| Bước | Thao tác / Câu lệnh | Kết quả kỳ vọng |
| :---: | :--- | :--- |
| **1** | Đăng nhập bằng `finops01` (`123456`) → `[I] Trợ lý FinOps AI` (khi bật `--with-finops`) | Banner hiển thị **`ONLINE • Đang hoạt động`**; bấm **Quét ngay (Scan Now)** gọi `plugin-finops-ai` dùng FastEmbed + Qdrant + Ollama `qwen2.5:1.5b` tạo khuyến nghị có trích dẫn quy chế; nút **Xuất CSV** tải về danh sách khuyến nghị `OPEN`. |
| **2** | Chọn một khuyến nghị `OPEN` → **Thực thi thu hồi 1 chạm** → Xác nhận | Trạng thái khuyến nghị chuyển sang `EXECUTED`, tài sản chuyển `REVOKED` và trả về mã băm `audit_hash` SHA-256. |
| **3** | Rút nóng plugin FinOps (`docker stop itasset-plugin-finops-ai`) rồi tải lại trang | Trang FinOps AI chuyển sang **`OFFLINE • Chưa gắn Plugin`**, khóa nút Scan mà không gây lỗi hệ thống; các không gian `[H]`, `[P]`, `[D]` vẫn hoạt động bình thường. |

### TC-06: Kiểm chứng Nhúng Metabase BI Signed Embedding (JWT HS256 & CSP) — `v1.1.0`

| Bước | Thao tác / Câu lệnh | Kết quả kỳ vọng |
| :---: | :--- | :--- |
| **1** | Gọi `GET /api/v1/analytics/embedded-url` qua APISIX không có token, sau đó gọi bằng token `staff01` (`Staff`) | Không có token trả **`HTTP 401`**; vai trò `Staff` bị chặn **`HTTP 403`**. |
| **2** | Đăng nhập Web bằng `finops01` (`123456`) → `[D] Phân tích Chi phí` (`/analytics`) | Backend trả `{ iframe_url, expires_in: 600, dashboard_id }` (không lộ `METABASE_EMBEDDING_SECRET` ra Frontend); iframe hiển thị đủ 4 nhóm biểu đồ Metabase qua tuyến `metabase-embed` với header `Content-Security-Policy: frame-ancestors` thu hẹp về origin hợp lệ. |
| **3** | Bấm **Làm mới dữ liệu** và **Mở toàn màn hình** trên `EmbedToolbar` | Iframe tải lại dữ liệu mới mượt mà và phóng to toàn màn hình theo Fullscreen API. |

### TC-07: Kiểm chứng Bộ lọc `?mine=true` & Hóa đơn FinOps chuẩn QĐ 1450 — `v1.1.0`

| Bước | Thao tác / Câu lệnh | Kết quả kỳ vọng |
| :---: | :--- | :--- |
| **1** | Đăng nhập bằng `admin01` / `lead01` → `[H] Cổng Cá nhân`, chuyển nút Toggle **`[Tất cả | Tài sản của tôi]`**; sau đó đăng nhập bằng `staff01` | `admin01`/`lead01` chuyển tức thì giữa toàn bộ phạm vi và tài sản cá nhân (`?mine=true`) kèm badge đếm số lượng; với `staff01`, nút Toggle được ẩn hoàn toàn và RLS giữ nguyên. |
| **2** | Đăng nhập bằng `finops01` → `[I] Trợ lý FinOps AI` → Tab **Hóa đơn & Bảng kê FinOps**, thử nhập MST sai định dạng rồi bấm **Kiểm tra Poka-yoke** | Backend chặn bằng **`HTTP 422`** (`POKA_YOKE_FAILED`); `PokaYokeAlertModal` hiển thị mã lỗi `INVALID_TAX_CODE` kèm hướng dẫn khắc phục và khóa cứng các nút xuất chứng từ. |
| **3** | Nhập MST hợp lệ (`0100109106`), bấm **Kiểm tra Poka-yoke**, kiểm tra bản xem trước, bấm **In hóa đơn** và **Xuất PDF (MinIO)** | Bản xem trước & bản in A4 hiển thị trung thực **`CHƯA KÝ SỐ`** (`signature_status: "UNSIGNED"`), khớp với PDF Unicode (`fonts-dejavu-core`) tải trực tiếp **`HTTP 200`** qua Presigned URL hạn 2 giờ từ bucket `invoices` trên MinIO; endpoint `/api/v1/invoices/export-xml` trả XML `<HDon>` chuẩn QĐ 1450 kèm SHA-256. |

### TC-08 — Kiểm chứng Bảo mật Đa tầng (P0/P1) & 4 Nguyên lý kỹ thuật DX-OS (`v1.2.0`)

| Bước | Hành động kiểm định | Kết quả mong đợi |
|---|---|---|
| **1** | Gửi JWT giả mạo (`alg: none` hoặc chữ ký sai) tới `/api/v1/assets` | Backend `app/auth.py` xác thực độc lập RS256 qua Keycloak JWKS và chặn **`HTTP 401`**. |
| **2** | Gọi trực tiếp `POST :8001/webhooks/hr-offboard`, `:8002/webhooks/provision-approved`, `:8003/analyze` không kèm secret | Toàn bộ plugin chặn **`HTTP 401`** (thiếu token riêng từng service); Provisioner chạy qua `docker-socket-proxy` (`EXEC=0, VOLUMES=0, SWARM=0`). |
| **3** | Gửi payload chứa chữ ký virus chuẩn **EICAR** hoặc tệp `.exe` (`MZ`) đổi đuôi `.pdf` tới `POST /api/v1/security/scan-file` | Trạm kiểm dịch biên mạng chặn **`HTTP 422`** (`quarantined: true`, `signature: "EICAR-Test-Signature"`). |
| **4** | Gọi `GET /ngsi-ld/v1/entities?type=ITAsset` qua APISIX kèm Bearer JWT | Trả về danh sách Digital Twin chuẩn **`application/ld+json`** (ETSI NGSI-LD 1.8) hội tụ IT (`ownedBy`, `monthlyCost`) + OT (`cpuUtilization`, `observedAt`). |
| **5** | Gọi `POST /api/v1/datalake/archive` (`IT_Admin`/`FinOps`) và `GET /api/v1/governance/lineage` | Đóng băng dữ liệu lạnh thành `.jsonl.gz` + `manifest.json` (SHA-256) vào bucket **`datalake-cold`** trên MinIO; API Lineage trả đồ thị OpenLineage 2.0 + `telemetry_fresh_ok: true`, `audit_chain_valid: true`. |
| **6** | Kiểm tra bộ test tự động toàn hệ thống | Backend **`162/162` pytest PASS**, Frontend **`105/105` Vitest PASS** (tổng **267 tests**), `check_spdx.sh` đạt **100% Apache-2.0**. |
