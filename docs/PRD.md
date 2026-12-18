# Product Requirements Document (PRD) — MasjidFin Web & Portal

**Nama Produk:** MasjidFin SaaS (Sistem Manajemen Keuangan Masjid & Musholla Multi-Tenant)  
**Arsitektur Web:** Next.js App Router (Hexagonal DDD + Atomic Design + PWA Mobile/Tablet)  
**Integrasi Backend:** Golang Microservices (`takmir-fund` ISAK 35 Double-Entry Engine)

---

## 1. Tujuan Produk & Prinsip Otonomi SaaS
Menyediakan platform SaaS keuangan masjid & musholla yang tenang, mudah dipahami pengurus DKM lintas usia, aman secara multi-tenant, dapat diinstal layaknya aplikasi di ponsel & tablet (**PWA**), dan transparan bagi jamaah sesuai standar **ISAK 35**.

### Prinsip Dasar Pemisahan Peran (SaaS Multi-Tenant Autonomy)
1. **Keuangan Bersifat Otonom per Masjid/Musholla:** Seluruh saldo kas/bank, dana ISAK 35, jurnal transaksi, bukti kwitansi, dan kampanye donasi adalah hak milik penuh masing-masing tenant masjid/musholla (diisolasi ketat melalui PostgreSQL RLS).
2. **Role Platform/Organisasi Tidak Memiliki Masjid (`mosqueId = null`):** `SUPER_ADMIN` dan `ADMIN_LTMNU` bertugas mengelola ekosistem platform SaaS, direktori, verifikasi/aktivasi tenant, serta pembinaan organisasi — **bukan** mengelola atau mengintervensi buku besar/kas internal masjid atau musholla mana pun.

---

## 2. Target Pengguna, Ruang Lingkup, & Dashboard Per Role (`src/app/(protected)/dashboard/components/`)

### A. Platform & Organisasi Roles (Non-Masjid — `tenantId: null`)
| Role | Komponen Dashboard | Ruang Lingkup & Hak Akses Utama | Batasan Tegas |
| :--- | :--- | :--- | :--- |
| **Platform Super Admin (`SUPER_ADMIN`)** | `SuperAdminDashboard.tsx` | Manajemen seluruh tenant masjid/musholla (aktivasi, suspend, sinkronisasi master data dari `takmir-fund`), pengaturan subdomain & custom domain, paket langganan & billing SaaS, monitoring kesehatan microservices, dan audit log platform global. | Tidak memiliki masjid; **tidak dapat** melihat/mengubah jurnal, kas, atau kwitansi internal masjid. |
| **Admin LTMNU (`ADMIN_LTMNU`)** | `AdminLtmnuDashboard.tsx` | Monitoring direktori masjid & musholla binaan di wilayah LTMNU, verifikasi pengajuan onboarding tenant baru, status keaktifan transparansi publik, dan rekap statistik adopsi lintas wilayah (agregat non-privat). | Tidak memiliki masjid; **tidak dapat** mengakses/mengubah transaksi, saldo privat, atau pengurus internal masjid, serta tidak mengelola konfigurasi infrastruktur/billing sistem. |

### B. Autonomous Tenant Roles (Terikat 1 Masjid/Musholla — `tenantId: UUID`)
| Role | Komponen Dashboard | Ruang Lingkup & Hak Akses Utama | Batasan Tegas |
| :--- | :--- | :--- | :--- |
| **Ketua DKM (`OWNER`)** | `KetuaDkmDashboard.tsx` | Pimpinan otonom masjid: melihat ringkasan saldo dana ISAK 35, menyetujui/menolak (*approval*) pengeluaran di atas `approval_threshold`, mengelola profil masjid & transparansi/custom domain, mengelola pengurus DKM internal, tutup buku periode, laporan ISAK 35, dan audit log internal masjid. | Hanya dapat mengakses data masjidnya sendiri. |
| **Bendahara (`TREASURER`)** | `BendaharaDashboard.tsx` | Pengelola operasional keuangan otonom: input pemasukan/pengeluaran/pindah buku, upload bukti kwitansi, membuat jurnal pembalik (*reversal*), mengelola akun (COA) & dana ISAK 35, mengelola kampanye donasi QRIS, serta mencetak/export Laporan Jumat & ISAK 35. | Tidak dapat menyetujui pengeluaran di atas limit (`OWNER` only) dan tidak dapat mengubah role pengurus atau menghapus permanen jurnal `POSTED`. |
| **Pengawas (`AUDITOR`)** | `PengawasDashboard.tsx` | Pemeriksa internal (*read-only* penuh): meninjau seluruh buku besar, rincian dana ISAK 35, pratinjau bukti kwitansi privat, laporan Jumat & ISAK 35, serta jejak audit internal masjid. | **100% Read-Only** — tanpa tombol tambah, edit, approve, reversal, atau tutup buku. |
| **Staf / Operator (`STAFF`)** | `StaffDashboard.tsx` | Dukungan operasional harian masjid (pencatatan draft/bantu operasional terbatas dan pemantauan aktivitas harian sesuai izin yang diberikan DKM). | Tanpa hak approval, tanpa tutup buku, tanpa ubah konfigurasi masjid/pengurus. |

