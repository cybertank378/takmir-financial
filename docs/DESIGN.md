# Design System & UI Guidelines (DESIGN.md)

Panduan visual resmi untuk menjaga konsistensi seluruh tampilan **Platform SaaS (`SUPER_ADMIN`, `ADMIN_LTMNU`)**, **Dashboard Otonom Masjid/Musholla (`OWNER`, `TREASURER`, `AUDITOR`, `STAFF`)**, **Halaman Autentikasi Split-Screen**, portal publik, **PWA (Mobile & Tablet)**, dan layar TV masjid menggunakan `src/shared-ui/`.

---

## 1. Prinsip Visual & Pemisahan Konteks Role
- **Tenang, Amanah, & Mudah Dibaca:** Ramah bagi pengurus masjid (usia 35–65 tahun). Hindari jargon akuntansi teknis di layar input harian.
- **Role-Driven Workspace (SaaS Isolation):**
  - **Workspace Platform (`SUPER_ADMIN` & `ADMIN_LTMNU`):** Tidak menampilkan konteks nama masjid pribadi, saldo kas masjid, atau tombol input transaksi/jurnal. Fokus pada manajemen tenant, direktori masjid/musholla, verifikasi, statistik adopsi wilayah, langganan, dan kesehatan sistem.
  - **Workspace Otonom Masjid/Musholla (`OWNER`, `TREASURER`, `AUDITOR`, `STAFF`):** Menampilkan identitas masjid/musholla aktif (`Nama Masjid`, `Subdomain`, `Badge Jenis: MASJID / MUSHOLLA`) di Topbar dan berfokus penuh pada tata kelola keuangan ISAK 35 masjid tersebut.
- **Zero Hardcoded Financial Numbers:** Seluruh komponen dashboard dan monitoring dilarang merender angka saldo/status hardcoded; gunakan `Skeleton` saat memuat dan `EmptyState` saat belum ada transaksi.
- **Angka Sejajar (`tabular-nums`):** Seluruh nominal Rupiah wajib menggunakan `font-variant-numeric: tabular-nums` dengan format `Rp 12.500.000`.
- **Satu Sumber Komponen:** Seluruh UI wajib dirakit dari `src/shared-ui/components/*.tsx` dan `src/shared-ui/layout/*`. Fokus input wajib berwarna Emerald (`#059669`).
- **App-Like PWA Feel di Mobile & Tablet:** Mode `standalone`, `100dvh`, aman terhadap `safe-area-inset-*`, dan target sentuh minimal `44×44px`.

---

## 2. Palet Warna (Color Tokens — `src/styles/globals.css`)
| Token | Hex | Penggunaan |
| :--- | :--- | :--- |
| `--color-primary-600` | `#059669` | Tombol utama, Avatar Emerald, menu aktif, border fokus input, `theme_color` PWA |
| `--color-primary-800` | `#065F46` | Header, Sidebar accent, Panel Hero Auth, Mode TV Dark-Emerald |
| `--color-secondary-500` | `#D97706` | Badge Dana Terikat (Zakat/Wakaf/Pembangunan), `PENDING` / `PENDING_APPROVAL` |
| `--color-bg-canvas` | `#F8FAFC` | Latar belakang utama aplikasi (`background_color` PWA) |
| `--color-bg-surface` | `#FFFFFF` | Card, Topbar, Avatar Popover, Table, Modal, Drawer, Bottom Sheet |
| `--color-text-primary` | `#0F172A` | Teks judul halaman & nominal utama |
| `--color-text-muted` | `#64748B` | Label form, subtitle, email akun, timestamp |
| `--color-income` | `#16A34A` | Pemasukan, status `POSTED`, & saldo positif |
| `--color-expense` | `#DC2626` | Pengeluaran, `REJECTED`, Reversal, Tombol `Keluar` di Avatar Dropdown, & error validasi |
| `--color-border` | `#E2E8F0` | Garis Topbar, kotak tombol lonceng, tabel, input, dan divider |

---

## 3. Tipografi & Spacing
- **Font UI:** `Plus Jakarta Sans`
- **Font Angka / Kode Akun:** `JetBrains Mono` atau `Plus Jakarta Sans` (`tabular-nums`)
- **Spacing Scale:** Kelipatan 4px (`4, 8, 12, 16, 24, 32, 48`)
- **Border Radius:** `8px`–`12px` (Button, SearchField, Square Bell Button), `16px` (`rounded-2xl` pada Card & Avatar Dropdown Popover)

