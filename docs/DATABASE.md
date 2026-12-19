# Database & Seeding Architecture (DATABASE.md)

Dokumen ini menjelaskan batas tanggung jawab antara **Database BFF/Master Data (Prisma)** di repositori Next.js dan **Database Microservices (PostgreSQL RLS)** di repositori Backend Golang (`takmir-fund`), serta batas visibilitas data per role SaaS.

---

## 1. Pembagian Kepemilikan & Visibilitas Data (SaaS Financial Autonomy)

| Domain Data | Pemilik Utama | Akses dari Next.js (`takmir-financial`) | Visibilitas Role SaaS |
| :--- | :--- | :--- | :--- |
| **Core Keuangan ISAK 35, Siklus Jurnal, Periode Buku, & Rekonsiliasi** (`funds`, `accounts`, `journal_entries` termasuk status `DRAFT`/`PENDING_APPROVAL`/`POSTED`/`REJECTED`/`REVERSED` + `rejection_reason`, `journal_lines`, `fiscal_periods`, `bank_transactions`) | Golang `ledger-service` (`ledger_db` + PostgreSQL RLS) | Via API Gateway adapter di `modules/funds/`, `modules/accounts/`, `modules/journals/`, & `modules/reconciliation/` | **Otonom Masjid/Musholla Saja** (`OWNER`, `TREASURER`, `AUDITOR` read-only, `STAFF` draft-only pada `tenant_id` miliknya). `SUPER_ADMIN` & `ADMIN_LTMNU` **tidak memiliki akses**. |
| **Donasi, Kwitansi Digital, Ikrar Rutin, & Payment Gateway** (`campaigns`, `donations`, `donation_receipts`, `pledges`) | Golang `donation-service` (`donation_db` + PostgreSQL RLS) | Via API Gateway adapter di `modules/donations/infrastructure/repo/` | **Otonom Masjid/Musholla** (`OWNER`, `TREASURER`, `AUDITOR` read-only) & checkout/kwitansi publik. |
| **Tenant, Direktori Master, Statistik Adopsi Wilayah, Auth Session, Finance RBAC, & Upgrade Langganan** (`tenant_configs`, `tenant_members`, `subscriptions`, `subscription_upgrade_requests`) | Golang `tenant-iam-service` (`tenant_iam_db`, terhubung ke `takmir-digital` untuk sesi & master masjid) | Via API Gateway adapter (`/api/auth/*`, `/api/v1/tenants/session`, `/api/v1/tenants/*`) di `modules/auth/` & `modules/mosques/` | `SUPER_ADMIN` (manajemen penuh lintas-tenant & billing), `ADMIN_LTMNU` (direktori, statistik adopsi per kecamatan, & verifikasi non-finansial), `OWNER` (profil, custom domain, pengajuan upgrade paket, & pengurus masjidnya sendiri). |
| **Audit Trail & Notifikasi** (`audit_logs`, `notification_outbox`) | Golang `audit-notif-service` (`audit_notif_db`) | Via API Gateway adapter (`/api/v1/audit/*`) | `SUPER_ADMIN` hanya melihat event tingkat platform (tanpa rincian nominal transaksi privat masjid); `OWNER` & `AUDITOR` melihat audit internal `tenant_id` masjidnya. |
| **Master Wilayah, Referensi COA, Direktori Publik Cache, & File Metadata Kwitansi** | Next.js BFF (`prisma/schema.prisma`) | Via `src/libs/prisma.ts` & `src/libs/PrismaTransaction.ts` | File bukti kwitansi (`FileMetadata`) diisolasi ketat per `tenantId` (hanya pengurus masjid pemilik). |

> **Aturan Penting:** Jangan pernah menduplikasi atau memodifikasi tabel transaksi `journal_entries` langsung lewat Prisma. Semua mutasi finansial WAJIB melalui kontrak API Backend Golang (`takmir-fund`) agar aturan Double-Entry, PostgreSQL RLS, larangan *hard-delete* akun/dana yang sudah memiliki jurnal, penguncian `fiscal_periods` yang sudah ditutup, dan Outbox tetap terjaga. Pada sisi **PWA (Mobile & Tablet)**, data transaksi finansial DILARANG disimpan di IndexedDB atau Service Worker Cache.

---

## 2. Aturan Integritas Skema Ledger & Periode (`ledger_db`)
1. **Non-Destructive Master Deactivation:** Tabel `funds` dan `accounts` menggunakan flag `is_active BOOLEAN DEFAULT TRUE` dan `is_system BOOLEAN DEFAULT FALSE`. Akun/dana bawaan sistem (`is_system = true`) tidak dapat dinonaktifkan, dan akun/dana yang sudah direferensikan oleh `journal_lines` dilarang dihapus secara fisik (*no hard delete*).
2. **Audit Penolakan & Pembalikan Jurnal:** Tabel `journal_entries` menyimpan metadata `rejected_by`, `rejected_at`, `rejection_reason` (untuk status `REJECTED`) serta `reversed_by_journal_id` / `reversal_of_journal_id` (untuk status `REVERSED`).
3. **Kunci Periode Fiskal (`fiscal_periods`):** Menyimpan `tenant_id`, `year`, `month`, `status` (`OPEN` | `CLOSED`), `closed_at`, `closed_by`, dan `closed_by_name`. Setiap percobaan memposting jurnal baru dengan `transaction_date` pada periode `CLOSED` wajib ditolak dengan `DomainError` (`ERR_FISCAL_PERIOD_CLOSED`).

---

## 3. Konvensi Prisma (`prisma/schema.prisma`) & Seeder (`prisma/seed/`)
- Primary Key menggunakan `UUID` (`@id @default(uuid())`).
- Setiap tabel entitas terikat tenant wajib memiliki `tenantId String @db.Uuid` dan composite index `@@index([tenantId, createdAt])`.
- Soft delete menggunakan `deletedAt DateTime?` (khusus entitas non-ledger) dan optimistic locking menggunakan `version Int @default(1)`.
- Setiap `<entity>.seed.ts` di `prisma/seed/seeders/` WAJIB **idempotent** (`upsert`), `readCsv.ts` menangani UTF-8 BOM, dan hasil validasi dicatat ke `prisma/seed/logs/`.