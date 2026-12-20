# TakmirAmanah — Frontend & BFF (Next.js Hexagonal DDD)

Aplikasi Web & Portal Transparansi Keuangan Masjid/Musholla Multi-Tenant yang dibangun dengan **Next.js App Router**, **Hexagonal Architecture + DDD**, **Atomic Design**, serta terintegrasi dengan **Backend Golang Microservices (`masjid-financial`)**.

---

## 1. Tech Stack
| Layer | Teknologi |
| :--- | :--- |
| Framework | Next.js 16+ (App Router, `src/proxy.ts`), React 19, TypeScript Strict |
| Arsitektur | Hexagonal Architecture (Ports & Adapters), DDD, Atomic Design (`src/sections/`) |
| Design System | Tailwind CSS + Internal UI Primitives (`src/shared-ui/components/*.tsx`) |
| BFF / Master Data ORM | Prisma ORM (`prisma/schema.prisma`) + PostgreSQL |
| Core Backend | Golang Microservices via API Gateway (`http://127.0.0.1:2000`) |
| Validasi & Schema | Zod (`handleZodError.ts`) |
| Linter & Formatter | Biome (`biome.json`) |
| Testing | Vitest (`vitest.config.ts`) & Testing Library |

---

## 2. Modul Utama (`src/modules/` & `src/sections/`)
- **`auth`** — Login, Registrasi Masjid, Verifikasi Email, Reset Password, Refresh Token (cookie `takmir_session`).
- **`funds` & `accounts`** — Manajemen Dana ISAK 35 (Tanpa Pembatasan vs Dengan Pembatasan) & Chart of Accounts.
- **`journals`** — Pencatatan Pemasukan, Pengeluaran (dengan Approval Ketua DKM), Pindah Buku, dan Jurnal Pembalik (*Reversal*).
- **`donations` & `campaigns`** — Kampanye Donasi Masjid & Integrasi QRIS/Virtual Account.
- **`reports`** — Laporan Kas Mingguan Jumat, Laporan Posisi Keuangan & Aktivitas ISAK 35, Export CSV UTF-8 BOM & PDF.
- **`mosques` & `users`** — Profil Masjid, Pengurus DKM (RBAC), dan Pengaturan Transparansi Publik / TV Masjid.

---

## 3. Cara Menjalankan di Lokal

### Prasyarat
- Node.js `>= 24 LTS` (tidak menggunakan Node 20 karena CVE kritis; Dockerfile & Docker Compose dikunci ke `NODE_VERSION=24`)
- PostgreSQL 16 (`saas-postgres` / `saas-pgbouncer` di `127.0.0.1:6432`)
- Backend Golang Microservices (`masjid-financial`) aktif dengan API Gateway berjalan di **`http://127.0.0.1:2000`**

### Langkah Setup
```bash
# 1. Install dependencies
npm install

# 2. Salin environment variables & sesuaikan dengan API Gateway
cp .env.example .env
# Pastikan di .env (Mode Produksi):
# FRONTEND_PORT=2011
# BACKEND_API_URL=http://127.0.0.1:2000
# NEXT_PUBLIC_BASE_DOMAIN=ltmnukotatangerang.com
# NEXT_PUBLIC_DEMO_MODE_ENABLED=false
# TAKMIR_SESSION_COOKIE_NAME=takmir_session

# 3. Generate Prisma client, jalankan migrasi & seed master data
npx prisma generate
npx prisma migrate dev
npx prisma db seed

# 4. Jalankan server pengembangan
npm run dev
```

---

## 4. Perintah Quality Gate & Pengujian
```bash
# Type-checking TypeScript
npm run typecheck

# Linting & formatting (Biome)
npx biome check .
npx biome check --write .

# Unit test & Blackbox test (Vitest)
npm run test
npm run test:coverage

# Build produksi (mode standalone)
npm run build
```

---

## 5. Operasional Produksi — PM2 (`ecosystem.config.cjs` / `ecosystem.config.js`)
Aplikasi berjalan dalam **mode produksi** pada port **`2011`** (`0.0.0.0:2011`) — melanjutkan alokasi port `takmir-fund` (`2000`–`2010`) agar tidak bentrok dengan Prometheus (`2008`), Jaeger (`2009`), NATS Monitor (`2010`), maupun `takmir-digital-app` (`4000`).

```bash
# 1. Build aplikasi Next.js (standalone)
npm run build

# 2. Jalankan aplikasi di mode production
pm2 start ecosystem.config.cjs --env production

# 3. Zero-downtime reload setelah update / build baru
pm2 reload ecosystem.config.cjs --env production

# 4. Pantau status & log realtime
pm2 status
pm2 logs takmir-finance-app

# 5. Restart / Stop / Hapus proses
pm2 restart takmir-finance-app
pm2 stop takmir-finance-app
pm2 delete takmir-finance-app

# 6. Simpan konfigurasi agar otomatis jalan saat server reboot
pm2 save
pm2 startup
```

---

## 6. Operasional Docker Compose & Traefik (`docker-compose.yml`)
> Panduan lengkap arsitektur produksi, alokasi port, multi-tenant Traefik, dan setup DNS CNAME / On-Demand SSL untuk Custom Domain Masjid tersedia di **[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)**.

Container `takmir-financial-app` dibekali **PM2 (`ecosystem.config.js`)**, **OpenSSH & Tailscale SSH**, serta **`nano`**, dan terhubung ke external networks `saas-network` (Traefik + `api-gateway:2000`) dan `saas-db-network` (`saas-pgbouncer:5432`).

Routing Traefik mendukung **2 mode domain sekaligus**:
1. **Domain Utama & Wildcard Subdomain (`priority=10`):** `HostRegexp('^([a-z0-9-]+\\.)?ltmnukotatangerang\\.com$')` (berada di bawah prioritas router spesifik `takmirdigital.` dan `api.`).
2. **Custom Domain Masjid (`priority=1`):** `PathPrefix('/')` untuk domain masjid terverifikasi (mis. `keuangan.masjidalikhlas.or.id`) melalui header `Host` / `X-Forwarded-Host` -> `X-Tenant-Domain`.

```bash
# Build dan jalankan container di background (port 2011)
docker compose up -d --build

# Cek status & healthcheck (/api/health pada port 2011)
docker compose ps
curl -s http://127.0.0.1:2011/api/health

# Lihat log container & PM2
docker compose logs -f app
docker exec -it takmir-financial-app pm2 logs

# Rebuild & restart setelah perubahan kode
docker compose up -d --build --force-recreate

# Hentikan container
docker compose down
```

---

## 7. Konfigurasi Cloudflare R2 Storage
Endpoint `/api/files/upload` dan `/api/files/[documentId]` otomatis menggunakan **Cloudflare R2** (`@aws-sdk/client-s3`) saat `STORAGE_DRIVER="r2"` atau kredensial `R2_*` terisi di `.env`, dan fallback ke penyimpanan lokal (`STORAGE_ROOT`) saat lokal dev:

```env
STORAGE_DRIVER="r2"
R2_ACCOUNT_ID="<cloudflare-account-id>"
R2_ACCESS_KEY_ID="<r2-access-key-id>"
R2_SECRET_ACCESS_KEY="<r2-secret-access-key>"
R2_BUCKET_NAME="<nama-bucket-r2>"
R2_PREFIX="takmir-digital"
R2_PUBLIC_URL=""
NEXT_PUBLIC_R2_PUBLIC_URL=""
```