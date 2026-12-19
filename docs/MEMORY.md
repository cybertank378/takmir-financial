# Project Memory & Session Log (MEMORY.md)

Catatan konteks aktif antar-sesi AI Agent agar tidak mengulang pekerjaan atau melupakan keputusan terbaru.

---

## Status Saat Ini
- **Fase Aktif:** **Fase 0–7 Selesai (Production-Ready — Seluruh Temuan P0 & P1 `AUDIT.md` Telah Ditutup)**.
- **Backend Dependency:** Golang Microservices API Gateway (`takmir-fund` di `:2000`) sebagai satu-satunya sumber data auth proxy, tenant session enrichment, statistik adopsi, monitoring kesehatan sistem, & keuangan ISAK 35 bagi `takmir-financial`.

## Hal Penting yang Harus Diingat Setiap Sesi
1. **Otonomi Keuangan SaaS & Role Non-Masjid (WAJIB):**
   - `SUPER_ADMIN` dan `ADMIN_LTMNU` **tidak memiliki masjid** (`tenantId: null`) dan **tidak boleh** melihat menu atau mengakses/mengubah data keuangan otonom masjid (`/dashboard/journals`, `/api/journals/*`, `/api/reconciliation/*`, `/api/funds/*`, `/api/accounts/*`, `/api/periods/*`, `/api/files/*`).
   - Keuangan bersifat **otonom** milik masing-masing masjid/musholla (`OWNER`, `TREASURER`, `AUDITOR`, `STAFF` dengan `tenantId: UUID`), yang di-resolve saat login via `GET /api/v1/tenants/session`.
2. **Aturan Role Otonom Hasil Audit (ADR-FE-009):**
   - `STAFF` hanya boleh membuat jurnal berstatus **`DRAFT`** (`/dashboard/journals/create?mode=draft`); posting/submit dilakukan oleh `TREASURER` atau `OWNER`.
   - `OWNER` dapat melakukan **Setujui (`APPROVE`)** maupun **Tolak (`REJECT` + alasan wajib)** pada jurnal `PENDING_APPROVAL`.
   - Tautan Layar TV wajib selalu `/public/${tenantSlug}/tv` (dilarang `/public/tv`).
   - Dilarang menyisakan angka saldo/data hardcoded pada `PengawasDashboardView`, `StaffDashboardView`, atau `MonitoringView`.
3. **Aturan UI Ketat:** Seluruh komponen di `src/sections/*` dan `src/app/*` WAJIB memakai primitif dari `src/shared-ui/components/*.tsx` dengan fokus warna Emerald (`#059669`), serta `AppTopbar` memakai pola `SearchField` + `Bell` + `Avatar` Emerald Popover dengan tombol merah penuh **Keluar**.
4. **Route Handlers Tipis:** Selalu buat `_factory.ts` di setiap folder `src/app/api/<module>/` dan gunakan `runWithRequestContext.ts`.
5. **Immutability Keuangan:** Jurnal `POSTED` serta master `funds`/`accounts` yang sudah bertransaksi tidak boleh di-*hard delete*; gunakan Reversal untuk jurnal dan `is_active: false` untuk master data.
6. **PWA Mobile & Tablet Safety:** Service Worker (`public/sw.js`) wajib `Network-Only` untuk seluruh API sensitif/finansial dan membersihkan seluruh cache (`CLEAR_ALL_CACHES`) saat logout.
7. **Tooling:** Gunakan `npx biome check .` (bukan ESLint) dan `npm run test` (Vitest).

