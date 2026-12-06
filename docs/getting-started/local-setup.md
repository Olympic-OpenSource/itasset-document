# Cài đặt & Khởi chạy Cục bộ (Local Setup)

Hướng dẫn dựng toàn bộ hệ sinh thái **ITAsset & FinOps DX-OS** từ nhánh phát hành ổn định **`main`** trên máy cá nhân bằng kịch bản điều phối `start-all`, sử dụng dữ liệu mẫu chuẩn hóa và mạng Docker bridge `dxos-net`.

---

## 1. Yêu cầu Phần cứng & Phần mềm

| Hạng mục | Cấu hình tối thiểu (Core + Backend + Frontend) | Cấu hình khuyến nghị (Bật `--with-finops` + Metabase) |
| :--- | :--- | :--- |
| **Hệ điều hành** | Windows 10/11 (PowerShell 5.1+ / WSL2), Ubuntu 22.04+, hoặc macOS | Windows 11 WSL2 hoặc Linux x86_64 |
| **RAM khả dụng** | **4 GB** (tổng giới hạn Lớp 1 khoảng `2.4 GB`) | **8 GB – 16 GB** (`ollama` giới hạn `2560M`, `plugin-finops-ai` `1024M`, `metabase` `768M`) |
| **Dung lượng ổ đĩa** | 8 GB trống | 15 GB trống (chứa image Docker & trọng số `qwen2.5:1.5b` / FastEmbed) |
| **Công cụ bắt buộc** | Docker Engine `>= 24.0`, Docker Compose v2, Git | Kèm Node.js `>= 20` (chạy Vite dev / Vitest) và Python `3.12` (chạy script nạp dữ liệu) |

### Danh sách Cổng mạng (Ports) cần trống

Trước khi khởi chạy, bảo đảm các cổng sau chưa bị tiến trình khác chiếm dụng trên máy host:

- **Lớp 1 Core:** `5432` (PostgreSQL), `8080` (Keycloak), `9080` (Apache APISIX), `9000` & `9001` (MinIO API/Console), `5678` (n8n)
- **Lớp 3 Backend & FinOps:** `8000` (FastAPI Core), `8001` (`plugin-iam-lifecycle`), `8002` (`plugin-infra-provisioner`), `8003` (`plugin-finops-ai`), `6333` (Qdrant), `11434` (Ollama)
- **Lớp 2 Frontend & BI:** `3000` (Nginx container `itasset-frontend`), `5173` (Vite dev server khi chạy phát triển), `3002` (Metabase BI container)

---

## 2. Clone 3 Kho Mã nguồn & Khởi chạy Stack

Kịch bản `scripts/start-all.*` trong `itasset-dxos-core` tìm `itasset-dxos-backend` và `itasset-dxos-frontend` ở **cùng một thư mục cha**. Giữ đúng bố cục này khi clone:

=== "Windows (PowerShell)"

    ```powershell
    # 1. Tạo thư mục gốc và clone 3 kho từ nhánh main
    mkdir itasset-dxos-workspace
    cd itasset-dxos-workspace

    git clone https://github.com/Olympic-OpenSource/itasset-dxos-core.git
    git clone https://github.com/Olympic-OpenSource/itasset-dxos-backend.git
    git clone https://github.com/Olympic-OpenSource/itasset-dxos-frontend.git

    # 2. Khởi chạy Lớp 1 (Core) + Lớp 3 (Backend) + Lớp 2 (Frontend Nginx :3000)
    cd itasset-dxos-core
    .\scripts\start-all.ps1

    # (Tùy chọn) Khởi chạy kèm FinOps AI (Ollama + Qdrant + plugin-finops-ai)
    .\scripts\start-all.ps1 -WithFinOps
    ```

=== "Linux / macOS (Bash)"

    ```bash
    # 1. Tạo thư mục gốc và clone 3 kho từ nhánh main
    mkdir -p itasset-dxos-workspace && cd itasset-dxos-workspace

    git clone https://github.com/Olympic-OpenSource/itasset-dxos-core.git
    git clone https://github.com/Olympic-OpenSource/itasset-dxos-backend.git
    git clone https://github.com/Olympic-OpenSource/itasset-dxos-frontend.git

    # 2. Khởi chạy Lớp 1 (Core) + Lớp 3 (Backend) + Lớp 2 (Frontend Nginx :3000)
    cd itasset-dxos-core
    bash scripts/start-all.sh

    # (Tùy chọn) Khởi chạy kèm FinOps AI (Ollama + Qdrant + plugin-finops-ai)
    bash scripts/start-all.sh --with-finops
    ```

