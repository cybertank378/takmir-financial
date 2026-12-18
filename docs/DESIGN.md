# Design System & UI Guidelines (DESIGN.md)

Panduan visual resmi untuk menjaga konsistensi seluruh tampilan **Platform SaaS (`SUPER_ADMIN`, `ADMIN_LTMNU`)**, **Dashboard Otonom Masjid/Musholla (`OWNER`, `TREASURER`, `AUDITOR`, `STAFF`)**, portal publik, **PWA (Mobile & Tablet)**, dan layar TV masjid menggunakan `src/shared-ui/`.

---

## 1. Prinsip Visual & Pemisahan Konteks Role
- **Tenang, Amanah, & Mudah Dibaca:** Ramah bagi pengurus masjid (usia 35–65 tahun). Hindari jargon akuntansi teknis di layar input harian.
- **Role-Driven Workspace (SaaS Isolation):**
  - **Workspace Platform (`SUPER_ADMIN` & `ADMIN_LTMNU`):** Tidak pernah menampilkan konteks nama masjid pribadi, saldo kas masjid, atau tombol input transaksi/jurnal. Fokus pada manajemen tenant, direktori masjid/musholla, verifikasi, langganan, dan kesehatan sistem.
  - **Workspace Otonom Masjid/Musholla (`OWNER`, `TREASURER`, `AUDITOR`, `STAFF`):** Menampilkan identitas masjid/musholla aktif (`Nama Masjid`, `Subdomain`, `Badge Jenis: MASJID / MUSHOLLA`) di Topbar dan berfokus penuh pada tata kelola keuangan ISAK 35 masjid tersebut.
- **Angka Sejajar (`tabular-nums`):** Seluruh nominal Rupiah wajib menggunakan `font-variant-numeric: tabular-nums` dengan format `Rp 12.500.000`.
- **Satu Sumber Komponen:** Seluruh UI wajib dirakit dari `src/shared-ui/components/*.tsx` dan `src/shared-ui/layout/*`.
- **App-Like PWA Feel di Mobile & Tablet:** Mode `standalone`, `100dvh`, aman terhadap `safe-area-inset-*`, dan target sentuh minimal `44×44px`.

---

## 2. Palet Warna (Color Tokens — `src/styles/globals.css`)
| Token | Hex | Penggunaan |
| :--- | :--- | :--- |
| `--color-primary-600` | `#059669` | Tombol utama, menu aktif, `theme_color` PWA (Emerald) |
| `--color-primary-800` | `#065F46` | Header, Sidebar accent, Mode TV Dark-Emerald |
| `--color-secondary-500` | `#D97706` | Badge Dana Terikat (Zakat/Wakaf/Pembangunan), `PENDING` / `PENDING_APPROVAL` |
| `--color-bg-canvas` | `#F8FAFC` | Latar belakang utama aplikasi (`background_color` PWA) |
| `--color-bg-surface` | `#FFFFFF` | Card, Table, Modal, Drawer, Bottom Sheet |
| `--color-text-primary` | `#0F172A` | Teks judul & nominal utama |
| `--color-text-muted` | `#64748B` | Label form, subtitle, timestamp |
| `--color-income` | `#16A34A` | Pemasukan & saldo positif |
| `--color-expense` | `#DC2626` | Pengeluaran, Reversal, Suspend, & error validasi |
| `--color-border` | `#E2E8F0` | Garis tabel, input, dan divider |

---

## 3. Tipografi & Spacing
- **Font UI:** `Plus Jakarta Sans`
- **Font Angka / Kode Akun:** `JetBrains Mono` atau `Plus Jakarta Sans` (`tabular-nums`)
- **Spacing Scale:** Kelipatan 4px (`4, 8, 12, 16, 24, 32, 48`)
- **Border Radius:** `8px` (Button, TextField, Select), `12px` (Card, Modal), `16px` (Bottom Sheet Mobile)

---

## 4. Spesifikasi UI & Navigasi Berdasarkan Masing-Masing Role

