# Execution Checklist per Phase (PHASES.md)

Lacak progres pembangunan Frontend & BFF Next.js secara bertahap. Tandai `[x]` setelah lulus `npx biome check .`, `npm run typecheck`, dan `npm run test`.
Seluruh unit test (Vitest) wajib mengikuti pola **Triple-A (Arrange – Act – Assert)** dengan **case positif & negatif** untuk memvalidasi seluruh proses data, dengan target **100% code coverage** (`npm run test:coverage`).

---

## Fase 0: Foundation Core, Shared-UI, & Security Kernel
- [x] Inisialisasi Next.js App Router, TypeScript strict, Tailwind CSS, `biome.json`, `vitest.config.ts`, `prisma.config.ts`.
- [x] Implementasi `src/core/base/*`, `src/core/errors/*`, `src/core/utils/*`, `src/shared/lib/api/*`, dan `src/security/*`.
- [x] Bangun seluruh primitif UI inti di `src/shared-ui/components/*` dan `src/shared-ui/layout/*` + `src/proxy.ts`.
- [x] Unit test fondasi (Vitest — Triple-A positif & negatif).

## Fase 1: Modul `auth`, `mosques`, `users`, & UI Role-Based SaaS Separation
- [x] Implementasi modul Hexagonal `auth`, `mosques`, `users` + halaman `(public)/*` & `(protected)/*`.
- [x] Pemisahan UI & RBAC 6 Role SaaS (`SUPER_ADMIN`, `ADMIN_LTMNU` pada Platform Workspace `tenantId: null` vs `OWNER`, `TREASURER`, `AUDITOR`, `STAFF` pada Autonomous Tenant Workspace).
- [x] Unit test & blackbox isolasi role SaaS.

## Fase 2: Modul `funds`, `accounts`, & `journals` (Core Keuangan ISAK 35 Otonom Masjid)
- [x] Value Object `Money` (integer Rupiah), modul `funds`, `accounts` (COA ISAK 35), `journals` (`Create`, `Approve`, `Reverse`, `Paginate`, `CloseFiscalPeriod`), dan private file streaming `/api/files/[documentId]`.
- [x] Unit test & blackbox Fase 2.

## Fase 3: Modul `donations` & `reports` (QRIS, Laporan ISAK 35, & Export)
- [x] Modul `donations` & `campaigns`, modul `reports` (Laporan Jumat, Posisi Keuangan & Aktivitas ISAK 35, Export CSV UTF-8 BOM & PDF).
- [x] Unit test & blackbox Fase 3.

## Fase 4: Portal Publik, Mode Layar TV Masjid 16:9, PWA Mobile/Tablet, & Hardening
- [x] Portal publik multi-halaman, sanitasi `PublicFieldSanitizer`, Mode Layar TV `/public/[slug]/tv`, PWA (`manifest.ts`, `public/sw.js` `Network-Only` finansial, `PwaInstallBanner`, `OfflineIndicator`), dan Prisma seeder.
- [x] Unit test & blackbox Fase 4.

## Fase 5: Ekspansi Finansial & SaaS Growth (Adaptasi AmanahMasjid)
- [x] Modul Rekonsiliasi Bank (`src/modules/reconciliation/` & `/dashboard/reconciliation`).
- [x] Kwitansi Digital Donatur & Ikrar Donasi Rutin (`PledgeEntity`, `/api/donations/[id]/receipt`, `/api/pledges`).
- [x] SaaS Feature Gating & Billing (`FeatureGate.tsx`, `TrialBanner.tsx`, `/dashboard/billing`).
- [x] Unit test & blackbox Fase 5.

## Fase 6: Redesign Login UI & Sinkronisasi Kontrak Auth Golang (`takmir-fund`)
- [x] Backend Golang (`GET /api/v1/tenants/session` & `GET /api/v1/public/{slug}/identity`) + sinkronisasi BFF dual-cookie (`takmir_session` + `takmir_ctx`).
- [x] Redesign UI Login Split-Screen 5:7 (`AuthShellCard`, `AuthHeroCard`, `TenantContextBadge`, fokus Emerald `TextField`) & Smart Redirect.
- [x] Quality Gate Fase 6 (`phase6-auth-login.blackbox.spec.ts` + `npm run build`).

