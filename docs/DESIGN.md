# Design System & UI Guidelines (DESIGN.md)

Panduan visual resmi untuk menjaga konsistensi seluruh tampilan dashboard DKM, portal publik, **PWA (Mobile & Tablet)**, dan layar TV masjid menggunakan `src/shared-ui/`.

---

## 1. Prinsip Visual
- **Tenang, Amanah, & Mudah Dibaca:** Ramah bagi pengurus masjid (usia 35–65 tahun). Hindari jargon akuntansi teknis di layar input harian.
- **Angka Sejajar (`tabular-nums`):** Seluruh nominal Rupiah wajib menggunakan `font-variant-numeric: tabular-nums` dengan format `Rp 12.500.000`.
- **Satu Sumber Komponen:** Seluruh UI wajib dirakit dari `src/shared-ui/components/*.tsx` dan `src/shared-ui/layout/*`.
- **App-Like PWA Feel di Mobile & Tablet:** Saat dibuka dari Home Screen (`display: standalone`), antarmuka terasa seperti aplikasi native—bebas *bounce scroll* berlebih, menghormati *safe-area* notch/home-indicator, dan memiliki target sentuh minimal `44×44px`.

---

## 2. Palet Warna (Color Tokens — `src/styles/globals.css`)
| Token | Hex | Penggunaan |
| :--- | :--- | :--- |
| `--color-primary-600` | `#059669` | Tombol utama, menu aktif, `theme_color` PWA (Emerald) |
| `--color-primary-800` | `#065F46` | Header, Sidebar accent, Mode TV Dark-Emerald |
| `--color-secondary-500` | `#D97706` | Badge Dana Terikat (Zakat/Wakaf/Pembangunan) & `PENDING_APPROVAL` |
| `--color-bg-canvas` | `#F8FAFC` | Latar belakang utama aplikasi (`background_color` PWA) |
| `--color-bg-surface` | `#FFFFFF` | Card, Table, Modal, Drawer, Bottom Sheet |
| `--color-text-primary` | `#0F172A` | Teks judul & nominal utama |
| `--color-text-muted` | `#64748B` | Label form, subtitle, timestamp |
| `--color-income` | `#16A34A` | Pemasukan & saldo positif |
| `--color-expense` | `#DC2626` | Pengeluaran, Reversal, & error validasi |
| `--color-border` | `#E2E8F0` | Garis tabel, input, dan divider |

---

## 3. Tipografi & Spacing
- **Font UI:** `Plus Jakarta Sans`
- **Font Angka / Kode Akun:** `JetBrains Mono` atau `Plus Jakarta Sans` (`tabular-nums`)
- **Spacing Scale:** Kelipatan 4px (`4, 8, 12, 16, 24, 32, 48`)
- **Border Radius:** `8px` (Button, TextField, Select), `12px` (Card, Modal), `16px` (Bottom Sheet Mobile)

---

## 4. Katalog Komponen Wajib (`src/shared-ui/`)

### A. Primitives (`src/shared-ui/components/`)
- **Form Suite (`Form/`):** `FormLayout`, `FormGrid`, `FormControl`, `FormSection`, `FormActions`.
- **Grid Suite (`Grid/`):** `AutoFormGrid` untuk layout responsif 1–3 kolom.
- **Core Primitives:** `Button`, `Card`, `Modal`, `Table`, `TextField`, `SelectField`, `CurrencyField` (khusus input integer Rupiah), `DateField`, `FileUploadField` (mendukung `capture="environment"` untuk foto kwitansi di Mobile/Tablet), `Badge`, `StatusPill`, `Tabs`, `Pagination`, `EmptyState`, `Skeleton`, `Toast` (`AppToastProvider`).
- **PWA Primitives:** `PwaInstallBanner.tsx` (prompt instalasi non-intrusif khusus Mobile & Tablet), `OfflineIndicator.tsx` (banner status offline global).

### B. Layout (`src/shared-ui/layout/`)
- `AppLayout.tsx`: Wrapper utama halaman `(protected)` dengan dukungan `100dvh` & `safe-area-inset-*`.
- `AppSidebar.tsx` + `sidebar/RecursiveSidebarItem.tsx`: Navigasi dinamis dari `src/security/sidebar/getSidebarMenu.ts`.
- `AppTopbar.tsx`: Info tenant masjid aktif, nama pengurus + role, tombol logout.
- `AppMobileBottomNav.tsx`: Bottom navigation bar khusus Mobile (`< 640px`) yang menghormati `env(safe-area-inset-bottom)`.

### C. Mode Layar TV Transparansi Masjid (16:9 / 1920x1080)
- Latar gelap kontras tinggi (`#064E3B` / `#0F172A`), ukuran angka saldo `48px–64px` (`tabular-nums`), layout 3 kolom (Saldo per Dana, 5 Transaksi Terakhir, QRIS Donasi `280x280px`).

---

## 5. Desain Responsif Multi-Device & PWA (Mobile, Tablet, & Desktop)

Seluruh halaman dashboard DKM, form transaksi, dan portal publik **WAJIB** dirancang *mobile-first* dan menyesuaikan otomatis dengan ukuran layar perangkat aktif (*active device viewport*).

