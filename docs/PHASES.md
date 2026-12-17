# Execution Checklist per Phase (PHASES.md)

Lacak progres pembangunan Frontend & BFF Next.js secara bertahap. Tandai `[x]` setelah lulus `npx biome check .`, `npm run typecheck`, dan `npm run test`.
Seluruh unit test (Vitest) wajib mengikuti pola **Triple-A (Arrange – Act – Assert)** dengan **case positif & negatif** untuk memvalidasi seluruh proses data, dengan target **100% code coverage** (`npm run test:coverage`).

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
- [x] Unit test fondasi (Vitest — Triple-A positif & negatif): `Result`, `BaseValueObject`, `handleZodError`, `HttpResultHandler`, `CsvExportAdapter`, `apiRequest`, `policyEngine`, `fieldGuard`, `CurrencyField`, dan `proxy`.
- [x] Ekspansi unit test Fase 0 (Triple-A positif & negatif) untuk seluruh utilitas & error boundary hingga mencapai **100% coverage**.
- [x] Pengujian blackbox Fase 0: verifikasi resolusi subdomain tenant, penolakan input float/negatif pada `CurrencyField`, dan redirect proteksi `/dashboard/*` -> `/login` tanpa cookie sesi.

## Fase 1: Modul `auth` & `mosques` (Onboarding, RBAC, & Dashboard Per Role)
- [x] Implementasi modul Hexagonal `src/modules/auth/` + Route Handlers `src/app/api/auth/*` + `_factory.ts`.
- [x] Implementasi halaman `src/app/(public)/` (`login`, `register`, `verify-email`, `forgot-password`, `reset-password`, `change-password`) menggunakan `shared-ui`.
- [x] Implementasi modul `src/modules/mosques/` & `src/modules/users/` (manajemen profil masjid & pengurus DKM).
- [x] Implementasi dashboard per role di `src/app/(protected)/dashboard/components/` (`SuperAdminDashboard`, `KetuaDkmDashboard`, `BendaharaDashboard`, `PengawasDashboard`).
- [x] Unit test modul Fase 1 (Vitest — Triple-A positif & negatif): `LoginUseCase`, `RegisterTenantUseCase`, `auth.validator`, `MosqueSlug`, `MosqueAuthorizationPolicy`, `UserAuthorizationPolicy`, dan `UpdateUserRoleUseCase`.
- [x] Ekspansi unit test Fase 1 (Triple-A positif & negatif) untuk seluruh UseCase, Mapper, Repository, Controller, & Validator (`auth`, `mosques`, `users`) hingga mencapai **100% coverage**.
- [x] Pengujian blackbox Fase 1: skenario end-to-end form login/register, pembatasan akses `OWNER` vs `TREASURER`/`AUDITOR`/`STAFF`, serta tampilan dashboard per role.