---

## 4. Spesifikasi UI & Navigasi Berdasarkan Masing-Masing Role

### A. Matriks Konteks Topbar & Sidebar (`getSidebarMenu.ts` & `AppTopbar.tsx`)
| Role | Judul & Subtitle Topbar | Placeholder `SearchField` Topbar | Daftar Menu Sidebar (Desktop/Tablet) | Menu Inti Bottom Nav (Mobile `< 640px`) | Menu yang DILARANG Muncul |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`SUPER_ADMIN`** | `Dashboard Platform TakmirAmanah` + `StatusPill` | `Cari data masjid atau subdomain...` | 1. Dashboard Platform (`/dashboard`)<br>2. Manajemen Masjid & Musholla (`/dashboard/mosques`)<br>3. Verifikasi Tenant (`/dashboard/verifications`)<br>4. Statistik Adopsi Wilayah (`/dashboard/adoption`)<br>5. Langganan & Billing (`/dashboard/billing`)<br>6. Monitoring Sistem (`/dashboard/monitoring`)<br>7. Audit Log Global (`/dashboard/audit-logs`) | Dashboard, Masjid, Billing, Lainnya | Profil Masjid Saya, Transaksi/Jurnal, Dana & COA, Rekonsiliasi, Donasi Masjid |
| **`ADMIN_LTMNU`** | `Dashboard LTMNU Kota Tangerang` | `Cari data masjid atau takmir...` | 1. Dashboard LTMNU (`/dashboard`)<br>2. Direktori Masjid & Musholla (`/dashboard/mosques`)<br>3. Verifikasi Tenant (`/dashboard/verifications`)<br>4. Statistik Adopsi Wilayah (`/dashboard/adoption`) | Dashboard, Direktori, Verifikasi, Lainnya | Profil Masjid Saya, Transaksi/Jurnal, Dana & COA, Rekonsiliasi, Donasi Masjid, Billing & Monitoring Infrastruktur |
| **`OWNER` (Ketua DKM)** | `[Judul Halaman]` + `[Nama Masjid] · subdomain` | `Cari transaksi, dana, atau pengurus...` | 1. Dashboard DKM<br>2. Persetujuan Pengeluaran<br>3. Buku Besar & Jurnal<br>4. Rekonsiliasi Bank<br>5. Dana & Bagan Akun (COA)<br>6. Laporan Jumat & ISAK 35<br>7. Donasi & QRIS<br>8. Pengurus DKM<br>9. Profil, Paket, & Domain Masjid | Dashboard, Approval, Laporan, Lainnya | Manajemen Multi-Tenant, Billing Platform, Monitoring Microservices |
| **`TREASURER` (Bendahara)** | `[Judul Halaman]` + `[Nama Masjid] · subdomain` | `Cari transaksi, dana, atau akun COA...` | 1. Dashboard Keuangan<br>2. Catat Transaksi (`+` / `-` / `⇄`)<br>3. Buku Besar & Jurnal<br>4. Rekonsiliasi Bank<br>5. Dana & Akun (COA ISAK 35)<br>6. Kampanye Donasi & QRIS<br>7. Laporan Jumat & ISAK 35 | Dashboard, Catat, Jurnal, Laporan | Manajemen Pengurus DKM, Tutup Buku Periode, Ubah Custom Domain, Manajemen Multi-Tenant |
| **`AUDITOR` (Pengawas)** | `[Judul Halaman]` + Badge `Read-Only` | `Cari jurnal, laporan, atau audit...` | 1. Dashboard Pengawasan<br>2. Buku Besar & Bukti Kwitansi<br>3. Laporan Jumat & ISAK 35<br>4. Riwayat Tutup Buku & Audit | Dashboard, Buku Besar, Laporan, Audit | Tombol Catat/Edit/Approve/Reject/Reversal, Rekonsiliasi Mutasi, Manajemen Pengurus, Profil Masjid, Manajemen Multi-Tenant |
| **`STAFF` (Operator)** | `[Judul Halaman]` + `[Nama Masjid]` | `Cari draft harian atau laporan...` | 1. Dashboard Operasional<br>2. Buat Draft Catatan Harian (`/dashboard/journals/create?mode=draft`)<br>3. Laporan Ringkas Publik | Dashboard, Draft, Lainnya | Posting Langsung, Approval, Reject, Reversal, Rekonsiliasi, Tutup Buku, Pengurus DKM, Profil Masjid, Manajemen Multi-Tenant |

