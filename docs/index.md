---
title: Tổng quan
hide:
  - navigation
  - toc
---

<section class="dxos-hero">
  <div class="dxos-hero__grid">
    <div class="dxos-hero__inner">
      <span class="dxos-hero__badge">OLP PMNM 2026 &middot; v1.2.0 &middot; APACHE LICENSE 2.0</span>
      <h1>ITAsset &amp; FinOps DX-OS</h1>
      <p class="dxos-hero__desc">Nền tảng quản trị tài sản CNTT, bảo mật đa tầng (<strong>Keycloak IAM, Apache APISIX WAF, RS256 JWKS, Docker Socket Proxy, PostgreSQL RLS, sổ cái SHA-256</strong>), đáp ứng trọn vẹn <strong>4 nguyên lý kỹ thuật DX-OS</strong> (Lakehouse, NGSI-LD, OpenLineage, Zero-Trust/GitOps) và <strong>FinOps AI 100% cục bộ</strong>.</p>
      <div class="dxos-hero__actions">
        <a class="dxos-btn-primary" href="https://itasset.hou.edu.vn/" target="_blank" rel="noopener">Mở Demo Trực Tuyến</a>
        <a class="dxos-btn-secondary" href="operations/testing-cicd/">Kịch bản Giám khảo (TC-01..TC-08) &rarr;</a>
      </div>
    </div>

    <aside class="dxos-hero-card" aria-label="Thông số kỹ thuật nổi bật">
      <div class="dxos-hero-card__header">
        <span class="dxos-hero-card__dot"></span>
        <span class="dxos-hero-card__label">Kiến trúc Tham chiếu DX-OS</span>
      </div>
      <div class="dxos-hero-card__stats">
        <div class="dxos-stat">
          <span class="dxos-stat__value">4 Repos</span>
          <span class="dxos-stat__label">Tách lớp Core, Web, Backend &amp; Docs</span>
        </div>
        <div class="dxos-stat">
          <span class="dxos-stat__value">Offline RAG</span>
          <span class="dxos-stat__label">FinOps AI chạy nội bộ bằng Ollama &amp; Qdrant</span>
        </div>
        <div class="dxos-stat">
          <span class="dxos-stat__value">Zero-Trust RLS</span>
          <span class="dxos-stat__label">PKCE S256, APISIX &amp; SHA-256 Ledger</span>
        </div>
        <div class="dxos-stat">
          <span class="dxos-stat__value">Apache-2.0</span>
          <span class="dxos-stat__label">Giấy phép mở chuẩn SPDX &amp; CI/CD</span>
        </div>
      </div>
    </aside>
  </div>
</section>

<h2 class="dxos-section-title">4 Trụ cột Năng lực Cốt lõi</h2>
<p class="dxos-section-sub">Giải quyết đồng bộ tình trạng tài sản lãng phí (Zombie VM / Shadow IT), rò rỉ quyền truy cập khi nhân sự nghỉ việc và rủi ro gửi dữ liệu nội bộ ra AI đám mây.</p>