## Fase 7: Penyelesaian Audit Kesiapan Produksi End-to-End (`AUDIT.md` Remediation & Full Backend Parity)
- [x] **P0.1 — Halaman Statistik Adopsi Wilayah (`/dashboard/adoption`):**
  - Buat endpoint BFF `GET /api/mosques/adoption` (-> `GET /api/v1/tenants/adoption-stats`) dan halaman `src/app/(protected)/dashboard/adoption/page.tsx` + `AdoptionStatsSection.tsx` (khusus `ADMIN_LTMNU` & `SUPER_ADMIN`, 100% `shared-ui`) agar tidak ada rute sidebar yang `404`.
- [x] **P0.2 — Perbaikan `StaffDashboardView.tsx` & Izin `DRAFT` Role `STAFF` (ADR-FE-009):**
  - Perbaiki tautan tombol Layar TV di `StaffDashboardView.tsx` menjadi `/public/${tenantSlug}/tv` (hapus referensi statis `/public/tv`).
  - Perbarui `JournalAuthorizationPolicy`, `CreateJournalUseCase`, dan `JournalFormView` agar `STAFF` diizinkan mencatat transaksi khusus berstatus **`DRAFT`** (`/dashboard/journals/create?mode=draft`), serta tambahkan `SubmitDraftJournalUseCase` (`POST /api/journals/[id]/submit`) khusus `TREASURER` & `OWNER`.
- [x] **P1.1 — Aksi Tolak (`REJECT`) Pengeluaran `PENDING_APPROVAL`:**
  - Tambahkan `RejectJournalUseCase`, validator Zod (`rejectionReason` minimal 5 karakter), BFF `POST /api/journals/[id]/reject`, dan `RejectJournalModal.tsx` pada `KetuaDkmDashboardView` serta halaman detail jurnal `/dashboard/journals/[id]`.
- [x] **P1.2 — Koneksi Data Real pada `PengawasDashboardView`, `StaffDashboardView`, & `MonitoringView`:**
  - Hapus seluruh angka/daftar hardcoded di `PengawasDashboardView.tsx` dan `StaffDashboardView.tsx`; hubungkan ke `useFundsApi`, `useJournalApi`, dan `useReportApi` dengan `Skeleton` & `EmptyState`.
  - Buat BFF `GET /api/monitoring/health` (-> `GET /api/v1/system/health`) dan hubungkan `MonitoringView.tsx` serta panel kesehatan di `SuperAdminDashboard` ke status & latensi real-time.
- [x] **P1.3 — Kelengkapan Master Dana ISAK 35, Riwayat Tutup Buku, & Self-Service Upgrade `OWNER`:**
  - Tambahkan `CreateFundUseCase`, `UpdateFundUseCase` (tambah & nonaktifkan pos dana non-sistem), BFF `POST /api/funds` & `PATCH /api/funds/[id]`, serta `FundFormModal.tsx` di `/dashboard/funds`.
  - Tambahkan `ListFiscalPeriodsUseCase` (`GET /api/periods` -> `GET /api/v1/ledger/periods`) dan tampilkan tabel **Riwayat Periode Tutup Buku** di dashboard/laporan.
  - Tambahkan fitur pengajuan *Self-Service Upgrade Paket* (`POST /api/mosques/subscription-upgrade`) bagi `OWNER` di halaman Profil Masjid, serta terapkan desain final `AppTopbar.tsx` (Emerald Avatar Popover + tombol merah penuh `Keluar`).
- [x] **P1.4 — Paritas Penuh Backend Golang (`takmir-fund`) & OpenAPI:**
  - Pastikan seluruh endpoint di `docs/API.md` (`funds` POST/PATCH/summary, `accounts` POST/PATCH, `journals/{id}/reject` & `submit`, `ledger/periods` GET, `ledger/reconciliation/*`, `donations/pledges`, `donations/{id}/receipt`, `tenants/adoption-stats`, `tenants/me/subscription-upgrade`, dan `system/health`) aktif di Golang microservices dan terdokumentasi di `api/openapi/openapi.yaml`.
- [x] **Quality Gate Fase 7:**
  - Unit test Vitest (pola Triple-A positif & negatif, 100% coverage pada perubahan) + `tests/blackbox/phase7-audit-remediation.blackbox.spec.ts` + `npx biome check .`, `npm run typecheck`, `npm run test`, dan `npm run build` lulus bersih.
