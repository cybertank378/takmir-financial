# API Contract Specification — Next.js BFF & Backend Mapping (API.md)

Kontrak resmi endpoint Next.js BFF (`src/app/api/*`) yang dikonsumsi oleh client (`src/shared/lib/api/*`) serta pemetaannya ke Golang Microservices API Gateway (`masjid-financial`).

---

## 1. Base URL, Routing, & Header Standar

### Target Golang API Gateway (`BACKEND_API_URL`)
- **Lokal (Host -> Docker):** `http://127.0.0.1:2000`
- **Internal Docker (`saas-db-network` / `saas-network`):** `http://api-gateway:2000`
- **Produksi (via Traefik `saas-network`):**
  - `https://api.ltmnukotatangerang.com/api/v1/*`
  - `https://<slug>.ltmnukotatangerang.com/api/v1/*` *(subdomain `takmirdigital.ltmnukotatangerang.com` dikecualikan untuk aplikasi utama)*
- **Health Check:** `GET /healthz` dan `GET /readyz`

### Cookie & Headers Wajib (BFF -> Golang API Gateway)
- **Session Cookie:** `takmir_session` (`HttpOnly`, `SameSite=Lax`, `Secure` di produksi)
- **`Authorization: Bearer <jwt_access_token>`** (kecuali endpoint `/api/v1/auth/*` dan `/api/v1/public/*`)
- **`X-Tenant-Slug` / `X-Tenant-ID`:** Diteruskan dari `src/proxy.ts` berdasarkan subdomain `<slug>.ltmnukotatangerang.com` (atau fallback `NEXT_PUBLIC_DEV_TENANT_SLUG` saat lokal)
- **`Idempotency-Key: <uuid_v4>`:** WAJIB pada setiap `POST` mutasi keuangan (`journals`, `donations`)
- **CORS Allowed Origins:** `http://localhost:3000`, `http://localhost:3006`, `https://takmirdigital.ltmnukotatangerang.com`

---

## 2. Standar Response Envelope (`BaseApiResponseDTO` / `ApiResponse<T>`)

### Sukses
```json
{
  "success": true,
  "message": "Data berhasil diproses",
  "data": { ... },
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

### A. Auth (`/api/auth/*`) -> Golang `tenant-iam-service` (via API Gateway `:2000`)
| Method | BFF Endpoint | Target Golang API | Keterangan |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | `POST /api/v1/auth/login` | Set HttpOnly Cookie `takmir_session` (Access & Refresh Token) |
| `POST` | `/api/auth/register` | `POST /api/v1/auth/register-tenant` | Registrasi masjid baru + Ketua DKM |
| `POST` | `/api/auth/refresh-token` | `POST /api/v1/auth/refresh` | Rotasi Refresh Token via `apiRefresh.ts` |
| `POST` | `/api/auth/logout` | `POST /api/v1/auth/logout` | Hapus Cookie `takmir_session` & revoke token |
| `POST` | `/api/auth/verify-email` | `POST /api/v1/auth/verify-email` | Verifikasi email pengurus |
| `POST` | `/api/auth/forgot-password` | `POST /api/v1/auth/forgot-password` | Request link reset password |
| `POST` | `/api/auth/reset-password` | `POST /api/v1/auth/reset-password` | Konfirmasi password baru |

### B. Core Keuangan & Modul (`/api/<module>/*`) -> Golang `ledger-service` / `donation-service` / `reporting-service`
Setiap modul wajib mengikuti pola struktur route berikut:
- `GET /api/<module>` — Paginasi & filter (`QueryParams.ts` + `<Module>QueryBuilder.ts`)
- `POST /api/<module>` — Pembuatan entitas baru (WAJIB meneruskan `Idempotency-Key` ke Golang untuk transaksi)
- `GET /api/<module>/summary` — Agregasi saldo/ringkasan dashboard
- `GET /api/<module>/[id]` — Detail entitas
- `PATCH /api/<module>/[id]` — Update parsial (`PatchDTOHelper.ts`, dilarang untuk jurnal `POSTED`)
- `DELETE /api/<module>/[id]` — Soft delete (khusus entitas non-ledger)
- `POST /api/<module>/[id]/<action>` — Aksi domain khusus:
  - `/api/journals/[id]/approve` -> `POST /api/v1/ledger/journals/{id}/approve` (Role: `OWNER`)
  - `/api/journals/[id]/reverse` -> `POST /api/v1/ledger/journals/{id}/reverse` (Role: `OWNER`, `TREASURER`)
  - `/api/periods/close` -> `POST /api/v1/ledger/periods/close` (Role: `OWNER`)
  - `/api/<module>/[id]/restore` — Restore soft-deleted non-ledger entity

### C. File Streaming Privat (`/api/files/[documentId]`)
- Memverifikasi sesi `takmir_session`, `tenant_id`, dan izin RBAC via `scopeGuard.ts` sebelum melakukan streaming bukti kwitansi/dokumen dari storage (`LocalFileStorageService.ts` / S3).

### D. Portal Publik (`/api/public/*`)
- `GET /api/public/dashboard` — Data ringkas transparansi & Mode TV Masjid (`GET /api/v1/public/{slug}/tv-summary`).
- `GET /api/public/directory` — Direktori masjid/musholla publik.
- `GET /api/public/export` — Export CSV menggunakan `CsvExportAdapter.ts` (UTF-8 BOM).

---

## 4. Pola Dependency Injection (`_factory.ts`)
Setiap folder di `src/app/api/<module>/` WAJIB memiliki `_factory.ts` yang merakit:
`Repository -> AuthorizationPolicy -> Service/UseCases -> Controller`
sehingga `route.ts` hanya berisi ~10–15 baris pemanggilan `runWithRequestContext` dan `controller.<method>(req)`.