<div class="dxos-bento">
  <div class="dxos-bento__row--top">
    <div class="dxos-card">
      <div>
        <div class="dxos-card__head">
          <span class="dxos-card__icon" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><rect x="9" y="11" width="6" height="5" rx="1"/><path d="M10 11V9a2 2 0 1 1 4 0v2"/></svg>
          </span>
          <span class="dxos-card__pill">ZERO-TRUST &amp; RLS</span>
        </div>
        <h3 class="dxos-card__title">Bảo mật Đa tầng &amp; Sổ cái SHA-256</h3>
        <p class="dxos-card__desc">Từ chối tự đăng ký công khai (No Self-Registration), xác thực PKCE S256, chặn API nội bộ tại APISIX, cách ly dữ liệu theo dòng fail-closed trên PostgreSQL và khóa bất biến lịch sử kiểm toán.</p>
      </div>
      <div>
        <div class="dxos-chips">
          <span class="dxos-chip">Keycloak 25</span>
          <span class="dxos-chip">APISIX 3.9</span>
          <span class="dxos-chip">PostgreSQL RLS</span>
          <span class="dxos-chip">SHA-256 Ledger</span>
        </div>
        <a class="dxos-card__link" href="architecture/security-rls-audit/">Xem chi tiết bảo mật &rarr;</a>
      </div>
    </div>

    <div class="dxos-card">
      <div>
        <div class="dxos-card__head">
          <span class="dxos-card__icon" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>
          </span>
          <span class="dxos-card__pill">DOCKER SANDBOX</span>
        </div>
        <h3 class="dxos-card__title">Cấp phát &amp; Thu hồi Hạ tầng Thật</h3>
        <p class="dxos-card__desc"><code>plugin-infra-provisioner</code> kết nối qua <strong>Docker Socket Proxy</strong> (cách ly control-plane, <code>EXEC=0</code>) tạo container sandbox non-root bị cô lập trên <code>dxos-sandbox-net</code> và thu hồi đối soát theo Saga.</p>
      </div>
      <div>
        <div class="dxos-chips">
          <span class="dxos-chip">FastAPI</span>
          <span class="dxos-chip">Docker SDK</span>
          <span class="dxos-chip">Poka-yoke</span>
        </div>
        <a class="dxos-card__link" href="modules/backend-api/">Xem Backend &amp; Plugins &rarr;</a>
      </div>
    </div>
  </div>

  <div class="dxos-bento__row--bottom">
    <div class="dxos-card">
      <div>
        <div class="dxos-card__head">
          <span class="dxos-card__icon" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/></svg>
          </span>
          <span class="dxos-card__pill">OFFLINE RAG AI</span>
        </div>
        <h3 class="dxos-card__title">FinOps AI 100% Cục bộ</h3>
        <p class="dxos-card__desc">Tính toán trực tiếp theo công thức SQL/Python (không để AI tự đoán số), đối chiếu quy chế từ Qdrant và diễn giải bằng Ollama ngay trong mạng nội bộ.</p>
      </div>
      <div>
        <div class="dxos-chips">
          <span class="dxos-chip">Ollama qwen2.5:1.5b</span>
          <span class="dxos-chip">Qdrant</span>
          <span class="dxos-chip">FastEmbed</span>
        </div>
        <a class="dxos-card__link" href="modules/finops-ai/">Xem FinOps AI &rarr;</a>
      </div>
    </div>

    <div class="dxos-card">
      <div>
        <div class="dxos-card__head">
          <span class="dxos-card__icon" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 12-8.6 3.91a2 2 0 0 1-1.65 0L2 12"/><path d="m22 17-8.6 3.91a2 2 0 0 1-1.65 0L2 17"/></svg>
          </span>
          <span class="dxos-card__pill">H-P-D-I ARCHITECTURE</span>
        </div>
        <h3 class="dxos-card__title">Kiến trúc 3 Tầng &amp; Cổng Web H-P-D-I</h3>
        <p class="dxos-card__desc">Tách biệt Lớp Core, Backend và Frontend React 19 theo 4 vai trò (Staff, Lead, IT_Admin, FinOps), kết hợp Metabase BI chỉ đọc qua <code>readonly_user</code>.</p>
      </div>
      <div>
        <div class="dxos-chips">
          <span class="dxos-chip">React 19</span>
          <span class="dxos-chip">TypeScript</span>
          <span class="dxos-chip">Metabase BI</span>
          <span class="dxos-chip">n8n</span>
        </div>
        <a class="dxos-card__link" href="architecture/overview/">Xem kiến trúc tổng thể &rarr;</a>
      </div>
    </div>
  </div>
</div>

<h2 class="dxos-section-title">Hệ sinh thái 4 Kho Lưu trữ (Olympic-OpenSource)</h2>
<p class="dxos-section-sub">Kiến trúc phân lớp rõ ràng, mỗi kho lưu trữ sở hữu quy trình CI/CD và chuẩn kiểm định SPDX Apache-2.0 độc lập.</p>

