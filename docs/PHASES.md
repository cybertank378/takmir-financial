# Execution Checklist per Phase (PHASES.md)

Lacak progres pembangunan Frontend & BFF Next.js secara bertahap. Tandai `[x]` setelah lulus `npx biome check .`, `npm run typecheck`, dan `npm run test`.

---

## Fase 0: Foundation Core, Shared-UI, & Security Kernel
- [x] Inisialisasi Next.js App Router, TypeScript strict, Tailwind CSS, `biome.json`, `vitest.config.ts`, `prisma.config.ts`.
- [x] Implementasi `src/core/base/*` (`BaseEntity`, `BaseValueObject`, `BaseRepository`, `BaseService`, `BaseUseCase`, `BaseController`, `Result`, `PaginationDTO`, `BaseApiResponseDTO`).
- [x] Implementasi `src/core/errors/*` (`AppError`, `ApiError`, `DomainError`, `ValidationError`, `OptimisticLockError`, `handleZodError`).
- [x] Implementasi `src/core/utils/*` (`HttpResultHandler`, `QueryParams`, `RouteParamHelper`, `runWithRequestContext`, `CsvExportAdapter`, `LocalFileStorageService`).
- [x] Implementasi `src/shared/lib/api/*` (`apiRequest`, `apiRefresh`, `apiQueue`, `apiCsrf`, `apiAbort`, `createApiExecutor`, `unwrapApiResponse`).
- [x] Implementasi `src/security/*` (`AuthContext`, `Permissions`, `rbacConfig`, `policyEngine`, `fieldGuard`, `scopeGuard`, `auditLogger`, `getSidebarMenu`).
- [x] Bangun seluruh primitif UI inti di `src/shared-ui/components/*` (`Button`, `Card`, `Modal`, `Table`, `TextField`, `CurrencyField`, `Form/*`, `Grid/*`) dan `src/shared-ui/layout/*` (`AppLayout`, `AppSidebar`, `AppTopbar`).
- [x] Setup `src/proxy.ts` untuk resolusi subdomain tenant & proteksi route `(protected)`.

## Fase 1: Modul `auth` & `mosques` (Onboarding, RBAC, & Dashboard Per Role)
- [ ] Implementasi modul Hexagonal `src/modules/auth/` + Route Handlers `src/app/api/auth/*` + `_factory.ts`.
- [ ] Implementasi halaman `src/app/(public)/` (`login`, `register`, `verify-email`, `forgot-password`, `reset-password`, `change-password`) menggunakan `shared-ui`.
- [ ] Implementasi modul `src/modules/mosques/` & `src/modules/users/` (manajemen profil masjid & pengurus DKM).
- [ ] Implementasi dashboard per role di `src/app/(protected)/dashboard/components/` (`SuperAdminDashboard`, `KetuaDkmDashboard`, `BendaharaDashboard`, `PengawasDashboard`).

## Fase 2: Modul `funds`, `accounts`, & `journals` (Core Keuangan ISAK 35)
- [ ] Implementasi Value Object `Money` (integer Rupiah) dan modul `funds` & `accounts` (COA ISAK 35).
- [ ] Implementasi modul `journals` (`CreateJournalUseCase`, `ApproveJournalUseCase`, `ReverseJournalUseCase`, `PaginateJournalsUseCase`) yang terhubung ke Golang `ledger-service`.
- [ ] Implementasi Atomic Design di `src/sections/journals/` (`atoms/`, `molecules/JournalFormView`, `molecules/JournalTableView`, `organisms/`, `pages/`) — 100% menggunakan `src/shared-ui/components/*`.
- [ ] Implementasi private file streaming bukti kwitansi di `src/app/api/files/[documentId]/route.ts`.

## Fase 3: Modul `donations` & `reports` (QRIS, Laporan ISAK 35, & Export)
- [ ] Implementasi modul `donations` & `campaigns` terhubung ke Golang `donation-service`.
- [ ] Implementasi modul `reports` (Laporan Jumat, Neraca & Aktivitas ISAK 35) + export CSV UTF-8 BOM (`CsvExportAdapter`).
- [ ] Implementasi `src/sections/reports/` & `src/sections/donations/` menggunakan `shared-ui`.

## Fase 4: Portal Publik, Mode Layar TV Masjid 16:9, & Hardening
- [ ] Implementasi `src/app/api/public/*` (`dashboard`, `directory`, `export`) + halaman publik `src/app/page.tsx` dan `/public/[slug]/tv`.
- [ ] Setup Prisma master data & seeder (`prisma/seed/*`) beserta verifikasi log di `prisma/seed/logs/`.
- [ ] Uji menyeluruh: Vitest coverage, RBAC/fieldGuard audit, Biome check, dan `npm run build` tanpa warning/error.