### A. Matriks Konteks Topbar & Sidebar (`getSidebarMenu.ts` & `AppTopbar.tsx`)
| Role | Label Konteks di Topbar | Daftar Menu Sidebar (Desktop/Tablet) | Menu Inti Bottom Nav (Mobile `< 640px`) | Menu yang DILARANG Muncul |
| :--- | :--- | :--- | :--- | :--- |
| **`SUPER_ADMIN`** | `Platform SaaS · Super Admin` + Global Search + Status Sistem | 1. Dashboard Platform<br>2. Manajemen Masjid & Musholla<br>3. Langganan & Billing<br>4. Monitoring Sistem<br>5. Audit Log Global | Dashboard, Masjid, Billing, Lainnya | Profil Masjid Saya, Transaksi/Jurnal, Dana & COA, Donasi Masjid |
| **`ADMIN_LTMNU`** | `LTMNU Kota Tangerang · Admin` | 1. Dashboard LTMNU<br>2. Direktori Masjid & Musholla<br>3. Verifikasi Tenant<br>4. Statistik Adopsi Wilayah | Dashboard, Direktori, Verifikasi, Lainnya | Profil Masjid Saya, Transaksi/Jurnal, Dana & COA, Donasi Masjid, Billing & Monitoring Infrastruktur |
| **`OWNER` (Ketua DKM)** | `[Nama Masjid/Musholla]` + Subdomain + Role `Ketua DKM` | 1. Dashboard DKM<br>2. Persetujuan Pengeluaran<br>3. Buku Besar & Jurnal<br>4. Laporan Jumat & ISAK 35<br>5. Donasi & QRIS<br>6. Pengurus DKM<br>7. Profil Masjid & Domain<br>8. Audit Log Internal | Dashboard, Approval, Laporan, Lainnya | Manajemen Multi-Tenant, Billing Platform, Monitoring Microservices |
| **`TREASURER` (Bendahara)** | `[Nama Masjid/Musholla]` + Subdomain + Role `Bendahara` | 1. Dashboard Keuangan<br>2. Catat Transaksi (`+` / `-` / `⇄`)<br>3. Buku Besar & Jurnal<br>4. Dana & Akun (COA ISAK 35)<br>5. Kampanye Donasi & QRIS<br>6. Laporan Jumat & ISAK 35 | Dashboard, Catat, Jurnal, Laporan | Manajemen Pengurus DKM, Tutup Buku Periode, Ubah Custom Domain, Manajemen Multi-Tenant |
| **`AUDITOR` (Pengawas)** | `[Nama Masjid/Musholla]` + Badge `Read-Only` | 1. Dashboard Pengawasan<br>2. Buku Besar & Bukti Kwitansi<br>3. Laporan Jumat & ISAK 35<br>4. Jejak Audit Internal | Dashboard, Buku Besar, Laporan, Audit | Tombol Catat/Edit/Approve/Reversal, Manajemen Pengurus, Profil Masjid, Manajemen Multi-Tenant |
| **`STAFF` (Operator)** | `[Nama Masjid/Musholla]` + Role `Staf DKM` | 1. Dashboard Operasional<br>2. Aktivitas & Draft Harian<br>3. Laporan Ringkas Publik | Dashboard, Aktivitas, Lainnya | Approval, Reversal, Tutup Buku, Pengurus DKM, Profil Masjid, Manajemen Multi-Tenant |

### B. Blueprint Tata Letak Dashboard Per Role
1. **`SuperAdminDashboard.tsx` (Enterprise SaaS Platform View — Non-Masjid):**
   - **Baris 1 (4 Kartu KPI):** Total Masjid & Musholla Aktif, Pendapatan Langganan (MRR), Total Tenant Terdaftar, Menunggu Verifikasi (`PENDING`, aksen Amber).
   - **Baris 2 (Grid 12 Kolom):** Kiri (`lg:col-span-7`) `TrendAreaChart` pertumbuhan adopsi tenant 6 bulan terakhir; Kanan (`lg:col-span-5`) panel Kesehatan Layanan Microservices (`API Gateway`, `Tenant & IAM`, `Ledger`, `Donation`, `Audit & Notif`, `NATS JetStream`, `PostgreSQL RLS`).
   - **Baris 3 (Tabel Interaktif):** Tabel Manajemen Tenant Masjid & Musholla (`Nama & Badge MASJID/MUSHOLLA`, `Subdomain`, `Wilayah`, `Paket`, `StatusPill`, aksi `Aktifkan` / `Suspend` / `Detail`) + tombol `Sinkronkan Data Masjid` & `Unduh CSV`.