<div class="dxos-repos">
  <a class="dxos-repo-card" href="https://github.com/Olympic-OpenSource/itasset-dxos-core" target="_blank" rel="noopener">
    <div>
      <span class="dxos-repo-card__kicker">LỚP 1 &middot; CORE</span>
      <h3 class="dxos-repo-card__name">itasset-dxos-core</h3>
      <p class="dxos-repo-card__desc">PostgreSQL 16 (RLS + SHA-256), Keycloak 25, Apache APISIX 3.9, MinIO, n8n và script dựng 1 chạm.</p>
    </div>
    <span class="dxos-repo-card__cta">Mở trên GitHub &rarr;</span>
  </a>

  <a class="dxos-repo-card" href="https://github.com/Olympic-OpenSource/itasset-dxos-frontend" target="_blank" rel="noopener">
    <div>
      <span class="dxos-repo-card__kicker">LỚP 2 &middot; WEB &amp; BI</span>
      <h3 class="dxos-repo-card__name">itasset-dxos-frontend</h3>
      <p class="dxos-repo-card__desc">Cổng Web React 19 + TypeScript (PKCE S256) theo luồng H-P-D-I và bộ nạp Dashboard Metabase BI.</p>
    </div>
    <span class="dxos-repo-card__cta">Mở trên GitHub &rarr;</span>
  </a>

  <a class="dxos-repo-card" href="https://github.com/Olympic-OpenSource/itasset-dxos-backend" target="_blank" rel="noopener">
    <div>
      <span class="dxos-repo-card__kicker">LỚP 3 &middot; BACKEND &amp; AI</span>
      <h3 class="dxos-repo-card__name">itasset-dxos-backend</h3>
      <p class="dxos-repo-card__desc">FastAPI Core API, Chatbot RBAC, 3 plugin IAM/Docker/FinOps AI, Qdrant + Ollama và dữ liệu mở.</p>
    </div>
    <span class="dxos-repo-card__cta">Mở trên GitHub &rarr;</span>
  </a>

  <a class="dxos-repo-card" href="https://github.com/Olympic-OpenSource/itasset-document" target="_blank" rel="noopener">
    <div>
      <span class="dxos-repo-card__kicker">DOCS &middot; MKDOCS</span>
      <h3 class="dxos-repo-card__name">itasset-document</h3>
      <p class="dxos-repo-card__desc">Kho tài liệu kỹ thuật Material for MkDocs &amp; kịch bản kiểm chứng dành cho Ban Giám khảo.</p>
    </div>
    <span class="dxos-repo-card__cta">Mở trên GitHub &rarr;</span>
  </a>
</div>

<h2 class="dxos-section-title">Sơ đồ Kiến trúc &amp; Luồng Vận hành 3 Tầng</h2>
<p class="dxos-section-sub">Toàn bộ thành phần giao tiếp trên mạng bridge <code>dxos-net</code> với xác thực JWT JWKS và cô lập RLS ở mọi truy vấn nghiệp vụ.</p>

```mermaid
flowchart TB
    subgraph L2["Lớp 2 — Cổng giao diện H-P-D-I & BI (itasset-dxos-frontend)"]
        FE["React 19 Web Portal (:5173 dev / :3000 Docker)"]
        MB["Metabase BI (:3002)"]
    end

    subgraph L1["Lớp 1 — Hạ tầng lõi Open-Core (itasset-dxos-core)"]
        KC["Keycloak 25 (:8080)"]
        AP["Apache APISIX Gateway (:9080)"]
        PG[("PostgreSQL 16 (:5432)")]
        MN["MinIO (:9000) & n8n (:5678)"]
    end

    subgraph L3["Lớp 3 — Domain API & Plugins (itasset-dxos-backend)"]
        BE["FastAPI Backend (:8000)"]
        PL["IAM (:8001) & Infra Provisioner (:8002)"]
        FIN["FinOps AI (:8003) -> Qdrant (:6333) + Ollama (:11434)"]
    end

    FE -->|"OIDC PKCE S256"| KC
    FE -->|"Bearer JWT"| AP
    AP -->|"JWKS Verify"| KC
    AP -->|"/api/v1/*"| BE
    BE -->|"app_user + RLS & SHA-256"| PG
    BE -->|"S3 & Webhook"| MN
    MN -->|"Event Router"| PL
    BE -.->|"Profile plugin-finops"| FIN
    MB -->|"readonly_user SELECT"| PG
```