### C. Publik (Unauthenticated)
| Pengguna | Halaman / Komponen | Hak Akses Utama |
| :--- | :--- | :--- |
| **Jamaah / Publik** | Portal Publik (`src/app/page.tsx`, `/public/[slug]/tv`, `/donate/[slug]`) | Melihat ringkasan saldo transparan (hanya untuk masjid yang mengaktifkan `publicTransparencyEnabled`), direktori masjid, mode layar TV masjid 16:9, dan berdonasi QRIS. |

---

## 3. Batas Fitur (MVP vs Pasca-MVP)

### In-Scope (MVP)
1. **Autentikasi & Onboarding Tenant (`(public)`):** Login, Register/Aktivasi Masjid, Verify Email, Forgot/Reset/Change Password.
2. **Manajemen Platform & Pembinaan (`SUPER_ADMIN` & `ADMIN_LTMNU`):**
   - Manajemen direktori tenant masjid/musholla (`*.ltmnukotatangerang.com` + opsi Custom Domain), sinkronisasi master data via `takmir-fund`, aktivasi/suspend tenant, monitoring layanan, dan rekap binaan LTMNU.
3. **Manajemen Keuangan Harian Otonom (`OWNER`, `TREASURER`, `AUDITOR`, `STAFF`):**
   - Form sederhana (Tab Pemasukan, Pengeluaran, Pindah Buku) yang menyembunyikan kerumitan Debit/Kredit.
   - Pemisahan visual tegas antara **Dana Tidak Terikat** dan **Dana Terikat** (Zakat, Wakaf, Pembangunan, Yatim).
   - Alur *Approval* untuk pengeluaran di atas `approval_threshold`.
   - Fitur *Reversal* (Koreksi) tanpa tombol hapus permanen untuk transaksi `POSTED`.
   - Upload & streaming aman bukti kwitansi melalui `/api/files/[documentId]` (khusus pengurus internal masjid pemilik).
4. **Pelaporan & Transparansi (`reports` & `public`):**
   - Laporan Kas Mingguan Jumat & Laporan ISAK 35.
   - Export CSV (UTF-8 BOM agar rapi dibuka di Microsoft Excel) & PDF.
   - Mode Layar TV Transparansi Masjid 16:9.
5. **Donasi Digital (`donations`):** Manajemen kampanye donasi internal masjid dan halaman donasi QRIS publik.
6. **Progressive Web App (PWA) untuk Mobile & Tablet:**
   - **Installable App (`Add to Home Screen`):** Mode layar penuh (`standalone`), ergonomi Mobile/Tablet, kamera kwitansi, dan `OfflineIndicator`.

### Out-of-Scope (V2)
- Manajemen inventaris aset fisik & penyusutan otomatis.
- Penjadwalan khatib/imam dan manajemen kajian.
- Aplikasi mobile native (App Store / Play Store terpisah) dan sinkronisasi transaksi offline (*offline-first write*).

---

## 4. Alur Utama Aplikasi
1. **Alur Tata Kelola Platform (`SUPER_ADMIN` / `ADMIN_LTMNU`):** Login di domain utama -> masuk ke Workspace Platform (tanpa konteks masjid) -> sinkronisasi/verifikasi pendaftaran masjid/musholla dari `takmir-fund` -> aktivasi subdomain `<slug>.ltmnukotatangerang.com`.
2. **Alur Pencatatan Transaksi Otonom (`TREASURER`):** Membuka dashboard di subdomain masjidnya -> `/dashboard/journals/create` -> mengisi `JournalFormView` -> submit melalui `useJournalApi.ts` -> Next.js BFF `/api/journals` -> meneruskan ke Golang `ledger-service` dengan `X-Tenant-ID` & `Idempotency-Key`.
3. **Alur Approval Pengeluaran (`OWNER`):** Ketua DKM melihat daftar `PENDING_APPROVAL` di `KetuaDkmDashboard` -> meninjau bukti kwitansi via `/api/files/[documentId]` -> klik Approve -> `/api/journals/[id]/approve`.
4. **Alur Transparansi Publik:** Jamaah membuka portal publik atau layar TV masjid -> memanggil `/api/public/dashboard` -> menampilkan saldo per dana secara real-time.