2. **`AdminLtmnuDashboard.tsx` (Monitoring Organisasi LTMNU — Non-Masjid):**
   - **Baris 1 (4 Kartu KPI):** Total Masjid Binaan, Total Musholla Binaan, Menunggu Verifikasi Aktivasi (`PENDING`), Tingkat Adopsi Transparansi Publik (%).
   - **Baris 2 (Grid 2 Kolom):** Sebaran Masjid & Musholla per Kecamatan/Wilayah + Daftar Antrean Verifikasi Tenant Baru.
   - **Baris 3:** Tabel Direktori Masjid & Musholla Binaan (filter jenis `MASJID`/`MUSHOLLA`, wilayah, dan status aktivasi — *tanpa* kolom nominal saldo privat masjid).
3. **`KetuaDkmDashboard.tsx` (Pimpinan Otonom Masjid):**
   - **Baris 1 (KPI Otonom):** Total Saldo Kas & Bank, Saldo Dana Tidak Terikat (Hijau), Saldo Dana Terikat (Amber), Antrean Menunggu Persetujuan (`PENDING_APPROVAL`, Amber).
   - **Baris 2:** Panel **Antrean Persetujuan Pengeluaran** (lengkap dengan tombol tinjau kwitansi & tombol **Setujui / Tolak**) + Aksi Cepat (Tutup Buku Periode, Kelola Pengurus, Pengaturan Domain & Transparansi).
   - **Baris 3:** Ringkasan Arus Kas Bulanan (`TrendAreaChart`) & 5 Transaksi Terakhir.
4. **`BendaharaDashboard.tsx` (Operasional Keuangan Harian):**
   - **Baris 1 (Quick Actions Bar):** 3 tombol aksi besar (`min-h-11`): **[+ Catat Pemasukan]**, **[- Catat Pengeluaran]**, **[⇄ Pindah Buku]** (otomatis nonaktif saat offline di PWA).
   - **Baris 2 (KPI Kas & Dana):** Saldo Kas Tunai, Saldo Rekening Bank, Total Dana Tidak Terikat, Total Dana Terikat.
   - **Baris 3:** Tabel Transaksi Terakhir (dengan status `POSTED` / `PENDING_APPROVAL` dan tombol **Koreksi / Reversal** — tanpa tombol hapus permanen) + Ringkasan Kampanye QRIS Aktif.
5. **`PengawasDashboard.tsx` (Pengawasan Read-Only):**
   - **Banner Informasi:** Badge tenang *"Mode Pengawasan (Read-Only) — Data Keuangan Otonom Masjid"*.
   - **Baris 1 (KPI Audit):** Total Aset Neto Tanpa Pembatasan, Total Aset Neto Dengan Pembatasan, Jumlah Jurnal Terposting Bulan Ini, Jumlah Jurnal Koreksi (Reversal).
   - **Baris 2:** Daftar Transaksi Bernilai Besar + akses langsung pratinjau kwitansi & Jejak Audit Internal.
6. **`StaffDashboard.tsx` (Operasional Terbatas):**
   - Ringkasan jadwal/aktivitas operasional harian, status draft catatan yang diajukan, dan tautan cepat ke Portal Transparansi / Mode Layar TV masjid.

---

## 5. Katalog Komponen Wajib (`src/shared-ui/`)

