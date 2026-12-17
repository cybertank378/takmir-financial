# Project Memory & Session Log (MEMORY.md)

Catatan konteks aktif antar-sesi AI Agent agar tidak mengulang pekerjaan atau melupakan keputusan terbaru.

---

## Status Saat Ini
- **Fase Aktif:** Fase 3 **100% SELESAI** — Siap masuk **Fase 4** (Portal Publik, Mode Layar TV 16:9, PWA Mobile/Tablet, Seeder Prisma, & Hardening).
- **Backend Dependency:** Golang Microservices API Gateway (Fase 0–5 telah memiliki spesifikasi lengkap di repo backend).

## Hal Penting yang Harus Diingat Setiap Sesi
1. **Aturan UI Ketat:** Seluruh komponen di `src/sections/*` dan `src/app/*` WAJIB memakai primitif dari `src/shared-ui/components/*.tsx`.
2. **Route Handlers Tipis:** Selalu buat `_factory.ts` di setiap folder `src/app/api/<module>/` dan gunakan `runWithRequestContext.ts`.
3. **Immutability Keuangan:** Modul `journals` tidak boleh memiliki endpoint/tombol `DELETE` permanen untuk jurnal `POSTED`; gunakan aksi `POST /api/journals/[id]/reverse`.
4. **PWA Mobile & Tablet Safety:** Service Worker (`public/sw.js`) hanya meng-cache aset statis & halaman `/offline`; seluruh API finansial/auth (`/api/auth/*`, `/api/journals/*`, `/api/files/*`) WAJIB `Network-Only`. Gunakan `100dvh` dan `safe-area-inset-*` pada `AppLayout` & `AppMobileBottomNav`.
5. **Tooling:** Gunakan `npx biome check .` (bukan ESLint) dan `npm run test` (Vitest).

## Log Perubahan Sesi
- **2026-12-17 (Fase 3 — 100% Selesai):** Modul `donations` & `campaigns` (QRIS/VA Checkout, `CampaignEntity`, `DonationEntity`, `DonationAuthorizationPolicy`, BFF `/api/campaigns/*` & `/api/donations/*`), UI Atomic Design `src/sections/donations/` & `/donate/[slug]`, modul `reports` ISAK 35 (`Isak35ReportCalculator`, Laporan Jumat, Neraca & Aktivitas ISAK 35, Export CSV UTF-8 BOM & PDF via `/api/reports/*`), UI Atomic Design `src/sections/reports/`, seluruh unit test Triple-A (`donationsModule.spec.ts`, `reportsModule.spec.ts`) dan pengujian blackbox (`tests/blackbox/phase3.blackbox.spec.ts`) lulus penuh. Seluruh checklist Fase 3 di `docs/PHASES.md` bertanda `[x]`. Siap masuk **Fase 4**.
- **2026-12-17 (Fase 2 — 100% Selesai):** Modul `funds`, `accounts`, `journals` (Double-Entry, Value Object `Money`, `JournalBalanceValidator`, Approval Threshold, Immutability & Reversal), UI Atomic Design `src/sections/journals/` (100% `shared-ui`), Private File Upload & Streaming dengan **Cloudflare R2** (`CloudflareR2StorageService` + `createFileStorageService`), Docker Compose (`port 2008` + Traefik wildcard subdomain + `/api/health`), PM2 `ecosystem.config.cjs`, seluruh unit test Triple-A Fase 2 (`Money.spec.ts`, `fundsModule.spec.ts`, `accountsModule.spec.ts`, `journalsModule.spec.ts`, `filesModule.spec.ts`, `CloudflareR2StorageService.spec.ts`) dan pengujian blackbox (`tests/blackbox/phase2.blackbox.spec.ts`, `tests/blackbox/filesR2.blackbox.spec.ts`) lulus penuh. Seluruh checklist Fase 2 di `docs/PHASES.md` bertanda `[x]`. Siap masuk **Fase 3**.
- **2026-12-17 (Fase 1 — 100% Selesai):** Seluruh unit test Triple-A Fase 1 (10 file, 31 test; 100% statements/functions/lines) dan pengujian blackbox (`tests/blackbox/phase1.blackbox.spec.ts`, 9 test) lulus penuh. Seluruh checklist Fase 1 di `docs/PHASES.md` bertanda `[x]`. Siap masuk **Fase 2**.
- **2026-12-17 (Fase 0 — 100% Selesai):** Seluruh unit test Triple-A Fase 0 (17 file, 65 test; 100% statements/functions/lines) dan pengujian blackbox ([phase0.blackbox.spec.ts](file:///d:/Project/Website/takmir-finance/tests/blackbox/phase0.blackbox.spec.ts), 6 test) lulus penuh. Seluruh checklist Fase 0 di `docs/PHASES.md` bertanda `[x]`.
- **2026-12-17 (PWA Update):** Pembaruan dokumen (`PRD.md`, `ARCHITECTURE.md`, `DESIGN.md`, `DECISIONS.md` ADR-FE-006, `RULES.md`, `PHASES.md`) untuk mendukung konsep **PWA pada Mobile & Tablet** (`manifest.ts`, `sw.js`, `PwaInstallBanner`, `OfflineIndicator`, `standalone` safe-area, dan kebijakan `Network-Only` finansial).
- **2026-12-17 (Fase 1):** Modul `auth`, `mosques`, `users`, halaman `(public)/*`, `(protected)/layout.tsx`, dan dashboard per role (`SuperAdminDashboard`, `KetuaDkmDashboard`, `BendaharaDashboard`, `PengawasDashboard`) selesai. Seluruh 17 file test Vitest Fase 0–1 (44 test) lulus.
- **2026-12-17:** Fase 0 selesai (`core/`, `libs/`, `shared/lib/api/`, `security/`, `shared-ui/` primitives, `proxy.ts`, `prisma/schema.prisma`, `globals.css`, `layout.tsx`). Seluruh 10 file unit test Fase 0 (28 test) lulus di Vitest.
- **2026-12-16:** Inisialisasi seluruh dokumen inti dan arsitektur (`AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/*`) sesuai struktur Hexagonal DDD + Atomic Design + `shared-ui`.