### A. Breakpoints Standar (Tailwind CSS)
| Perangkat | Breakpoint | Rentang Lebar | Pola Navigasi Utama | Mode PWA |
| :--- | :--- | :--- | :--- | :--- |
| **Mobile** | Default (`< sm`) | `< 640px` | `AppMobileBottomNav` + Drawer `AppSidebar` | `standalone`, portrait-first, bottom sheet modal |
| **Tablet** | `sm` – `md` | `640px – 1023px` | `AppTopbar` + Collapsible/Rail `AppSidebar` | `standalone`, support portrait & landscape, split/2-col grid |
| **Desktop** | `lg` – `2xl` | `>= 1024px` | `AppSidebar` permanen (collapsible) + `AppTopbar` | Opsional desktop install, 3–4 kolom |
| **Layar TV** | `xl`+ (16:9) | `>= 1280px` | Fullscreen tanpa sidebar (`/public/[slug]/tv`) | Kiosk / Fullscreen display |

### B. Mobile View & PWA Design (`< 640px`)
- **Standalone Shell & Safe Area:** Gunakan `min-h-[100dvh]`, `pt-[env(safe-area-inset-top)]` pada `AppTopbar`, dan `pb-[env(safe-area-inset-bottom)]` pada `AppMobileBottomNav` agar tidak tertutup notch atau home indicator iOS/Android.
- **Navigasi & Ergonomi:** `AppMobileBottomNav` menampilkan maksimal 4–5 menu inti (Dashboard, Transaksi, Laporan, Lainnya -> buka drawer `AppSidebar`).
- **Tap Target Ramah Jempol:** Seluruh tombol, input, dan item interaktif minimal setinggi `44px` (`min-h-11`); tombol submit pada form/modal menggunakan lebar penuh (`w-full`).
- **Tata Letak 1 Kolom:** Seluruh KPI card, `FormGrid`, dan `AutoFormGrid` menumpuk 1 kolom (`grid-cols-1`) dengan padding `16px` (`p-4`), tanpa *horizontal overflow*.
- **Modal sebagai Bottom Sheet:** Pada Mobile, `Modal.tsx` beradaptasi menempel di bawah layar (bottom sheet) agar mudah dijangkau satu tangan.
- **Tabel & Angka Rupiah:** Tabel dibungkus kontainer `overflow-x-auto` atau disajikan sebagai *stacked card* ringkas agar nominal `tabular-nums` tetap terbaca utuh.

### C. Tablet View & PWA Design (`640px – 1023px`)
- **Orientasi Portrait & Landscape:** Layout beradaptasi mulus antara `768×1024` (portrait) dan `1024×768` (landscape) saat dipasang sebagai PWA di iPad / Android Tablet masjid.
- **Navigasi Adaptif:** Gunakan `AppTopbar` + `AppSidebar` mode *rail* (ikon + label ringkas) atau drawer collapsible agar area kerja tabel & form tetap lega.
- **Tata Letak 2 Kolom:** Dashboard KPI dan `FormGrid` / `AutoFormGrid` beradaptasi ke 2 kolom (`sm:grid-cols-2` / `md:grid-cols-2`).
- **Modal & Tabel:** Modal tampil di tengah layar (`max-w-lg`) dengan margin aman; kolom tabel prioritas (tanggal, keterangan, nominal Rupiah, status) sejajar tanpa terpotong.

### D. Desktop View Design (`>= 1024px`)
- **Workspace Penuh:** `AppSidebar` tampil permanen di sisi kiri (dapat di-collapse ke mode ikon), berpasangan dengan `AppTopbar`.
- **Grid 3–4 Kolom:** Kartu ringkasan saldo dana ISAK 35 menggunakan `lg:grid-cols-3` / `xl:grid-cols-4`.
- **Form Terstruktur:** Gunakan `FormGrid` 2–3 kolom untuk form transaksi/profil.

### E. Komponen Khusus PWA (`src/shared-ui/components/`)
1. **`PwaInstallBanner.tsx`:**
   - Hanya muncul pada Mobile & Tablet (`lg:hidden`) ketika aplikasi belum berjalan dalam mode `standalone` (`display-mode: standalone`) dan user belum menutupnya dalam 7 hari terakhir.
   - Android/Chrome: memicu `beforeinstallprompt`.
   - iOS/iPadOS Safari: menampilkan instruksi ringkas 2 langkah ("Ketuk ikon Share -> Tambah ke Layar Utama").
2. **`OfflineIndicator.tsx`:**
   - Banner tipis di bawah `AppTopbar` saat `navigator.onLine === false` dengan pesan jelas: *"Koneksi terputus. Pencatatan transaksi dinonaktifkan sementara hingga online kembali."*

---

## 6. Standar Interaksi, Aksesibilitas, & Verifikasi Lintas Perangkat
- **Target Sentuh:** Minimal `44×44px` (`min-h-11`).
- **Fokus Keyboard & Kontras:** Indikator `:focus-visible` jelas; kontras teks minimal `4.5:1`.
- **Hover Isolation:** Bungkus efek hover pada `@media (hover: hover) and (pointer: fine)` agar tidak menempel (*sticky hover*) di layar sentuh Mobile/Tablet.
- **Reduced Motion:** Hormati `prefers-reduced-motion: reduce`.
- **Checklist Pengujian Wajib:**
  - [ ] Mobile (`375×812`) & mode PWA `standalone`: tidak ada horizontal scroll, `AppMobileBottomNav` aman dari `safe-area-inset-bottom`, tombol mudah ditekan.
  - [ ] Tablet (`768×1024` portrait & `1024×768` landscape): grid 2 kolom proporsional, sidebar rail/drawer berfungsi mulus.
  - [ ] Desktop (`1440×900`): sidebar permanen, tabel & dashboard tersusun rapi dengan `tabular-nums`.
  - [ ] PWA Installability & Offline: `manifest.webmanifest` valid, Service Worker terdaftar, `OfflineIndicator` muncul saat offline, dan tombol submit transaksi dinonaktifkan saat offline.
