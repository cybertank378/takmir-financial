# Prompt Eksekusi Fase 7 — Penyelesaian Audit Kesiapan Produksi (`AUDIT.md`)

Jalankan ke-3 prompt di bawah ini secara berurutan untuk menuntaskan seluruh temuan Prioritas **P0**, **P1**, dan **P2 terpilih** pada `AUDIT.md`.

---

## Prompt 1 — Repo Backend Golang (`takmir-fund`)
```text
Baca AGENTS.md, `api/openapi/openapi.yaml`, `services/api-gateway/internal/gateway/router.go`, `services/tenant-iam-service/`, `services/ledger-service/`, dan `services/donation-service/`.

Tugas (Fase 7A — Paritas Penuh Endpoint Backend Golang & OpenAPI sesuai hasil Audit):
1. `services/ledger-service/` (Isolasi ketat PostgreSQL RLS + `Idempotency-Key` pada mutasi):
   - **Master Pos Dana ISAK 35 (`funds`):** pastikan tersedia `GET /api/v1/ledger/funds`, `GET /api/v1/ledger/funds/summary`, `POST /api/v1/ledger/funds` (tambah pos dana kustom `UNRESTRICTED`/`RESTRICTED`), dan `PATCH /api/v1/ledger/funds/{id}` (ubah nama/deskripsi atau nonaktifkan `is_active: false`; tolak penghapusan/penonaktifan dana sistem default utama).
   - **Master Bagan Akun (`accounts`):** pastikan tersedia `GET /api/v1/ledger/accounts`, `POST /api/v1/ledger/accounts`, dan `PATCH /api/v1/ledger/accounts/{id}` (nonaktifkan `is_active: false` tanpa hard delete).
   - **Siklus Draft & Penolakan Jurnal (`journals`):**
     - Izinkan pembuatan jurnal berstatus `DRAFT` (`save_as_draft: true` — boleh oleh `STAFF`, `TREASURER`, `OWNER`; belum memengaruhi saldo).
     - Tambah `POST /api/v1/ledger/journals/{id}/submit` (`TREASURER` & `OWNER`) untuk mengajukan `DRAFT` menjadi `POSTED` atau `PENDING_APPROVAL` (sesuai `approval_threshold`).
     - Tambah `POST /api/v1/ledger/journals/{id}/reject` (`OWNER` only) dengan body `{ "reason": "..." }` (wajib minimal 5 karakter) yang mengubah jurnal `PENDING_APPROVAL` menjadi `REJECTED` dan mencatat alasan + penolak + outbox audit event.
   - **Riwayat Periode Tutup Buku (`periods`):** tambah `GET /api/v1/ledger/periods` yang mengembalikan daftar periode bulanan yang telah ditutup (`CLOSED`) beserta `closed_by` dan `closed_at`.
   - **Rekonsiliasi Bank (`reconciliation`):** pastikan tersedia `GET /api/v1/ledger/reconciliation`, `POST /api/v1/ledger/reconciliation` (simpan batch baris CSV mutasi bank), `POST /api/v1/ledger/reconciliation/{id}/match`, dan `POST /api/v1/ledger/reconciliation/auto-match`.

2. `services/donation-service/`:
   - Pastikan tersedia `GET /api/v1/donations/{id}/receipt` (payload kwitansi digital resmi donatur) dan `GET` / `POST /api/v1/donations/pledges` (ikrar donasi rutin mingguan/bulanan/tahunan, integer `int64` Rupiah).

3. `services/tenant-iam-service/` & `services/api-gateway/`:
   - Tambah `GET /api/v1/tenants/adoption-stats` (khusus `SUPER_ADMIN` & `ADMIN_LTMNU`): agregasi jumlah Masjid & Musholla per kecamatan/wilayah, status aktivasi (`ACTIVE`/`PENDING`/`SUSPENDED`), dan persentase `public_transparency_enabled` — TANPA menyertakan saldo kas privat masjid.
   - Tambah `POST /api/v1/tenants/me/subscription-upgrade` (khusus `OWNER`): mencatat pengajuan upgrade paket `FREE` -> `PRO`/`ENTERPRISE` beserta catatan/kontak DKM agar tampil bagi `SUPER_ADMIN`.
   - Tambah `GET /api/v1/system/health` di `api-gateway` (khusus `SUPER_ADMIN`): mem-ping endpoint `/readyz` seluruh microservices (`tenant-iam`, `ledger`, `donation`, `reporting`, `audit-notif`), mengukur latensi aktual dalam `ms`, dan mengembalikan status real-time.

4. Dokumentasi & Pengujian:
   - Perbarui `api/openapi/openapi.yaml` agar mencakup 100% endpoint di atas.
   - Tambahkan unit test untuk `RejectJournal`, `SubmitDraftJournal`, CRUD `Funds`/`Accounts`, `ListClosedPeriods`, `GetAdoptionStats`, dan `SystemHealth`.
   - Jalankan `go test ./...` di seluruh modul workspace Go.
```

