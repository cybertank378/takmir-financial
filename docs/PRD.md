# Product Requirements Document (PRD) — TakmirAmanah Web & Portal

**Nama Produk:** TakmirAmanah (Ekosistem TakmirDigital · LTMNU Kota Tangerang — Tata Kelola Akuntabilitas & Transparansi Keuangan Masjid-Musholla Berstandar ISAK 35)  
**Arsitektur Web:** Next.js App Router (Hexagonal DDD + Atomic Design + PWA Mobile/Tablet)  
**Integrasi Backend:** Golang Microservices (`takmir-fund` ISAK 35 Double-Entry Engine)

---

## 1. Tujuan Produk & Prinsip Otonomi SaaS
Menyediakan platform SaaS keuangan masjid & musholla yang tenang, mudah dipahami pengurus DKM lintas usia, aman secara multi-tenant, dapat diinstal layaknya aplikasi di ponsel & tablet (**PWA**), dan transparan bagi jamaah sesuai standar **ISAK 35**.

### Prinsip Dasar Pemisahan Peran (SaaS Multi-Tenant Autonomy)
1. **Keuangan Bersifat Otonom per Masjid/Musholla:** Seluruh saldo kas/bank, dana ISAK 35, jurnal transaksi, rekonsiliasi bank, bukti kwitansi, dan kampanye donasi adalah hak milik penuh masing-masing tenant masjid/musholla (diisolasi ketat melalui PostgreSQL RLS).
2. **Role Platform/Organisasi Tidak Memiliki Masjid (`mosqueId = null`):** `SUPER_ADMIN` dan `ADMIN_LTMNU` bertugas mengelola ekosistem platform SaaS, direktori, verifikasi/aktivasi tenant, statistik adopsi wilayah, paket langganan, serta pembinaan organisasi — **bukan** mengelola atau mengintervensi buku besar/kas internal masjid atau musholla mana pun.

---

## 2. Target Pengguna, Ruang Lingkup, & Dashboard Per Role (`src/app/(protected)/dashboard/components/`)

### A. Platform & Organisasi Roles (Non-Masjid — `tenantId: null`)
| Role | Komponen Dashboard | Ruang Lingkup & Hak Akses Utama | Batasan Tegas |
| :--- | :--- | :--- | :--- |
| **Platform Super Admin (`SUPER_ADMIN`)** | `SuperAdminDashboard.tsx` | Manajemen seluruh tenant masjid/musholla (aktivasi, suspend, sinkronisasi master data dari `takmir-fund`), pengaturan subdomain & custom domain, persetujuan paket langganan (`FREE`/`PRO`/`ENTERPRISE`) & billing SaaS, monitoring kesehatan microservices real-time, statistik adopsi wilayah, dan audit log platform global. | Tidak memiliki masjid; **tidak dapat** melihat/mengubah jurnal, kas, rekonsiliasi, atau kwitansi internal masjid. |
| **Admin LTMNU (`ADMIN_LTMNU`)** | `AdminLtmnuDashboard.tsx` | Monitoring direktori masjid & musholla binaan di wilayah LTMNU, verifikasi pengajuan onboarding tenant baru (`/dashboard/verifications`), status keaktifan transparansi publik, dan halaman **Statistik Adopsi Wilayah** per kecamatan (`/dashboard/adoption`). | Tidak memiliki masjid; **tidak dapat** mengakses/mengubah transaksi, saldo privat, atau pengurus internal masjid, serta tidak mengelola konfigurasi infrastruktur/billing sistem. |

### B. Autonomous Tenant Roles (Terikat 1 Masjid/Musholla — `tenantId: UUID`)
| Role | Komponen Dashboard | Ruang Lingkup & Hak Akses Utama | Batasan Tegas |
| :--- | :--- | :--- | :--- |
| **Ketua DKM (`OWNER`)** | `KetuaDkmDashboard.tsx` | Pimpinan otonom masjid: melihat ringkasan saldo dana ISAK 35, **menyetujui (`APPROVE`) atau menolak (`REJECT` + alasan)** pengeluaran di atas `approval_threshold`, rekonsiliasi bank, mengelola pos dana & COA, mengelola profil/custom domain & pengajuan *self-service upgrade* paket SaaS, mengelola pengurus DKM, tutup buku & riwayat periode tutup buku, laporan ISAK 35, serta audit log internal masjid. | Hanya dapat mengakses data masjidnya sendiri. |
| **Bendahara (`TREASURER`)** | `BendaharaDashboard.tsx` | Pengelola operasional keuangan otonom: input pemasukan/pengeluaran/pindah buku, meninjau & mem-posting `DRAFT` catatan harian dari `STAFF`, upload bukti kwitansi, membuat jurnal pembalik (*reversal*), rekonsiliasi mutasi bank (CSV), tambah/nonaktifkan akun (COA) & pos dana ISAK 35, kelola kampanye donasi QRIS, ikrar donasi rutin, kwitansi digital donatur, serta cetak/export Laporan Jumat & ISAK 35. | Tidak dapat menyetujui/menolak pengeluaran di atas limit (`OWNER` only) dan tidak dapat mengubah role pengurus atau menghapus permanen jurnal `POSTED`. |
| **Pengawas (`AUDITOR`)** | `PengawasDashboard.tsx` | Pemeriksa internal (*read-only* penuh berbasis data API real): meninjau seluruh buku besar, rincian dana ISAK 35, pratinjau bukti kwitansi privat, laporan Jumat & ISAK 35, riwayat periode tutup buku, serta jejak audit internal masjid. | **100% Read-Only** — tanpa tombol tambah, edit, approve, reject, reversal, atau tutup buku. |
| **Staf / Operator (`STAFF`)** | `StaffDashboard.tsx` | Dukungan operasional harian masjid: mencatat **Draft Catatan Harian** (`DRAFT` yang harus disubmit/diverifikasi `TREASURER`/`OWNER` sebelum terposting), memantau status draft miliknya secara real-time, dan membuka Mode Layar TV masjid (`/public/[slug]/tv`). | Tidak dapat mem-posting jurnal langsung ke buku besar, tanpa hak approval/reversal/tutup buku, tanpa ubah konfigurasi masjid/pengurus. |

