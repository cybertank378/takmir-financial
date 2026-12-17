# System Architecture (ARCHITECTURE.md)

Dokumen ini menjadi peta navigasi resmi bagi AI Agent agar selalu menempatkan file pada folder dan layer yang tepat sesuai standar **Hexagonal Architecture + DDD + Atomic Design + PWA (Mobile & Tablet)**.

---

## 1. Peran Next.js BFF & Hubungan dengan Backend Golang Microservices
Aplikasi Next.js ini berperan sebagai **Frontend + Backend-for-Frontend (BFF)**:
- **Browser / PWA Client (`src/sections/*`, `src/modules/*/presentation/hooks/*`):** Memanggil Next.js Route Handlers di `src/app/api/*` menggunakan `src/shared/lib/api/*` (menangani CSRF, queue refresh token, abort controller, deteksi offline, dan unwrap response).
- **Next.js BFF (`src/app/api/*` -> `src/modules/*/{infrastructure,application,domain}`):**
  - Menjalankan validasi DTO (Zod), RBAC/Policy Engine (`src/security/*`), dan Context Request (`runWithRequestContext.ts`).
  - **Repository Adapter (`src/modules/<module>/infrastructure/repo/<Module>Repository.ts`):**
    - Untuk **Core Finansial, Auth Tenant, Donasi, Laporan ISAK 35:** Berkomunikasi ke **Golang Microservices API Gateway** (melampirkan `X-Tenant-ID`, JWT, dan `Idempotency-Key`).
    - Untuk **Master Data Wilayah, Referensi, Direktori Publik, & Metadata Lokal:** Menggunakan **Prisma ORM** (`src/libs/prisma.ts`, `PrismaTransaction.ts`).

---

## 2. Struktur Folder Lengkap & Tanggung Jawab

```text
├── certificates/                  # Sertifikat SSL lokal (diperlukan untuk uji PWA HTTPS lokal)
├── docs/                          # Dokumentasi proyek (PRD, ARCHITECTURE, RULES, dll.)
├── public/
│   ├── icons/                     # Ikon PWA (192x192, 512x512, maskable, apple-touch-icon)
│   └── sw.js                      # Service Worker PWA (app shell cache & offline fallback)
├── prisma/                        # Skema DB BFF/Master Data, migrasi, & seeder CSV/TS
├── src/
│   ├── app/                       # Delivery Layer (Next.js App Router)
│   │   ├── manifest.ts            # Dynamic Web App Manifest (PWA metadata & theme_color)
│   │   ├── offline/page.tsx       # Halaman fallback saat perangkat offline
│   │   ├── (protected)/dashboard/ # Halaman terproteksi + dashboard per role
│   │   ├── (public)/              # Auth pages (login, register, verify, reset)
│   │   └── api/                   # BFF Route Handlers (WAJIB tipis via _factory.ts)
│   ├── core/                      # Fondasi Clean/Hexagonal (BaseEntity, Result, Errors, Utils)
│   ├── libs/                      # Integrasi pihak ketiga (prisma, requestContext, DateUtils, serverLog)
│   ├── modules/<module>/          # Feature Modules (Hexagonal DDD)
│   │   ├── domain/                # Pure TS: entities, value-objects, dto, interfaces, mappers, policies, builders, types
│   │   ├── application/           # services/ & usecases/ (Create, Update, Delete, Restore, GetById, Paginate)
│   │   ├── infrastructure/        # http/Controller, repo/Repository, validators/Zod
│   │   └── presentation/          # hooks/use<Module>Api.ts
│   ├── sections/<module>/         # Feature UI (Atomic Design — WAJIB pakai shared-ui!)
│   │   ├── atoms/                 # Unit terkecil spesifik modul (Field, HeroCard)
│   │   ├── molecules/             # Gabungan atoms (FormView, TableView, DetailCard, HeroView)
│   │   ├── organisms/             # Orkestrasi state & view (CreateView, EditView, DetailView, View)
│   │   └── pages/                 # Entrypoint halaman (*Section.tsx) yang dipanggil oleh src/app/
│   ├── security/                  # RBAC, policyEngine, fieldGuard, scopeGuard, auditLogger, sidebar menu
│   ├── shared/                    # Client utilities, routes constants, PWA helpers, & HTTP client
│   │   ├── lib/api/               # apiRequest, apiRefresh, apiCsrf, apiQueue, createApiExecutor
│   │   └── lib/pwa/               # registerServiceWorker.ts, usePwaInstall.ts, useNetworkStatus.ts
│   ├── shared-ui/                 # Design System Primitives (SATU-SATUNYA sumber komponen UI dasar)
│   │   ├── components/            # Button, Card, Modal, Table, TextField, Form/*, Grid/*, PwaInstallBanner, OfflineIndicator
│   │   └── layout/                # AppLayout, AppSidebar, AppTopbar, AppMobileBottomNav, RecursiveSidebarItem
│   ├── styles/globals.css
│   └── proxy.ts                   # Next.js Request Proxy (Subdomain/Tenant resolver & Auth guard)
```