!!! info "Tự động tạo `.env` từ `.env.example`"
    Các script `start-all.ps1` và `start-all.sh` tự động kiểm tra nếu chưa có `.env` sẽ sao chép từ `.env.example` ở từng repo trước khi gọi `docker compose up -d`. Toàn bộ container gắn chung mạng bridge `dxos-net`.

---

## 3. Nạp Dữ liệu Mở, Chính sách RAG & Khởi chạy Metabase BI / Vite Dev

Sau khi các container Docker Core và Backend đạt trạng thái `healthy`, chạy các script nạp dữ liệu (5 phòng ban, 50 nhân sự, **110 tài sản** gồm 100 VM + 10 SaaS, 5.892 dòng telemetry, 2.797 dòng `cloud_pricing` và 6 tài liệu quy chế RAG):

!!! warning "Biến kết nối khi chạy script từ máy host"
    Tệp `itasset-dxos-backend/.env.example` đặt mặc định `POSTGRES_HOST=postgres` và `KEYCLOAK_URL=http://keycloak:8080` (tên DNS nội bộ trong Docker). Khi chạy `seed_data.py` hoặc `ingest_policies.py` trực tiếp từ máy host, cần đặt `POSTGRES_HOST=localhost`, `KEYCLOAK_URL=http://localhost:8080`, `MINIO_ENDPOINT=localhost:9000`, `QDRANT_URL=http://localhost:6333`.

=== "Windows (PowerShell)"

    ```powershell
    # 1. Nạp dữ liệu mẫu vào PostgreSQL & đồng bộ 50 tài khoản vào Keycloak
    cd ..\itasset-dxos-backend
    python -m venv .venv
    .\.venv\Scripts\Activate.ps1
    pip install -r scripts\requirements.txt
    $env:POSTGRES_HOST = "localhost"
    $env:KEYCLOAK_URL = "http://localhost:8080"
    python scripts\seed_data.py

    # 2. (Khi bật -WithFinOps) Tải model Ollama & nạp 6 quy chế RAG vào MinIO/Qdrant
    docker exec itasset-ollama ollama pull qwen2.5:1.5b
    $env:MINIO_ENDPOINT = "localhost:9000"
    $env:QDRANT_URL = "http://localhost:6333"
    python scripts\ingest_policies.py

    # 3. Khởi chạy Metabase BI (:3002) — tùy chọn
    cd ..\itasset-dxos-frontend
    docker compose -f bi\metabase\docker-compose.metabase.yml up -d

    # 4. (Tùy chọn) Chạy Frontend chế độ Vite dev (:5173) thay cho container Nginx (:3000)
    cd frontend
    copy .env.example .env
    npm ci
    npm run dev
    ```

=== "Linux / macOS (Bash)"

    ```bash
    # 1. Nạp dữ liệu mẫu vào PostgreSQL & đồng bộ 50 tài khoản vào Keycloak
    cd ../itasset-dxos-backend
    python3 -m venv .venv
    source .venv/bin/activate
    pip install -r scripts/requirements.txt
    POSTGRES_HOST=localhost KEYCLOAK_URL=http://localhost:8080 python scripts/seed_data.py

    # 2. (Khi bật --with-finops) Tải model Ollama & nạp 6 quy chế RAG vào MinIO/Qdrant
    docker exec itasset-ollama ollama pull qwen2.5:1.5b
    MINIO_ENDPOINT=localhost:9000 QDRANT_URL=http://localhost:6333 python scripts/ingest_policies.py

    # 3. Khởi chạy Metabase BI (:3002) — tùy chọn
    cd ../itasset-dxos-frontend
    docker compose -f bi/metabase/docker-compose.metabase.yml up -d

    # 4. (Tùy chọn) Chạy Frontend chế độ Vite dev (:5173) thay cho container Nginx (:3000)
    cd frontend
    cp .env.example .env
    npm ci
    npm run dev
    ```

---

## 4. Kiểm tra Healthcheck sau khi Khởi động

