# Execution Checklist per Phase (PHASES.md)

Lacak progres pembangunan Frontend & BFF Next.js secara bertahap. Tandai `[x]` setelah lulus `npx biome check .`, `npm run typecheck`, dan `npm run test`.
Seluruh unit test (Vitest) wajib mengikuti pola **Triple-A (Arrange – Act – Assert)** dengan **case positif & negatif** untuk memvalidasi seluruh proses data, dengan target **100% code coverage** (`npm run test:coverage`).

---

## Fase 0: Foundation Core, Shared-UI, & Security Kernel
- [x] Inisialisasi Next.js App Router, TypeScript strict, Tailwind CSS, `biome.json`, `vitest.config.ts`, `prisma.config.ts`.
- [x] Implementasi `src/core/base/*` (`BaseEntity`, `BaseValueObject`, `BaseRepository`, `BaseService`, `BaseUseCase`, `BaseController`, `Result`, `PaginationDTO`, `BaseApiResponseDTO`).
- [x] Implementasi `src/core/errors/*` (`AppError`, `ApiError`, `DomainError`, `ValidationError`, `OptimisticLockError`, `handleZodError`).
- [x] Implementasi `src/core/utils/*` (`HttpResultHandler`, `QueryParams`, `RouteParamHelper`, `runWithRequestContext`, `CsvExportAdapter`, `LocalFileStorageService`, `CloudflareR2StorageService`).
- [x] Implementasi `src/shared/lib/api/*` (`apiRequest`, `apiRefresh`, `apiQueue`, `apiCsrf`, `apiAbort`, `createApiExecutor`, `unwrapApiResponse`).
- [x] Implementasi `src/security/*` (`AuthContext`, `Permissions`, `rbacConfig`, `policyEngine`, `fieldGuard`, `scopeGuard`, `auditLogger`, `getSidebarMenu`).
- [x] Bangun seluruh primitif UI inti di `src/shared-ui/components/*` (`Button`, `Card`, `Modal`, `Table`, `TextField`, `CurrencyField`, `TrendAreaChart`, `Form/*`, `Grid/*`) dan `src/shared-ui/layout/*` (`AppLayout`, `AppSidebar`, `AppTopbar`, `AppMobileBottomNav`).
- [x] Setup `src/proxy.ts` untuk resolusi subdomain tenant (`x-tenant-slug`), custom domain (`x-tenant-domain`), & proteksi route `(protected)`.
- [x] Unit test fondasi (Vitest — Triple-A positif & negatif): `Result`, `BaseValueObject`, `handleZodError`, `HttpResultHandler`, `CsvExportAdapter`, `apiRequest`, `policyEngine`, `fieldGuard`, `CurrencyField`, dan `proxy`.
- [x] Ekspansi unit test Fase 0 (Triple-A positif & negatif) untuk seluruh utilitas & error boundary hingga mencapai **100% coverage**.
- [x] Pengujian blackbox Fase 0 (`tests/blackbox/phase0.blackbox.spec.ts`): verifikasi resolusi subdomain tenant, penolakan input float/negatif pada `CurrencyField`, dan redirect proteksi `/dashboard/*` -> `/login` tanpa cookie sesi.

## Fase 1: Modul `auth`, `mosques`, `users`, & UI Role-Based SaaS Separation
- [x] Implementasi modul Hexagonal `src/modules/auth/` + Route Handlers `src/app/api/auth/*` + `_factory.ts` (selaras Swagger TakmirDigital Auth Proxy `/api/auth/login` & `takmir_session` cookie).
- [x] Implementasi halaman `src/app/(public)/` (`login`, `register`, `verify-email`, `forgot-password`, `reset-password`, `change-password`) menggunakan `shared-ui`.
- [x] Implementasi modul `src/modules/mosques/` & `src/modules/users/` (manajemen profil masjid, subdomain & custom domain DNS CNAME/TXT, sinkronisasi `takmir-fund` `/api/v1/tenants/*`, & pengurus DKM).
- [x] Implementasi dashboard per role di `src/sections/dashboard/` (Atomic Design: `atoms/`, `molecules/`, `organisms/`, `pages/` — `SuperAdminDashboardSection`, `AdminLtmnuDashboardSection`, `KetuaDkmDashboardSection`, `BendaharaDashboardSection`, `PengawasDashboardSection`, `StaffDashboardSection`).
- [x] **Pemisahan UI & RBAC SaaS Otonom (Update):**
  - Tambahkan role `ADMIN_LTMNU` & `STAFF` pada `Permissions.ts`, `rbacConfig.ts`, `getSidebarMenu.ts`, dan `AppMobileBottomNav.tsx`.
  - Pastikan `SUPER_ADMIN` dan `ADMIN_LTMNU` beroperasi pada **Platform Workspace (`tenantId: null`)** tanpa menu/akses finansial masjid; tambahkan halaman platform (`/dashboard/verifications`, `/dashboard/billing`, `/dashboard/monitoring`, `/dashboard/audit-logs`), `AdminLtmnuDashboard`, `StaffDashboard`, serta upgrade `SuperAdminDashboard` (4 KPI, `TrendAreaChart`, Service Health, Tabel Tenant real dari `takmir-fund`).
  - Terapkan `scopeGuard.ts` (`assertTenantAutonomousAccess`, `assertPlatformAccess`) & server-side route guard (`TenantAutonomousPageGuard`, `PlatformRolePageGuard`) agar `SUPER_ADMIN` / `ADMIN_LTMNU` ditolak (`403`) saat mengakses route/API keuangan otonom masjid, dan role masjid ditolak saat mengakses endpoint lintas-tenant.
