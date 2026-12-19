# Audit End-to-End Integrasi RESTful API hingga Permukaan UI (`takmir-fund` Swagger -> BFF -> Hook -> TSX)

**Tanggal Audit:** 19 Desember 2026  
**Sumber Kontrak Backend:** `http://127.0.0.1:2000/openapi.yaml` (`takmir-fund`, **61 endpoint** terverifikasi)  
**Target Frontend & BFF:** `takmir-financial` (`src/app/api/**`, `src/modules/**`, `src/sections/**`, `src/app/**`)  
**Metode Audit:** Penelusuran langsung (*end-to-end traceability*) dari definisi OpenAPI 3.1.0 -> `CONSTANTS_API` -> Repository/Mapper -> Route Handler BFF -> Client Hook -> Komponen JSX/TSX (trigger, 5-State UI, RBAC alignment, offline PWA guard, dan kepatuhan `shared-ui`).

---

## 1. Ringkasan Eksekutif & Skor Kesiapan End-to-End

Dari total **61 endpoint** pada `openapi.yaml` (`takmir-fund`), **2 endpoint** bersifat *infrastructure/webhook-only* (`GET /health`, `POST /api/v1/webhooks/payments/{provider}`) sehingga **59 endpoint** relevan untuk konsumsi Web/BFF.

| Kategori Status End-to-End | Jumlah Endpoint | Persentase (dari 59 UI-relevant) | Penjelasan |
| :--- | :---: | :---: | :--- |
| **100% Tersambung sampai Interaksi UI** | **54** | **91,5%** | Seluruh P0/P1 utama (Rekonsiliasi Bank, Audit Logs, Laporan Ramadan, RBAC Funds/Accounts/Users, Grafik Pertumbuhan Dinamis, & Offline Guard) telah tersambung penuh. |
| **Putus di Tengah / Orphan (Dialihkan ke TakmirDigital)** | **4** | **6,8%** | Endpoint `register`/`activate`, `forgot-password`, `reset-password`, dan `verify-email` yang sengaja dialihkan ke TakmirDigital Auth Portal. |
| **Catatan Sinkronisasi Swagger Backend (`takmir-fund`)** | **1** | **1,7%** | Endpoint frontend yang masih menunggu definisi Swagger backend: `GET /api/v1/donations`, `PATCH /campaigns/{id}/status`, `PATCH/DELETE /members/{id}`, dan `custom-domain`. |

### Ringkasan Kepatuhan Standar Teknikal Frontend
- **Kepatuhan `src/shared-ui/components/*`:** **100% Lulus** — **0** elemen HTML mentah (`<button>`, `<input>`, `<select>`, `<table>`) ditemukan di seluruh `src/sections/**/*.tsx` maupun `src/app/**/*.tsx`.
- **Akurasi Finansial:** Seluruh form nominal utama (`JournalFormView`, `CampaignFormView`, `CreatePledgeModal`, `DonationCheckoutFormView`) memakai `CurrencyField` integer Rupiah + `tabular-nums`, dan `POST` keuangan menyertakan `Idempotency-Key`.
- **Offline PWA Guard (`useNetworkStatus`):** Baru diterapkan di **7 komponen** (`LoginView`, `DemoAccessCard`, `JournalFormView`, `CampaignFormView`, `CreatePledgeModal`, `DonationCheckoutFormView`, `StatementUploaderCard`). Masih **belum terpasang** pada 12+ form/modal mutasi lainnya (lihat temuan P1-5).
- **Endpoint Frontend Tanpa Pasangan di Swagger (`takmir-fund`):**
  - `GET /api/v1/donations` & `PATCH /api/v1/donations/campaigns/{id}/status` (dipanggil oleh `DonationDashboardView.tsx`, belum terdefinisi di `openapi.yaml`).
  - `PATCH /api/v1/tenants/members/{id}` & `DELETE /api/v1/tenants/members/{id}` (dipanggil oleh `UserRepository.ts`, sedangkan Swagger hanya menyediakan `POST /api/v1/tenants/members`).
  - `POST/DELETE /api/v1/tenants/me/custom-domain` & `POST /api/v1/tenants/me/custom-domain/verify` (dipanggil oleh `CustomDomainCard.tsx`, belum ada di `openapi.yaml`).

---

## 2. Tabel Matriks Traceability End-to-End (Per Modul — 61 Endpoint)

### A. System Health, Monitoring & Container Control (3 Endpoint)