### B. Spesifikasi Visual `AppTopbar.tsx` & Avatar Popover Menu
1. **Sisi Kiri — Judul Halaman & Konteks Workspace:** Tombol Hamburger (`md:hidden`, `min-h-11 min-w-11`), judul halaman (`font-extrabold text-slate-900`), dan subtitle kontekstual (`Nama Masjid · <slug>.ltmnukotatangerang.com` untuk `TENANT_ROLES`, deskripsi halaman untuk `PLATFORM_ROLES`, serta badge `Read-Only` untuk `AUDITOR`).
2. **Sisi Kanan — 3 Elemen Bersih (`SearchField` + `Bell` + `Avatar Circle`):**
   - `SearchField` (`variant="subtle"`, `rounded-xl`, `w-56 xl:w-72`) + tombol toggle search di layar `< lg`.
   - Tombol Lonceng Notifikasi (`h-10 w-10 rounded-xl border border-slate-200/90 bg-white`) dengan dot indikator saat `notificationCount > 0`.
   - Lingkaran `Avatar` Emerald (`h-10 w-10 rounded-full bg-[#059669]`) dengan *outer ring* Emerald (`ring-2 ring-[#059669] ring-offset-2 ring-offset-white`).
3. **Kartu Dropdown Menu Saat Avatar Diklik (`rounded-2xl shadow-xl w-64 bg-white border border-slate-200/90`):**
   - **Header Identitas:** Avatar Emerald + dot status online hijau di kanan bawah, Nama Pengguna, Email, dan Label Role hijau (`text-emerald-700`), ditambah strip nama/subdomain masjid khusus `TENANT_ROLES`.
   - **Daftar Navigasi:** `Dashboard` (`Home`), `Profil Akun` (`User`), `Profil Masjid` (`Building2`, khusus `OWNER`), serta `Bantuan & Panduan` (`HelpCircle`).
   - **Footer Keluar:** Tombol penuh merah `Button` (`variant="filled" color="error" fullWidth leftIcon={LogOut}`) berlabel **"Keluar"**.

### C. Blueprint Tata Letak Dashboard & Halaman Khusus Hasil Audit
1. **`SuperAdminDashboard.tsx` & `/dashboard/monitoring`:** Data real dari `/api/mosques` dan `/api/monitoring/health` (status, uptime, dan latensi `tabular-nums` tanpa array statis).
2. **`AdminLtmnuDashboard.tsx` & `/dashboard/adoption` (`AdoptionStatsSection.tsx`):** Menampilkan KPI adopsi lintas kecamatan Kota Tangerang, grafik/tabel persentase masjid & musholla aktif per kecamatan, dan filter status transparansi publik dari `/api/mosques/adoption` (tanpa saldo privat).
3. **`KetuaDkmDashboard.tsx` (Termasuk Aksi Setujui & Tolak + Riwayat Tutup Buku):**
   - Panel `PENDING_APPROVAL` memiliki tombol **Setujui** (Emerald) dan **Tolak** (Outline Merah -> membuka `RejectJournalModal` dengan input `TextAreaField` alasan penolakan wajib minimal 5 karakter).
   - Panel Tutup Buku dilengkapi daftar/tabel ringkas **Riwayat Periode Buku yang Sudah Ditutup** (`CLOSED`) dari `GET /api/periods`, serta kartu pengajuan upgrade paket SaaS di halaman Profil Masjid.
