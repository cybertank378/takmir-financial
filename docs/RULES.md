# Engineering Rules & Coding Standards (RULES.md)

Aturan teknis ketat yang wajib dipatuhi oleh developer dan AI Agent.

---

## 1. Aturan Wajib Komponen UI (`src/shared-ui/components/*.tsx`)
1. **DILARANG membuat komponen primitif duplikat** di dalam `src/sections/` atau `src/app/`.
2. Seluruh tombol, input teks, dropdown, checkbox, tabel, modal, card, badge, alert, dan grid form **WAJIB** diimpor dari `@/shared-ui/components/*` (misalnya `Button`, `TextField`, `Table`, `Card`, `Modal`, `Form/FormControl`, `Form/FormGrid`, `Form/FormLayout`, `Grid/AutoFormGrid`, `PwaInstallBanner`, `OfflineIndicator`).
3. Jika sebuah primitif UI belum ada di `src/shared-ui/components/`, buat terlebih dahulu primitif generik yang reusable di `src/shared-ui/components/`, baru gunakan di `src/sections/<module>/`.

---

## 2. Aturan Dependency Antar Layer (Hexagonal Boundary)
| Layer | Boleh Mengimpor Dari | DILARANG Mengimpor Dari |
| :--- | :--- | :--- |
| `modules/*/domain/` | `core/base`, `core/errors`, `core/types` | `react`, `next/*`, `prisma`, `infrastructure/`, `sections/`, `shared-ui/` |
| `modules/*/application/` | `domain/`, `core/*`, `security/` | `next/server`, `react`, `sections/` |
| `modules/*/infrastructure/` | `domain/`, `application/`, `core/*`, `libs/*` | `sections/`, `shared-ui/` |
| `modules/*/presentation/` | `domain/dto`, `domain/types`, `shared/lib/api/*` | `infrastructure/repo`, `libs/prisma` |
| `sections/*` | `shared-ui/*`, `shared/*`, `modules/*/presentation`, `modules/*/domain/dto` | `infrastructure/`, `libs/prisma`, raw HTML form primitives |
| `app/api/*` | `modules/*/infrastructure/http`, `core/utils/runWithRequestContext` | Logika bisnis langsung atau query Prisma langsung |

---

## 3. Pola Error Handling & `Result<T>`
- **Gunakan Railway-Oriented Programming (`src/core/base/Result.ts`):** UseCase dan Service mengembalikan `Result<T>` (`Result.ok(data)` atau `Result.fail(error)`), bukan melempar exception sembarangan untuk error bisnis.
- **Hirarki Error (`src/core/errors/`):**
  - `DomainError`: pelanggaran aturan bisnis (misal saldo dana terikat tidak cukup, jurnal tidak seimbang).
  - `ValidationError`: error validasi Zod (diproses oleh `handleZodError.ts`).
  - `OptimisticLockError`: konflik versi concurrent update.
  - `ApiError` / `AppError`: error integrasi dari Golang Microservices atau sistem.
- Semua error di Route Handler wajib diformat melalui `src/core/utils/HttpResultHandler.ts` agar konsisten dengan `ApiResponse<T>`.

---

## 4. Aturan Keamanan PWA (Mobile & Tablet)
1. **DILARANG meng-cache response API sensitif di Service Worker:** Endpoint `/api/auth/*`, `/api/files/*`, `/api/journals/*`, `/api/users/*`, dan seluruh request `POST`/`PATCH`/`DELETE` WAJIB menggunakan strategi **`Network-Only`**.
2. **Wajib Bersihkan Cache Saat Logout:** Saat user memanggil logout, pastikan tidak ada data sesi atau cache privat tersisa di browser/PWA storage.
3. **Proteksi Mutasi Saat Offline:** Hook `useNetworkStatus` wajib menonaktifkan aksi submit mutasi keuangan ketika perangkat offline dan menampilkan `OfflineIndicator`.
4. **Safe Area & Viewport:** Seluruh layout Mobile/Tablet PWA wajib memakai `100dvh` dan `env(safe-area-inset-*)` agar tidak terpotong notch atau home indicator.

---

## 5. Library & Tooling
- **Formatter & Linter:** Wajib gunakan **Biome** (`biome.json`). Jangan tambahkan `.eslintrc` atau `.prettierrc`.
- **Validasi:** Wajib **Zod** di `infrastructure/validators/<module>.validator.ts`.
- **Testing:** Wajib **Vitest** (`vitest.config.ts`). Setiap UseCase dan Mapper wajib memiliki unit test.
- **Angka Keuangan:** Dilarang `parseFloat` untuk Rupiah. Gunakan integer Rupiah dan `Money` Value Object.
- **Security:** Setiap endpoint privat wajib memeriksa `AuthContext.ts` + `policyEngine.ts`; jangan pernah mengembalikan field rahasia tanpa melewati `fieldGuard.ts`.
