# Cài đặt & Khởi chạy Cục bộ (Local Setup)

Hướng dẫn này giúp bạn dựng toàn bộ hệ sinh thái **ITAsset & FinOps DX-OS** trên máy cá nhân chỉ với **1 câu lệnh điều phối**, sử dụng dữ liệu mẫu chuẩn hóa và mạng Docker nội bộ `dxos-net`.

---

## 1. Yêu cầu Phần cứng & Phần mềm

| Hạng mục | Cấu hình tối thiểu (Core + Backend + Frontend) | Cấu hình khuyến nghị (Bật `--with-finops` + Metabase) |
| :--- | :--- | :--- |
| **Hệ điều hành** | Windows 10/11 (PowerShell 5.1+ / WSL2), Ubuntu 22.04+, hoặc macOS | Windows 11 WSL2 hoặc Linux x86_64 |
| **RAM khả dụng** | **4 GB** (tổng giới hạn Lớp 1 khoảng ~2.3 GB) | **8 GB – 16 GB** (riêng `ollama` giới hạn `2560M`, `plugin-finops-ai` `1024M`, `metabase` `768M`) |
| **Dung lượng ổ đĩa** | 8 GB trống | 15 GB trống (chứa image Docker & mô hình `qwen2.5:1.5b` / `FastEmbed`) |
| **Công cụ bắt buộc** | Docker Engine `>= 24.0`, Docker Compose v2, Git | Kèm Node.js `>= 22` (chạy Frontend dev / Vitest 5) và Python `>= 3.12` (nạp dữ liệu & Metabase) |

### Danh sách Cổng mạng (Ports) cần trống

Trước khi khởi chạy, hãy bảo đảm các cổng sau chưa bị tiến trình khác chiếm dụng trên máy host:

- **Lớp 1 Core:** `5432` (PostgreSQL), `8080` (Keycloak), `9080` (Apache APISIX), `9000` & `9001` (MinIO API/Console), `5678` (n8n)
- **Lớp 3 Backend & FinOps:** `8000` (FastAPI Core), `8001` (`plugin-iam-lifecycle`), `8002` (`plugin-infra-provisioner`), `8003` (`plugin-finops-ai`), `6333` (Qdrant), `11434` (Ollama)
- **Lớp 2 Frontend & BI:** `5173` (Vite dev server), `3002` (Metabase BI container)

---

## 2. Clone 3 Kho Lưu trữ & Dựng Stack 1 Chạm

Toàn bộ kịch bản điều phối `scripts/start-all.*` trong `itasset-dxos-core` mặc định tìm `itasset-dxos-backend` và `itasset-dxos-frontend` ở **cùng một thư mục cha**. Hãy giữ đúng bố cục thư mục này khi clone:

=== "Windows (PowerShell)"

    ```powershell
    # 1. Tạo thư mục gốc và clone cả 3 kho ở nhánh dev
    mkdir itasset-dxos-workspace
    cd itasset-dxos-workspace

    git clone -b dev https://github.com/Olympic-OpenSource/itasset-dxos-core.git
    git clone -b dev https://github.com/Olympic-OpenSource/itasset-dxos-backend.git
    git clone -b dev https://github.com/Olympic-OpenSource/itasset-dxos-frontend.git

    # 2. Khởi chạy Lớp 1 + Lớp 3 bằng kịch bản 1 chạm
    cd itasset-dxos-core
    .\scripts\start-all.ps1

    # (Tùy chọn) Khởi chạy kèm FinOps AI (Ollama + Qdrant + plugin-finops-ai)
    .\scripts\start-all.ps1 -WithFinOps
    ```

=== "Linux / macOS (Bash)"

    ```bash
    # 1. Tạo thư mục gốc và clone cả 3 kho ở nhánh dev
    mkdir -p itasset-dxos-workspace && cd itasset-dxos-workspace

    git clone -b dev https://github.com/Olympic-OpenSource/itasset-dxos-core.git
    git clone -b dev https://github.com/Olympic-OpenSource/itasset-dxos-backend.git
    git clone -b dev https://github.com/Olympic-OpenSource/itasset-dxos-frontend.git

    # 2. Khởi chạy Lớp 1 + Lớp 3 bằng kịch bản 1 chạm
    cd itasset-dxos-core
    bash scripts/start-all.sh

    # (Tùy chọn) Khởi chạy kèm FinOps AI (Ollama + Qdrant + plugin-finops-ai)
    bash scripts/start-all.sh --with-finops
    ```

!!! info "Tự động tạo `.env` từ `.env.example`"
    Các script `start-all.ps1` và `start-all.sh` tự động kiểm tra nếu chưa có `.env` sẽ sao chép từ `.env.example` ở từng repo trước khi gọi `docker compose up -d`. Toàn bộ các container gắn chung mạng bridge `dxos-net`.

---

## 3. Nạp Dữ liệu Mẫu, Chính sách RAG & Chạy Giao diện Web

