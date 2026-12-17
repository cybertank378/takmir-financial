# Product Requirements Document (PRD) — MasjidFin Web & Portal

**Nama Produk:** MasjidFin SaaS (Sistem Manajemen Keuangan Masjid & Musholla Multi-Tenant)  
**Arsitektur Web:** Next.js App Router (Hexagonal DDD + Atomic Design + PWA Mobile/Tablet)  
**Integrasi Backend:** Golang Microservices (ISAK 35 Double-Entry Engine)

---

## 1. Tujuan Produk
Menyediakan antarmuka web yang tenang, mudah dipahami oleh pengurus DKM lintas usia, aman secara multi-tenant, dapat diinstal layaknya aplikasi di ponsel & tablet (**PWA**), dan transparan bagi jamaah untuk mengelola keuangan masjid/musholla sesuai standar **ISAK 35**.

---

## 2. Target Pengguna & Dashboard Per Role (`src/app/(protected)/dashboard/components/`)
| Role | Komponen Dashboard | Hak Akses Utama |
| :--- | :--- | :--- |
| **Platform Super Admin** | `SuperAdminDashboard.tsx` | Monitoring seluruh tenant masjid, status langganan, suspend/aktivasi tenant. |
| **Ketua DKM (`OWNER`)** | `KetuaDkmDashboard.tsx` | Persetujuan (*approval*) pengeluaran di atas limit, manajemen pengurus, tutup buku periode, audit log. |
| **Bendahara (`TREASURER`)** | `BendaharaDashboard.tsx` | Input pemasukan/pengeluaran/pindah buku, upload kwitansi, buat jurnal pembalik (*reversal*), kelola kampanye donasi. |
| **Pengawas (`AUDITOR`)** | `PengawasDashboard.tsx` | *Read-only* seluruh buku besar, bukti kwitansi, laporan ISAK 35, dan jejak audit. |
| **Jamaah / Publik** | Portal Publik (`src/app/page.tsx` & `/public/*`) | Melihat ringkasan saldo transparan, direktori masjid, mode layar TV masjid, dan berdonasi QRIS. |

---

## 3. Batas Fitur (MVP vs Pasca-MVP)

### In-Scope (MVP)
1. **Autentikasi & Onboarding Tenant (`(public)`):** Login, Register Masjid, Verify Email, Forgot/Reset/Change Password.
2. **Manajemen Keuangan Harian (`ledger` / `journals`):**
   - Form sederhana (Tab Pemasukan, Pengeluaran, Pindah Buku) yang menyembunyikan kerumitan Debit/Kredit.
   - Pemisahan visual tegas antara **Dana Tidak Terikat** dan **Dana Terikat** (Zakat, Wakaf, Pembangunan, Yatim).
   - Alur *Approval* untuk pengeluaran di atas `approval_threshold`.
   - Fitur *Reversal* (Koreksi) tanpa tombol hapus permanen untuk transaksi `POSTED`.
   - Upload & streaming aman bukti kwitansi melalui `/api/files/[documentId]`.
3. **Pelaporan & Transparansi (`reports` & `public`):**
   - Laporan Kas Mingguan Jumat & Laporan ISAK 35.
   - Export CSV (UTF-8 BOM agar rapi dibuka di Microsoft Excel) melalui `/api/public/export` dan `/api/reports/export`.
   - Mode Layar TV Transparansi Masjid 16:9.
4. **Donasi Digital (`donations`):** Manajemen kampanye donasi dan halaman donasi QRIS publik.
5. **Progressive Web App (PWA) untuk Mobile & Tablet:**
   - **Installable App (`Add to Home Screen`):** Pengurus DKM dapat menginstal MasjidFin di HP (Android/iOS) dan Tablet (iPad/Android Tablet) dengan mode layar penuh (`standalone`) tanpa address bar browser.
   - **Mobile & Tablet Ergonomics:** Navigasi bawah (`AppMobileBottomNav`) di ponsel, sidebar adaptif di tablet, serta dukungan kamera perangkat saat memotret bukti kwitansi.
   - **Offline Awareness:** Menampilkan indikator status koneksi (`OfflineIndicator`) dan halaman fallback offline yang ramah; mutasi keuangan tetap mewajibkan koneksi internet (*online-only*) demi akurasi saldo & idempotency.

### Out-of-Scope (V2)
- Manajemen inventaris aset fisik & penyusutan otomatis.
- Penjadwalan khatib/imam dan manajemen kajian.
- Aplikasi mobile native (App Store / Play Store terpisah) dan sinkronisasi transaksi offline (*offline-first write*).

---

## 4. Alur Utama Aplikasi
1. **Alur Pencatatan Transaksi:** Bendahara membuka `/dashboard/journals/create` (baik di Desktop maupun PWA Mobile/Tablet) -> mengisi `JournalFormView` (menggunakan `shared-ui/components/Form/*`) -> submit melalui `useJournalApi.ts` -> Next.js BFF `/api/journals` (`_factory.ts` -> `JournalController` -> `CreateJournalUseCase`) -> meneruskan ke Golang `ledger-service` dengan `Idempotency-Key` -> mengembalikan `BaseApiResponseDTO`.
2. **Alur Approval Pengeluaran:** Ketua DKM melihat daftar `PENDING_APPROVAL` di `KetuaDkmDashboard` -> klik detail -> meninjau bukti kwitansi via `/api/files/[documentId]` -> klik Approve -> memanggil `/api/journals/[id]/approve`.
3. **Alur Transparansi Publik:** Jamaah membuka portal publik atau layar TV masjid -> memanggil `/api/public/dashboard` -> menampilkan saldo per dana secara real-time.