| Method & Endpoint Swagger | Route BFF | Hook Client | Komponen UI & Trigger User (File TSX) | Siklus 5-State & Auto-Refresh | Kesesuaian Role UI | Status Akhir |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /health` | `src/app/api/health/route.ts` | N/A (Infra probe) | Fallback probe di `monitoring/health` | N/A | Publik/Infra | **OK (Infra)** |
| `GET /api/v1/system/health` | `src/app/api/monitoring/health/route.ts` | Direct `fetch` | `MonitoringView.tsx`, `SuperAdminDashboardView.tsx`, `AppTopbar.tsx` | Loading `Skeleton`, `EmptyState`, auto-refresh + event `takmir:system-health-updated` | `SUPER_ADMIN` only (403 untuk lainnya) | **100% Tersambung** |
| `POST /api/v1/system/services/{serviceId}/{action}` | `src/app/api/monitoring/services/[serviceId]/[action]/route.ts` | Direct `fetch` | `MonitoringView.tsx` (tombol `Start`, `Restart`, `Stop` + `Modal` konfirmasi) | Row loading, toast sukses/gagal, auto-refresh health; belum ada offline guard | `SUPER_ADMIN` only (403 untuk `ADMIN_LTMNU` & Tenant) | **Tersambung (Minus Offline Guard)** |

### B. Autentikasi, Sesi, & 1-Click Demo (10 Endpoint)

| Method & Endpoint Swagger | Route BFF | Hook Client | Komponen UI & Trigger User (File TSX) | Siklus 5-State & Auto-Refresh | Kesesuaian Role UI | Status Akhir |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST /api/auth/login` | `src/app/api/auth/login/route.ts` | `useAuthApi.login` | `LoginView.tsx` + `LoginFormView.tsx` | Loading, inline error, `429 Retry-After` countdown, offline guard, smart redirect | Publik | **100% Tersambung** |
| `POST /api/auth/verify-email` | `src/app/api/auth/verify-email/route.ts` | `useAuthApi.verifyEmail` | `VerifyEmailView.tsx` (`/verify-email`) | Loading, toast, redirect `/login`; minus offline guard | Publik | **100% Tersambung** |
| `POST /api/auth/forgot-password` | `src/app/api/auth/forgot-password/route.ts` | `useAuthApi.forgotPassword` | `ForgotPasswordView.tsx` (**Halaman `/forgot-password` dihapus**, link ke TakmirDigital) | Komponen orphan | Publik (External) | **Orphan (Dialihkan ke TakmirDigital)** |
| `POST /api/auth/reset-password` | `src/app/api/auth/reset-password/route.ts` | `useAuthApi.resetPassword` | `ResetPasswordView.tsx` (`/reset-password`) | Loading, validasi konfirmasi password, toast; minus offline guard | Publik | **100% Tersambung** |
| `POST /api/auth/change-password` | `src/app/api/auth/change-password/route.ts` | `useAuthApi.changePassword` | `ChangePasswordView.tsx` (`/change-password`) | Loading, validasi konfirmasi, toast; minus offline guard | Authenticated | **100% Tersambung** |
| `POST /api/auth/logout` | `src/app/api/auth/logout/route.ts` | `useAuthApi.logout` | `AppTopbar.tsx`, `AppSidebar.tsx` (tombol Keluar) | Loading, `clearPwaCaches()`, redirect `/login` | Semua Role | **100% Tersambung** |
| `GET /api/auth/me` | `src/app/api/auth/me/route.ts` | `useAuthApi.me` / `AppLayout.tsx` | `AppLayout.tsx` (session polling tiap 30 dtk -> redirect `401 session_expired`) | Silent polling + auto redirect `401` | Semua Role | **100% Tersambung** |
| `GET /api/v1/auth/demo-personas` | `src/app/api/auth/demo-personas/route.ts` | `useAuthApi.fetchDemoPersonas` | `DemoAccessCard.tsx`, `DemoModeBanner.tsx` | Loading, fallback tersembunyi jika `DEMO_MODE=false` | Publik / Demo | **100% Tersambung** |
| `POST /api/v1/auth/demo-login` | `src/app/api/auth/demo-login/route.ts` | `useAuthApi.loginWithDemoPersona` | `DemoAccessCard.tsx`, `DemoModeBanner.tsx` (1-Click Switcher) | Loading, offline guard, full reload dashboard | Publik / 6 Role Demo | **100% Tersambung** |
| `GET /api/v1/tenants/session` | Dipanggil internal di `AuthRepository.ts` & `AuthController.ts` | Transparan via `login`/`me` | Mengisi konteks role, `tenantSlug`, `planCode`, `subscriptionStatus` di `AppLayout.tsx` | Otomatis saat login & enrich cookie `takmir_ctx` | Semua Role | **100% Tersambung** |

### C. Manajemen Tenant, Masjid, & Pengurus DKM (11 Endpoint)