### A. Primitives (`src/shared-ui/components/`)
- **Form Suite (`Form/`):** `FormLayout`, `FormGrid`, `FormControl`, `FormSection`, `FormActions`.
- **Grid Suite (`Grid/`):** `AutoFormGrid` untuk layout responsif 1–3 kolom.
- **Core Primitives:** `Button`, `Card`, `Modal`, `Table`, `TextField`, `SelectField`, `CurrencyField` (khusus input integer Rupiah), `DateField`, `FileUploadField` (mendukung `capture="environment"` untuk foto kwitansi di Mobile/Tablet), `TrendAreaChart`, `Badge`, `StatusPill`, `Tabs`, `Pagination`, `EmptyState`, `Skeleton`, `Toast` (`AppToastProvider`).
- **PWA Primitives:** `PwaInstallBanner.tsx` (khusus Mobile & Tablet), `OfflineIndicator.tsx` (banner status offline global).

### B. Layout (`src/shared-ui/layout/`)
- `AppLayout.tsx`: Wrapper utama halaman `(protected)` dengan dukungan `100dvh` & `safe-area-inset-*`.
- `AppSidebar.tsx` + `sidebar/RecursiveSidebarItem.tsx`: Navigasi dinamis dari `src/security/sidebar/getSidebarMenu.ts`.
- `AppTopbar.tsx`: Konteks adaptif (Platform Workspace untuk `SUPER_ADMIN`/`ADMIN_LTMNU` vs Nama Masjid aktif untuk role tenant), nama user + role, tombol logout.
- `AppMobileBottomNav.tsx`: Bottom navigation bar khusus Mobile (`< 640px`) yang juga menyesuaikan menu per role & menghormati `env(safe-area-inset-bottom)`.

### C. Mode Layar TV Transparansi Masjid (16:9 / 1920x1080)
- Latar gelap kontras tinggi (`#064E3B` / `#0F172A`), ukuran angka saldo `48px–64px` (`tabular-nums`), layout 3 kolom (Saldo per Dana, 5 Transaksi Terakhir, QRIS Donasi `280x280px`).

---

## 6. Desain Responsif Multi-Device & PWA (Mobile, Tablet, & Desktop)

Seluruh dashboard (baik Platform maupun Tenant Masjid), form transaksi, dan portal publik **WAJIB** dirancang *mobile-first* dan menyesuaikan otomatis dengan ukuran layar perangkat aktif.

### A. Breakpoints Standar (Tailwind CSS)
| Perangkat | Breakpoint | Rentang Lebar | Pola Navigasi Utama | Mode PWA |
| :--- | :--- | :--- | :--- | :--- |
| **Mobile** | Default (`< sm`) | `< 640px` | `AppMobileBottomNav` + Drawer `AppSidebar` | `standalone`, portrait-first, bottom sheet modal |
| **Tablet** | `sm` – `md` | `640px – 1023px` | `AppTopbar` + Collapsible/Rail `AppSidebar` | `standalone`, support portrait & landscape, 2-col grid |
| **Desktop** | `lg` – `2xl` | `>= 1024px` | `AppSidebar` permanen (collapsible) + `AppTopbar` | Opsional desktop install, 3–4 kolom |
| **Layar TV** | `xl`+ (16:9) | `>= 1280px` | Fullscreen tanpa sidebar (`/public/[slug]/tv`) | Kiosk / Fullscreen display |

### B. Checklist Pengujian Wajib Lintas Perangkat & Role
- [ ] Mobile (`375×812` standalone): tidak ada horizontal scroll, `AppMobileBottomNav` menampilkan menu sesuai role dan aman dari `safe-area-inset-bottom`, tombol minimal `44px` (`min-h-11`).
- [ ] Tablet (`768×1024` portrait & `1024×768` landscape standalone): grid 2 kolom proporsional, sidebar rail/drawer berfungsi mulus.
- [ ] Desktop (`1440×900`): sidebar permanen, tabel & dashboard tersusun rapi dengan `tabular-nums`.
- [ ] Role Isolation UI: `SUPER_ADMIN` dan `ADMIN_LTMNU` tidak melihat menu/konteks masjid atau form transaksi; `AUDITOR` tidak melihat tombol mutasi.
- [ ] PWA Installability & Offline: `manifest.webmanifest` valid, Service Worker terdaftar, `OfflineIndicator` muncul saat offline, dan tombol submit transaksi dinonaktifkan saat offline.
