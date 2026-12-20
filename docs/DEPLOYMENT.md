# Panduan Operasional & Deployment Produksi — TakmirAmanah (`takmir-financial`)

Dokumen ini menjadi panduan standar operasional (*runbook*) untuk membangun, men-deploy, mengonfigurasi multi-tenant routing, dan melakukan troubleshooting aplikasi **TakmirAmanah (`takmir-financial`)** di lingkungan produksi.

---

## 1. Arsitektur Runtime & Alokasi Port

Aplikasi **TakmirAmanah** berjalan sebagai **Next.js 16 Standalone Server** di atas **Node.js 24 Alpine** (menghindari CVE kritis pada Node 20) yang dikelola oleh **PM2 (`pm2-runtime`)** di dalam container `takmir-financial-app`.

### Topologi Port & Layanan Ekosistem
| Komponen | Host / Container | Port | Keterangan |
| :--- | :--- | :--- | :--- |
| **TakmirAmanah Frontend & BFF** | `takmir-financial-app` | **`2011`** | Melanjutkan rentang port `takmir-fund` (`2000–2010`) agar tidak bentrok dengan Prometheus (`2008`), Jaeger (`2009`), NATS Monitor (`2010`), maupun `takmir-digital-app` (`4000`). |
| **API Gateway (`takmir-fund`)** | `api-gateway` | `2000` | Backend Golang Microservices (Auth, Tenant, Ledger, Donation, Reporting, Audit). |
| **PostgreSQL / PgBouncer** | `saas-pgbouncer` (`saas-postgres`) | `5432` | Koneksi database BFF & Master Data Prisma (`6432` di host, `5432` di dalam Docker network). |

### Docker External Networks
Container `takmir-financial-app` terhubung ke **2 external network** yang harus sudah ada sebelum deployment:
1. **`saas-network`**: Menghubungkan reverse proxy (**Traefik** / **Cloudflared** / **Caddy**) ke `takmir-financial-app:2011`, serta jalur komunikasi BFF Next.js menuju `http://api-gateway:2000`.
2. **`saas-db-network`**: Menghubungkan BFF Prisma ORM ke `saas-pgbouncer:5432` (`saas-postgres`).

### Perilaku Otomatis `entrypoint.sh`
Setiap kali container `takmir-financial-app` dijalankan, `entrypoint.sh` mengeksekusi langkah-langkah berikut secara otomatis:
1. **Auto-Rewrite URL Internal Docker:**
   - Jika `BACKEND_API_URL` bernilai kosong atau masih merujuk ke `127.0.0.1:2000` / `localhost:2000`, otomatis diubah menjadi `http://api-gateway:2000`.
   - Jika `DATABASE_URL` atau `DIRECT_URL` masih merujuk ke `127.0.0.1:6432` / `localhost:6432`, otomatis diubah menjadi `saas-pgbouncer:5432`.
2. **Auto-Generate `/app/.env`:** Menulis file `/app/.env` (izin `0600`) dari variabel environment Docker Compose (`NODE_ENV`, `PORT`, `HOSTNAME`, `DATABASE_URL`, `DIRECT_URL`, `BACKEND_API_URL`, `TAKMIR_SESSION_COOKIE_NAME`, `NEXT_PUBLIC_*`, `R2_*`, `TS_*`).
3. **Daemon Opsional (Fail-Safe):**
   - Menjalankan OpenSSH daemon (`/usr/sbin/sshd`) bila tersedia untuk akses administratif container (tersedia pula utilitas `nano`, `curl`, `wget`, `bash`).
   - Menjalankan `tailscaled` di background; bila `TS_AUTHKEY` diset, otomatis bergabung ke jaringan Tailscale dengan hostname `${TS_HOSTNAME:-takmir-financial}` dan mengaktifkan Tailscale SSH.
4. **Menjalankan Aplikasi:** Mengeksekusi `exec pm2-runtime start ecosystem.config.js --env production` di foreground pada port `2011`.

---

## 2. Konfigurasi Environment Variables Produksi (`.env`)

### A. Build-Time Arguments (`ARG` Next.js)
Variabel `NEXT_PUBLIC_*` di-bake ke dalam bundle client saat `docker build` / `npm run build`:

| Variabel | Nilai Default / Contoh | Fungsi |
| :--- | :--- | :--- |
| `NODE_VERSION` | `24` | Versi Node.js Alpine untuk build & runtime. |
| `NEXT_PUBLIC_APP_URL` | `https://app.ltmnukotatangerang.com` | URL kanonik aplikasi utama. |
| `NEXT_PUBLIC_BASE_DOMAIN` | `ltmnukotatangerang.com` | Domain induk untuk wildcard subdomain masjid (`<slug>.ltmnukotatangerang.com`). |
| `NEXT_PUBLIC_TAKMIR_DIGITAL_URL` | `https://takmirdigital.ltmnukotatangerang.com` | Portal induk pendaftaran masjid & reset kata sandi eksternal. |
| `NEXT_PUBLIC_DEMO_MODE_ENABLED` | `false` | Wajib `false` di produksi agar tombol 1-Click Demo Login tidak aktif. |
| `NEXT_PUBLIC_R2_PUBLIC_URL` | `""` *(opsional)* | Base URL publik Cloudflare R2 (jika menggunakan bucket publik aset non-sensitif). |

### B. Runtime Environment Variables
Variabel berikut dibaca saat server berjalan (dapat diubah tanpa rebuild image untuk variabel non-`NEXT_PUBLIC_*`):

| Variabel | Contoh Nilai Produksi | Fungsi |
| :--- | :--- | :--- |
| `FRONTEND_PORT` | `2011` | Port binding host (`127.0.0.1:2011:2011`). |
| `BACKEND_API_URL` / `DOCKER_BACKEND_API_URL` | `http://api-gateway:2000` | Alamat internal API Gateway `takmir-fund`. |
| `DATABASE_URL` | `postgresql://user:pass@saas-pgbouncer:5432/takmir_bff` | Connection string Prisma (melalui PgBouncer). |
| `DIRECT_URL` | `postgresql://user:pass@saas-postgres:5432/takmir_bff` | Koneksi langsung PostgreSQL untuk `prisma migrate`. |
| `TAKMIR_SESSION_COOKIE_NAME` | `takmir_session` | Nama cookie HttpOnly sesi JWT autentikasi. |
| `STORAGE_DRIVER` | `r2` | Driver penyimpanan bukti transaksi (`r2` untuk Cloudflare R2, `local` untuk dev). |
| `R2_ACCOUNT_ID`, `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PREFIX` | Sesuai kredensial Cloudflare R2 | Kredensial S3-compatible Cloudflare R2 untuk `/api/files/*`. |
| `TRAEFIK_ENTRYPOINTS` | `web` *(atau `websecure`)* | Entrypoint router Traefik (`web` di belakang Cloudflare Tunnel/Caddy, `websecure` untuk TLS langsung). |
| `TRAEFIK_CERTRESOLVER` | *(opsional, mis. `letsencrypt`)* | Resolver sertifikat TLS bila menggunakan Traefik TLS langsung. |
| `TS_AUTHKEY`, `TS_HOSTNAME` | *(opsional)* | Auth key Tailscale untuk akses mesh & Tailscale SSH. |

---

## 3. Deployment via Docker Compose (Rekomendasi Utama)

### Langkah 1 — Verifikasi External Networks
Pastikan `saas-network` dan `saas-db-network` sudah dibuat di host Docker:
```bash
docker network ls | grep -E "saas-network|saas-db-network"

# Jika belum ada (mis. setup server baru):
docker network create saas-network
docker network create saas-db-network
```

### Langkah 2 — Migrasi & Seed Database BFF (Prisma)
Jalankan migrasi skema master wilayah/referensi dan seeder sebelum atau saat rilis pertama:
```bash
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
```

### Langkah 3 — Build & Jalankan Container
```bash
docker compose up -d --build
```

### Langkah 4 — Verifikasi Healthcheck & Log
```bash
# 1. Cek status container & healthcheck Docker
docker compose ps
curl -fsS http://127.0.0.1:2011/api/health

# 2. Pantau log container & proses PM2 di dalamnya
docker compose logs -f app
docker exec -it takmir-financial-app pm2 status
docker exec -it takmir-financial-app pm2 logs
```

### Langkah 5 — Update / Redeploy
```bash
git pull origin main
docker compose up -d --build --force-recreate
docker image prune -f
```