## Log Perubahan Sesi
- **2026-12-19 (Audit Ketahanan Next.js & Microservices `takmir-fund` + Custom Error Pages):**
  1. **Custom Error Boundaries & 404 Page (`src/app/error.tsx`, `src/app/not-found.tsx`, `src/app/(protected)/dashboard/error.tsx`):** Ditambahkan halaman error kustom berbasis `Card` & `Button` (`shared-ui`) agar gangguan SSR/client atau route `404` menampilkan antarmuka pemulihan ramah (*Coba Muat Ulang* / *Kembali ke Dashboard*) dan menjaga keamanan data tanpa *blank screen*.
  2. **Pencegahan `500 TypeError` Envelope Non-Array di Repository:** Diperbaiki `JournalRepository.ts`, `DonationRepository.ts` (`paginateCampaigns`, `paginateDonations`, `paginatePledges`), dan `UserRepository.ts` (`paginate`) agar aman membaca baik `Array` langsung maupun `{ items, total }` dari Golang `takmir-fund` tanpa melempar `TypeError: envelope.data is not iterable`.
  3. **Normalisasi Alias Role `LTMNU_ADMIN` & `ADMIN LTMNU` (`rbacConfig.ts`, `AuthMapper.ts`, `scopeGuard.ts`, `dashboard/page.tsx`):** Mencegah `LTMNU_ADMIN` jatuh ke cabang `default: StaffDashboard` dan mencegah request nyasar ke `/api/journals`.
  4. **Penghapusan Mock/Fallback Statis & Penambahan `Skeleton` / `EmptyState`:** Dihapus `MICROSERVICES_HEALTH` di `SuperAdminDashboardView.tsx` (diganti `Skeleton` + `EmptyState` pada `MicroservicesHealthCard.tsx`), dihapus `buildServiceFallbackList` di `/api/monitoring/health`, dan ditambahkan error handler + tombol *Coba Muat Ulang* pada `MonitoringView.tsx` saat API Gateway `502`/`503`.
- **2026-12-18 (Fase 7B & 7C — Audit Remediation & Full Quality Gate Selesai):** Tuntas seluruh item P0 & P1 `AUDIT.md`: `/dashboard/adoption` (`GetAdoptionStatsUseCase`, `/api/mosques/adoption`), alur `DRAFT` khusus `STAFF` + `SubmitDraftJournalUseCase` (`/api/journals/[id]/submit`), perbaikan link Layar TV `/public/[slug]/tv` + redesign Layar TV 16:9 sesuai referensi, aksi `REJECT` jurnal `PENDING_APPROVAL` (`RejectJournalUseCase`, `/api/journals/[id]/reject`, `RejectJournalModal`), CRUD Pos Dana (`CreateFundUseCase`, `UpdateFundUseCase`, `FundFormModal`), riwayat tutup buku (`ListFiscalPeriodsUseCase`, `/api/periods`, `ClosedPeriodsTableCard`), koneksi API real di `PengawasDashboardView`, `StaffDashboardView`, `MonitoringView`, & `SuperAdminDashboardView` (`/api/monitoring/health`), Self-Service Upgrade Langganan `OWNER` (`/api/mosques/subscription-upgrade`, `SubscriptionUpgradeCard`), serta unit test + `phase7-audit-remediation.blackbox.spec.ts` lulus penuh.
- **2026-12-18 (Fase 7 Docs — Penyempurnaan Seluruh Temuan `AUDIT.md` & Avatar Dropdown Topbar):** Pembaruan menyeluruh ke-9 dokumen (`API.md`, `ARCHITECTURE.md`, `DATABASE.md`, `DECISIONS.md` ADR-FE-009, `DESIGN.md`, `MEMORY.md`, `PHASES.md`, `PRD.md`, `RULES.md`) untuk menutup seluruh temuan P0 & P1 pada `AUDIT.md` (`/dashboard/adoption`, kewenangan `DRAFT` untuk `STAFF`, perbaikan link `/public/[slug]/tv`, aksi `REJECT` jurnal `PENDING_APPROVAL`, CRUD Funds & COA non-destruktif, riwayat periode tutup buku, koneksi data real di `PengawasDashboard`, `StaffDashboard`, & `MonitoringView`, pengajuan self-service upgrade paket bagi `OWNER`, serta paritas Swagger `takmir-fund`).
- **2026-12-18 (Fase 6 — Redesign Login UI & Sinkronisasi Auth BFF Selesai):** Split-Screen Login 5:7, fokus Emerald `TextField`, dual-cookie `takmir_session` + `takmir_ctx`, session enrichment `/api/v1/tenants/session`, dan Smart Redirect lulus seluruh quality gate.
- **2026-12-18 (Fase 5 — Ekspansi Finansial & SaaS Growth Selesai):** Modul Rekonsiliasi Bank, Kwitansi Digital Donatur & Ikrar Donasi Rutin, serta SaaS Feature Gating (`FeatureGate`, `TrialBanner`, `/dashboard/billing`) selesai.