---

## 3. Arsitektur PWA (Mobile & Tablet)
1. **Web App Manifest (`src/app/manifest.ts`):**
   - `display: "standalone"`, `orientation: "any"` (mendukung portrait di Mobile dan portrait/landscape di Tablet), `theme_color: "#059669"`, `background_color: "#F8FAFC"`.
   - Menyediakan ikon standar (`192x192`, `512x512`) dan `purpose: "maskable"` untuk Android serta `apple-touch-icon` di `src/app/layout.tsx` untuk iOS/iPadOS.
2. **Strategi Caching Service Worker (`public/sw.js`):**
   - **Aset Statis (`/_next/static/*`, font, ikon):** *Cache-First* / *Stale-While-Revalidate* agar startup aplikasi di Mobile & Tablet terasa instan.
   - **Navigasi Halaman:** *Network-First* dengan fallback ke `/offline` jika jaringan terputus.
   - **API Finansial, Auth, & File Privat (`/api/auth/*`, `/api/journals/*`, `/api/files/*`, `/api/users/*`):** **WAJIB `Network-Only`** (DILARANG di-cache di Service Worker) demi mencegah kebocoran data lintas-tenant di perangkat bersama dan menjamin akurasi saldo real-time.
3. **Lifecycle & UX Client (`src/shared/lib/pwa/`):**
   - `useNetworkStatus.ts`: memantau `navigator.onLine` untuk menampilkan `OfflineIndicator` dan menonaktifkan tombol submit transaksi saat offline.
   - `usePwaInstall.ts`: menangkap event `beforeinstallprompt` (Android/Chrome/Edge) serta mendeteksi iOS/iPadOS Safari untuk menampilkan panduan instalasi ringkas pada `PwaInstallBanner`.

---

## 4. Alur Eksekusi Request (End-to-End)

### A. Alur API BFF (Server-Side)
1. `src/proxy.ts` mengekstrak subdomain tenant & memvalidasi sesi dasar.
2. `src/app/api/<module>/route.ts` memanggil `runWithRequestContext` dan merakit controller via `_factory.ts`.
3. `<Module>Controller` (extends `BaseController`) memvalidasi input menggunakan `<module>.validator.ts` (Zod).
4. Controller memanggil `<Module>Service` atau `<Action><Module>UseCase` (extends `BaseUseCase`).
5. UseCase mengevaluasi `<Module>AuthorizationPolicy` (via `policyEngine.ts` & `validateAuthorization.ts`), membangun Entity/Value Object di `domain/`, lalu memanggil `<Module>Repository`.
6. Hasil berupa `Result<T>` dikonversi ke HTTP Response standar oleh `HttpResultHandler.ts` (`BaseApiResponseDTO`).

### B. Alur UI (Client-Side)
1. `src/app/(protected)/dashboard/<module>/page.tsx` hanya merender `<Module>Section` dari `src/sections/<module>/pages/`.
2. `Section` / `Organism` memanggil hook `src/modules/<module>/presentation/hooks/use<Module>Api.ts`.
3. Hook memanggil `/api/<module>` melalui `createApiExecutor.ts` & `apiRequest.ts`.
4. Seluruh elemen visual di `atoms/`, `molecules/`, dan `organisms/` dirakit dari `src/shared-ui/components/*.tsx`.
