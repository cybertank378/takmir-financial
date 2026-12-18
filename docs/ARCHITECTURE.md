# System Architecture (ARCHITECTURE.md)

Dokumen ini menjadi peta navigasi resmi bagi AI Agent agar selalu menempatkan file pada folder dan layer yang tepat sesuai standar **Hexagonal Architecture + DDD + Atomic Design + Multi-Tenant SaaS Role Isolation + PWA (Mobile & Tablet)**.

---

## 1. Peran Next.js BFF & Hubungan dengan Backend Golang Microservices
Aplikasi Next.js (`takmir-financial`) berperan sebagai **Frontend + Backend-for-Frontend (BFF)**:
- **Browser / PWA Client (`src/sections/*`, `src/modules/*/presentation/hooks/*`):** Memanggil Next.js Route Handlers di `src/app/api/*` menggunakan `src/shared/lib/api/*`.
- **Next.js BFF (`src/app/api/*` -> `src/modules/*/{infrastructure,application,domain}`):**
  - Menjalankan validasi DTO (Zod), RBAC/Policy Engine (`src/security/*`), dan Context Request (`runWithRequestContext.ts`).
  - **Repository Adapter (`src/modules/<module>/infrastructure/repo/<Module>Repository.ts`):**
    - Seluruh data tenant masjid/musholla, core finansial ISAK 35, donasi, dan laporan diambil dari **Golang Microservices API Gateway (`takmir-fund`)** — bukan langsung ke `takmir-digital`.
    - Untuk metadata lokal/file BFF & referensi statis menggunakan **Prisma ORM** (`src/libs/prisma.ts`, `PrismaTransaction.ts`).

---

## 2. Pemisahan Arsitektur Workspace (Platform Scope vs Autonomous Tenant Scope)

Karena sistem bersifat **Multi-Tenant SaaS** dengan **otonomi keuangan penuh per masjid/musholla**, arsitektur UI dan BFF dibagi secara tegas menjadi 2 ruang kerja (*workspace*):

| Aspek | Platform Workspace (`SUPER_ADMIN`, `ADMIN_LTMNU`) | Autonomous Tenant Workspace (`OWNER`, `TREASURER`, `AUDITOR`, `STAFF`) |
| :--- | :--- | :--- |
| **Kepemilikan Masjid** | **Tidak memiliki masjid** (`tenantId: null`, `mosqueId: null`) | **Wajib terikat 1 masjid/musholla** (`tenantId: UUID`) |
| **Domain Akses** | Domain utama (`ltmnukotatangerang.com` / admin host) | Subdomain masjid (`<slug>.ltmnukotatangerang.com`) atau Custom Domain terverifikasi |
| **Akses Data Keuangan** | **DILARANG** mengakses buku besar, kas, kwitansi, atau mutasi keuangan masjid | Akses penuh sesuai RBAC internal masjid (terisolasi PostgreSQL RLS) |
| **Menu & Route Diizinkan** | `/dashboard`, `/dashboard/mosques`, `/dashboard/billing` (`SUPER_ADMIN`), `/dashboard/monitoring` (`SUPER_ADMIN`), `/dashboard/audit-logs` (`SUPER_ADMIN`), `/dashboard/verifications` (`ADMIN_LTMNU`) | `/dashboard`, `/dashboard/journals/*`, `/dashboard/funds`, `/dashboard/accounts`, `/dashboard/donations/*`, `/dashboard/reports`, `/dashboard/users/*` (`OWNER`), `/dashboard/profile` (`OWNER`) |
| **Route Guard (`scopeGuard.ts`)** | Memblokir akses ke seluruh route & API finansial otonom (`/api/journals/*`, `/api/funds/*`, `/api/accounts/*`, `/api/files/*`) | Memblokir akses ke seluruh route & API lintas-tenant (`/api/mosques/sync`, `/api/mosques/[id]/status`, platform monitoring) |

---

## 3. Struktur Folder Lengkap & Tanggung Jawab

