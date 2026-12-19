# System Architecture (ARCHITECTURE.md)

Dokumen ini menjadi peta navigasi resmi bagi AI Agent agar selalu menempatkan file pada folder dan layer yang tepat sesuai standar **Hexagonal Architecture + DDD + Atomic Design + Multi-Tenant SaaS Role Isolation + PWA (Mobile & Tablet)**.

---

## 1. Peran Next.js BFF & Hubungan dengan Backend Golang Microservices
Aplikasi Next.js (`takmir-financial`) berperan sebagai **Frontend + Backend-for-Frontend (BFF)**:
- **Browser / PWA Client (`src/sections/*`, `src/modules/*/presentation/hooks/*`):** Memanggil Next.js Route Handlers di `src/app/api/*` menggunakan `src/shared/lib/api/*`.
- **Next.js BFF (`src/app/api/*` -> `src/modules/*/{infrastructure,application,domain}`):**
  - Menjalankan validasi DTO (Zod), RBAC/Policy Engine (`src/security/*`), dan Context Request (`runWithRequestContext.ts`).
  - **Repository Adapter (`src/modules/<module>/infrastructure/repo/<Module>Repository.ts`):**
    - Seluruh autentikasi sesi (`/api/auth/*` + `/api/v1/tenants/session`), monitoring kesehatan microservices (`/api/v1/system/health`), statistik adopsi wilayah (`/api/v1/tenants/adoption-stats`), data tenant masjid/musholla, core finansial ISAK 35 (`funds`, `accounts`, `journals`, `periods`, `reconciliation`), donasi & ikrar (`campaigns`, `donations`, `pledges`), serta laporan diambil dari **Golang Microservices API Gateway (`takmir-fund`)**.
    - Untuk metadata file bukti privat BFF & referensi statis menggunakan **Prisma ORM** (`src/libs/prisma.ts`, `PrismaTransaction.ts`).

---

## 2. Pemisahan Arsitektur Workspace (Platform Scope vs Autonomous Tenant Scope)

Karena sistem bersifat **Multi-Tenant SaaS** dengan **otonomi keuangan penuh per masjid/musholla**, arsitektur UI dan BFF dibagi secara tegas menjadi 2 ruang kerja (*workspace*):

| Aspek | Platform Workspace (`SUPER_ADMIN`, `ADMIN_LTMNU`) | Autonomous Tenant Workspace (`OWNER`, `TREASURER`, `AUDITOR`, `STAFF`) |
| :--- | :--- | :--- |
| **Kepemilikan Masjid** | **Tidak memiliki masjid** (`tenantId: null`, `mosqueId: null`) | **Wajib terikat 1 masjid/musholla** (`tenantId: UUID`) |
| **Resolusi Role Saat Login** | `effective_role` langsung dari `SUPER_ADMIN` / `ADMIN_LTMNU` via `GET /api/v1/tenants/session` | `PENGURUS_MASJID` diperkaya oleh `GET /api/v1/tenants/session` menjadi `OWNER` / `TREASURER` / `AUDITOR` / `STAFF` (atau `onboarding_required: true`) |
| **Domain Akses** | Domain utama (`ltmnukotatangerang.com` / admin host) | Subdomain masjid (`<slug>.ltmnukotatangerang.com`) atau Custom Domain terverifikasi |
| **Akses Data Keuangan** | **DILARANG** mengakses buku besar, kas, rekonsiliasi, kwitansi, atau mutasi keuangan masjid | Akses sesuai RBAC internal masjid (`STAFF` terbatas membuat `DRAFT`; `AUDITOR` 100% read-only; terisolasi PostgreSQL RLS) |
| **Menu & Route Diizinkan** | `/dashboard`, `/dashboard/mosques`, `/dashboard/verifications`, `/dashboard/adoption` (`ADMIN_LTMNU` & `SUPER_ADMIN`), `/dashboard/billing` (`SUPER_ADMIN`), `/dashboard/monitoring` (`SUPER_ADMIN`), `/dashboard/audit-logs` (`SUPER_ADMIN`) | `/dashboard`, `/dashboard/journals/*`, `/dashboard/reconciliation` (`OWNER`, `TREASURER`), `/dashboard/funds`, `/dashboard/accounts`, `/dashboard/donations/*`, `/dashboard/reports`, `/dashboard/users/*` (`OWNER`), `/dashboard/profile` (`OWNER`) |
| **Route Guard (`scopeGuard.ts`)** | Memblokir akses ke seluruh route & API finansial otonom (`/api/journals/*`, `/api/reconciliation/*`, `/api/funds/*`, `/api/accounts/*`, `/api/periods/*`, `/api/files/*`) | Memblokir akses ke seluruh route & API lintas-tenant (`/api/mosques/sync`, `/api/mosques/[id]/status`, `/api/mosques/adoption`, `/api/monitoring/health`) |

---

## 3. Struktur Folder Lengkap & Tanggung Jawab

