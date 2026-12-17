# MasjidFin SaaS — Frontend & BFF (Next.js Hexagonal DDD)

Aplikasi Web & Portal Transparansi Keuangan Masjid/Musholla Multi-Tenant yang dibangun dengan **Next.js App Router**, **Hexagonal Architecture + DDD**, **Atomic Design**, serta terintegrasi dengan **Backend Golang Microservices**.

---

## 1. Tech Stack
| Layer | Teknologi |
| :--- | :--- |
| Framework | Next.js 16+ (App Router, `src/proxy.ts`), React 19, TypeScript Strict |
| Arsitektur | Hexagonal Architecture (Ports & Adapters), DDD, Atomic Design (`src/sections/`) |
| Design System | Tailwind CSS + Internal UI Primitives (`src/shared-ui/components/*.tsx`) |
| BFF / Master Data ORM | Prisma ORM (`prisma/schema.prisma`) + PostgreSQL |
| Core Backend | Golang Microservices (Tenant-IAM, Ledger ISAK 35, Donation, Reporting, Audit) |
| Validasi & Schema | Zod (`handleZodError.ts`) |
| Linter & Formatter | Biome (`biome.json`) |
| Testing | Vitest (`vitest.config.ts`) & Testing Library |

---

## 2. Modul Utama (`src/modules/` & `src/sections/`)
- **`auth`** — Login, Registrasi Masjid, Verifikasi Email, Reset Password, Refresh Token.
- **`funds` & `accounts`** — Manajemen Dana ISAK 35 (Tanpa Pembatasan vs Dengan Pembatasan) & Chart of Accounts.
- **`transactions` / `journals`** — Pencatatan Pemasukan, Pengeluaran (dengan Approval Ketua DKM), Pindah Buku, dan Jurnal Pembalik (*Reversal*).
- **`donations` & `campaigns`** — Kampanye Donasi Masjid & Integrasi QRIS/Virtual Account.
- **`reports`** — Laporan Kas Mingguan Jumat, Laporan Posisi Keuangan & Aktivitas ISAK 35, Export CSV UTF-8 BOM & PDF.
- **`mosques` & `users`** — Profil Masjid, Pengurus DKM (RBAC), dan Pengaturan Transparansi Publik / TV Masjid.

---

## 3. Cara Menjalankan di Lokal

### Prasyarat
- Node.js `>= 20 LTS`
- PostgreSQL 16 (lokal atau via Docker Compose dari repo Backend Golang)
- Backend Golang API Gateway berjalan di `http://localhost:8080`

### Langkah Setup
```bash
# 1. Install dependencies
npm install

# 2. Salin environment variables
cp .env.example .env

# 3. Generate Prisma client, jalankan migrasi & seed master data
npx prisma generate
npx prisma migrate dev
npx prisma db seed

# 4. Jalankan server pengembangan
npm run dev
```

---

## 4. Catatan Operasional Terbaru
- **Multi-Tenant Lokal:** Gunakan `src/proxy.ts` untuk meneruskan subdomain `<slug>.localhost:3000` atau fallback `NEXT_PUBLIC_DEV_TENANT_SLUG` di `.env`.
- **Sertifikat Lokal:** Jika menjalankan HTTPS lokal untuk pengujian subdomain/cookie `Secure`, simpan sertifikat di folder `certificates/`.
- **Clean Tree:** Gunakan skrip `cleanTree.ps1` jika perlu membersihkan direktori sementara sebelum audit struktur proyek.