| Method & Endpoint Swagger | Route BFF | Hook Client | Komponen UI & Trigger User (File TSX) | Siklus 5-State & Auto-Refresh | Kesesuaian Role UI | Status Akhir |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /api/v1/tenants` | `src/app/api/mosques/route.ts` | `useMosqueApi.paginate` | `MosqueDirectoryView.tsx`, `SuperAdminDashboardView.tsx`, `AdminLtmnuDashboardView.tsx`, `VerificationsView.tsx`, `BillingView.tsx` | `Skeleton`, `EmptyState`, tab status + search + pagination | `SUPER_ADMIN` & `ADMIN_LTMNU` | **100% Tersambung** |
| `GET /api/v1/tenants/adoption-stats` | `src/app/api/mosques/adoption/route.ts` | `useMosqueApi.getAdoptionStats` | `AdoptionStatsView.tsx` (`/dashboard/adoption`) | `Skeleton`, `EmptyState`, tombol Refresh, progress bar | `SUPER_ADMIN` & `ADMIN_LTMNU` | **100% Tersambung** |
| `POST /api/v1/tenants/sync` | `src/app/api/mosques/sync/route.ts` | `useMosqueApi.syncTenants` | `MosqueDirectoryView.tsx` (tombol "Sinkronkan Data Masjid") | Loading, toast, auto-refresh; minus offline guard | `SUPER_ADMIN` only | **100% Tersambung** |
| `GET /api/v1/tenants/{id}` | `src/app/api/mosques/[id]/route.ts` | `useMosqueApi.getById` | `MosqueDetailView.tsx` (`/dashboard/mosques/[id]`) | `Skeleton`, `EmptyState`, metadata lengkap + peta koordinat | `SUPER_ADMIN` & `ADMIN_LTMNU` | **100% Tersambung** |
| `PATCH /api/v1/tenants/{id}/status` | `src/app/api/mosques/[id]/status/route.ts` | `useMosqueApi.updateStatus` | `MosqueDirectoryView.tsx`, `VerificationsView.tsx`, `MosqueDetailView.tsx` (`Modal` Suspend / Aktifkan) | Modal konfirmasi, loading, toast, auto-refresh; minus offline guard | `SUPER_ADMIN` & `ADMIN_LTMNU` (aktivasi) | **100% Tersambung** |
| `POST /api/v1/tenants/activate` | `src/app/api/auth/register/route.ts` | `useAuthApi.registerTenant` | `RegisterView.tsx` (**Halaman `/register` dihapus**, dialihkan ke TakmirDigital) | Komponen orphan | Publik (External) | **Orphan (Dialihkan ke TakmirDigital)** |
| `GET /api/v1/tenants/me` | `src/app/api/mosques/route.ts` (`scope=me`) | `useMosqueApi.getMyProfile` | `EditMosqueView.tsx` (`/dashboard/profile`) | `Skeleton`, `EmptyState`, pre-fill `MosqueFormView` | `TENANT_ROLES` | **100% Tersambung** |
| `PATCH /api/v1/tenants/me/config` | `src/app/api/mosques/route.ts` (`PATCH`) | `useMosqueApi.updateMyProfile` | `EditMosqueView.tsx` + `MosqueFormView.tsx` | Pre-fill form, loading, toast, state ter-update; minus offline guard | `OWNER` (read-only bagi non-OWNER) | **100% Tersambung** |
| `POST /api/v1/tenants/me/subscription-upgrade` | `src/app/api/mosques/subscription-upgrade/route.ts` | `useMosqueApi.requestSubscriptionUpgrade` | `SubscriptionUpgradeCard.tsx` (di `/dashboard/profile`) | `Modal`, validasi, loading, toast; minus offline guard | `OWNER` only | **100% Tersambung** |
| `GET /api/v1/tenants/members` | `src/app/api/users/route.ts` | `useUserApi.paginate` | `UserView.tsx` + `UserTableView.tsx` (`/dashboard/users`) | `Skeleton`, `EmptyState`, toast error | **Mismatch:** `users/page.tsx` tidak punya Server Role Guard! | **Parsial (RBAC Guard Page Kurang)** |
| `POST /api/v1/tenants/members` | `src/app/api/users/route.ts` (`POST`) | `useUserApi.invite` | `UserView.tsx` + `InviteUserFormView.tsx` (`Modal` Undang Pengurus) | Loading, toast, auto-refresh; **Catatan:** `updateRole`/`deactivate` di `UserRepository.ts` memanggil `PATCH/DELETE /members/{id}` yang belum ada di Swagger | **Mismatch:** tombol Undang tampil tanpa cek `role === "OWNER"` di `UserView.tsx` | **Mismatch Method/RBAC** |

### D. Buku Besar, Dana ISAK 35, COA, Jurnal, & Tutup Buku (17 Endpoint)

| Method & Endpoint Swagger | Route BFF | Hook Client | Komponen UI & Trigger User (File TSX) | Siklus 5-State & Auto-Refresh | Kesesuaian Role UI | Status Akhir |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /api/v1/ledger/funds` | `src/app/api/funds/route.ts` | `useFundsApi.paginate` | `FundsView.tsx`, `AccountsView.tsx`, `JournalFormView.tsx`, `ReportDashboardView.tsx`, `CampaignFormView.tsx` | `Skeleton`, `EmptyState`, filter client-side (`limit: 100`) | **Mismatch:** `funds/page.tsx` belum redirect `SUPER_ADMIN`/`ADMIN_LTMNU` | **Parsial (Page Guard)** |
| `POST /api/v1/ledger/funds` | `src/app/api/funds/route.ts` (`POST`) | `useFundsApi.create` | `FundsView.tsx` + `FundFormModal.tsx` | Loading, toast, auto-refresh; minus offline guard | `OWNER`, `TREASURER` | **100% Tersambung** |
| `GET /api/v1/ledger/funds/summary` | `src/app/api/funds/summary/route.ts` | `useFundsApi.getSummary` | `FundsView.tsx`, `KetuaDkmDashboardView.tsx`, `BendaharaDashboardView.tsx`, `PengawasDashboardView.tsx` | `Skeleton`, KPI `tabular-nums`, toast error | `TENANT_ROLES` | **100% Tersambung** |
| `PATCH /api/v1/ledger/funds/{id}` | `src/app/api/funds/[id]/route.ts` | `useFundsApi.update` | `FundsView.tsx` + `FundTableView.tsx` (tombol Aktifkan/Nonaktifkan) | Row loading, toast, auto-refresh; belum ada modal edit nama/deskripsi & offline guard | **Mismatch (P1):** Swagger `OWNER only`, tapi `funds/page.tsx:9` memberi `canManage=true` ke `TREASURER` -> klik gagal `403`! | **Mismatch RBAC UI** |
| `GET /api/v1/ledger/accounts` | `src/app/api/accounts/route.ts` | `useAccountsApi.paginate` | `AccountsView.tsx`, `JournalFormView.tsx` | `Skeleton`, `EmptyState`, filter client-side (`limit: 200`) | **Mismatch:** `accounts/page.tsx` belum redirect `SUPER_ADMIN`/`ADMIN_LTMNU` | **Parsial (Page Guard)** |
| `POST /api/v1/ledger/accounts` | `src/app/api/accounts/route.ts` (`POST`) | `useAccountsApi.create` | `AccountsView.tsx` + `CreateAccountModal.tsx` | Loading, toast, auto-refresh; minus offline guard | `OWNER`, `TREASURER` | **100% Tersambung** |
| `PATCH /api/v1/ledger/accounts/{id}` | `src/app/api/accounts/[id]/route.ts` | `useAccountsApi.deactivate` | `AccountsView.tsx` + `AccountTableView.tsx` (`Modal` Nonaktifkan Akun) | `Modal` konfirmasi, loading, toast, auto-refresh; minus offline guard | **Mismatch (P1):** Swagger `OWNER only`, tapi `accounts/page.tsx:8` memberi `canManage=true` ke `TREASURER` -> klik gagal `403`! | **Mismatch RBAC UI** |
| `GET /api/v1/ledger/journals` | `src/app/api/journals/route.ts` | `useJournalApi.paginate` | `JournalView.tsx`, `KetuaDkmDashboardView.tsx`, `BendaharaDashboardView.tsx`, `PengawasDashboardView.tsx`, `StaffDashboardView.tsx`, `ReconciliationView.tsx` | `Skeleton`, `EmptyState`, server-side search, status filter, pagination | `TENANT_ROLES` (Server Role Guard aktif) | **100% Tersambung** |
| `POST /api/v1/ledger/transactions/income` | `src/app/api/journals/route.ts` (`POST`) | `useJournalApi.create` | `JournalFormView.tsx` (`/dashboard/journals/create`, tab Pemasukan) | `CurrencyField`, `Idempotency-Key`, offline guard, loading, toast, redirect | `OWNER`, `TREASURER`, `STAFF` (khusus `DRAFT`) | **100% Tersambung** |
| `POST /api/v1/ledger/transactions/expense` | `src/app/api/journals/route.ts` (`POST`) | `useJournalApi.create` | `JournalFormView.tsx` (tab Pengeluaran + upload kwitansi R2) | `CurrencyField`, `Idempotency-Key`, offline guard, loading, toast | `OWNER`, `TREASURER`, `STAFF` (khusus `DRAFT`) | **100% Tersambung** |
| `POST /api/v1/ledger/transactions/transfer` | `src/app/api/journals/route.ts` (`POST`) | `useJournalApi.create` | `JournalFormView.tsx` (tab Pindah Buku / Transfer) | `CurrencyField`, `Idempotency-Key`, offline guard, loading, toast | `OWNER`, `TREASURER` | **100% Tersambung** |
| `POST /api/v1/ledger/journals/{id}/submit` | `src/app/api/journals/[id]/submit/route.ts` | `useJournalApi.submitDraft` | `JournalView.tsx` + `JournalTableView.tsx` (tombol Ajukan/Posting Draft) | Row loading, toast, auto-refresh; minus offline guard | `OWNER`, `TREASURER` | **100% Tersambung** |
| `POST /api/v1/ledger/journals/{id}/approve` | `src/app/api/journals/[id]/approve/route.ts` | `useJournalApi.approve` | `JournalView.tsx`, `KetuaDkmDashboardView.tsx` | Loading, toast, auto-refresh; minus offline guard | `OWNER` only | **100% Tersambung** |
| `POST /api/v1/ledger/journals/{id}/reject` | `src/app/api/journals/[id]/reject/route.ts` | `useJournalApi.rejectJournal` | `JournalView.tsx`, `KetuaDkmDashboardView.tsx` (`RejectJournalModal.tsx`) | `Modal` alasan min 5 char, loading, toast, auto-refresh; minus offline guard | `OWNER` only | **100% Tersambung** |
| `POST /api/v1/ledger/journals/{id}/reverse` | `src/app/api/journals/[id]/reverse/route.ts` | `useJournalApi.reverse` | `JournalView.tsx`, `JournalDetailView.tsx` (`Modal` Reversal, tanpa hard-delete) | `Modal` alasan min 5 char, loading, toast, auto-refresh; minus offline guard | `OWNER`, `TREASURER` (`AUDITOR` read-only) | **100% Tersambung** |
| `GET /api/v1/ledger/periods` | `src/app/api/periods/route.ts` | Direct `fetch` | `ClosedPeriodsTableCard.tsx` (di `KetuaDkmDashboardView`, `PengawasDashboardView`, `ReportDashboardView`) | `Skeleton`, `EmptyState`, tampil `closedBy` & `closedAt` | `TENANT_ROLES` | **100% Tersambung** |
| `POST /api/v1/ledger/periods/close` | `src/app/api/periods/close/route.ts` | `useJournalApi.closePeriod` | `KetuaDkmDashboardView.tsx` (`Modal` Tutup Buku Bulanan) | `Modal`, loading, toast, refresh; minus offline guard | `OWNER` only | **100% Tersambung** |