---

## 4. Deployment Non-Docker / Bare-Metal via PM2 (`ecosystem.config.cjs`)

Jika aplikasi dijalankan langsung di host Linux/VPS tanpa Docker (menggunakan Node.js `>= 24 LTS` dan PM2 global):

```bash
# 1. Install dependencies bersih
npm ci

# 2. Generate Prisma Client & jalankan migrasi
npx prisma generate
npx prisma migrate deploy

# 3. Build mode standalone produksi
npm run build

# 4. Jalankan cluster PM2 (default 2 instance di port 2011)
pm2 start ecosystem.config.cjs --env production

# 5. Zero-downtime reload setelah build update berikutnya
pm2 reload takmir-finance-app

# 6. Simpan startup script agar otomatis berjalan setelah reboot
pm2 save
pm2 startup
```

---

## 5. Routing Multi-Tenant Traefik (Wildcard Subdomain vs Custom Domain)

`docker-compose.yml` dan `src/proxy.ts` bekerja berpasangan untuk menangani **domain utama**, **wildcard subdomain**, dan **custom domain masjid** tanpa perlu mengubah konfigurasi Docker setiap kali ada masjid baru mendaftar.

```text
Request Masuk (Traefik)
  ├── Host: *.ltmnukotatangerang.com  ──▶ Router 1 (priority=10)
  │     └── src/proxy.ts: ekstrak subdomain ─▶ header `x-tenant-slug: <slug>`
  │
  └── Host: keuangan.masjidalikhlas.or.id ─▶ Router 2 (priority=1, catch-all PathPrefix(`/`))
        └── src/proxy.ts: domain eksternal ─▶ header `x-tenant-domain: keuangan.masjidalikhlas.or.id`
              └── BFF/Server Component memanggil `/api/v1/public/domains/check?domain=...`
```

1. **Router 1 (`takmir-financial-subdomain`, `priority=10`):**
   - Rule: ``HostRegexp(`^([a-z0-9-]+\.)?ltmnukotatangerang\.com$`)``
   - Berada di bawah router spesifik (`takmirdigital.` dan `api.`) agar tidak mengambil alih traffic TakmirDigital maupun API Gateway.
   - `src/proxy.ts` membaca `Host` / `x-forwarded-host`, mengabaikan `RESERVED_SLUGS` (`api`, `www`, `takmirdigital`, `admin`, `app`, `auth`, `mail`, `cname`, `static`, `cdn`, `status`, `docs`), dan menyuntikkan header `x-tenant-slug`.
2. **Router 2 (`takmir-financial-custom-domain`, `priority=1`):**
   - Rule: ``PathPrefix(`/`)`` (catch-all berprioritas terendah).
   - Menerima seluruh traffic custom domain masjid yang diarahkan ke VPS tanpa perlu menambah label host baru di `docker-compose.yml` maupun me-restart container.
   - `src/proxy.ts` mendeteksi bahwa host bukan domain platform (`ltmnukotatangerang.com`) dan bukan `localhost`, lalu menyuntikkan header `x-tenant-domain`.

---

## 6. Setup DNS CNAME & On-Demand SSL untuk Custom Domain Masjid (Paket `PRO` & `ENTERPRISE`)

### A. Langkah Satu Kali Admin Server (`ltmnukotatangerang.com`)

1. **Buat Record DNS Induk:**
   - Tambahkan record **`A`** pada DNS `ltmnukotatangerang.com`:
     - **Name:** `cname` (`cname.ltmnukotatangerang.com`)
     - **Target / IPv4:** `<IP_PUBLIK_VPS_REVERSE_PROXY>`
     - **Proxy Status (Cloudflare):** **DNS Only (Awan Abu-abu)** agar verifikasi CNAME dan sertifikat TLS custom domain masjid dapat berjalan langsung.