```text
├── certificates/                  # Sertifikat SSL lokal (diperlukan untuk uji PWA HTTPS lokal)
├── docs/                          # Dokumentasi proyek (PRD, ARCHITECTURE, DESIGN, API, RULES, AUDIT, dll.)
├── public/
│   ├── icons/                     # Ikon PWA (192x192, 512x512, maskable, apple-touch-icon)
│   └── sw.js                      # Service Worker PWA (app shell cache & offline fallback)
├── prisma/                        # Skema DB BFF/Master Data, migrasi, & seeder CSV/TS
├── src/
│   ├── app/                       # Delivery Layer (Next.js App Router)
│   │   ├── manifest.ts            # Dynamic Web App Manifest (PWA metadata & theme_color)
│   │   ├── offline/page.tsx       # Halaman fallback saat perangkat offline
│   │   ├── public/[slug]/tv/      # Mode Layar TV Transparansi Masjid 16:9 (auto-refresh 60s)
│   │   ├── (protected)/dashboard/ # Halaman terproteksi + Role Dashboard Switcher
│   │   │   ├── adoption/          # Statistik Adopsi Wilayah (ADMIN_LTMNU & SUPER_ADMIN)
│   │   │   ├── verifications/     # Verifikasi Aktivasi Tenant (ADMIN_LTMNU & SUPER_ADMIN)
│   │   │   ├── billing/           # Manajemen Paket SaaS (SUPER_ADMIN)
│   │   │   ├── monitoring/        # Kesehatan Microservices Real-Time (SUPER_ADMIN)
│   │   │   ├── reconciliation/    # Rekonsiliasi Mutasi Bank CSV (OWNER & TREASURER)
│   │   │   └── components/        # SuperAdminDashboard, AdminLtmnuDashboard, KetuaDkmDashboard, BendaharaDashboard, PengawasDashboard, StaffDashboard
│   │   ├── (public)/              # Auth pages Split-Screen (login, register, verify, reset) & donasi publik
│   │   └── api/                   # BFF Route Handlers (WAJIB tipis via _factory.ts)
│   ├── core/                      # Fondasi Clean/Hexagonal (BaseEntity, Result, Errors, Utils)
│   ├── libs/                      # Integrasi pihak ketiga (prisma, requestContext, DateUtils, serverLog)
│   ├── modules/<module>/          # Feature Modules (Hexagonal DDD)
│   │   ├── domain/                # Pure TS: entities, value-objects, dto, interfaces, mappers, policies
│   │   ├── application/           # services/ & usecases/
│   │   ├── infrastructure/        # http/Controller, repo/Repository, validators/Zod
│   │   └── presentation/          # hooks/use<Module>Api.ts
│   ├── sections/<module>/         # Feature UI (Atomic Design — WAJIB pakai shared-ui!)
│   ├── security/                  # AuthContext, RBAC, policyEngine, fieldGuard, scopeGuard, auditLogger, sidebar menu per role
│   ├── shared/                    # Client utilities, routes constants, PWA helpers, & HTTP client
│   │   ├── lib/api/               # apiRequest, apiRefresh, apiCsrf, apiQueue, createApiExecutor
│   │   └── lib/pwa/               # registerServiceWorker.ts, usePwaInstall.ts, useNetworkStatus.ts
│   ├── shared-ui/                 # Design System Primitives (SATU-SATUNYA sumber komponen UI dasar)
│   │   ├── components/            # Button, Card, Modal, Table, TextField, SearchField, CurrencyField, TrendAreaChart, FeatureGate, TrialBanner, DemoModeBanner, Form/*, Grid/*, PwaInstallBanner, OfflineIndicator
│   │   └── layout/                # AppLayout, AppSidebar, AppTopbar, AppMobileBottomNav, RecursiveSidebarItem
│   ├── styles/globals.css
│   └── proxy.ts                   # Next.js Request Proxy (Subdomain/Custom Domain resolver & Auth guard)
```

---

## 4. State Machine Jurnal Keuangan ISAK 35 (`journals`)
Untuk menuntaskan temuan audit terkait draft harian `STAFF` dan penolakan pengajuan oleh `OWNER`, siklus status `JournalEntryEntity` ditetapkan sebagai berikut:
1. **`DRAFT`**: Dibuat oleh `STAFF` (catatan harian sementara) atau disimpan sebagai draft oleh `TREASURER`/`OWNER`. Belum memengaruhi saldo buku besar ISAK 35.
2. **`PENDING_APPROVAL`**: Diajukan oleh `TREASURER` (atau hasil submit `DRAFT`) untuk pengeluaran yang melebihi `approval_threshold`. Menunggu keputusan `OWNER`.
3. **`POSTED`**: Disetujui oleh `OWNER` (atau langsung terposting untuk pemasukan/pindah buku/pengeluaran `<= approval_threshold` oleh `TREASURER`/`OWNER`). Bersifat **immutable** (tidak dapat diedit atau dihapus).
4. **`REJECTED`**: Ditolak oleh `OWNER` melalui `POST /api/journals/[id]/reject` dengan `rejectionReason` wajib. Tidak memengaruhi saldo kas/dana dan tercatat di jejak audit.
5. **`REVERSED`**: Jurnal `POSTED` yang telah dikoreksi melalui pembuatan Jurnal Pembalik (*Reversal Entry*) baru via `POST /api/journals/[id]/reverse`.

---

## 5. Arsitektur PWA (Mobile & Tablet)
1. **Web App Manifest (`src/app/manifest.ts`):** `display: "standalone"`, `orientation: "any"`, `theme_color: "#059669"`, `background_color: "#F8FAFC"`.
2. **Strategi Caching Service Worker (`public/sw.js`):**
   - **Aset Statis (`/_next/static/*`, font, ikon):** *Cache-First* / *Stale-While-Revalidate*.
   - **Navigasi Halaman:** *Network-First* dengan fallback ke `/offline`.
   - **API Finansial, Auth, Monitoring, & File Privat (`/api/auth/*`, `/api/journals/*`, `/api/periods/*`, `/api/reconciliation/*`, `/api/files/*`, `/api/users/*`, `/api/monitoring/*`):** **WAJIB `Network-Only`**.
3. **Lifecycle & UX Client (`src/shared/lib/pwa/`):** `registerServiceWorker.ts`, `useNetworkStatus.ts`, dan `usePwaInstall.ts`.