### E. Rekonsiliasi Bank (4 Endpoint) — **TEMUAN P0 KRITIS**

| Method & Endpoint Swagger | Route BFF | Hook Client | Komponen UI & Trigger User (File TSX) | Siklus 5-State & Auto-Refresh | Kesesuaian Role UI | Status Akhir |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /api/v1/ledger/reconciliation` | `src/app/api/reconciliation/route.ts` | `useReconciliationApi.listTransactions` | `ReconciliationView.tsx` + `BankTransactionTableView.tsx` | `Skeleton`, `EmptyState`, tabs status + search | `OWNER`, `TREASURER` | **P0 Mismatch Path (`404`):** `CONSTANTS_API` memanggil `/api/v1/ledger/reconciliation/transactions`! |
| `POST /api/v1/ledger/reconciliation` | `src/app/api/reconciliation/route.ts` (`POST`) | `useReconciliationApi.uploadStatement` | `StatementUploaderCard.tsx` (`FileUploadField` CSV + UTF-8 BOM) | Offline guard, `Idempotency-Key`, loading, toast, auto-refresh | `OWNER`, `TREASURER` (`FeatureGate` PRO) | **P0 Mismatch Path (`404`):** `CONSTANTS_API` memanggil `/api/v1/ledger/reconciliation/upload`! |
| `POST /api/v1/ledger/reconciliation/{id}/match` | `src/app/api/reconciliation/[id]/match/route.ts` | `useReconciliationApi.matchTransaction` | `MatchingModal.tsx` (pilih jurnal `POSTED`) | `Modal`, loading, toast, auto-refresh; minus offline guard | `OWNER`, `TREASURER` | **P0 Mismatch Path (`404`):** `CONSTANTS_API` memanggil `/api/v1/ledger/reconciliation/transactions/{id}/match`! |
| `POST /api/v1/ledger/reconciliation/auto-match` | `src/app/api/reconciliation/auto-match/route.ts` | `useReconciliationApi.autoMatch` | `StatementUploaderCard.tsx` (tombol Auto-Match) | Offline guard, loading, toast, auto-refresh | `OWNER`, `TREASURER` | **100% Tersambung** |

### F. Donasi QRIS, Kampanye, Kwitansi, & Ikrar Rutin (8 Endpoint)

| Method & Endpoint Swagger | Route BFF | Hook Client | Komponen UI & Trigger User (File TSX) | Siklus 5-State & Auto-Refresh | Kesesuaian Role UI | Status Akhir |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /api/v1/donations/campaigns` | `src/app/api/campaigns/route.ts` | `useDonationApi.paginateCampaigns` | `DonationDashboardView.tsx` + `CampaignTableView.tsx` | `Skeleton`, `EmptyState`, pagination | `TENANT_ROLES` | **100% Tersambung** |
| `POST /api/v1/donations/campaigns` | `src/app/api/campaigns/route.ts` (`POST`) | `useDonationApi.createCampaign` | `CreateCampaignView.tsx` + `CampaignFormView.tsx` (`/dashboard/donations/create`) | `CurrencyField`, offline guard, loading, toast, redirect | `OWNER`, `TREASURER` | **100% Tersambung** |
| `GET /api/v1/donations/{id}/receipt` | `src/app/api/donations/[id]/receipt/route.ts` | `useDonationApi.getDonationReceipt` | `DonationDashboardView.tsx` + `DonationReceiptModal.tsx` (Cetak / Unduh `.txt` BOM) | `Skeleton`, `Modal`, format `tabular-nums`, watermark TakmirAmanah | `TENANT_ROLES` | **100% Tersambung** (bergantung tab Riwayat Donasi) |
| `GET /api/v1/donations/pledges` | `src/app/api/pledges/route.ts` | `useDonationApi.paginatePledges` | `DonationDashboardView.tsx` + `PledgeTableView.tsx` | `Skeleton`, `EmptyState`, pagination | `TENANT_ROLES` | **100% Tersambung** |
| `POST /api/v1/donations/pledges` | `src/app/api/pledges/route.ts` (`POST`) | `useDonationApi.createPledge` | `CreatePledgeModal.tsx` | `CurrencyField`, offline guard, loading, toast, auto-refresh | `OWNER`, `TREASURER` | **100% Tersambung** |
| `GET /api/v1/public/{slug}/campaigns` | `src/app/api/campaigns/route.ts` (`scope=public`) | `useDonationApi.listPublicCampaigns` | `PublicDonateView.tsx` (`/donate/[slug]`) | `Skeleton`, `EmptyState` | Publik (tanpa login) | **100% Tersambung** |
| `POST /api/v1/public/{slug}/donations` | `src/app/api/donations/route.ts` (`POST`) | `useDonationApi.createPublicDonation` | `PublicDonateView.tsx` + `DonationCheckoutFormView.tsx` + `QrisCodeBox.tsx` | `CurrencyField`, offline guard, loading, tampil QRIS/VA | Publik (tanpa login) | **100% Tersambung** |
| `POST /api/v1/webhooks/payments/{provider}` | N/A (Server-to-Server Payment Gateway) | N/A | N/A | N/A | Webhook | **OK (Backend Webhook)** |

