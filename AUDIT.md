# Audit Kesiapan Alur Proses Keuangan Masjid — MasjidFin (`takmir-finance`)

**Tanggal Audit:** 18 Desember 2026  
**Ruang Lingkup:** Seluruh lapisan Frontend & BFF Next.js (`src/app`, `src/modules`, `src/sections`, `src/security`, `src/shared-ui`) serta kesesuaian kontrak dengan Backend Golang API Gateway (`takmir-fund` via `http://127.0.0.1:2000/openapi.yaml`).  
**Standar Acuan:** ISAK 35 (Pemisahan Dana Tidak Terikat & Dana Terikat), Pembukuan *Double-Entry*, Otonomi Kas Multi-Tenant, dan Aturan Arsitektur `AGENTS.md`.

---

## 1. Ringkasan Eksekutif

Secara arsitektural dan alur inti pembukuan, **MasjidFin sudah mendukung mayoritas siklus keuangan masjid berbasis ISAK 35** dari hulu ke hilir (pencatatan transaksi, persetujuan berjenjang, koreksi reversal, penyimpanan bukti kwitansi privat, rekonsiliasi bank, donasi QRIS, pelaporan Jumat/ISAK 35, hingga transparansi portal publik & layar TV 16:9).

Namun, hasil audit menemukan beberapa **celah integrasi UI (komponen yang masih memakai data statis atau tautan rusak)** serta **celah paritas endpoint di backend `takmir-fund`** yang perlu dituntaskan sebelum rilis produksi penuh.

| Dimensi Audit | Status | Ringkasan |
| :--- | :--- | :--- |
| Arsitektur Hexagonal DDD & 100% `shared-ui` | **Lulus** | 0 pelanggaran boundary `domain/`, 0 elemen form/tabel HTML mentah di `src/sections/*`. |
| Isolasi Multi-Tenant & Otonomi Keuangan | **Lulus** | `SUPER_ADMIN` & `ADMIN_LTMNU` diblokir `403` dari seluruh API/UI finansial masjid. |
| Siklus Inti Pembukuan ISAK 35 | **Sebagian Besar Siap** | Pemasukan, Pengeluaran, Pindah Buku, Approve, Reversal, Tutup Buku, Funds & COA sudah ada; belum ada aksi *Reject* untuk `PENDING_APPROVAL`. |
| Koneksi Dashboard Per Role ke Data Real | **Perlu Perbaikan** | `SuperAdmin`, `AdminLTMNU`, `KetuaDKM`, `Bendahara` sudah terhubung ke API; `PengawasDashboardView` & `StaffDashboardView` masih memakai data statis. |
| Paritas Endpoint Backend `takmir-fund` | **Perlu Sinkronisasi** | Beberapa endpoint mutasi/summary (Funds CRUD, Accounts CRUD, Reject Journal, Reconciliation, Pledges) belum seluruhnya tercantum di Swagger `takmir-fund`. |

---

## 2. Matriks Audit End-to-End Alur Proses Keuangan Masjid

