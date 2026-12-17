# Project Memory & Session Log (MEMORY.md)

Catatan konteks aktif antar-sesi AI Agent agar tidak mengulang pekerjaan atau melupakan keputusan terbaru.

---

## Status Saat Ini
- **Fase Aktif:** Fase 1 **SELESAI** — Siap masuk **Fase 2** (`funds`, `accounts`, & `journals` ISAK 35).
- **Backend Dependency:** Golang Microservices API Gateway (Fase 0–5 telah memiliki spesifikasi lengkap di repo backend).

## Hal Penting yang Harus Diingat Setiap Sesi
1. **Aturan UI Ketat:** Seluruh komponen di `src/sections/*` dan `src/app/*` WAJIB memakai primitif dari `src/shared-ui/components/*.tsx`.
2. **Route Handlers Tipis:** Selalu buat `_factory.ts` di setiap folder `src/app/api/<module>/` dan gunakan `runWithRequestContext.ts`.
3. **Immutability Keuangan:** Modul `journals` tidak boleh memiliki endpoint/tombol `DELETE` permanen untuk jurnal `POSTED`; gunakan aksi `POST /api/journals/[id]/reverse`.
4. **Tooling:** Gunakan `npx biome check .` (bukan ESLint) dan `npm run test` (Vitest).

## Log Perubahan Sesi
- **2026-12-17 (Fase 1):** Modul `auth`, `mosques`, `users`, halaman `(public)/*`, `(protected)/layout.tsx`, dan dashboard per role (`SuperAdminDashboard`, `KetuaDkmDashboard`, `BendaharaDashboard`, `PengawasDashboard`) selesai. Seluruh 17 file test Vitest Fase 0–1 (44 test) lulus.
- **2026-12-17:** Fase 0 selesai (`core/`, `libs/`, `shared/lib/api/`, `security/`, `shared-ui/` primitives, `proxy.ts`, `prisma/schema.prisma`, `globals.css`, `layout.tsx`). Seluruh 10 file unit test Fase 0 (28 test) lulus di Vitest. Catatan: file pre-existing `src/shared-ui/layout/*` dan `MobileBottomNav.spec.tsx` masih menunggu modul Fase 1+ (`@/modules/auth/*`, `@/modules/users/*`, `@/modules/profile/*`, `@/sections/*`) agar `npm run typecheck` dan `npm run build` lulus 100% repo-wide.
- **2026-12-16:** Inisialisasi seluruh dokumen inti dan arsitektur (`AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/*`) sesuai struktur Hexagonal DDD + Atomic Design + `shared-ui`.