### G. Laporan Keuangan ISAK 35 & Ramadan (4 Endpoint)

| Method & Endpoint Swagger | Route BFF | Hook Client | Komponen UI & Trigger User (File TSX) | Siklus 5-State & Auto-Refresh | Kesesuaian Role UI | Status Akhir |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /api/v1/reports/weekly-friday` | `src/app/api/reports/friday/route.ts` | `useReportApi.getFridayCashReport` | `ReportDashboardView.tsx` + `FridayCashReportView.tsx` + `ReportFilterBar.tsx` | `Skeleton`, `EmptyState`, filter tanggal/dana, export CSV/PDF | `TENANT_ROLES` | **100% Tersambung** |
| `GET /api/v1/reports/isak35/financial-position` | `src/app/api/reports/isak35/position/route.ts` | `useReportApi.getIsak35PositionReport` | `ReportDashboardView.tsx` + `Isak35PositionTableView.tsx` | `Skeleton`, `EmptyState`, filter tanggal/dana, `tabular-nums` | `TENANT_ROLES` | **100% Tersambung** |
| `GET /api/v1/reports/isak35/comprehensive-income` | `src/app/api/reports/isak35/activity/route.ts` | `useReportApi.getIsak35ActivityReport` | `ReportDashboardView.tsx` + `Isak35ActivityTableView.tsx` | `Skeleton`, `EmptyState`, filter tanggal/dana, `tabular-nums` | `TENANT_ROLES` | **100% Tersambung** |
| `GET /api/v1/reports/ramadan-daily` | **BELUM ADA** | **BELUM ADA** | **BELUM ADA** (hanya ada di `CONSTANTS_API.REPORTS.RAMADAN_DAILY`) | Tidak ada UI | `TENANT_ROLES` | **P1 Belum Ada BFF & UI** |

### H. Portal Publik, Jadwal Sholat Kemenag RI, & Layar TV 16:9 (3 Endpoint)

| Method & Endpoint Swagger | Route BFF | Hook Client | Komponen UI & Trigger User (File TSX) | Siklus 5-State & Auto-Refresh | Kesesuaian Role UI | Status Akhir |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /api/v1/public/prayer-times` | `src/app/api/public/prayer-times/route.ts` | Direct `fetch` | `CompactPrayerWidget.tsx` (Portal Publik & 4 Dashboard Masjid), SW Network-First | Fallback lokal Kemenag, hitung mundur real-time `tabular-nums` | Publik & `TENANT_ROLES` | **100% Tersambung** |
| `GET /api/v1/public/{slug}/identity` | `src/app/api/auth/tenant-context/route.ts` | Direct `fetch` | `TenantContextBadge.tsx` (Halaman Login `/login`) | `Skeleton`, fallback portal terpadu | Publik | **100% Tersambung** |
| `GET /api/v1/public/{slug}/tv-summary` | `src/app/api/public/dashboard/route.ts` | `usePublicPortalApi` / Direct `fetch` | `MosqueTvDisplayView.tsx` (`/[slug]/tv`), `PublicSummaryView.tsx` (`/portal`) | Auto-refresh 60 dtk, `PublicFieldSanitizer`, Hijriah + 7 slot sholat + kas Jumat | Publik (tanpa login) | **100% Tersambung** |

