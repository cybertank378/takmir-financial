# Engineering Rules & Coding Standards (RULES.md)

Aturan teknis ketat yang wajib dipatuhi oleh developer dan AI Agent.

---

## 1. Aturan Wajib Komponen UI (`src/shared-ui/components/*.tsx`)
1. **DILARANG membuat komponen primitif duplikat** di dalam `src/sections/` atau `src/app/`.
2. Seluruh tombol, input teks, dropdown, checkbox, tabel, modal, card, badge, alert, chart, dan grid form **WAJIB** diimpor dari `@/shared-ui/components/*` (misalnya `Button`, `TextField`, `Table`, `Card`, `Modal`, `TrendAreaChart`, `Form/*`, `Grid/AutoFormGrid`, `PwaInstallBanner`, `OfflineIndicator`).
3. Jika sebuah primitif UI belum ada di `src/shared-ui/components/`, buat terlebih dahulu primitif generik yang reusable di `src/shared-ui/components/`, baru gunakan di `src/sections/<module>/`.

---

## 2. Aturan Otonomi Keuangan & Isolasi Role SaaS (WAJIB)
1. **Role Non-Masjid (`SUPER_ADMIN`, `ADMIN_LTMNU`):**
   - Tidak memiliki `tenantId`/`mosqueId` pribadi (`tenantId === null`).
   - **DILARANG** menampilkan menu finansial otonom masjid (`Jurnal`, `Dana & COA`, `Donasi Masjid`, `Profil Masjid Saya`) di `getSidebarMenu.ts` maupun `AppMobileBottomNav.tsx`.
   - **DILARANG** mengakses endpoint privat keuangan masjid (`/api/journals/*`, `/api/funds/*`, `/api/accounts/*`, `/api/files/*`, `/api/reports/*` internal masjid) — `scopeGuard.ts` dan `policyEngine.ts` wajib menolak dengan `403 Forbidden`.
   - Perbedaan kewenangan: `SUPER_ADMIN` mengelola platform penuh (aktivasi/suspend, sync master data, subdomain/custom domain, billing, monitoring sistem, audit global); `ADMIN_LTMNU` terbatas pada verifikasi onboarding, direktori binaan, dan statistik adopsi non-privat.
2. **Role Otonom Masjid/Musholla (`OWNER`, `TREASURER`, `AUDITOR`, `STAFF`):**
   - Wajib memiliki `tenantId` (UUID valid) dan seluruh query/mutasi diisolasi hanya untuk `tenantId` miliknya.
   - **DILARANG** mengakses endpoint lintas-tenant (`/api/mosques/sync`, `/api/mosques/[id]/status`, monitoring microservices, daftar seluruh tenant platform).
   - **Strict Read-Only untuk `AUDITOR`:** UI tidak boleh merender tombol Create/Edit/Approve/Reverse/Close Period; BFF wajib menolak semua method `POST`/`PATCH`/`PUT`/`DELETE` untuk `AUDITOR`.

---

## 3. Aturan Dependency Antar Layer (Hexagonal Boundary)
| Layer | Boleh Mengimpor Dari | DILARANG Mengimpor Dari |
| :--- | :--- | :--- |
| `modules/*/domain/` | `core/base`, `core/errors`, `core/types` | `react`, `next/*`, `prisma`, `infrastructure/`, `sections/`, `shared-ui/` |
| `modules/*/application/` | `domain/`, `core/*`, `security/` | `next/server`, `react`, `sections/` |
| `modules/*/infrastructure/` | `domain/`, `application/`, `core/*`, `libs/*` | `sections/`, `shared-ui/` |
| `modules/*/presentation/` | `domain/dto`, `domain/types`, `shared/lib/api/*` | `infrastructure/repo`, `libs/prisma` |
| `sections/*` | `shared-ui/*`, `shared/*`, `modules/*/presentation`, `modules/*/domain/dto` | `infrastructure/`, `libs/prisma`, raw HTML form primitives |
| `app/api/*` | `modules/*/infrastructure/http`, `core/utils/runWithRequestContext` | Logika bisnis langsung atau query Prisma langsung |

---

## 4. Pola Error Handling & `Result<T>`
- **Gunakan Railway-Oriented Programming (`src/core/base/Result.ts`):** UseCase dan Service mengembalikan `Result<T>` (`Result.ok(data)` atau `Result.fail(error)`), bukan melempar exception sembarangan untuk error bisnis.
- **Hirarki Error (`src/core/errors/`):** `DomainError`, `ValidationError` (`handleZodError.ts`), `OptimisticLockError`, `ApiError` / `AppError`.
- Semua error di Route Handler wajib diformat melalui `src/core/utils/HttpResultHandler.ts`.

---

## 5. Aturan Keamanan PWA (Mobile & Tablet)
1. **DILARANG meng-cache response API sensitif di Service Worker:** Endpoint `/api/auth/*`, `/api/files/*`, `/api/journals/*`, `/api/users/*`, dan seluruh request `POST`/`PATCH`/`DELETE` WAJIB menggunakan strategi **`Network-Only`**.
2. **Wajib Bersihkan Cache Saat Logout:** Saat user memanggil logout, pastikan tidak ada data sesi atau cache privat tersisa di browser/PWA storage.
3. **Proteksi Mutasi Saat Offline:** Hook `useNetworkStatus` wajib menonaktifkan aksi submit mutasi keuangan ketika perangkat offline dan menampilkan `OfflineIndicator`.
4. **Safe Area & Viewport:** Seluruh layout Mobile/Tablet PWA wajib memakai `100dvh` dan `env(safe-area-inset-*)`.

---

## 6. Library & Tooling
- **Formatter & Linter:** Wajib gunakan **Biome** (`biome.json`). Jangan tambahkan `.eslintrc` atau `.prettierrc`.
- **Validasi:** Wajib **Zod** di `infrastructure/validators/<module>.validator.ts`.
- **Testing:** Wajib **Vitest** (`vitest.config.ts`). Setiap UseCase dan Mapper wajib memiliki unit test (Triple-A, 100% coverage).
- **Angka Keuangan:** Dilarang `parseFloat` untuk Rupiah. Gunakan integer Rupiah dan `Money` Value Object.
- **Security:** Setiap endpoint privat wajib memeriksa `AuthContext.ts` + `policyEngine.ts` + `scopeGuard.ts`; jangan pernah mengembalikan field rahasia tanpa melewati `fieldGuard.ts`.
