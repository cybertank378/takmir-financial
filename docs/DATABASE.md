# Database & Seeding Architecture (DATABASE.md)

Dokumen ini menjelaskan batas tanggung jawab antara **Database BFF/Master Data (Prisma)** di repositori Next.js dan **Database Microservices (PostgreSQL RLS)** di repositori Backend Golang.

---

## 1. Pembagian Kepemilikan Data (Data Ownership)

| Domain Data | Pemilik Utama | Akses dari Next.js |
| :--- | :--- | :--- |
| **Core Keuangan ISAK 35** (`funds`, `accounts`, `journal_entries`, `journal_lines`, `fiscal_periods`) | Golang `ledger-service` (`ledger_db`) | Via HTTP/API Gateway adapter di `modules/journals/infrastructure/repo/` |
| **Tenant, Auth, RBAC, Langganan** (`tenants`, `users`, `tenant_members`, `subscriptions`) | Golang `tenant-iam-service` (`tenant_iam_db`) | Via HTTP/API Gateway adapter di `modules/auth/infrastructure/repo/` |
| **Donasi & Payment Gateway** (`campaigns`, `donations`) | Golang `donation-service` (`donation_db`) | Via HTTP/API Gateway adapter di `modules/donations/infrastructure/repo/` |
| **Master Wilayah, Referensi, Direktori Publik, File Metadata, & BFF Audit/Cache** | Next.js BFF (`prisma/schema.prisma`) | Via `src/libs/prisma.ts` & `src/libs/PrismaTransaction.ts` |

> **Aturan Penting:** Jangan pernah menduplikasi atau memodifikasi tabel transaksi `journal_entries` langsung lewat Prisma jika transaksi dikelola oleh Golang `ledger-service`. Semua mutasi finansial WAJIB melalui kontrak API Backend Golang agar aturan Double-Entry, RLS, dan Outbox tetap terjaga. Demikian pula pada sisi **PWA (Mobile & Tablet)**, data transaksi finansial DILARANG disimpan di IndexedDB atau Service Worker Cache.

---

## 2. Konvensi Prisma (`prisma/schema.prisma`)
- Primary Key menggunakan `UUID` (`@id @default(uuid())`).
- Setiap tabel entitas terikat tenant wajib memiliki `tenantId String @db.Uuid` dan composite index `@@index([tenantId, createdAt])`.
- Soft delete menggunakan `deletedAt DateTime?` (untuk entitas non-ledger seperti direktori/dokumen yang mendukung endpoint `restore`).
- Optimistic locking menggunakan `version Int @default(1)` (dipetakan ke `OptimisticLockError.ts` saat konflik).

---

## 3. Struktur Seeder (`prisma/seed/`)
```text
prisma/
├── schema.prisma
├── seed.ts                  # Orchestrator utama seeder
├── migrations/              # Riwayat SQL migrasi Prisma
└── seed/
    ├── data/                # Master data statis (.ts & .csv): wilayah, referensi COA/fasilitas
    ├── lib/                 # Helper: faker.ts, logger.ts, password.ts, prisma.ts, readCsv.ts
    ├── logs/                # Output log hasil validasi seeder
    └── seeders/             # Runner modular: reset.seed.ts & <entity>.seed.ts
```

### Aturan Seeder
1. Setiap `<entity>.seed.ts` WAJIB **idempotent** (`upsert` berdasarkan unique code/slug).
2. `readCsv.ts` wajib menangani encoding UTF-8 BOM.
3. Jalankan `npx prisma db seed` dan periksa output validasi di `prisma/seed/logs/`.
