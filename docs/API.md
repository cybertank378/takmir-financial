# API Contract Specification — Next.js BFF & Backend Mapping (API.md)

Kontrak resmi endpoint Next.js BFF (`src/app/api/*`) yang dikonsumsi oleh client (`src/shared/lib/api/*`) serta pemetaannya ke Golang Microservices API Gateway (`takmir-fund`).

---

## 1. Base URL, Routing, & Header Standar

### Target Golang API Gateway (`BACKEND_API_URL`)
- **Lokal (Host -> Docker):** `http://127.0.0.1:2000`
- **Internal Docker (`saas-db-network` / `saas-network`):** `http://api-gateway:2000`
- **Produksi (via Traefik `saas-network`):**
  - `https://api.ltmnukotatangerang.com/api/v1/*`
  - `https://<slug>.ltmnukotatangerang.com/api/v1/*` *(subdomain `takmirdigital.ltmnukotatangerang.com` dikecualikan untuk aplikasi utama)*
- **Health Check & Monitoring:** `GET /healthz`, `GET /readyz`, dan `GET /api/v1/system/health` (agregasi kesehatan seluruh microservices untuk `SUPER_ADMIN`).

### Cookie & Headers Wajib (BFF -> Golang API Gateway)
- **Session Cookie:** `takmir_session` (`HttpOnly`, `SameSite=Lax`, `Secure` di produksi) + cookie konteks BFF `takmir_ctx` (`HttpOnly`).
- **`Authorization: Bearer <jwt_access_token>`** (kecuali endpoint `/api/auth/*`, `/api/v1/auth/*`, dan `/api/v1/public/*`).
- **`X-Tenant-Slug` / `X-Tenant-ID`:** Diteruskan dari `src/proxy.ts` berdasarkan subdomain `<slug>.ltmnukotatangerang.com` atau Custom Domain (`X-Tenant-Domain`), dengan fallback `NEXT_PUBLIC_DEV_TENANT_SLUG` saat lokal.
- **`Idempotency-Key: <uuid_v4>`:** WAJIB pada setiap `POST` mutasi keuangan (`journals`, `donations`, `pledges`, `reconciliation`, `periods/close`).
- **CORS Allowed Origins:** `http://localhost:3000`, `http://localhost:3006`, `https://takmirdigital.ltmnukotatangerang.com`.

---

## 2. Standar Response Envelope (`BaseApiResponseDTO` / `ApiResponse<T>`)

### Sukses
```json
{
  "success": true,
  "message": "Data berhasil diproses",
  "data": {},
  "meta": {
    "requestId": "req_01JABC...",
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 120,
      "totalPages": 6
    }
  }
}
```

### Error (`HttpResultHandler.ts`)
```json
{
  "success": false,
  "message": "Saldo dana terikat tidak mencukupi.",
  "error": {
    "code": "ERR_INSUFFICIENT_RESTRICTED_FUND",
    "details": []
  },
  "meta": {
    "requestId": "req_01JABC..."
  }
}
```

---

## 3. Daftar Route Handlers Next.js BFF (`src/app/api/`)

### A. Auth, Session Context, & Demo Access (`/api/auth/*`) -> Golang `api-gateway` (`:2000`)
| Method | BFF Endpoint (`takmir-financial`) | Target Golang API Gateway (`takmir-fund`) | Payload Request | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | `POST /api/auth/login` + `GET /api/v1/tenants/session` | `{ identifier, password }` | Set `takmir_session` + `takmir_ctx` (`effectiveRole`, `onboardingRequired`, `tenantSlug`) |
| `GET` | `/api/auth/me` | `GET /api/v1/tenants/session` | Cookie `takmir_session` | Validasi & segarkan profil user, `effectiveRole`, `tenantStatus`, & `planCode` |
| `GET` | `/api/auth/tenant-context` | `GET /api/v1/public/{slug}/identity` | Query `?slug=<slug>` atau `X-Tenant-Slug` | Konteks identitas publik masjid pada halaman Login subdomain |
| `POST` | `/api/auth/register` | `POST /api/v1/tenants/activate` | `{ slug, timezone, approval_threshold, public_transparency_enabled }` | Aktivasi modul keuangan ISAK 35 untuk masjid terverifikasi (`OWNER`) |
| `POST` | `/api/auth/refresh-token` | `POST /api/auth/refresh` | Cookie `takmir_session` | Rotasi Refresh Token via `apiRefresh.ts` |
| `POST` | `/api/auth/logout` | `POST /api/auth/logout` | Cookie `takmir_session` | Revoke sesi, hapus cookie `takmir_session` & `takmir_ctx`, trigger `CLEAR_ALL_CACHES` PWA |
| `POST` | `/api/auth/verify-email` | `POST /api/auth/verify-email` | `{ email, otp }` (6 digit) | Verifikasi OTP email pengurus |
| `POST` | `/api/auth/forgot-password` | `POST /api/auth/forgot-password` | `{ email }` | Kirim OTP 6 digit reset password |
| `POST` | `/api/auth/reset-password` | `POST /api/auth/reset-password` | `{ email, otp, newPassword, confirmPassword }` | Reset password dengan OTP 6 digit |
| `POST` | `/api/auth/change-password` | `POST /api/auth/change-password` | `{ currentPassword, newPassword, confirmPassword }` | Ganti password akun aktif |
| `GET` | `/api/auth/demo-personas` | `GET /api/v1/auth/demo-personas` | - | Daftar 6 persona demo (hanya aktif saat `DEMO_MODE_ENABLED=true`) |
| `POST` | `/api/auth/demo-login` | `POST /api/v1/auth/demo-login` | `{ persona }` | Login instan sesi demo bertanda tangan HMAC (`demo_v1.*`) |