```text
├── certificates/                  # Sertifikat SSL lokal (diperlukan untuk uji PWA HTTPS lokal)
├── docs/                          # Dokumentasi proyek (PRD, ARCHITECTURE, DESIGN, RULES, dll.)
├── public/
│   ├── icons/                     # Ikon PWA (192x192, 512x512, maskable, apple-touch-icon)
│   └── sw.js                      # Service Worker PWA (app shell cache & offline fallback)
├── prisma/                        # Skema DB BFF/Master Data, migrasi, & seeder CSV/TS
├── src/
│   ├── app/                       # Delivery Layer (Next.js App Router)
│   │   ├── manifest.ts            # Dynamic Web App Manifest (PWA metadata & theme_color)
│   │   ├── offline/page.tsx       # Halaman fallback saat perangkat offline
│   │   ├── (protected)/dashboard/ # Halaman terproteksi + Role Dashboard Switcher
│   │   │   └── components/        # SuperAdminDashboard, AdminLtmnuDashboard, KetuaDkmDashboard, BendaharaDashboard, PengawasDashboard, StaffDashboard
│   │   ├── (public)/              # Auth pages (login, register, verify, reset) & donasi publik
│   │   └── api/                   # BFF Route Handlers (WAJIB tipis via _factory.ts)
│   ├── core/                      # Fondasi Clean/Hexagonal (BaseEntity, Result, Errors, Utils)
│   ├── libs/                      # Integrasi pihak ketiga (prisma, requestContext, DateUtils, serverLog)
│   ├── modules/<module>/          # Feature Modules (Hexagonal DDD)
│   │   ├── domain/                # Pure TS: entities, value-objects, dto, interfaces, mappers, policies
│   │   ├── application/           # services/ & usecases/
│   │   ├── infrastructure/        # http/Controller, repo/Repository, validators/Zod
│   │   └── presentation/          # hooks/use<Module>Api.ts
│   ├── sections/<module>/         # Feature UI (Atomic Design — WAJIB pakai shared-ui!)
│   ├── security/                  # RBAC, policyEngine, fieldGuard, scopeGuard, auditLogger, sidebar menu per role
│   ├── shared/                    # Client utilities, routes constants, PWA helpers, & HTTP client
│   │   ├── lib/api/               # apiRequest, apiRefresh, apiCsrf, apiQueue, createApiExecutor
│   │   └── lib/pwa/               # registerServiceWorker.ts, usePwaInstall.ts, useNetworkStatus.ts
│   ├── shared-ui/                 # Design System Primitives (SATU-SATUNYA sumber komponen UI dasar)
│   │   ├── components/            # Button, Card, Modal, Table, TextField, CurrencyField, TrendAreaChart, Form/*, Grid/*, PwaInstallBanner, OfflineIndicator
│   │   └── layout/                # AppLayout, AppSidebar, AppTopbar, AppMobileBottomNav, RecursiveSidebarItem
│   ├── styles/globals.css
│   └── proxy.ts                   # Next.js Request Proxy (Subdomain/Custom Domain resolver & Auth guard)
```

---

## 4. Arsitektur PWA (Mobile & Tablet)
1. **Web App Manifest (`src/app/manifest.ts`):** `display: "standalone"`, `orientation: "any"`, `theme_color: "#059669"`, `background_color: "#F8FAFC"`.
2. **Strategi Caching Service Worker (`public/sw.js`):**
   - **Aset Statis (`/_next/static/*`, font, ikon):** *Cache-First* / *Stale-While-Revalidate*.
   - **Navigasi Halaman:** *Network-First* dengan fallback ke `/offline`.
   - **API Finansial, Auth, & File Privat (`/api/auth/*`, `/api/journals/*`, `/api/files/*`, `/api/users/*`):** **WAJIB `Network-Only`** (DILARANG di-cache di Service Worker).
3. **Lifecycle & UX Client (`src/shared/lib/pwa/`):** `registerServiceWorker.ts`, `useNetworkStatus.ts`, dan `usePwaInstall.ts`.

---

## 5. Alur Eksekusi Request (End-to-End)

### A. Alur API BFF (Server-Side)
1. `src/proxy.ts` mengekstrak `x-tenant-slug` (subdomain `*.ltmnukotatangerang.com`) atau `x-tenant-domain` (custom domain) & memvalidasi sesi dasar.
2. `src/app/api/<module>/route.ts` memanggil `runWithRequestContext` dan merakit controller via `_factory.ts`.
3. `<Module>Controller` memvalidasi input menggunakan Zod.
4. UseCase mengevaluasi `<Module>AuthorizationPolicy` + `scopeGuard.ts`:
   - Memastikan role non-masjid (`SUPER_ADMIN`, `ADMIN_LTMNU`) tidak dapat menyentuh endpoint finansial otonom masjid.
   - Memastikan role masjid (`OWNER`, `TREASURER`, `AUDITOR`, `STAFF`) hanya mengakses data `tenantId` miliknya sendiri.
5. Hasil berupa `Result<T>` dikonversi ke HTTP Response standar oleh `HttpResultHandler.ts`.

### B. Alur UI (Client-Side)
1. `src/app/(protected)/layout.tsx` membaca sesi di server -> memetakan `getSidebarMenu(role)` dan `getMobileBottomNav(role)` agar menu selalu sesuai peruntukan role.
2. `src/app/(protected)/dashboard/page.tsx` memilih komponen dashboard yang tepat berdasarkan `session.role` (`SuperAdminDashboard`, `AdminLtmnuDashboard`, `KetuaDkmDashboard`, `BendaharaDashboard`, `PengawasDashboard`, atau `StaffDashboard`).
3. Jika role non-masjid mencoba mengakses URL finansial secara langsung (misal `/dashboard/journals`), guard halaman langsung mengarahkan ke `/dashboard` atau menampilkan halaman `403 Forbidden`.