## Fase 2: Modul `funds`, `accounts`, & `journals` (Core Keuangan ISAK 35)
- [x] Implementasi Value Object `Money` (integer Rupiah) dan modul `funds` & `accounts` (COA ISAK 35).
- [x] Implementasi modul `journals` (`CreateJournalUseCase`, `ApproveJournalUseCase`, `ReverseJournalUseCase`, `PaginateJournalsUseCase`) yang terhubung ke Golang `ledger-service`.
- [x] Implementasi Atomic Design di `src/sections/journals/` (`atoms/`, `molecules/JournalFormView`, `molecules/JournalTableView`, `organisms/`, `pages/`) — 100% menggunakan `src/shared-ui/components/*`.
- [x] Implementasi private file upload (`/api/files/upload`) & streaming bukti kwitansi (`/api/files/[documentId]`) dengan penyimpanan **Cloudflare R2** (`CloudflareR2StorageService` + `createFileStorageService` fallback lokal), RBAC & `scopeGuard`, lengkap dengan unit test (`CloudflareR2StorageService.spec.ts`, `filesModule.spec.ts`) dan blackbox test (`tests/blackbox/filesR2.blackbox.spec.ts`).
- [x] Integrasi Docker Compose (`docker-compose.yml`), Traefik wildcard subdomain (`<slug>.ltmnukotatangerang.com` tanpa bentrok dengan `takmirdigital` & `api` / `/api/v1/`), external networks (`saas-network` & `saas-db-network`), port `2008` (bebas bentrok dengan backend `2000`–`2007` & portal `4000`), endpoint `/api/health`, `next.config.ts` (R2 `remotePatterns` & `standalone`), serta proteksi `/api/files/*` di `src/proxy.ts`.
- [x] Unit test modul Fase 2 (Vitest — Triple-A positif & negatif, 100% coverage): Value Object `Money`, aturan keseimbangan double-entry, seluruh UseCase/Mapper/Controller (`funds`, `accounts`, `journals`), dan validator jurnal.
- [x] Pengujian blackbox Fase 2: skenario input pemasukan/pengeluaran (termasuk ambang batas `PENDING_APPROVAL`), aksi Reversal jurnal `POSTED`, dan proteksi akses file bukti privat.

## Fase 3: Modul `donations` & `reports` (QRIS, Laporan ISAK 35, & Export)
- [x] Implementasi modul `donations` & `campaigns` terhubung ke Golang `donation-service`.
- [x] Implementasi modul `reports` (Laporan Jumat, Neraca & Aktivitas ISAK 35) + export CSV UTF-8 BOM (`CsvExportAdapter`).
- [x] Implementasi `src/sections/reports/` & `src/sections/donations/` menggunakan `shared-ui`.
- [x] Unit test modul Fase 3 (Vitest — Triple-A positif & negatif, 100% coverage): seluruh UseCase/Mapper/Validator donasi & kampanye, kalkulasi laporan ISAK 35, dan generator export CSV UTF-8 BOM.
- [x] Pengujian blackbox Fase 3: skenario pembuatan kampanye QRIS, verifikasi laporan Jumat & ISAK 35, serta download file export CSV/PDF.

## Fase 4: Portal Publik, Mode Layar TV Masjid 16:9, PWA Mobile/Tablet, & Hardening
- [ ] Implementasi `src/app/api/public/*` (`dashboard`, `directory`, `export`) + halaman publik `src/app/page.tsx` dan `/public/[slug]/tv`.
- [ ] Implementasi **PWA untuk Mobile & Tablet**:
  - `src/app/manifest.ts` + ikon PWA (`public/icons/*` 192x192, 512x512, maskable, `apple-touch-icon`).
  - `public/sw.js` (caching aset statis & halaman `/offline`, wajib `Network-Only` untuk `/api/auth/*`, `/api/files/*`, `/api/journals/*`, `/api/users/*`).
  - `src/shared/lib/pwa/*` (`registerServiceWorker.ts`, `usePwaInstall.ts`, `useNetworkStatus.ts`) dan komponen `src/shared-ui/components/PwaInstallBanner.tsx` & `OfflineIndicator.tsx`.
  - Pastikan `AppLayout`, `AppTopbar`, dan `AppMobileBottomNav` mendukung `100dvh` & `env(safe-area-inset-*)` pada mode `standalone`.
- [ ] Setup Prisma master data & seeder (`prisma/seed/*`) beserta verifikasi log di `prisma/seed/logs/`.
- [ ] Uji menyeluruh (Unit Test & Blackbox): Vitest coverage **100%** seluruh proyek (`statements`, `branches`, `functions`, `lines` dengan pola Triple-A positif & negatif), pengujian blackbox alur publik/Mode Layar TV 16:9 & RBAC/`fieldGuard`, verifikasi responsif & PWA (Mobile `375×812` standalone, Tablet `768×1024` & `1024×768` standalone, Desktop `1440×900` sesuai `docs/DESIGN.md`), Biome check, dan `npm run build` tanpa warning/error.
