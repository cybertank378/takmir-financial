# Project Memory & Session Log (MEMORY.md)

Catatan konteks aktif antar-sesi AI Agent agar tidak mengulang pekerjaan atau melupakan keputusan terbaru.

---

## Status Saat Ini
- **Fase Aktif:** **Pemisahan UI & RBAC SaaS Otonom (`SUPER_ADMIN`/`ADMIN_LTMNU` vs `OWNER`/`TREASURER`/`AUDITOR`/`STAFF`) 100% selesai & terverifikasi** (unit test Triple-A + blackbox `role-autonomy.blackbox.spec.ts` + integrasi live `takmir-fund` `/api/v1/tenants`).
- **Backend Dependency:** Golang Microservices API Gateway (`takmir-fund` di `:2000`) sebagai satu-satunya sumber data tenant & keuangan bagi `takmir-financial`.

## Hal Penting yang Harus Diingat Setiap Sesi
1. **Otonomi Keuangan SaaS & Role Non-Masjid (WAJIB):**
   - `SUPER_ADMIN` dan `ADMIN_LTMNU` **tidak memiliki masjid** (`tenantId: null`) dan **tidak boleh** melihat menu atau mengakses/mengubah data keuangan otonom masjid (`/dashboard/journals`, `/api/journals/*`, `/api/funds/*`, `/api/accounts/*`, `/api/files/*`).
   - Keuangan bersifat **otonom** milik masing-masing masjid/musholla (`OWNER`, `TREASURER`, `AUDITOR`, `STAFF` dengan `tenantId: UUID`).
2. **Aturan UI Ketat:** Seluruh komponen di `src/sections/*` dan `src/app/*` WAJIB memakai primitif dari `src/shared-ui/components/*.tsx`.
3. **Route Handlers Tipis:** Selalu buat `_factory.ts` di setiap folder `src/app/api/<module>/` dan gunakan `runWithRequestContext.ts`.
4. **Immutability Keuangan:** Modul `journals` tidak boleh memiliki endpoint/tombol `DELETE` permanen untuk jurnal `POSTED`; gunakan aksi `POST /api/journals/[id]/reverse`.
5. **PWA Mobile & Tablet Safety:** Service Worker (`public/sw.js`) hanya meng-cache aset statis & halaman `/offline`; seluruh API finansial/auth (`/api/auth/*`, `/api/journals/*`, `/api/files/*`) WAJIB `Network-Only`. Gunakan `100dvh` dan `safe-area-inset-*` pada `AppLayout` & `AppMobileBottomNav`.
6. **Tooling:** Gunakan `npx biome check .` (bukan ESLint) dan `npm run test` (Vitest).

## Log Perubahan Sesi
- **2026-12-18 (SaaS Role-Based UI & Financial Autonomy Update):** Pembaruan seluruh 8 dokumen (`PRD.md`, `ARCHITECTURE.md`, `DESIGN.md`, `DECISIONS.md` ADR-FE-007, `RULES.md`, `DATABASE.md`, `PHASES.md`, `MEMORY.md`) untuk menegaskan pemisahan ketat antara **Platform/Organisasi Roles (`SUPER_ADMIN`, `ADMIN_LTMNU` — tanpa masjid, tanpa akses keuangan privat)** dan **Autonomous Tenant Roles (`OWNER`, `TREASURER`, `AUDITOR`, `STAFF` — otonomi keuangan penuh per masjid/musholla)**.
- **2026-12-17 (PWA Update):** Pembaruan dokumen untuk mendukung konsep **PWA pada Mobile & Tablet** (`manifest.ts`, `sw.js`, `PwaInstallBanner`, `OfflineIndicator`, `standalone` safe-area, dan kebijakan `Network-Only` finansial).
- **2026-12-17 (Fase 1):** Modul `auth`, `mosques`, `users`, halaman `(public)/*`, `(protected)/layout.tsx`, dan dashboard per role awal selesai.
- **2026-12-17:** Fase 0 selesai (`core/`, `libs/`, `shared/lib/api/`, `security/`, `shared-ui/` primitives, `proxy.ts`, `prisma/schema.prisma`, `globals.css`, `layout.tsx`).
- **2026-12-16:** Inisialisasi seluruh dokumen inti dan arsitektur (`AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/*`).
