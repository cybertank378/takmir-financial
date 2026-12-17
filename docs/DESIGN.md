# Design System & UI Guidelines (DESIGN.md)

Panduan visual resmi untuk menjaga konsistensi seluruh tampilan dashboard DKM, portal publik, dan layar TV masjid menggunakan `src/shared-ui/`.

---

## 1. Prinsip Visual
- **Tenang, Amanah, & Mudah Dibaca:** Ramah bagi pengurus masjid (usia 35–65 tahun). Hindari jargon akuntansi teknis di layar input harian.
- **Angka Sejajar (`tabular-nums`):** Seluruh nominal Rupiah wajib menggunakan `font-variant-numeric: tabular-nums` dengan format `Rp 12.500.000`.
- **Satu Sumber Komponen:** Seluruh UI wajib dirakit dari `src/shared-ui/components/*.tsx` dan `src/shared-ui/layout/*`.

---

## 2. Palet Warna (Color Tokens — `src/styles/globals.css`)
| Token | Hex | Penggunaan |
| :--- | :--- | :--- |
| `--color-primary-600` | `#059669` | Tombol utama, menu aktif, aksen masjid (Emerald) |
| `--color-primary-800` | `#065F46` | Header, Sidebar accent, Mode TV Dark-Emerald |
| `--color-secondary-500` | `#D97706` | Badge Dana Terikat (Zakat/Wakaf/Pembangunan) & `PENDING_APPROVAL` |
| `--color-bg-canvas` | `#F8FAFC` | Latar belakang utama aplikasi |
| `--color-bg-surface` | `#FFFFFF` | Card, Table, Modal, Drawer |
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
- **Border Radius:** `8px` (Button, TextField, Select), `12px` (Card, Modal)

---

## 4. Katalog Komponen Wajib (`src/shared-ui/`)

### A. Primitives (`src/shared-ui/components/`)
- **Form Suite (`Form/`):** `FormLayout`, `FormGrid`, `FormControl`, `FormSection`, `FormActions`.
- **Grid Suite (`Grid/`):** `AutoFormGrid` untuk layout responsif 1–3 kolom.
- **Core Primitives:** `Button`, `Card`, `Modal`, `Table`, `TextField`, `SelectField`, `CurrencyField` (khusus input integer Rupiah), `DateField`, `FileUploadField`, `Badge`, `StatusPill`, `Tabs`, `Pagination`, `EmptyState`, `Skeleton`, `Toast` (`AppToastProvider`).

### B. Layout (`src/shared-ui/layout/`)
- `AppLayout.tsx`: Wrapper utama halaman `(protected)`.
- `AppSidebar.tsx` + `sidebar/RecursiveSidebarItem.tsx`: Navigasi dinamis dari `src/security/sidebar/getSidebarMenu.ts`.
- `AppTopbar.tsx`: Info tenant masjid aktif, nama pengurus + role, tombol logout.

### C. Mode Layar TV Transparansi Masjid (16:9 / 1920x1080)
- Latar gelap kontras tinggi (`#064E3B` / `#0F172A`), ukuran angka saldo `48px–64px` (`tabular-nums`), layout 3 kolom (Saldo per Dana, 5 Transaksi Terakhir, QRIS Donasi `280x280px`).