<div class="dxos-steps">
  <div class="dxos-step-card">
    <span class="dxos-step-card__badge">01 &middot; [H]</span>
    <h3 class="dxos-step-card__title">Self-Service</h3>
    <p class="dxos-step-card__desc"><code>staff01</code> đăng nhập SSO, xem tài sản đang giữ và gửi đơn xin Sandbox tuân thủ Poka-yoke (&le;4 vCPU, &le;4096 MB, &le;14 ngày).</p>
  </div>

  <div class="dxos-step-card">
    <span class="dxos-step-card__badge">02 &middot; [P]</span>
    <h3 class="dxos-step-card__title">Process &amp; Kill-Switch</h3>
    <p class="dxos-step-card__desc"><code>lead01</code> duyệt đơn tạo container <code>dxos-sb-*</code> thật; <code>admin01</code> Offboard khóa phiên Keycloak tức thì và ghi SHA-256.</p>
  </div>

  <div class="dxos-step-card">
    <span class="dxos-step-card__badge">03 &middot; [D]</span>
    <h3 class="dxos-step-card__title">Analytics BI</h3>
    <p class="dxos-step-card__desc"><code>finops01</code> theo dõi chi phí đa tiền tệ theo phòng ban, tài sản Shadow IT và 4 biểu đồ Metabase qua <code>readonly_user</code>.</p>
  </div>

  <div class="dxos-step-card">
    <span class="dxos-step-card__badge">04 &middot; [I]</span>
    <h3 class="dxos-step-card__title">FinOps AI Offline</h3>
    <p class="dxos-step-card__desc">Quét RAG ngoại tuyến phát hiện Zombie VM / SaaS bỏ không, hỏi đáp Chatbot RBAC và thu hồi 1 chạm có kiểm toán.</p>
  </div>
</div>

<h2 class="dxos-section-title">Đội ngũ Phát triển (Olympic-OpenSource)</h2>
<p class="dxos-section-sub">Các thành viên trực tiếp xây dựng và duy trì 4 kho mã nguồn của hệ sinh thái ITAsset &amp; FinOps DX-OS.</p>

<div class="dxos-team">
  <div class="dxos-member">
    <img class="dxos-member__avatar" src="https://github.com/Matthew-dz.png?size=120" alt="Bùi Minh Thuận" />
    <div>
      <h3 class="dxos-member__name">Bùi Minh Thuận</h3>
      <p class="dxos-member__role">Kiến trúc Lõi, Backend FastAPI, Plugins &amp; CI/CD</p>
      <a class="dxos-member__handle" href="https://github.com/Matthew-dz" target="_blank" rel="noopener">@Matthew-dz</a>
    </div>
  </div>

  <div class="dxos-member">
    <img class="dxos-member__avatar" src="https://github.com/khoacuoiia.png?size=120" alt="Nguyễn Hải Khoa" />
    <div>
      <h3 class="dxos-member__name">Nguyễn Hải Khoa</h3>
      <p class="dxos-member__role">Frontend React H-P-D-I, FinOps AI UI &amp; Metabase BI</p>
      <a class="dxos-member__handle" href="https://github.com/khoacuoiia" target="_blank" rel="noopener">@khoacuoiia</a>
    </div>
  </div>

  <div class="dxos-member">
    <img class="dxos-member__avatar" src="https://github.com/Palaleatac.png?size=120" alt="Vũ Quốc Trung" />
    <div>
      <h3 class="dxos-member__name">Vũ Quốc Trung</h3>
      <p class="dxos-member__role">Backend, Dữ liệu Mở, Chatbot RBAC, Kho RAG &amp; QA</p>
      <a class="dxos-member__handle" href="https://github.com/Palaleatac" target="_blank" rel="noopener">@Palaleatac</a>
    </div>
  </div>
</div>