---

## Prompt 2 — Repo Frontend Next.js (`takmir-financial` — Resolusi P0 & Siklus Keuangan P1)
```text
Baca GEMINI.md, AGENTS.md (Aturan Mutlak #1: 100% `src/shared-ui/components/*`), docs/AUDIT.md, docs/API.md, docs/ARCHITECTURE.md (bagian 4), docs/DECISIONS.md (ADR-FE-009), docs/DESIGN.md, dan docs/RULES.md.

Tugas (Fase 7B — Tuntaskan P0 `/dashboard/adoption`, Izin `DRAFT` Staff, Link Layar TV, Aksi `REJECT`, CRUD Dana, & Riwayat Tutup Buku):
1. **[P0] Halaman Statistik Adopsi Wilayah (`/dashboard/adoption`):**
   - Tambahkan `GetAdoptionStatsUseCase` di `src/modules/mosques/`, BFF tipis `src/app/api/mosques/adoption/route.ts` (`GET`, dilindungi `assertPlatformAccess` untuk `SUPER_ADMIN` & `ADMIN_LTMNU`), dan hook di `useMosqueApi.ts`.
   - Buat UI `src/sections/platform/pages/AdoptionStatsSection.tsx` (4 kartu KPI adopsi, tabel rekap per kecamatan Kota Tangerang dengan progress adopsi & transparansi publik menggunakan `Card`, `Table`, `Badge`, `ProgressBar`, `Skeleton`, `EmptyState` dari `shared-ui`) dan pasang di `src/app/(protected)/dashboard/adoption/page.tsx`.

2. **[P0] Perbaikan `StaffDashboardView.tsx` & Alur `DRAFT` untuk `STAFF` (ADR-FE-009):**
   - Di `StaffDashboardView.tsx` (dan seluruh komponen lain), ganti seluruh rujukan `ROUTES.PUBLIC_TV` (`/public/tv`) menjadi `/public/${tenantSlug}/tv` (nonaktifkan tombol dengan aman bila `tenantSlug` tidak tersedia).
   - Perbarui `JournalAuthorizationPolicy.ts`, `CreateJournalUseCase.ts`, `journal.validator.ts`, dan `JournalFormView.tsx`:
     - Izinkan role `STAFF` membuat jurnal HANYA dengan `status: "DRAFT"` (saat `STAFF` membuka `/dashboard/journals/create?mode=draft`, kunci mode submit ke **"Simpan Draft Catatan Harian"**; tolak `403` di BFF jika `STAFF` mengirim permintaan posting langsung).
     - Tambahkan `SubmitDraftJournalUseCase` + BFF tipis `src/app/api/journals/[id]/submit/route.ts` (`POST`, khusus `TREASURER` & `OWNER`) + tombol **"Ajukan / Posting Draft"** pada daftar jurnal untuk `TREASURER` & `OWNER`.

3. **[P1] Aksi Tolak (`REJECT`) Pengeluaran `PENDING_APPROVAL`:**
   - Tambahkan `RejectJournalUseCase.ts`, skema Zod `rejectJournalSchema` (`reason` minimal 5 karakter, maksimal 300 karakter), BFF tipis `src/app/api/journals/[id]/reject/route.ts` (`POST`, khusus `OWNER`), dan fungsi `rejectJournal(id, reason)` di `useJournalApi.ts`.
   - Buat `src/sections/journals/molecules/RejectJournalModal.tsx` (menggunakan `Modal`, `TextAreaField`, `Button` dari `shared-ui`) dan integrasikan tombol **Tolak** berdampingan dengan **Setujui** pada `KetuaDkmDashboard` serta halaman detail `/dashboard/journals/[id]`. Tampilkan `StatusPill` merah `Ditolak` beserta alasan penolakan pada detail jurnal `REJECTED`.

4. **[P1] CRUD Pos Dana ISAK 35 & Riwayat Periode Tutup Buku:**
   - Di `src/modules/funds/`: tambahkan `CreateFundUseCase` & `UpdateFundUseCase`, BFF `POST /api/funds` & `PATCH /api/funds/[id]` (khusus `OWNER` & `TREASURER`), serta `FundFormModal.tsx` di `/dashboard/funds` untuk menambah pos dana baru atau menonaktifkan pos dana non-sistem.
   - Di `src/modules/journals/` (atau `periods`): tambahkan `ListFiscalPeriodsUseCase`, BFF `src/app/api/periods/route.ts` (`GET`), dan komponen `ClosedPeriodsTableCard.tsx` agar `OWNER`, `TREASURER`, dan `AUDITOR` dapat melihat riwayat bulan/tahun yang sudah ditutup bukunya.

Verifikasi tahap ini dengan `npx biome check .` dan `npm run typecheck`.
```

---

## Prompt 3 — Repo Frontend Next.js (`takmir-financial` — Data Real Dashboard, Monitoring, Self-Service Upgrade, Topbar Final, & Quality Gate)
```text
Baca GEMINI.md, AGENTS.md, docs/DESIGN.md (bagian 4B & 4C), docs/PHASES.md (Fase 7), dan docs/RULES.md.

Tugas (Fase 7C — Eliminasi Data Statis, Self-Service Upgrade `OWNER`, Avatar Dropdown Topbar, & Quality Gate 100%):
1. **Hubungkan Seluruh Dashboard & Monitoring ke Data API Real (Zero Hardcoded Mock):**
   - `PengawasDashboard` / `PengawasDashboardView.tsx`: hapus seluruh angka statis (`Rp 174.000.000`, `LATEST_REPORTS` hardcoded); ambil data real dari `useFundsApi` (ringkasan aset neto tanpa/dengan pembatasan), `useJournalApi` (jurnal terposting, reversal, & transaksi besar lengkap dengan tautan pratinjau kwitansi `/api/files/[documentId]`), dan `GET /api/periods` (riwayat tutup buku), menggunakan `Skeleton` & `EmptyState`.
   - `StaffDashboard` / `StaffDashboardView.tsx`: hapus `DAILY_DRAFT_NOTES` hardcoded; hubungkan ke `useJournalApi` (filter `status=DRAFT` & ringkasan terbaru).
   - Buat BFF tipis `src/app/api/monitoring/health/route.ts` (`GET` -> `GET /api/v1/system/health`, dilindungi `assertPlatformAccess` khusus `SUPER_ADMIN`) dan hubungkan `MonitoringView.tsx` serta panel kesehatan microservices di `SuperAdminDashboard` ke data uptime & latensi real-time (dengan tombol Refresh).

2. **Self-Service Pengajuan Upgrade Paket Langganan (`OWNER`) & Finalisasi `AppTopbar.tsx`:**
   - Tambahkan `RequestSubscriptionUpgradeUseCase`, BFF tipis `src/app/api/mosques/subscription-upgrade/route.ts` (`POST`, khusus `OWNER`), dan kartu/modal **"Paket Langganan Masjid & Ajukan Upgrade"** di `MosqueProfileSection.tsx` (serta sambungkan tombol CTA pada `FeatureGate` menuju modal/halaman ini).
   - Pastikan `src/shared-ui/components/Avatar.tsx` menggunakan fallback Emerald `bg-[#059669]` dan `src/shared-ui/layout/AppTopbar.tsx` menerapkan desain `SearchField` (`subtle`) + tombol lonceng kotak `rounded-xl` + `Avatar` Emerald ber-ring yang saat diklik membuka kartu dropdown `rounded-2xl` (dot status online, nama, email, role hijau, navigasi `Dashboard`/`Profil Akun`/`Profil Masjid`/`Bantuan & Panduan`, dan tombol merah penuh **Keluar**).

3. **Unit Test & Blackbox Test Fase 7 (Vitest — Pola Triple-A Positif & Negatif):**
   - Uji `RejectJournalUseCase` (sukses oleh `OWNER` dengan alasan valid; gagal validasi bila alasan `< 5` karakter; ditolak `403` untuk `TREASURER`/`AUDITOR`/`STAFF`/`SUPER_ADMIN`).
   - Uji aturan `STAFF` pada `CreateJournalUseCase` (lolos saat `status === "DRAFT"`; ditolak `403` saat mencoba posting langsung) dan `SubmitDraftJournalUseCase` (lolos untuk `TREASURER`/`OWNER`; ditolak `403` untuk `STAFF`/`AUDITOR`).
   - Uji `CreateFundUseCase`, `UpdateFundUseCase`, `ListFiscalPeriodsUseCase`, `GetAdoptionStatsUseCase`, dan `RequestSubscriptionUpgradeUseCase`.
   - Buat `tests/blackbox/phase7-audit-remediation.blackbox.spec.ts` yang memverifikasi:
     1) Rute `/dashboard/adoption` merender data adopsi untuk `ADMIN_LTMNU` & menolak `TENANT_ROLES`.
     2) `StaffDashboardView` memiliki tautan `/public/<slug>/tv` yang valid (bukan `/public/tv`).
     3) `PengawasDashboardView`, `StaffDashboardView`, dan `MonitoringView` merender data dari API (bukan angka statis) dan 100% bebas elemen HTML form/tabel mentah.

4. **Quality Gate Final:**
   - Jalankan hingga seluruhnya lulus bersih tanpa error/warning:
     - `npx biome check .`
     - `npm run typecheck`
     - `npm run test`
     - `npm run build`
   - Tandai seluruh checklist **Fase 7** di `docs/PHASES.md` menjadi `[x]`, perbarui status temuan di `docs/AUDIT.md` menjadi **Selesai**, dan catat di `docs/MEMORY.md`.
```