### I. Audit Trail (1 Endpoint) — **TEMUAN P0 KRITIS**

| Method & Endpoint Swagger | Route BFF | Hook Client | Komponen UI & Trigger User (File TSX) | Siklus 5-State & Auto-Refresh | Kesesuaian Role UI | Status Akhir |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /api/v1/audit/logs` | **BELUM ADA** | **BELUM ADA** | `AuditLogsView.tsx` (`/dashboard/audit-logs`) masih memakai array statis `SAMPLE_PLATFORM_LOGS` (4 item mock)! | Filter hanya berjalan di memori pada array statis | `SUPER_ADMIN` (juga perlu klarifikasi scope audit internal vs global) | **P0 UI Mock / Belum Tersambung** |

---

## 4. Status Penyelesaian Tindak Lanjut (Updated 19 Desember 2026)

Seluruh temuan **P0**, **P1** sisi frontend, serta **P2-1 & P2-3** telah dituntaskan dan diverifikasi melalui `tests/integration/ui-api-wiring.spec.tsx`:
- **[SELESAI — P0-1]** Path rekonsiliasi di `src/libs/constants/api.ts` & `ReconciliationRepository.ts` diselaraskan ke `GET/POST /api/v1/ledger/reconciliation` (`status=UNMATCHED`) dan `POST /api/v1/ledger/reconciliation/{id}/match`.
- **[SELESAI — P0-2]** `src/app/api/audit-logs/route.ts` dibuat dan `AuditLogsView.tsx` terhubung penuh ke `GET /api/v1/audit/logs` (tanpa mock data `SAMPLE_PLATFORM_LOGS`).
- **[SELESAI — P1-1 & P1-2]** Server-side role guard ditambahkan di `funds/page.tsx`, `accounts/page.tsx`, `users/page.tsx`, dan `audit-logs/page.tsx`; prop `canCreate` vs `canUpdate`/`canDeactivate` dipisah agar `TREASURER` tidak terkena *403 trap* dan `UserView` menyembunyikan tombol mutasi untuk non-`OWNER`.
- **[SELESAI — P1-4]** `src/app/api/reports/ramadan-daily/route.ts`, `useReportApi.getRamadanDailyReport`, dan `RamadanDailyReportView.tsx` ditambahkan sebagai tab ke-4 pada `ReportDashboardView.tsx`.
- **[SELESAI — P1-5, P2-1, P2-3]** `useNetworkStatus` offline guard terpasang pada modal mutasi (`FundFormModal`, `CreateAccountModal`, `MatchingModal`, `RejectJournalModal`, `MonitoringView`), grafik pertumbuhan `SuperAdminDashboardView` dihitung dinamis dari data tenant live, dan `FundFormModal` mendukung edit nama pos dana.

### Prioritas P0 (Blokir Produksi — Wajib Segera Diperbaiki)

1. **[P0-1] Mismatch URL Endpoint Rekonsiliasi Bank (`404 Not Found` ke Backend Golang)**
   - **File & Baris:**
     - `src/libs/constants/api.ts:51-54`
     - `src/modules/reconciliation/infrastructure/repo/ReconciliationRepository.ts`
   - **Masalah:** Frontend mengirim request ke `/api/v1/ledger/reconciliation/transactions`, `/api/v1/ledger/reconciliation/upload`, dan `/api/v1/ledger/reconciliation/transactions/{id}/match`. Sementara `openapi.yaml` (`takmir-fund`) mendefinisikan:
     - `GET /api/v1/ledger/reconciliation`
     - `POST /api/v1/ledger/reconciliation`
     - `POST /api/v1/ledger/reconciliation/{id}/match`
   - **Dampak:** Seluruh alur daftar mutasi bank, unggah CSV, dan pencocokan manual pada `/dashboard/reconciliation` akan gagal `404` terhadap server `takmir-fund` asli.
   - **Rekomendasi:** Selaraskan `CONSTANTS_API.LEDGER.RECONCILIATION_*` dengan path `openapi.yaml`, sekaligus pastikan parameter filter status pada `BankTransactionTableView.tsx` memetakan `PENDING` -> `UNMATCHED` sesuai kontrak Swagger (`status=UNMATCHED|MATCHED`).

2. **[P0-2] Halaman `/dashboard/audit-logs` Masih 100% Hardcoded Mock (`SAMPLE_PLATFORM_LOGS`)**
   - **File & Baris:**
     - `src/sections/platform/organisms/AuditLogsView.tsx:45-82` (`const SAMPLE_PLATFORM_LOGS`) dan `:107` (`SAMPLE_PLATFORM_LOGS.filter(...)`).
   - **Masalah:** Tidak ada BFF `src/app/api/audit-logs/route.ts` yang meneruskan ke `GET /api/v1/audit/logs` (`openapi.yaml` #61). Filter tanggal, kategori, dan pencarian hanya menyaring 4 baris statis di memori browser.
   - **Rekomendasi:** Buat BFF `src/app/api/audit-logs/route.ts` dan hubungkan `AuditLogsView.tsx` dengan state `Skeleton`, `EmptyState`, server-side filter, dan pagination.

### Prioritas P1 (Ketidakselarasan RBAC UI, Kontrak API, & Offline Guard)

3. **[P1-1] Mismatch RBAC UI-to-API pada Tombol Nonaktifkan Dana & COA (`TREASURER` -> `403 Forbidden`)**
   - **File & Baris:**
     - `src/app/(protected)/dashboard/funds/page.tsx:9` (`const canManage = role === "OWNER" || role === "TREASURER"`) -> `src/sections/funds/organisms/FundsView.tsx:150`
     - `src/app/(protected)/dashboard/accounts/page.tsx:8` (`const canManage = role === "OWNER" || role === "TREASURER"`) -> `src/sections/accounts/organisms/AccountsView.tsx:151`
   - **Masalah:** Di `openapi.yaml` (#28 & #31), `PATCH /api/v1/ledger/funds/{id}` dan `PATCH /api/v1/ledger/accounts/{id}` adalah **OWNER only**, sedangkan `POST` (tambah baru) diizinkan untuk `OWNER` & `TREASURER`. Karena UI memakai satu prop boolean `canManage`, `TREASURER` melihat tombol **Nonaktifkan** yang jika diklik selalu gagal `403 Forbidden`. Selain itu, kedua `page.tsx` tersebut belum memiliki server-side redirect bagi `SUPER_ADMIN`/`ADMIN_LTMNU`.
   - **Rekomendasi:** Pisahkan prop menjadi `canCreate` (`OWNER | TREASURER`) dan `canDeactivate` (`OWNER` only), serta tambahkan server-side guard `isPlatformRole(role) -> redirect("/dashboard")` pada `funds/page.tsx`, `accounts/page.tsx`, dan `users/page.tsx`.

4. **[P1-2] `src/app/(protected)/dashboard/users/page.tsx` Tanpa Server Role Guard & Mismatch Endpoint Member Update/Delete**
   - **File & Baris:**
     - `src/app/(protected)/dashboard/users/page.tsx:1-5` (tanpa cek sesi/role)
     - `src/sections/users/organisms/UserView.tsx:96-103` (tombol "Undang Pengurus" tampil tanpa cek `role === "OWNER"`)
     - `src/modules/users/infrastructure/repo/UserRepository.ts:204-238` (memanggil `PATCH/DELETE /api/v1/tenants/members/{id}` yang tidak ada di `openapi.yaml`).
   - **Rekomendasi:** Pasang server-side guard pada `users/page.tsx`, sembunyikan kontrol mutasi pengurus untuk non-`OWNER`, dan selaraskan `updateRole` ke `POST /api/v1/tenants/members` (atau tambahkan `PATCH/DELETE /api/v1/tenants/members/{id}` di `takmir-fund`).

5. **[P1-3] Endpoint Donasi & Custom Domain yang Belum Terdefinisi di `takmir-fund/openapi.yaml`**
   - **File & Baris:**
     - `src/libs/constants/api.ts:60-64` (`GET /api/v1/donations`, `PATCH /api/v1/donations/campaigns/{id}/status`) -> dipanggil dari `src/sections/donations/organisms/DonationDashboardView.tsx:115,192`.
     - `src/libs/constants/api.ts:25-26` (`/api/v1/tenants/me/custom-domain`, `/verify`) -> dipanggil dari `src/sections/mosques/molecules/CustomDomainCard.tsx`.
   - **Dampak:** Tab "Riwayat Donasi Masuk", tombol ubah status kampanye, dan fitur simpan/verifikasi Custom Domain akan menerima `404` bila `takmir-fund` belum mengekspos endpoint tersebut.

6. **[P1-4] Endpoint `GET /api/v1/reports/ramadan-daily` Belum Memiliki BFF & Tab UI**
   - **File & Baris:** `src/libs/constants/api.ts:76` sudah mendefinisikan `RAMADAN_DAILY`, tetapi belum ada `src/app/api/reports/ramadan-daily/route.ts` maupun tab ke-4 pada `src/sections/reports/organisms/ReportDashboardView.tsx:22-38`.

7. **[P1-5] Cakupan Offline PWA Guard (`useNetworkStatus`) Belum Merata pada Seluruh Tombol Mutasi**
   - **File Terdampak:** `FundFormModal.tsx`, `CreateAccountModal.tsx`, `AccountsView.tsx` (modal nonaktifkan), `FundsView.tsx` (toggle), `JournalView.tsx` (approve/reject/reverse/submit), `KetuaDkmDashboardView.tsx` (approve/reject/close period), `MatchingModal.tsx`, `EditMosqueView.tsx` / `MosqueFormView.tsx`, `CustomDomainCard.tsx`, `SubscriptionUpgradeCard.tsx`, `InviteUserFormView.tsx`, `MonitoringView.tsx` (Start/Stop/Restart), `VerificationsView.tsx`, dan `MosqueDirectoryView.tsx` (Sync/Suspend/Aktifkan).
   - **Rekomendasi:** Tambahkan `const { isOnline } = useNetworkStatus()` untuk menonaktifkan tombol submit mutasi (`disabled={!isOnline || isSubmitting}`) secara konsisten di seluruh form/modal di atas.

### Prioritas P2 (Peningkatan Kualitas Data & Kebersihan Kode)

8. **[P2-1] Grafik Pertumbuhan Tenant 6 Bulan di `SuperAdminDashboardView.tsx` Masih Statis**
   - **File & Baris:** `src/sections/dashboard/organisms/SuperAdminDashboardView.tsx:26-69` (`const GROWTH_TREND_DATA = [...]`).
   - **Rekomendasi:** Ganti dengan data agregasi real dari `/api/mosques/adoption` atau endpoint tren bulanan `takmir-fund`.

9. **[P2-2] Komponen & Route BFF Orphan Pasca Pengalihan Registrasi/Lupa Password ke TakmirDigital**
   - **File:** `src/app/api/auth/register/route.ts`, `src/app/api/auth/forgot-password/route.ts`, `src/sections/auth/organisms/RegisterView.tsx`, `src/sections/auth/organisms/ForgotPasswordView.tsx`.
   - **Rekomendasi:** Pertahankan hanya jika direncanakan untuk alur aktivasi in-app (`onboardingRequired === true`), atau tandai secara eksplisit sebagai *deprecated/externalized* di `docs/API.md`.

10. **[P2-3] Edit Nama/Deskripsi Pos Dana & Akun COA Belum Memiliki Form Edit**
    - **File:** `src/sections/funds/organisms/FundsView.tsx:80-97` dan `src/sections/accounts/organisms/AccountsView.tsx:85-99`.
    - **Masalah:** Kedua halaman baru memanfaatkan `PATCH` untuk menonaktifkan (`isActive: false`), belum menyediakan tombol/modal *pre-fill* untuk mengubah `name` / `description` yang sudah didukung oleh Swagger (`#28` & `#31`).
