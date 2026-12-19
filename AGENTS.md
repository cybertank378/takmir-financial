# AGENTS.md (Panduan Utama AI Coding Agent — TakmirAmanah Frontend Next.js)

Dokumen ini adalah sumber kebenaran operasional utama bagi setiap AI Coding Agent (Claude, Gemini, Cursor, Copilot, Windsurf) yang bekerja pada repositori **Frontend & BFF Next.js — TakmirAmanah (Ekosistem TakmirDigital · LTMNU Kota Tangerang — Tata Kelola Akuntabilitas & Transparansi Keuangan Masjid-Musholla Berstandar ISAK 35)** menggunakan **Hexagonal Architecture + DDD + Atomic Design**.

---

## 1. Konteks & Tech Stack Proyek
- **Domain:** Aplikasi Web & Layar TV Transparansi SaaS Multi-Tenant untuk manajemen keuangan masjid/musholla berbasis **ISAK 35** (Dana Tidak Terikat vs Dana Terikat) dan pembukuan **Double-Entry**.
- **Framework:** Next.js 16+ (App Router, `src/proxy.ts`), TypeScript (Strict Mode), React 19.
- **Linter & Formatter:** Biome (`biome.json`) — **DILARANG** menambah ESLint/Prettier baru.
- **Testing:** Vitest (`vitest.config.ts`) + Testing Library.
- **Database BFF / Reference:** Prisma ORM (`prisma/schema.prisma`, `prisma.config.ts`) untuk master data wilayah/referensi/cache BFF, sementara *Core Accounting & Payment* dieksekusi melalui **Golang Microservices Backend**.
- **Styling & UI:** Tailwind CSS + **Wajib menggunakan komponen dari `src/shared-ui/components/*.tsx` dan `src/shared-ui/layout/*`**.

---

## 2. Perintah Build, Test, & Operasional
```bash
# Menjalankan dev server lokal
npm run dev

# Type-checking TypeScript
npm run typecheck

# Linting & formatting menggunakan Biome (WAJIB lulus sebelum commit)
npx biome check .
npx biome check --write .

# Menjalankan unit & component test (Vitest)
npm run test
npm run test:coverage

# Prisma (BFF / Master Data / Seed)
npx prisma migrate dev
npx prisma generate
npx prisma db seed

# Build produksi
npm run build
```

---

## 3. Aturan Mutlak (HARD CONSTRAINTS — DILARANG DILANGGAR)
1. **WAJIB Menggunakan `src/shared-ui/components/*.tsx` untuk Semua UI:**
   - **DILARANG** menulis elemen HTML mentah seperti `<button>`, `<input>`, `<select>`, `<table>`, atau modal kustom langsung di dalam `src/sections/*` atau `src/app/*`.
   - Seluruh form, tabel, tombol, kartu, modal, dan layout WAJIB menggunakan primitif dari `src/shared-ui/components/*` (seperti `Button`, `Card`, `Modal`, `Table`, `TextField`, `Form/FormControl`, `Form/FormGrid`, `Form/FormLayout`, `Grid/AutoFormGrid`) dan `src/shared-ui/layout/*`.
2. **Isolasi Layer Hexagonal DDD (`src/modules/<module>/`):**
   - `domain/` WAJIB Pure TypeScript — **DILARANG** mengimpor `react`, `next/*`, `prisma`, atau `fetch`.
   - `application/` hanya boleh mengimpor dari `domain/` dan `src/core/`.
   - `infrastructure/` (Controller, Repository, Validator) mengimplementasikan interface dari `domain/interfaces/`.
   - `app/api/<module>/` WAJIB tipis — hanya merakit dependency melalui `_factory.ts` lalu mendelegasikan ke `<Module>Controller`.
3. **Pemisahan UI Atomic Design (`src/sections/<module>/`):**
   - `src/app/(protected)/dashboard/<module>/**/page.tsx` WAJIB tipis — hanya merender halaman Section dari `src/sections/<module>/pages/*Section.tsx`.
   - Hirarki komponen di `src/sections/<module>/` WAJIB mengikuti: `atoms/` -> `molecules/` -> `organisms/` -> `pages/`.
4. **Akurasi Finansial & Multi-Tenant:**
   - **DILARANG** menggunakan angka floating-point untuk nominal Rupiah. Gunakan integer Rupiah (`number` bulat / `bigint`) dan Value Object `Money`.
   - **DILARANG** menampilkan tombol "Hapus Permanen" untuk jurnal berstatus `POSTED`. Koreksi hanya melalui aksi **Reversal (Jurnal Pembalik)**.
   - Setiap mutasi `POST` keuangan melalui `src/shared/lib/api/*` WAJIB menyertakan header `Idempotency-Key` dan konteks tenant.
5. **Keamanan & RBAC (`src/security/`):**
   - Seluruh otorisasi halaman, menu sidebar, field sensitif, dan API BFF WAJIB melewati `policyEngine.ts`, `rbacConfig.ts`, `fieldGuard.ts`, `scopeGuard.ts`, dan `<Module>AuthorizationPolicy.ts`.

---

## 4. Peta Dokumen Referensi
Sebelum membuat fitur baru, baca dokumen relevan di folder `docs/`:
- `docs/PRD.md` — Tujuan produk, persona DKM, batas fitur, alur utama.
- `docs/ARCHITECTURE.md` — Struktur folder lengkap, alur request Hexagonal DDD, BFF -> Golang Microservices.
- `docs/RULES.md` — Aturan teknis, penggunaan `shared-ui`, Biome, Vitest, dan error handling `Result<T>`.
- `docs/DESIGN.md` — Design System, palet warna Emerald/Slate, tipografi `tabular-nums`, daftar komponen `shared-ui`.
- `docs/DATABASE.md` — Skema Prisma BFF/Master Data, Seeder, dan sinkronisasi dengan database Golang Microservices.
- `docs/API.md` — Kontrak API BFF (`src/app/api/*`), `_factory.ts`, response envelope, dan mapping ke Golang API Gateway.
- `docs/DECISIONS.md` — Catatan keputusan arsitektur (ADR).
- `docs/PHASES.md` — Tahapan eksekusi & checklist per fase.
- `docs/MEMORY.md` — Catatan progres sesi berjalan dan isu yang sedang ditangani.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