=== "Windows (PowerShell)"

    ```powershell
    # Kiểm tra toàn bộ container đang chạy
    docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

    # Chạy kịch bản kiểm chứng Core E2E-01 có sẵn
    cd ..\itasset-dxos-core
    .\scripts\verify_core.ps1

    # Kiểm tra các điểm đầu cuối HTTP 200
    Invoke-RestMethod http://localhost:9080/health
    Invoke-RestMethod http://localhost:8000/health
    Invoke-WebRequest -UseBasicParsing -Method Head http://localhost:3000/ | Select-Object StatusCode
    ```

=== "Linux / macOS (Bash)"

    ```bash
    # Kiểm tra trạng thái container (5 service chính Core đạt healthy, minio-init Exited 0)
    docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

    # Kiểm tra APISIX Gateway /health -> {"status":"ok","service":"itasset-apisix"}
    curl -fsS http://localhost:9080/health

    # Kiểm tra FastAPI Backend /health -> {"status":"ok","service":"itasset-backend","database_connected":true}
    curl -fsS http://localhost:8000/health

    # Xác nhận APISIX chặn mọi truy cập /api/v1/internal/* từ bên ngoài (HTTP 403)
    curl -i http://localhost:9080/api/v1/internal/requests/00000000-0000-0000-0000-000000000000/decision

    # Kiểm tra Frontend container Nginx (:3000)
    curl -fsS -I http://localhost:3000/
    ```

---

## 5. Dừng Stack & Xử lý Sự cố Thường gặp (Troubleshooting)

=== "Windows (PowerShell)"

    ```powershell
    cd itasset-dxos-core
    .\scripts\start-all.ps1 -Down
    ```

=== "Linux / macOS (Bash)"

    ```bash
    cd itasset-dxos-core
    bash scripts/start-all.sh down
    ```

### Bảng khắc phục sự cố phổ biến

| Triệu chứng gặp phải | Nguyên nhân gốc rễ | Cách khắc phục |
| :--- | :--- | :--- |
| **`Bind for 0.0.0.0:5432 failed: port is already allocated`** (hoặc cổng `8080`, `9080`, `9000`, `3000`) | Máy host đã có dịch vụ cục bộ chiếm cổng (ví dụ PostgreSQL cài sẵn trên Windows) | Đổi biến cổng tương ứng trong `.env` (`POSTGRES_PORT`, `KEYCLOAK_PORT`, `APISIX_PORT`, `FRONTEND_PORT`) hoặc tắt dịch vụ cục bộ trùng cổng trước khi khởi chạy. |
| **Keycloak báo lỗi kết nối DB / PostgreSQL bỏ qua `01_schema.sql`** | Named Volume `itasset_dxos_pg_data` đã tồn tại từ lần chạy với mật khẩu `.env` khác | Reset volume để `initdb` chạy lại: `cd itasset-dxos-core && docker compose down -v && docker compose up -d`. |
| **APISIX trả `502 Bad Gateway` sau khi tạo lại container `itasset-backend`** | APISIX lưu cache địa chỉ IP cũ của container `itasset-backend` trên `dxos-net` | Chạy `docker restart itasset-apisix` để làm mới DNS upstream. |
| **Lỗi kéo image `minio/minio` trên Docker Hub** | Kho công khai `minio/minio` đã ngừng phân phối | Đảm bảo đang ở nhánh `main` mới nhất của `itasset-dxos-core` — sử dụng `pgsty/minio:RELEASE.2026-08-04T00-00-00Z` và `pgsty/mc:RELEASE.2026-11-12T00-00-00Z`. |
| **`plugin-finops-ai` quét chậm / timeout khi chưa tải model Ollama** | Lần đầu bật `--with-finops` chưa kéo trọng số `qwen2.5:1.5b` hoặc thiếu RAM (`< 8 GB`) | Chạy `docker exec itasset-ollama ollama pull qwen2.5:1.5b` trước khi quét; cấp tối thiểu `8 GB` RAM cho Docker Desktop. |
| **Metabase báo `UnknownHostException` khi thêm Database** | Điền `localhost` thay vì tên service Docker | Trong Metabase UI, điền Host `postgres`, Port `5432`, DB `itasset_dxos`, Username `readonly_user`. |
| **Keycloak báo `Invalid redirect_uri` hoặc APISIX lỗi CORS** | Chạy Frontend ở cổng ngoài danh sách cho phép (`5173` hoặc `3000`) | Chạy Frontend ở cổng `5173` (Vite dev) hoặc `3000` (Docker), hoặc cập nhật `redirectUris`/`webOrigins` trong Keycloak và `allow_origins` trong `apisix/apisix.yaml`. |