### B. Platform Management, Monitoring, & Adoption (`/api/mosques/*`, `/api/monitoring/*`)
| Method | BFF Endpoint | Target Golang API Gateway | Role Diizinkan | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/mosques` | `GET /api/v1/tenants` | `SUPER_ADMIN`, `ADMIN_LTMNU` | Paginasi & filter seluruh tenant masjid/musholla |
| `GET` | `/api/mosques/[id]` | `GET /api/v1/tenants/{id}` | `SUPER_ADMIN`, `ADMIN_LTMNU`, `OWNER` (sendiri) | Detail konfigurasi & metadata masjid |
| `PATCH` | `/api/mosques/[id]/status` | `PATCH /api/v1/tenants/{id}/status` | `SUPER_ADMIN`, `ADMIN_LTMNU` | Verifikasi/aktivasi (`ACTIVE`) atau penangguhan (`SUSPENDED`) |
| `POST` | `/api/mosques/sync` | `POST /api/v1/tenants/sync` | `SUPER_ADMIN` | Sinkronisasi direktori master masjid/musholla dari `takmir-digital` |
| `GET` | `/api/mosques/adoption` | `GET /api/v1/tenants/adoption-stats` | `SUPER_ADMIN`, `ADMIN_LTMNU` | Agregasi adopsi digitalisasi keuangan per kecamatan/wilayah (`/dashboard/adoption`) |
| `PUT` / `DELETE` | `/api/mosques/custom-domain` | `PUT` / `DELETE /api/v1/tenants/me/custom-domain` | `OWNER`, `SUPER_ADMIN` | Konfigurasi / hapus Custom Domain (paket `PRO`/`ENTERPRISE`) |
| `POST` | `/api/mosques/custom-domain/verify` | `POST /api/v1/tenants/me/custom-domain/verify` | `OWNER`, `SUPER_ADMIN` | Verifikasi DNS CNAME & TXT Custom Domain |
| `POST` | `/api/mosques/subscription-upgrade` | `POST /api/v1/tenants/me/subscription-upgrade` | `OWNER` | Pengajuan *self-service upgrade* paket `FREE` -> `PRO`/`ENTERPRISE` |
| `GET` | `/api/monitoring/health` | `GET /api/v1/system/health` | `SUPER_ADMIN` | Kesehatan & latensi real-time seluruh microservices, NATS, Redis, & PostgreSQL RLS |

### C. Core Keuangan ISAK 35 & Rekonsiliasi (`/api/funds/*`, `/api/accounts/*`, `/api/journals/*`, `/api/periods/*`, `/api/reconciliation/*`)
*Seluruh endpoint di bawah ini wajib melewati `assertTenantAutonomousAccess` (`403 Forbidden` untuk `SUPER_ADMIN` & `ADMIN_LTMNU`).*

| Method | BFF Endpoint | Target Golang API Gateway | Role Diizinkan | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/funds` | `GET /api/v1/ledger/funds` | `OWNER`, `TREASURER`, `AUDITOR`, `STAFF` | Daftar Pos Dana ISAK 35 (`UNRESTRICTED` & `RESTRICTED`) |
| `GET` | `/api/funds/summary` | `GET /api/v1/ledger/funds/summary` | `OWNER`, `TREASURER`, `AUDITOR`, `STAFF` | Ringkasan saldo agregat per kategori dana ISAK 35 |
| `POST` | `/api/funds` | `POST /api/v1/ledger/funds` | `OWNER`, `TREASURER` | Tambah pos dana baru (mis. Dana Qurban, Dana Renovasi) |
| `PATCH` | `/api/funds/[id]` | `PATCH /api/v1/ledger/funds/{id}` | `OWNER`, `TREASURER` | Ubah nama/deskripsi atau nonaktifkan pos dana non-sistem (`is_active: false`) |
| `GET` | `/api/accounts` | `GET /api/v1/ledger/accounts` | `OWNER`, `TREASURER`, `AUDITOR`, `STAFF` | Daftar Bagan Akun (COA ISAK 35) |
| `POST` | `/api/accounts` | `POST /api/v1/ledger/accounts` | `OWNER`, `TREASURER` | Tambah akun COA kustom |
| `PATCH` | `/api/accounts/[id]` | `PATCH /api/v1/ledger/accounts/{id}` | `OWNER`, `TREASURER` | Nonaktifkan/aktifkan akun COA non-sistem (tanpa *hard delete*) |
| `GET` | `/api/journals` | `GET /api/v1/ledger/journals` | `OWNER`, `TREASURER`, `AUDITOR`, `STAFF` | Paginasi buku besar & filter status (`DRAFT`, `PENDING_APPROVAL`, `POSTED`, `REJECTED`, `REVERSED`) |
| `POST` | `/api/journals` | `POST /api/v1/ledger/transactions/{income\|expense\|transfer}` | `OWNER`, `TREASURER`, `STAFF` (`DRAFT` only) | Catat transaksi (`STAFF` hanya diizinkan menyimpan status `DRAFT`; `Idempotency-Key` wajib) |
| `POST` | `/api/journals/[id]/submit` | `POST /api/v1/ledger/journals/{id}/submit` | `OWNER`, `TREASURER` | Ajukan/posting jurnal `DRAFT` menjadi `POSTED` atau `PENDING_APPROVAL` |
| `POST` | `/api/journals/[id]/approve` | `POST /api/v1/ledger/journals/{id}/approve` | `OWNER` | Setujui pengeluaran `PENDING_APPROVAL` menjadi `POSTED` |
| `POST` | `/api/journals/[id]/reject` | `POST /api/v1/ledger/journals/{id}/reject` | `OWNER` | **Tolak pengeluaran `PENDING_APPROVAL`** menjadi `REJECTED` beserta `rejection_reason` wajib |
| `POST` | `/api/journals/[id]/reverse` | `POST /api/v1/ledger/journals/{id}/reverse` | `OWNER`, `TREASURER` | Buat Jurnal Pembalik (*Reversal*) untuk jurnal `POSTED` |
| `GET` | `/api/periods` | `GET /api/v1/ledger/periods` | `OWNER`, `TREASURER`, `AUDITOR` | **Riwayat periode buku bulanan** yang sudah ditutup (`CLOSED`) beserta penutup & timestamp |
| `POST` | `/api/periods/close` | `POST /api/v1/ledger/periods/close` | `OWNER` | Tutup buku periode bulanan (`Idempotency-Key` wajib) |
| `GET` / `POST` | `/api/reconciliation` | `GET` / `POST /api/v1/ledger/reconciliation` | `OWNER`, `TREASURER` | Daftar & unggah CSV mutasi rekening bank (UTF-8 BOM) |
| `POST` | `/api/reconciliation/[id]/match` | `POST /api/v1/ledger/reconciliation/{id}/match` | `OWNER`, `TREASURER` | Pencocokan manual baris mutasi bank ke jurnal `POSTED` |
| `POST` | `/api/reconciliation/auto-match` | `POST /api/v1/ledger/reconciliation/auto-match` | `OWNER`, `TREASURER` | Pencocokan otomatis mutasi bank terhadap jurnal `POSTED` |

### D. Donasi, Kwitansi Digital, Ikrar Rutin, & Pelaporan (`/api/donations/*`, `/api/pledges/*`, `/api/reports/*`)
- `GET` / `POST /api/campaigns` -> `/api/v1/donations/campaigns` (`OWNER`, `TREASURER`; `AUDITOR` read-only).
- `GET /api/donations` -> `GET /api/v1/donations` (`OWNER`, `TREASURER`, `AUDITOR`).
- `GET /api/donations/[id]/receipt` -> `GET /api/v1/donations/{id}/receipt` (Kwitansi Digital resmi donatur).
- `GET` / `POST /api/pledges` -> `GET` / `POST /api/v1/donations/pledges` (Ikrar / komitmen donasi rutin mingguan/bulanan/tahunan).
- `GET /api/reports/friday`, `/api/reports/isak35/position`, `/api/reports/isak35/activity`, `/api/reports/export` -> Golang `reporting-service` (`OWNER`, `TREASURER`, `AUDITOR`, `STAFF` ringkas).

### E. File Streaming Privat (`/api/files/[documentId]`) & Portal Publik (`/api/public/*`)
- `GET /api/files/[documentId]` — Memverifikasi sesi `takmir_session`, `tenantId`, dan `assertTenantAutonomousAccess` sebelum streaming bukti kwitansi (`Cache-Control: private, no-store`).
- `GET /api/public/dashboard`, `GET /api/public/directory`, `GET /api/public/export` — Endpoint publik tersanitasi (`PublicFieldSanitizer`) & Mode Layar TV 16:9 (`/public/[slug]/tv` -> `GET /api/v1/public/{slug}/tv-summary`).

---

## 4. Pola Dependency Injection (`_factory.ts`)
Setiap folder di `src/app/api/<module>/` WAJIB memiliki `_factory.ts` yang merakit:
`Repository -> AuthorizationPolicy -> Service/UseCases -> Controller`
sehingga `route.ts` hanya berisi ~10–15 baris pemanggilan `runWithRequestContext` dan `controller.<method>(req)`.
