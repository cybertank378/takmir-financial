# Engineering Rules & Coding Standards (RULES.md)

Aturan teknis ketat yang wajib dipatuhi oleh developer dan AI Agent.

---

## 1. Aturan Wajib Komponen UI (`src/shared-ui/components/*.tsx`)
1. **DILARANG membuat komponen primitif duplikat** di dalam `src/sections/` atau `src/app/`.
2. Seluruh tombol, input teks, textarea, pencarian, dropdown, checkbox, tabel, modal, card, badge, alert, chart, dan grid form **WAJIB** diimpor dari `@/shared-ui/components/*` (misalnya `Button`, `TextField`, `TextAreaField`, `SearchField`, `Table`, `Card`, `Modal`, `TrendAreaChart`, `FeatureGate`, `TrialBanner`, `Avatar`, `Form/*`, `Grid/AutoFormGrid`, `PwaInstallBanner`, `OfflineIndicator`).
3. Warna fokus input dan fallback `Avatar` wajib menggunakan token Emerald (`--color-primary-600` / `#059669`), dilarang menyisakan warna bawaan template seperti `indigo-500` atau `blue-600`.
4. **DILARANG merender data/saldo keuangan statis (hardcoded mock)** pada komponen dashboard atau monitoring produksi; selalu hubungkan ke hook `use<Module>Api.ts` dengan `Skeleton` dan `EmptyState`.

---

## 2. Aturan Otonomi Keuangan, Siklus Jurnal, & Isolasi Role SaaS (WAJIB)
1. **Session Enrichment via Golang `takmir-fund`:**
   - Seluruh panggilan `/api/auth/*` dan `/api/v1/tenants/session` melewati `BACKEND_API_URL` (`takmir-fund` API Gateway).
   - Cookie JWT `takmir_session` wajib diteruskan utuh ke Golang API Gateway, sedangkan resolusi role di UI/BFF menggunakan `effective_role` (`SUPER_ADMIN`, `ADMIN_LTMNU`, `OWNER`, `TREASURER`, `AUDITOR`, `STAFF`).
2. **Role Non-Masjid (`SUPER_ADMIN`, `ADMIN_LTMNU`):**
   - Tidak memiliki `tenantId`/`mosqueId` pribadi (`tenantId === null`).
   - **DILARANG** menampilkan menu finansial otonom masjid atau mengakses `/api/journals/*`, `/api/reconciliation/*`, `/api/funds/*`, `/api/accounts/*`, `/api/periods/*`, `/api/files/*` (`403 Forbidden` via `scopeGuard.ts`).
3. **Role Otonom Masjid/Musholla (`OWNER`, `TREASURER`, `AUDITOR`, `STAFF`):**
   - Wajib memiliki `tenantId` (UUID valid) dan diisolasi ketat hanya untuk `tenantId` miliknya.
   - **Aturan `STAFF`:** Hanya diizinkan membaca ringkasan operasional dan membuat jurnal berstatus **`DRAFT`** (`status: "DRAFT"`). BFF wajib menolak (`403 Forbidden`) upaya `STAFF` untuk langsung mem-posting jurnal `POSTED`/`PENDING_APPROVAL`, menyetujui, menolak, membalik jurnal, atau mengelola master COA/Dana.
   - **Aturan `OWNER` pada `PENDING_APPROVAL`:** Mendukung aksi `APPROVE` dan `REJECT` (`rejectionReason` wajib minimal 5 karakter).
   - **Strict Read-Only untuk `AUDITOR`:** UI tidak boleh merender tombol mutasi apa pun; BFF wajib menolak semua method `POST`/`PATCH`/`PUT`/`DELETE` untuk `AUDITOR`.
   - **Immutability Data Akuntansi:** Dilarang membuat fitur *hard delete* pada jurnal `POSTED` (wajib lewat `reverse`) maupun pada pos `funds`/`accounts` yang sudah memiliki riwayat transaksi (wajib lewat toggle `isActive: false`).
   - **Validitas Tautan Publik Tenant:** Seluruh tautan ke Mode Layar TV wajib menyertakan slug tenant (`/public/${tenantSlug}/tv`), dilarang merujuk ke `/public/tv` tanpa slug.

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
- Gunakan `Result<T>` (`Result.ok(data)` / `Result.fail(error)`) di seluruh UseCase dan Service.
- Hirarki Error: `DomainError`, `ValidationError` (`handleZodError.ts`), `OptimisticLockError`, `ApiError` / `AppError`.
- Semua response Route Handler wajib diformat melalui `src/core/utils/HttpResultHandler.ts`.

---

## 5. Aturan Keamanan PWA (Mobile & Tablet)
1. Endpoint `/api/auth/*`, `/api/files/*`, `/api/journals/*`, `/api/periods/*`, `/api/reconciliation/*`, `/api/users/*`, `/api/monitoring/*`, dan seluruh request `POST`/`PATCH`/`PUT`/`DELETE` WAJIB menggunakan strategi **`Network-Only`** di `public/sw.js`.
2. Saat logout, hapus seluruh cookie sesi dan kirim sinyal `CLEAR_ALL_CACHES` ke Service Worker.
3. Nonaktifkan submit mutasi saat offline (`useNetworkStatus`) dan tampilkan `OfflineIndicator`.
4. Seluruh layout Mobile/Tablet PWA wajib memakai `100dvh` dan `env(safe-area-inset-*)`.

---

## 6. Library & Tooling
- **Formatter & Linter:** **Biome** (`npx biome check .`).
- **Validasi:** **Zod** di `infrastructure/validators/<module>.validator.ts`.
- **Testing:** **Vitest** (`npm run test`, pola Triple-A positif & negatif, target 100% coverage).
- **Angka Keuangan:** Wajib integer Rupiah (`Money` Value Object & `CurrencyField`), dilarang `parseFloat`.