| No | Tahap Alur Proses Keuangan Masjid | Status | Implementasi Saat Ini (Sudah Ada) | Catatan / Gap (Belum Ada) |
| :-: | :--- | :--- | :--- | :--- |
| 1 | **Pendaftaran, Verifikasi LTMNU, & Aktivasi Langganan** | **Sudah** | Registrasi diarahkan ke Takmir Digital (`takmirdigital.ltmnukotatangerang.com/register`); verifikasi tenant di `/dashboard/verifications`; gating akses finansial di `TenantAutonomousPageGuard` & `scopeGuard.ts`. | Tidak ada halaman *self-service* upgrade/pembayaran langganan bagi `OWNER` masjid (saat ini dikelola oleh `SUPER_ADMIN` di `/dashboard/billing`). |
| 2 | **Pengaturan Profil Masjid, Threshold Approval, & Domain** | **Sudah** | `/dashboard/mosques` & `/dashboard/profile` (`MosqueProfileSection`, `CustomDomainCard` dengan `FeatureGate` paket `PRO`/`ENTERPRISE`, verifikasi DNS CNAME/TXT). | Sudah sesuai alur. |
| 3 | **Manajemen Pengurus DKM & RBAC 6 Role** | **Sudah** | `/dashboard/users` & `/dashboard/users/create` (undang pengurus, ubah role, nonaktifkan); 6 role resmi (`SUPER_ADMIN`, `ADMIN_LTMNU`, `OWNER`, `TREASURER`, `AUDITOR`, `STAFF`) + 1-Click Demo Switcher. | `StaffDashboardView` masih menampilkan tombol *"Buat Catatan Harian"* ke `/dashboard/journals/create` yang akan ditolak `403` oleh `JournalAuthorizationPolicy` (perlu disesuaikan dengan keputusan bisnis: apakah `STAFF` hanya baca atau boleh membuat `DRAFT`). |
| 4 | **Master Dana ISAK 35 (`Unrestricted` vs `Restricted`)** | **Sebagian** | Modul `src/modules/funds/`, BFF `/api/funds/*`, dan UI `/dashboard/funds` (3 kartu ringkasan saldo + tabel filter kategori ISAK 35) sudah aktif; fallback perhitungan summary tersedia di `FundRepository.ts`. | Belum ada UI & endpoint backend `POST`/`PATCH /api/v1/ledger/funds` untuk menambah atau menonaktifkan pos dana baru (mis. Dana Qurban / Dana Renovasi khusus). |
| 5 | **Master Bagan Akun / Chart of Accounts (COA)** | **Sebagian** | Modul `src/modules/accounts/`, BFF `/api/accounts/*`, dan UI `/dashboard/accounts` (daftar COA, filter tipe/dana, modal tambah akun, nonaktifkan akun non-sistem tanpa *hard delete*) sudah lengkap di frontend. | Di Swagger `takmir-fund` baru tercantum `GET /api/v1/ledger/accounts`; endpoint `POST` & `PATCH/DELETE` (nonaktifkan) perlu dipastikan tersedia di `takmir-fund`. |
| 6 | **Pencatatan Transaksi Harian (Pemasukan, Pengeluaran, Pindah Buku)** | **Sudah** | `/dashboard/journals/create` dengan 3 tab sederhana (*+ Pemasukan*, *- Pengeluaran*, *⇄ Pindah Buku* tanpa istilah Debit/Kredit), `CurrencyField` integer Rupiah (`Money` VO), validasi `JournalBalanceValidator`, header `Idempotency-Key`, dan upload bukti kwitansi (`/api/files/upload` ke Cloudflare R2 / Local). | Belum ada fitur simpan sebagai **`DRAFT`** secara eksplisit dari form sebelum diajukan, dan belum ada alur **Kas Kecil / Uang Muka Panitia (Petty Cash / Advance Settlement)**. |
| 7 | **Persetujuan Pengeluaran (`PENDING_APPROVAL`) & Reversal** | **Sebagian** | Pengeluaran di atas `approvalThreshold` berstatus `PENDING_APPROVAL`; `OWNER` bisa menyetujui langsung di `KetuaDkmDashboardView` atau `/dashboard/journals/[id]`; jurnal `POSTED` bersifat *immutable* (tanpa tombol hapus, hanya aksi **Reversal**). | **Belum ada aksi Tolak (`REJECT`)** dengan alasan penolakan untuk jurnal `PENDING_APPROVAL` (baik di UI maupun endpoint `POST /api/v1/ledger/journals/{id}/reject`). |
| 8 | **Proteksi Bukti Kwitansi Privat** | **Sudah** | `/api/files/[documentId]` memverifikasi sesi + isolasi `tenantId` (`scopeGuard`), streaming dengan `Cache-Control: private, no-store`, dan `sw.js` memperlakukan `/api/files/*` sebagai `Network-Only`. | Sudah sesuai standar keamanan. |
| 9 | **Rekonsiliasi Mutasi Bank (CSV)** | **Sebagian** | Modul `src/modules/reconciliation/`, BFF `/api/reconciliation/*`, parser CSV UTF-8 BOM (`BankStatementCsvParser`), dan UI `/dashboard/reconciliation` (Upload CSV, Auto-Match, Match manual) sudah selesai di frontend. | Perlu verifikasi implementasi endpoint `/api/v1/ledger/reconciliation/*` di backend `takmir-fund` (belum muncul di `openapi.yaml`). |
| 10 | **Donasi, QRIS, Kwitansi Digital, & Ikrar Rutin** | **Sebagian** | Modul `src/modules/donations/`, `/dashboard/donations`, `/dashboard/donations/create`, halaman jamaah `/donate/[slug]`, `DonationReceiptModal`, dan tab Ikrar Rutin (`PledgeTableView`, `CreatePledgeModal`) sudah lengkap di frontend. | Perlu verifikasi ketersediaan endpoint `/api/v1/donations/pledges` dan `/api/v1/donations/{id}/receipt` di backend `takmir-fund`. |
| 11 | **Pelaporan Kas Jumat, ISAK 35, Export, & Tutup Buku** | **Sudah** | `/dashboard/reports` (Laporan Kas Jumat, Posisi Keuangan ISAK 35, Aktivitas ISAK 35, Export CSV UTF-8 BOM & PDF) + Modal **Tutup Buku** (`POST /api/periods/close`) di `KetuaDkmDashboardView`. | Belum ada tampilan **riwayat periode buku yang sudah ditutup** (*closed periods list*) agar pengurus tahu bulan mana saja yang sudah terkunci. |
| 12 | **Transparansi Publik, Direktori, & Mode Layar TV 16:9** | **Sudah** | Portal multi-halaman (`/`, `/portal/tentang`, `/portal/keunggulan`, `/portal/direktori`), sanitasi `PublicFieldSanitizer`, export CSV publik, dan Layar TV `/public/[slug]/tv` (dark-emerald 16:9, auto-refresh 60 detik). | Di `StaffDashboardView.tsx`, tombol *"Layar TV"* masih mengarah ke `ROUTES.PUBLIC_TV` (`/public/tv` -> 404), belum memakai `/public/[slug]/tv`. |

