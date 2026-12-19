"use client";

import Badge from "@/shared-ui/components/Badge";

const CAPABILITY_ITEMS = [
  {
    number: "01",
    title: "Persetujuan Berjenjang & Jurnal Pembalik",
    description:
      "Pengeluaran di atas batas nominal masjid otomatis menunggu persetujuan Ketua DKM. Jurnal berstatus POSTED tidak pernah dihapus permanen, koreksi hanya dilakukan lewat jurnal pembalik (Reversal) agar jejak audit tetap utuh.",
  },
  {
    number: "02",
    title: "Donasi QRIS, Kwitansi Resmi, & Ikrar Rutin",
    description:
      "Setiap kampanye terhubung ke pos dana ISAK 35. Donatur memperoleh kwitansi digital resmi dan pengurus dapat mengelola komitmen donatur tetap mingguan, bulanan, atau tahunan.",
  },
  {
    number: "03",
    title: "Rekonsiliasi Mutasi Bank CSV",
    description:
      "Unggah file rekening koran bank (CSV UTF-8) lalu cocokkan setiap baris mutasi dengan jurnal POSTED untuk memastikan saldo kas buku selalu selaras dengan saldo rekening bank.",
  },
  {
    number: "04",
    title: "Laporan Kas Jumat & Layar TV Masjid 16:9",
    description:
      "Cetak atau ekspor laporan posisi keuangan, aktivitas ISAK 35, dan ringkasan kas Jumat dalam format CSV Excel maupun PDF, serta tayangkan transparansi kas langsung di layar TV ruang masjid.",
  },
] as const;

export function PortalCapabilitiesSection() {
  return (
    <div className="space-y-14 sm:space-y-20">
      {/* Bagian Penjelasan Fungsi Produk (Komposisi Asimetris 5:7) */}
      <section
        id="tentang"
        className="grid grid-cols-1 gap-8 border-t border-slate-200 pt-12 lg:grid-cols-12 lg:gap-12 lg:pt-16"
      >
        <div className="space-y-3 lg:col-span-5">
          <p className="text-xs font-semibold tracking-wide text-[#065F46] uppercase">
            Tentang TakmirAmanah
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Satu sistem pembukuan untuk menjaga amanah jamaah setiap pekan
          </h2>
        </div>

        <div className="space-y-5 text-sm leading-relaxed text-slate-600 sm:text-base lg:col-span-7">
          <p>
            TakmirAmanah dirancang khusus untuk takmir, bendahara, dan pengawas
            masjid maupun musholla di lingkungan LTMNU Kota Tangerang.
            Pencatatan transaksi sehari-hari cukup memilih Pemasukan,
            Pengeluaran, atau Pindah Buku, sementara sistem otomatis membentuk
            jurnal double-entry sesuai standar ISAK 35.
          </p>
          <p>
            Setiap masjid memiliki ruang kerja terisolasi dengan subdomain
            resmi. Data kas dan bukti kwitansi bersifat otonom milik
            masing-masing masjid sehingga pengurus platform maupun organisasi
            tidak dapat membaca atau mengubah transaksi privat masjid Anda.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Badge color="success" variant="soft">
              Dana Tidak Terikat (Operasional)
            </Badge>
            <Badge color="warning" variant="soft">
              Dana Terikat (Pembangunan &amp; Sosial)
            </Badge>
            <Badge color="secondary" variant="soft">
              Integrasi LTMNU Kota Tangerang
            </Badge>
          </div>
        </div>
      </section>

      {/* Bagian Keunggulan Utama (Editorial Ledger 2 Kolom Bernomor) */}
      <section
        id="keunggulan"
        className="space-y-8 border-t border-slate-200 pt-12 lg:pt-16"
      >
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold tracking-wide text-[#065F46] uppercase">
            Keunggulan Utama
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Dirancang mengikuti alur kerja nyata pengurus DKM
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-x-10 gap-y-8 md:grid-cols-2">
          {CAPABILITY_ITEMS.map((item) => (
            <article
              key={item.number}
              className="flex items-start gap-4 border-t border-slate-200/80 pt-5"
            >
              <span className="font-mono text-sm font-bold text-[#059669] tabular-nums">
                {item.number}
              </span>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
