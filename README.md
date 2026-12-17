# MasjidFin / TakmirFund — Frontend & BFF (Next.js Hexagonal DDD)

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
- Node.js `>= 20 LTS`
- PostgreSQL 16 (`saas-postgres` / `saas-pgbouncer` di `127.0.0.1:6432`)
- Backend Golang Microservices (`masjid-financial`) aktif dengan API Gateway berjalan di **`http://127.0.0.1:2000`**

### Langkah Setup
```bash
# 1. Install dependencies
npm install

# 2. Salin environment variables & sesuaikan dengan API Gateway
cp .env.example .env
# Pastikan di .env:
# BACKEND_API_URL=[http://127.0.0.1:2000](http://127.0.0.1:2000)
# NEXT_PUBLIC_BASE_DOMAIN=ltmnukotatangerang.com
# TAKMIR_SESSION_COOKIE_NAME=takmir_session

# 3. Generate Prisma client, jalankan migrasi & seed master data
npx prisma generate
npx prisma migrate dev
npx prisma db seed

# 4. Jalankan server pengembangan (port 3000 atau 3006 sesuai CORS_ALLOWED_ORIGINS)
npm run dev