---

## 3. Daftar Fitur & Kualitas yang SUDAH Sesuai

1. **Integritas Akuntansi & Finansial:**
   - Seluruh nominal menggunakan integer Rupiah (`Money` VO & `CurrencyField`), bebas *floating-point*, dan ditampilkan dengan `tabular-nums`.
   - `JournalBalanceValidator` menjamin keseimbangan *Double-Entry* (`SUM(debit) === SUM(credit)`).
   - Jurnal `POSTED` tidak memiliki endpoint maupun tombol `DELETE`; koreksi wajib melalui **Reversal**.
   - Header `Idempotency-Key` otomatis diinjeksikan pada mutasi keuangan untuk mencegah pencatatan ganda.
2. **Keamanan & Pemisahan Peran:**
   - Isolasi ketat antara `PLATFORM_ROLES` (`SUPER_ADMIN`, `ADMIN_LTMNU`) dan `TENANT_ROLES` (`OWNER`, `TREASURER`, `AUDITOR`, `STAFF`) lewat `scopeGuard.ts`, `policyEngine.ts`, dan `TenantAutonomousPageGuard.tsx`.
   - Dashboard `SUPER_ADMIN` dan `ADMIN_LTMNU` bersih dari KPI finansial privat masjid.
   - `AUDITOR` bersifat *read-only* di seluruh API mutasi (`403 Forbidden`).
   - PWA Service Worker (`public/sw.js`) menerapkan `Network-Only` untuk seluruh endpoint finansial/auth/file privat serta membersihkan cache saat logout (`CLEAR_ALL_CACHES`).