- [x] Unit test modul Fase 1 awal (Vitest — Triple-A positif & negatif).
- [x] Ekspansi unit test Fase 1 (Triple-A positif & negatif) untuk seluruh UseCase, Mapper, Repository, Controller, Validator (`auth`, `mosques`, `users`), dan pemisahan role (`SUPER_ADMIN`, `ADMIN_LTMNU`, `OWNER`, `TREASURER`, `AUDITOR`, `STAFF`).
- [x] Pengujian blackbox Fase 1 (`tests/blackbox/phase1.blackbox.spec.ts` & `tests/blackbox/role-autonomy.blackbox.spec.ts`): skenario end-to-end form login/register, pembatasan akses Platform Roles vs Autonomous Tenant Roles, serta tampilan sidebar/topbar/dashboard per role.

## Fase 2: Modul `funds`, `accounts`, & `journals` (Core Keuangan ISAK 35 Otonom Masjid)
- [x] Implementasi Value Object `Money` (integer Rupiah) dan modul `funds` & `accounts` (COA ISAK 35) — khusus Autonomous Tenant Roles.
- [x] Implementasi modul `journals` (`CreateJournalUseCase`, `ApproveJournalUseCase`, `ReverseJournalUseCase`, `PaginateJournalsUseCase`) yang terhubung ke Golang `ledger-service`.
- [x] Implementasi Atomic Design di `src/sections/journals/` (`atoms/`, `molecules/JournalFormView`, `molecules/JournalTableView`, `organisms/`, `pages/`) — 100% menggunakan `src/shared-ui/components/*`.
- [x] Implementasi private file streaming bukti kwitansi di `src/app/api/files/[documentId]/route.ts` & Cloudflare R2 storage (hanya pengurus masjid pemilik `tenantId`).
- [x] Unit test modul Fase 2 (Vitest — Triple-A positif & negatif): Value Object `Money`, aturan keseimbangan double-entry, seluruh UseCase/Mapper/Controller (`funds`, `accounts`, `journals`), dan validator jurnal.
- [x] Pengujian blackbox Fase 2 (`tests/blackbox/phase2.blackbox.spec.ts`, `tests/blackbox/filesR2.blackbox.spec.ts`, `tests/blackbox/role-autonomy.blackbox.spec.ts`): skenario input pemasukan/pengeluaran (termasuk ambang batas `PENDING_APPROVAL`), aksi Reversal jurnal `POSTED`, penolakan akses `SUPER_ADMIN`/`ADMIN_LTMNU` ke `/api/journals/*`, dan proteksi akses file bukti privat.

## Fase 3: Modul `donations` & `reports` (QRIS, Laporan ISAK 35, & Export)
- [x] Implementasi modul `donations` & `campaigns` terhubung ke Golang `donation-service`.
- [x] Implementasi modul `reports` (Laporan Jumat, Neraca & Aktivitas ISAK 35) + export CSV UTF-8 BOM (`CsvExportAdapter`).
- [x] Implementasi `src/sections/reports/` & `src/sections/donations/` menggunakan `shared-ui`.
- [x] Unit test modul Fase 3 (Vitest — Triple-A positif & negatif): seluruh UseCase/Mapper/Validator donasi & kampanye, kalkulasi laporan ISAK 35, dan generator export CSV UTF-8 BOM.
- [x] Pengujian blackbox Fase 3 (`tests/blackbox/phase3.blackbox.spec.ts`): skenario pembuatan kampanye QRIS, verifikasi laporan Jumat & ISAK 35, serta download file export CSV/PDF.

## Fase 4: Portal Publik, Mode Layar TV Masjid 16:9, PWA Mobile/Tablet, & Hardening
- [x] Implementasi `src/app/api/public/*` (`dashboard`, `directory`, `export`) + halaman publik `/public` (`src/app/(public)/public/page.tsx`) dan `/public/[slug]/tv`.
- [x] Implementasi **PWA untuk Mobile & Tablet**:
  - `src/app/manifest.ts` + ikon PWA (`public/icons/*` 192x192, 512x512, maskable, `apple-touch-icon`).
  - `public/sw.js` (caching aset statis & halaman `/offline`, wajib `Network-Only` untuk `/api/auth/*`, `/api/files/*`, `/api/journals/*`, `/api/users/*`).
  - `src/shared/lib/pwa/*` (`registerServiceWorker.ts`, `usePwaInstall.ts`, `useNetworkStatus.ts`) dan komponen `src/shared-ui/components/PwaInstallBanner.tsx` & `OfflineIndicator.tsx`.
  - Pastikan `AppLayout`, `AppTopbar`, dan `AppMobileBottomNav` mendukung `100dvh` & `env(safe-area-inset-*)` pada mode `standalone`.
- [x] Setup Prisma master data & seeder (`prisma/seed/*`) beserta verifikasi log di `prisma/seed/logs/` dan unit test `tests/seed/seeder.spec.ts`.
- [x] Uji menyeluruh (Unit Test & Blackbox): Vitest seluruh modul & blackbox (`tests/blackbox/phase0–4.blackbox.spec.ts`, `role-autonomy.blackbox.spec.ts`, `filesR2.blackbox.spec.ts`), isolasi Role Platform vs Otonomi Keuangan Masjid, verifikasi responsif & PWA, audit 0 raw HTML di `src/sections/*` & 0 pelanggaran Hexagonal di `domain/`, serta `tsc --noEmit` tanpa error.
