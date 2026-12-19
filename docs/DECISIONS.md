# Architecture Decision Records (DECISIONS.md)

Catatan keputusan arsitektur frontend & BFF agar konsisten di seluruh sesi pengembangan.

---

## ADR-FE-001: Next.js BFF dengan Hexagonal DDD + `_factory.ts`
- **Status:** Accepted
- **Keputusan:** Seluruh interaksi client menuju backend melewati Next.js Route Handlers (`src/app/api/*`) yang memanggil modul Hexagonal (`src/modules/*`) melalui `_factory.ts`.
- **Alasan:** Menyimpan Access/Refresh Token di `HttpOnly` cookie (tahan terhadap XSS), menyentralisasi CSRF (`apiCsrf.ts`), RBAC (`policyEngine.ts`), dan pemetaan error (`HttpResultHandler.ts`).

## ADR-FE-002: Kewajiban Tunggal Menggunakan `src/shared-ui/components/*.tsx`
- **Status:** Accepted
- **Keputusan:** Semua komponen UI di `src/sections/` dan `src/app/` wajib menggunakan primitif dari `src/shared-ui/components/*` dan layout dari `src/shared-ui/layout/*`.
- **Alasan:** Menjamin konsistensi visual (palet Emerald/Slate, `tabular-nums`, aksesibilitas) dan mempermudah perubahan tema global tanpa mengedit puluhan file halaman.

## ADR-FE-003: Atomic Design di `src/sections/<module>/` Terpisah dari `src/modules/<module>/`
- **Status:** Accepted
- **Keputusan:** Logika domain/aplikasi/API hooks berada di `src/modules/<module>/`, sedangkan tampilan UI dipecah secara hierarkis (`atoms` -> `molecules` -> `organisms` -> `pages`) di `src/sections/<module>/`.
- **Alasan:** Memisahkan *business logic* dari *visual presentation* secara tegas, membuat komponen UI mudah diuji dan digunakan ulang.

## ADR-FE-004: Biome Menggantikan ESLint + Prettier
- **Status:** Accepted
- **Keputusan:** Menggunakan satu tool (`biome.json`) untuk linting dan formatting.
- **Alasan:** Eksekusi jauh lebih cepat pada proyek dengan banyak modul Hexagonal dan menghindari konflik konfigurasi antara ESLint dan Prettier.

## ADR-FE-005: `Result<T>` Pattern di Core Layer
- **Status:** Accepted
- **Keputusan:** UseCase dan Service mengembalikan `Result<T>` (`src/core/base/Result.ts`) alih-alih melempar error tidak terstruktur.
- **Alasan:** Memaksa controller menangani seluruh jalur sukses dan gagal secara eksplisit (*type-safe*) sebelum dikirim lewat `HttpResultHandler.ts`.

## ADR-FE-006: Progressive Web App (PWA) untuk Mobile & Tablet dengan Kebijakan Online-First Finansial
- **Tanggal:** 2026-12-17
- **Status:** Accepted
- **Keputusan:** Mengimplementasikan PWA (`src/app/manifest.ts`, `public/sw.js`, `PwaInstallBanner`, `OfflineIndicator`) untuk pengalaman layaknya aplikasi native pada Mobile (`< 640px`) dan Tablet (`640px–1023px`), dengan kebijakan Service Worker **Network-Only** untuk seluruh endpoint `/api/auth/*`, `/api/files/*`, dan mutasi finansial.
- **Alasan:** Pengurus DKM mayoritas mengakses aplikasi dari HP atau Tablet di masjid. PWA menghilangkan friksi distribusi toko aplikasi, sementara kebijakan *Network-Only* mencegah kebocoran data lintas-tenant di cache perangkat bersama.

## ADR-FE-007: Pemisahan UI Platform (`SUPER_ADMIN`, `ADMIN_LTMNU`) dan Otonomi Keuangan Tenant Masjid/Musholla
- **Tanggal:** 2026-12-18
- **Status:** Accepted
- **Keputusan:** Memisahkan secara tegas pengalaman UI, navigasi sidebar/bottom-nav, dashboard, dan otorisasi API antara **Role Platform/Organisasi Non-Masjid** (`SUPER_ADMIN`, `ADMIN_LTMNU` dengan `tenantId = null`) dan **Role Otonom Tenant Masjid/Musholla** (`OWNER`, `TREASURER`, `AUDITOR`, `STAFF` dengan `tenantId = UUID`).
- **Alasan:** Keuangan masjid bersifat otonom milik masing-masing DKM. `SUPER_ADMIN` dan `ADMIN_LTMNU` mengelola platform, direktori, dan pembinaan tanpa mengintervensi buku besar privat masjid.

## ADR-FE-008: Split-Screen Auth Shell & Session Enrichment via Golang `GET /api/v1/tenants/session`
- **Tanggal:** 2026-12-18
- **Status:** Accepted
- **Keputusan:** Mengadopsi desain halaman autentikasi *Split-Screen 12 Kolom* (`AuthShellCard` + `TenantContextBadge`) serta memperkaya sesi login `takmir_session` dengan memanggil `GET /api/v1/tenants/session` di Golang `tenant-iam-service` (disimpan ke dual-cookie HttpOnly `takmir_session` + `takmir_ctx`).
- **Alasan:** Meresolusi peran keuangan spesifik (`OWNER`, `TREASURER`, `AUDITOR`, `STAFF`) dari peran dasar `PENGURUS_MASJID` tanpa memanggil `takmir-digital` secara langsung dari frontend.

## ADR-FE-009: Resolusi Audit Siklus ISAK 35 — Batas Kewenangan Draft `STAFF`, Alur `REJECT`, & Paritas Data Real
- **Tanggal:** 2026-12-18
- **Status:** Accepted
- **Keputusan:**
  1. **Kewenangan `STAFF`:** Role `STAFF` diizinkan membuka form catatan harian hanya untuk menyimpan jurnal berstatus **`DRAFT`** (belum memengaruhi buku besar). Hanya `TREASURER` dan `OWNER` yang dapat mem-posting/mengajukan `DRAFT` (`POST /api/journals/[id]/submit`).
  2. **Penolakan Pengeluaran (`REJECT`):** Pengajuan `PENDING_APPROVAL` wajib memiliki jalur penolakan resmi (`POST /api/journals/[id]/reject`) oleh `OWNER` dengan alasan tertulis (`rejectionReason`), mengubah status menjadi `REJECTED` tanpa menghapus jejak pengajuan.
  3. **Zero Static Mock Data di Dashboard Produksi:** Seluruh dashboard (`PengawasDashboardView`, `StaffDashboardView`, `MonitoringView`, dan `/dashboard/adoption`) wajib mengambil data real dari endpoint BFF/Golang API Gateway, serta seluruh tautan Mode Layar TV wajib menggunakan slug dinamis `/public/[slug]/tv`.
- **Alasan:** Menutup seluruh temuan P0 & P1 pada `AUDIT.md` agar tidak ada konflik izin `403`, rute `404`, maupun angka statis yang menyesatkan pengurus masjid saat produksi.