2. **Konfigurasi On-Demand TLS di Reverse Proxy:**
   - **Opsi 1 — Caddy On-Demand TLS (Direkomendasikan untuk VPS langsung):**
     Caddy akan meminta izin terlebih dahulu ke endpoint penjaga `takmir-fund` sebelum menerbitkan sertifikat Let's Encrypt agar server tidak disalahgunakan oleh domain asing:
     ```caddyfile
     {
       on_demand_tls {
         ask http://api-gateway:2000/api/v1/public/domains/check
       }
     }

     https:// {
       tls {
         on_demand
       }
       reverse_proxy takmir-financial-app:2011
     }
     ```
   - **Opsi 2 — Traefik TLS Langsung:**
     Set `TRAEFIK_ENTRYPOINTS=websecure` dan `TRAEFIK_CERTRESOLVER=letsencrypt` di `.env`, lalu aktifkan baris label `.tls.certresolver` pada `docker-compose.yml`.
   - **Opsi 3 — Cloudflare for SaaS (Custom Hostnames):**
     Jika server sepenuhnya berada di balik **Cloudflare Tunnel** (tanpa mengekspos port 80/443 publik), gunakan fitur *Cloudflare for SaaS Custom Hostnames* dengan fallback origin menuju `cname.ltmnukotatangerang.com` dan biarkan `TRAEFIK_ENTRYPOINTS=web`.

### B. Langkah Pengurus / Ketua DKM (`OWNER`)

1. Masuk ke dashboard masjid, buka menu **Profil Masjid** (`/dashboard/mosques`) -> pilih tab **Domain & Paket SaaS** (aktif untuk paket `PRO` / `ENTERPRISE`).
2. Masukkan FQDN custom domain masjid (contoh: `keuangan.masjidalikhlas.or.id`), lalu simpan.
3. Di panel DNS penyedia domain masjid (Cloudflare, Niagahoster, Rumahweb, dll.), tambahkan **2 record DNS**:
   - **Record `CNAME`**:
     - **Host/Name:** `keuangan` (atau `keuangan.masjidalikhlas.or.id`)
     - **Value/Target:** `cname.ltmnukotatangerang.com`
     - **Cloudflare Proxy:** Matikan proxy (**DNS Only / awan abu-abu**) saat proses verifikasi.
   - **Record `TXT`**:
     - **Host/Name:** `_takmiramanah-verify.keuangan.masjidalikhlas.or.id`
     - **Value:** `takmiramanah-verify=<token-dari-sistem>`
4. Kembali ke dashboard dan klik **Verifikasi DNS Sekarang** hingga status berubah menjadi **Aktif (SSL Terverifikasi)**.

---

## 7. Troubleshooting Umum

1. **Cloudflare Error 1014 (CNAME Cross-User Banned) / Verifikasi DNS Gagal (`422 DNS_VERIFICATION_FAILED`):**
   - **Penyebab:** Domain masjid menggunakan Cloudflare dengan status **Proxied (awan oranye)** yang mengarah ke `cname.ltmnukotatangerang.com`, atau record TXT `_takmiramanah-verify.<domain>` belum selesai propagasi.
   - **Solusi:** Ubah status record `CNAME` pada Cloudflare domain masjid menjadi **DNS Only (awan abu-abu)**, tunggu 1–5 menit propagasi DNS, pastikan record `TXT` sesuai token, lalu klik **Verifikasi DNS Sekarang** ulang.

2. **Sesi Login Pengurus Tidak Tersimpan / Ter-redirect Ulang di Custom Domain:**
   - **Penyebab:** Browser menolak cookie sesi jika cookie diikat ke `Domain=.ltmnukotatangerang.com` saat user mengakses dari domain lain (mis. `keuangan.masjidalikhlas.or.id`).
   - **Solusi:** Pastikan `AuthController.ts` tidak menyetel atribut `domain` pada `takmir_session` maupun `takmir_ctx` (**host-only cookie** dengan `Path=/`), dan di produksi halaman diakses melalui **HTTPS** (`NODE_ENV=production` mengaktifkan flag `Secure`).

3. **Tampilan Lama / Aset PWA Stale Setelah Deployment Baru:**
   - **Penyebab:** Service Worker (`public/sw.js`) masih menyimpan shell statis versi lama di browser klien.
   - **Solusi:** Lakukan logout/login ulang (yang memicu `clearPwaCaches()` / pesan `CLEAR_ALL_CACHES` ke Service Worker) atau lakukan hard-reload (`Ctrl+Shift+R`). Semua endpoint `/api/*` dan `/dashboard/*` sudah dikonfigurasi `Network-Only` dan `Cache-Control: no-store`.