3. **Kualitas Kode & Pengujian:**
   - 100% komponen UI di `src/sections/*` menggunakan primitif `src/shared-ui/components/*` (diverifikasi otomatis oleh `tests/blackbox/phase4.blackbox.spec.ts`).
   - 58 file test Vitest (250+ skenario unit & blackbox Triple-A) lulus, serta `next build` dan `tsc --noEmit` lulus bersih.

---

## 4. Status Remediasi Temuan Audit (Fase 7B & 7C — Selesai)

### Prioritas P0 — **SELESAI**
1. **[Selesai] Rute `/dashboard/adoption` (`ADMIN_LTMNU` & `SUPER_ADMIN`):** Dibuat `GetAdoptionStatsUseCase`, BFF `/api/mosques/adoption`, `AdoptionStatsView.tsx`, dan `src/app/(protected)/dashboard/adoption/page.tsx`.
2. **[Selesai] `StaffDashboardView.tsx` & Izin `DRAFT` Role `STAFF` (ADR-FE-009):** Tautan Layar TV diperbaiki menjadi `/public/[slug]/tv`, `STAFF` diizinkan menyimpan `DRAFT` via `/dashboard/journals/create?mode=draft` (ditolak `403` untuk posting langsung), dan `TREASURER`/`OWNER` dapat memposting via `POST /api/journals/[id]/submit`.

### Prioritas P1 — **SELESAI (Frontend & BFF)**
3. **[Selesai] Dashboard `PengawasDashboardView.tsx` & `StaffDashboardView.tsx` Terhubung Data Real:** Seluruh angka & daftar statis dihapus, diganti data real dari `useFundsApi`, `useJournalApi`, dan `GET /api/periods` dengan `Skeleton` & `EmptyState`.
4. **[Selesai] Aksi Tolak (`REJECT`) Pengeluaran `PENDING_APPROVAL`:** Dibuat `RejectJournalUseCase`, `rejectJournalSchema`, BFF `POST /api/journals/[id]/reject`, `RejectJournalModal.tsx`, dan tampilan alasan penolakan pada `JournalDetailCard.tsx`.
5. **[Selesai] CRUD Pos Dana ISAK 35 & Riwayat Periode Tutup Buku:** Dibuat `CreateFundUseCase`, `UpdateFundUseCase`, BFF `POST /api/funds` & `PATCH /api/funds/[id]`, `FundFormModal.tsx`, `ListFiscalPeriodsUseCase`, BFF `GET /api/periods`, dan `ClosedPeriodsTableCard.tsx`.
6. **[Selesai] Monitoring Real-Time (`MonitoringView.tsx` & `SuperAdminDashboardView.tsx`):** Dibuat BFF `GET /api/monitoring/health` (khusus `SUPER_ADMIN`) dan dihubungkan ke tampilan real-time.
7. **[Selesai] Self-Service Pengajuan Upgrade Paket Langganan (`OWNER`):** Dibuat `RequestSubscriptionUpgradeUseCase`, BFF `POST /api/mosques/subscription-upgrade`, `SubscriptionUpgradeCard.tsx`, serta tautan CTA `FeatureGate`.

### Prioritas P2 (Roadmap Lanjutan)
8. **Anggaran Tahunan Masjid (RAPBM — Realisasi vs Anggaran):** Modul perbandingan anggaran vs realisasi per pos dana/akun.

---

## 5. Catatan Riwayat Temuan Awal (Arsip)

### Prioritas P0 (Harus Segera Diperbaiki — Rute 404 / Konflik Izin)
1. **Rute `/dashboard/adoption` Hilang (404 untuk `ADMIN_LTMNU`):**
   - `getSidebarMenu.ts` menampilkan menu **"Statistik Adopsi Wilayah"** (`/dashboard/adoption`) untuk `ADMIN_LTMNU`, tetapi `src/app/(protected)/dashboard/adoption/page.tsx` belum dibuat.