### C. Publik (Unauthenticated)
| Pengguna | Halaman / Komponen | Hak Akses Utama |
| :--- | :--- | :--- |
| **Jamaah / Publik** | Portal Publik (`src/app/page.tsx`, `/public/[slug]/tv`, `/donate/[slug]`) | Melihat ringkasan saldo transparan (hanya untuk masjid yang mengaktifkan `publicTransparencyEnabled`), direktori masjid, mode layar TV masjid 16:9, berdonasi QRIS, dan mengunduh bukti terima donasi digital. |

---

## 3. Batas Fitur (MVP – Fase 7 Production Readiness)

### In-Scope
1. **Autentikasi Split-Screen, Onboarding, & Demo Mode (`(public)`):**
   - Login Split-Screen (`AuthShellCard`), `TenantContextBadge`, login via Username/Email, countdown `429 Retry-After`, OTP 6 digit, Smart Redirect (`GET /api/v1/tenants/session`), serta 1-Click Demo Access & Role Switcher saat `DEMO_MODE_ENABLED=true`.
2. **Manajemen Platform, Statistik Adopsi, Monitoring Real-Time, & Billing (`SUPER_ADMIN` & `ADMIN_LTMNU`):**
   - Direktori tenant (`*.ltmnukotatangerang.com` + Custom Domain), sinkronisasi master data via `takmir-fund`, verifikasi aktivasi, `/dashboard/adoption` (statistik adopsi per kecamatan), `/dashboard/monitoring` (kesehatan microservices real-time), serta `FeatureGate` & pengajuan upgrade paket `FREE`/`PRO`/`ENTERPRISE`.
3. **Manajemen Keuangan Harian Otonom Lengkap (`OWNER`, `TREASURER`, `AUDITOR`, `STAFF`):**
   - Master Pos Dana ISAK 35 (`Unrestricted` & `Restricted` — tambah & nonaktifkan pos dana kustom) dan Master COA ISAK 35 (tambah & nonaktifkan akun non-sistem).
   - Form 3 tab sederhana (Pemasukan, Pengeluaran, Pindah Buku), dukungan penyimpanan **`DRAFT`** oleh `STAFF` & submit oleh `TREASURER`/`OWNER`.
   - Siklus Persetujuan Lengkap: `PENDING_APPROVAL` -> **`APPROVE`** (`POSTED`) atau **`REJECT`** (`REJECTED` dengan catatan alasan penolakan).
   - Koreksi **Reversal** untuk transaksi `POSTED`, streaming bukti kwitansi privat (`/api/files/[documentId]`), **Tutup Buku & Tabel Riwayat Periode Tutup Buku**, serta **Rekonsiliasi Mutasi Bank (CSV)**.
4. **Pelaporan, Transparansi, Donasi QRIS, & PWA Mobile/Tablet:**
   - Laporan Kas Jumat & ISAK 35, Export CSV (UTF-8 BOM) & PDF, Mode Layar TV 16:9 (`/public/[slug]/tv`), Kwitansi Digital Donatur, Ikrar Donasi Rutin (`Pledge`), dan PWA `standalone` dengan `OfflineIndicator`.

### Out-of-Scope (V2 / Roadmap Pasca-Rilis)
- Anggaran Tahunan Masjid (RAPBM — perencanaan anggaran vs realisasi per akun) dan Kas Kecil / Uang Muka Panitia (*Advance Settlement*).
- Manajemen inventaris aset fisik & penyusutan otomatis, jadwal khatib/kajian, TPQ, umrah, dan sinkronisasi mutasi *offline-first write*.