Sau khi các container Docker Core và Backend đạt trạng thái `healthy`, thực hiện tiếp 3 bước dưới đây để có dữ liệu đầy đủ (5 phòng ban, 50 nhân sự, 120 tài sản Cloud/SaaS và kho tri thức RAG):

=== "Windows (PowerShell)"

    ```powershell
    # 1. Nạp dữ liệu mẫu vào PostgreSQL & đồng bộ tài khoản vào Keycloak
    cd ..\itasset-dxos-backend
    pip install -r scripts\requirements.txt
    python scripts\seed_data.py

    # 2. (Khi bật -WithFinOps) Tải model Ollama & nạp quy chế RAG vào MinIO/Qdrant
    docker exec itasset-ollama ollama pull qwen2.5:1.5b
    python scripts\ingest_policies.py

    # 3. Khởi động Frontend Vite (:5173) và Metabase BI (:3002)
    cd ..\itasset-dxos-frontend
    docker compose -f bi\metabase\docker-compose.metabase.yml up -d
    cd frontend
    copy .env.example .env
    npm ci
    npm run dev
    ```

=== "Linux / macOS (Bash)"

    ```bash
    # 1. Nạp dữ liệu mẫu vào PostgreSQL & đồng bộ tài khoản vào Keycloak
    cd ../itasset-dxos-backend
    pip install -r scripts/requirements.txt
    python scripts/seed_data.py

    # 2. (Khi bật --with-finops) Tải model Ollama & nạp quy chế RAG vào MinIO/Qdrant
    docker exec itasset-ollama ollama pull qwen2.5:1.5b
    python scripts/ingest_policies.py

    # 3. Khởi động Frontend Vite (:5173) và Metabase BI (:3002)
    cd ../itasset-dxos-frontend
    docker compose -f bi/metabase/docker-compose.metabase.yml up -d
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

    # Kiểm tra nhanh các điểm đầu cuối HTTP 200
    Invoke-RestMethod http://localhost:9080/health
    Invoke-RestMethod http://localhost:8000/health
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
    ```

---

## 5. Dừng Stack & Xử lý Sự cố Thường gặp (Troubleshooting)

Để dừng sạch toàn bộ dịch vụ ở cả 3 lớp, dùng cờ dừng đi kèm script điều phối:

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

| Triệu chứng gặp phải | Nguyên nhân gốc rễ | Cách khắc phục triệt để |
| :--- | :--- | :--- |
| **`Bind for 0.0.0.0:5432 failed: port is already allocated`** (hoặc cổng `8080`, `9080`, `9000`) | Máy host đã có PostgreSQL/dịch vụ cục bộ chạy trùng cổng | Mở `itasset-dxos-core/.env` và đổi biến `POSTGRES_PORT` (hoặc `KEYCLOAK_PORT`, `APISIX_PORT`), hoặc tắt service PostgreSQL trên Windows/Linux trước khi `docker compose up -d`. |
| **Keycloak báo lỗi kết nối DB / PostgreSQL bỏ qua `01_schema.sql`** | Named Volume `itasset_dxos_pg_data` đã tồn tại từ lần chạy với mật khẩu `.env` khác | Reset sạch volume khởi tạo lại InitDB: `cd itasset-dxos-core && docker compose down -v && docker compose up -d`. |
| **Lỗi kéo image `minio/minio` bị từ chối trên Docker Hub** | Kho công khai chính thức `minio/minio` đã ngừng phân phối | Đảm bảo đang ở nhánh `dev` mới nhất của `itasset-dxos-core` — dự án đã chuẩn hóa sang image cộng đồng `pgsty/minio:RELEASE.2026-08-04T00-00-00Z` và `pgsty/mc:RELEASE.2026-11-12T00-00-00Z`. |
| **`plugin-finops-ai` quét chậm / timeout khi chưa tải model Ollama** | Lần đầu bật `--with-finops` chưa kéo trọng số `qwen2.5:1.5b` hoặc thiếu RAM (`< 8 GB`) | Chạy `docker exec itasset-ollama ollama pull qwen2.5:1.5b` trước khi bấm **Scan Now**; nâng RAM cấp cho Docker Desktop lên tối thiểu `8 GB`. |
| **Metabase báo `UnknownHostException` khi thêm Database** | Điền `localhost` thay vì tên service Docker, hoặc copy dư khoảng trắng ở ô Host | Trong form Metabase UI, điền đúng Host là `postgres` (không dấu cách), Port `5432`, DB `itasset_dxos`, Username `readonly_user`. |
| **Keycloak báo `Invalid redirect_uri` hoặc APISIX lỗi CORS** | Chạy Vite dev server ở cổng khác `5173` / `3000` | Luôn chạy Frontend trên cổng mặc định `5173` (`strictPort: true` trong `frontend/vite.config.ts`) khớp với `redirectUris` trong `realm-export.json` và CORS trong `apisix.yaml`. |