2. **Tautan Rusak & Konflik Izin di `StaffDashboardView.tsx`:**
   - Tombol **"Layar TV"** masih memanggil `ROUTES.PUBLIC_TV` (`/public/tv` -> 404) alih-alih `/public/[slug]/tv`.
   - Tombol **"Buat Catatan Harian"** mengarah ke `/dashboard/journals/create`, padahal `JournalAuthorizationPolicy` menolak `STAFF` dengan `403` (perlu diputuskan apakah `STAFF` hanya baca atau diizinkan membuat `DRAFT`).

### Prioritas P1 (Integrasi Data Real & Kelengkapan Alur Keuangan)
3. **Dashboard `PengawasDashboardView.tsx` & `StaffDashboardView.tsx` Masih Statis:**
   - `PengawasDashboardView` masih menampilkan angka statis `Rp 174.000.000` dan `LATEST_REPORTS` hardcoded; perlu dihubungkan ke `useFundsApi`, `useReportsApi`, dan `useJournalApi`.
   - `StaffDashboardView` masih menampilkan `DAILY_DRAFT_NOTES` hardcoded; perlu dihubungkan ke `useJournalApi` atau daftar aktivitas real.
4. **Aksi Tolak (`REJECT`) untuk Pengeluaran `PENDING_APPROVAL`:**
   - Saat ini Ketua DKM (`OWNER`) hanya bisa menyetujui (`APPROVE`), belum bisa menolak (`REJECT`) pengajuan pengeluaran yang tidak sesuai beserta catatan alasan penolakan.
5. **Sinkronisasi Endpoint Backend `takmir-fund`:**
   - Tambahkan / dokumentasikan di `takmir-fund` Swagger:
     - `GET /api/v1/ledger/funds/summary`, `POST /api/v1/ledger/funds`, `PATCH /api/v1/ledger/funds/{id}`
     - `POST /api/v1/ledger/accounts`, `PATCH/DELETE /api/v1/ledger/accounts/{id}`
     - `POST /api/v1/ledger/journals/{id}/reject`
     - `GET /api/v1/ledger/periods` (daftar periode buku yang sudah ditutup)
     - `/api/v1/ledger/reconciliation/*` (upload CSV, list, match, auto-match)
     - `/api/v1/donations/pledges` & `/api/v1/donations/{id}/receipt`
6. **Monitoring & Audit Log Platform (`MonitoringView.tsx`):**
   - Metrik latensi & status microservices di `MonitoringView.tsx` masih menggunakan array statis `INITIAL_SERVICES`, belum mengambil data real dari endpoint health-check gateway.

### Prioritas P2 (Pengembangan Lanjutan Ekosistem Keuangan Masjid)
7. **Anggaran Tahunan Masjid (RAPBM — Realisasi vs Anggaran):**
   - Belum ada modul perbandingan anggaran vs realisasi pengeluaran per pos dana/akun.
8. **Daftar Riwayat Periode Tutup Buku:**
   - Menampilkan tabel bulan/tahun yang sudah ditutup beserta tanggal & nama Ketua DKM yang menutup buku.
9. **Alur *Self-Service* Aktivasi / Upgrade Paket Langganan untuk `OWNER`:**
   - Memungkinkan Ketua DKM melihat status paket saat ini dan mengajukan upgrade dari `FREE` ke `PRO`/`ENTERPRISE` langsung dari halaman profil masjid.

---

## 5. Rekomendasi Urutan Eksekusi

1. **Tuntaskan P0 terlebih dahulu:** buat halaman `/dashboard/adoption` untuk `ADMIN_LTMNU`, perbaiki tautan Layar TV & tombol mutasi di `StaffDashboardView.tsx`.
2. **Lanjutkan P1 Frontend:** sambungkan `PengawasDashboardView` & `StaffDashboardView` ke API real, tambahkan tombol & modal **Tolak (`REJECT`)** pada antrean `PENDING_APPROVAL`, dan tampilkan riwayat periode tutup buku.
3. **Sinkronisasi P1 Backend (`takmir-fund`):** lengkapi endpoint CRUD Funds/Accounts, Reject Journal, Reconciliation, dan Pledges pada Golang microservices & perbarui `openapi.yaml`.
