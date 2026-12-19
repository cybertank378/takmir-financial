"use client";

import Image from "next/image";
import Link from "next/link";
import { PortalShell } from "@/sections/public-portal/organisms/PortalShell";
import { PUBLIC_ROUTES } from "@/shared/constants/routes";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";

const CAPABILITIES = [
  {
    number: "01",
    title: "Persetujuan Berjenjang & Jurnal Pembalik",
    description:
      "Pengeluaran di atas batas nominal masjid otomatis menunggu persetujuan Ketua DKM. Jurnal POSTED tidak pernah dihapus permanen; koreksi dilakukan lewat Reversal agar jejak audit tetap utuh.",
  },
  {
    number: "02",
    title: "Donasi QRIS, Kwitansi Digital, & Ikrar Rutin",
    description:
      "Setiap kampanye terhubung ke pos dana ISAK 35. Donatur memperoleh kwitansi resmi siap cetak dan pengurus dapat mencatat komitmen donatur tetap mingguan, bulanan, atau tahunan.",
  },
  {
    number: "03",
    title: "Rekonsiliasi Mutasi Bank CSV",
    description:
      "Unggah file rekening koran bank (CSV UTF-8) lalu cocokkan setiap baris mutasi dengan jurnal POSTED agar saldo pembukuan selalu sama dengan saldo rekening bank.",
  },
  {
    number: "04",
    title: "Laporan Kas Jumat & Layar TV Masjid 16:9",
    description:
      "Ekspor laporan posisi keuangan, aktivitas ISAK 35, dan ringkasan kas Jumat dalam CSV Excel maupun PDF, serta tayangkan saldo dan QRIS langsung di layar TV ruang masjid.",
  },
] as const;

const ROLE_SUMMARIES = [
  {
    role: "Ketua DKM (OWNER)",
    scope:
      "Persetujuan pengeluaran di atas ambang batas, tutup buku periode, pengaturan profil & custom domain, serta manajemen pengurus.",
  },
  {
    role: "Bendahara (TREASURER)",
    scope:
      "Pencatatan pemasukan, pengeluaran, pindah buku, rekonsiliasi bank CSV, kampanye QRIS, dan penerbitan kwitansi donatur.",
  },
  {
    role: "Pengawas (AUDITOR)",
    scope:
      "Akses baca-saja (read-only) terhadap laporan ISAK 35, bukti kwitansi, dan jejak audit tanpa hak ubah transaksi.",
  },
  {
    role: "Pengurus Harian (STAFF)",
    scope:
      "Bantuan pencatatan draft operasional harian dan pemantauan tampilan layar transparansi masjid.",
  },
] as const;

export function PortalFeaturesView() {
  return (
    <PortalShell>
      <div className="space-y-14">
        <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <p className="text-xs font-semibold tracking-wide text-[#065F46] uppercase">
              Keunggulan TakmirAmanah
            </p>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">
              Dirancang mengikuti alur kerja nyata pengurus DKM
            </h1>
            <p className="text-base leading-relaxed text-slate-600">
              Mulai dari input transaksi harian di ponsel hingga rekonsiliasi
              bank dan penayangan layar TV transparansi 16:9 di serambi masjid.
            </p>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-6">
            <Image
              src="/images/portal/slide-reconciliation.jpg"
              alt="Ilustrasi rekonsiliasi bank CSV dan kwitansi digital TakmirAmanah"
              width={1280}
              height={720}
              priority
              className="aspect-video h-full w-full object-cover"
            />
          </div>
        </section>

        <section className="grid grid-cols-1 gap-x-10 gap-y-8 border-t border-slate-200 pt-12 md:grid-cols-2">
          {CAPABILITIES.map((item) => (
            <article
              key={item.number}
              className="flex items-start gap-4 border-t border-slate-200/80 pt-5"
            >
              <span className="font-mono text-sm font-bold text-[#059669] tabular-nums">
                {item.number}
              </span>
              <div className="space-y-1.5">
                <h2 className="text-base font-bold text-slate-900">
                  {item.title}
                </h2>
                <p className="text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            </article>
          ))}
        </section>

        <section className="space-y-6 border-t border-slate-200 pt-12">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold tracking-wide text-[#065F46] uppercase">
              Pembagian Hak Akses (RBAC)
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Setiap peran pengurus memiliki batas tanggung jawab yang jelas
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {ROLE_SUMMARIES.map((item) => (
              <div
                key={item.role}
                className="space-y-2 rounded-2xl border border-slate-200 bg-white p-5"
              >
                <Badge color="success" variant="soft">
                  {item.role}
                </Badge>
                <p className="text-sm leading-relaxed text-slate-600">
                  {item.scope}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-[#065F46] p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-white">
              Lihat penerapan transparansi di masjid sekitar Anda
            </h2>
            <p className="text-sm text-emerald-100/90">
              Buka Direktori Masjid untuk memantau ringkasan kas publik secara
              langsung.
            </p>
          </div>
          <Link href={PUBLIC_ROUTES.PORTAL_DIRECTORY}>
            <Button
              type="button"
              variant="filled"
              color="primary"
              className="min-h-11 !bg-[#059669] font-semibold !text-white ring-1 ring-emerald-300/40 hover:!bg-[#10B981]"
            >
              Buka Direktori Masjid
            </Button>
          </Link>
        </section>
      </div>
    </PortalShell>
  );
}