4. **`BendaharaDashboard.tsx` & Halaman `/dashboard/funds`:** Mendukung tambah/nonaktifkan Pos Dana ISAK 35 kustom (`FundFormModal`), review & submit `DRAFT` yang dibuat `STAFF`, serta rekonsiliasi bank CSV.
5. **`PengawasDashboard.tsx` (Data Real 100% Read-Only):** Terhubung langsung ke `useFundsApi`, `useJournalApi`, `useReportApi`, dan `GET /api/periods` (tanpa konstanta saldo statis).
6. **`StaffDashboard.tsx` (Data Real & Tautan Valid):** Menampilkan daftar jurnal `DRAFT` real dari `useJournalApi`, tombol **"Buat Draft Catatan Harian"** (`/dashboard/journals/create?mode=draft`), dan tombol **"Layar TV Masjid"** yang mengarah secara dinamis ke `/public/${tenantSlug}/tv` (dinonaktifkan dengan tooltip jika `tenantSlug` kosong, tidak pernah ke `/public/tv`).
7. **Halaman Profil Masjid (`/dashboard/mosques` & `/dashboard/profile` — `MosqueProfileSection.tsx` & `EditMosqueView.tsx`):** Menggunakan pola **Compact Header Strip + 3-Tab Workspace** (`max-w-6xl space-y-4`) agar muat dalam 1 viewport desktop (`1440×900`):
   - **Compact Header Strip (`TakmirDigitalIdentityCard mode="header"`):** Selalu tampil di atas tab (ikon `MasjidIcon`, nama masjid, badge jenis + `LtmnuTierBadge` + status verifikasi/publikasi + paket aktif, baris info cepat kode LTMNU + wilayah + subdomain beserta tombol salin, thumbnail mini QR `72×72px`, serta tombol **Kartu QR**, **Sinkronkan**, dan **TakmirDigital**).
   - **Tab `Tata Kelola & Keuangan` (default):** `MosqueFormView` ringkas (`CurrencyField` batas approval + `SelectField` zona waktu dalam `FormGrid cols={2}`, serta `Switch` transparansi + tombol **Simpan Pengaturan** sejajar dalam satu baris).
   - **Tab `Data Induk & QR LTMNU`:** `TakmirDigitalIdentityCard mode="details"` (grid *key-value* 4 kolom padat + strip aksi Kartu QR Resmi & Unduh PDF).
   - **Tab `Domain & Paket SaaS`:** `SubscriptionUpgradeCard` (banner status 1 baris + perbandingan paket `FREE`/`PRO`/`ENTERPRISE` di dalam `Modal` upgrade) dan `CustomDomainCard` (`compact` subdomain strip + konfigurasi Custom Domain & tabel DNS).

### D. Halaman Autentikasi & Split-Screen Login (`src/sections/auth/`)
Kerangka **`AuthShellCard`** *Split-Screen 12 Kolom* (`lg:col-span-5` Dark-Emerald `#065F46` + `lg:col-span-7` Workspace Form `#F8FAFC`), `TenantContextBadge`, tab **Masuk** / **Aktivasi Masjid**, inline banners (`session_expired`, `429 Retry-After`, `onboardingRequired`), input `TextField` berfokus Emerald `#059669`, serta `DemoAccessCard` opsional saat `NEXT_PUBLIC_DEMO_MODE_ENABLED="true"`.

---

## 5. Katalog Komponen Wajib (`src/shared-ui/`)
- **Form Suite (`Form/`):** `FormLayout`, `FormGrid`, `FormControl`, `FormSection`, `FormActions`.
- **Grid Suite (`Grid/`):** `AutoFormGrid`.
- **Core Primitives:** `Button`, `Card`, `Modal`, `Table`, `TextField`, `TextAreaField`, `SearchField`, `SelectField`, `CurrencyField`, `DateField`, `FileUploadField`, `TrendAreaChart`, `FeatureGate`, `TrialBanner`, `DemoModeBanner`, `Avatar`, `DropdownItem`, `Badge`, `StatusPill`, `Tabs`, `Pagination`, `EmptyState`, `Skeleton`, `Toast`.
- **PWA Primitives:** `PwaInstallBanner.tsx`, `OfflineIndicator.tsx`.
- **Layout (`src/shared-ui/layout/`):** `AppLayout.tsx`, `AppSidebar.tsx`, `AppTopbar.tsx`, `AppMobileBottomNav.tsx`.

---

## 6. Desain Responsif Multi-Device & PWA (Mobile, Tablet, & Desktop)
- **Mobile (`< 640px`, `375×812` standalone):** 1 kolom, tanpa horizontal overflow, `AppMobileBottomNav` aman dari `safe-area-inset-bottom`, target sentuh `min-h-11` (`44px`), modal tampil sebagai bottom sheet.
- **Tablet (`640px – 1023px`, `768×1024` & `1024×768` standalone):** Grid 2 kolom, sidebar collapsible/rail.
- **Desktop (`>= 1024px`, `1440×900`):** Sidebar permanen, `AppTopbar` penuh dengan `SearchField` + `Bell` + `Avatar` Emerald Popover, angka `tabular-nums`.
- **Layar TV (`>= 1280px` 16:9):** Fullscreen `/public/[slug]/tv` tanpa sidebar, auto-refresh 60 detik.
