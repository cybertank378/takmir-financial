"use client";

import Image from "next/image";
import Link from "next/link";
import { PortalShell } from "@/sections/public-portal/organisms/PortalShell";
import { PUBLIC_ROUTES } from "@/shared/constants/routes";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";

export function PortalAboutView() {
  return (
    <PortalShell>
      <div className="space-y-14">
        <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-6">
            <p className="text-xs font-semibold tracking-wide text-[#065F46] uppercase">
              Tentang TakmirAmanah
            </p>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">
              Sistem pembukuan otonom yang dibangun khusus untuk amanah masjid
              dan musholla
            </h1>
            <p className="text-base leading-relaxed text-slate-600">
              TakmirAmanah membantu pengurus DKM, bendahara, dan pengawas di
              lingkungan LTMNU Kota Tangerang menyusun laporan keuangan berbasis
              ISAK 35 tanpa harus memahami istilah akuntansi yang rumit.
            </p>
            <div className="flex flex-wrap gap-2">
              <Badge color="success" variant="soft">
                Dana Tidak Terikat (Operasional)
              </Badge>
              <Badge color="warning" variant="soft">
                Dana Terikat (Pembangunan &amp; Sosial)
              </Badge>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-6">
            <Image
              src="/images/portal/slide-isak35.jpg"
              alt="Ilustrasi pembukuan dual-fund ISAK 35 TakmirAmanah"
              width={1280}
              height={720}
              priority
              className="aspect-video h-full w-full object-cover"
            />
          </div>
        </section>

        <section className="grid grid-cols-1 gap-8 border-t border-slate-200 pt-12 md:grid-cols-2">
          <article className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900">
              Otonomi Penuh Kas Masjid
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Setiap masjid memiliki ruang kerja terisolasi dengan subdomain
              resmi. Catatan kas, saldo dana, dan bukti kwitansi hanya dapat
              diakses oleh pengurus masjid yang sudah terverifikasi dan aktif
              berlangganan. Admin platform dan organisasi pembina tidak memiliki
              akses ke rincian transaksi privat masjid.
            </p>
          </article>

          <article className="space-y-3">
            <h2 className="text-xl font-bold text-slate-900">
              Transparansi Terukur untuk Jamaah
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Pengurus dapat memilih untuk mempublikasikan ringkasan saldo kas
              Jumat melalui portal publik dan Mode Layar TV 16:9. Data pribadi
              pengurus dan dokumen sensitif tetap disaring secara otomatis agar
              aman untuk konsumsi publik.
            </p>
          </article>
        </section>

        <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">
              Ingin melihat fitur lengkap pengelolaan DKM?
            </h2>
            <p className="text-sm text-slate-600">
              Telusuri seluruh alur pencatatan, rekonsiliasi bank, dan peran
              pengurus di halaman Keunggulan.
            </p>
          </div>
          <Link href={PUBLIC_ROUTES.PORTAL_FEATURES}>
            <Button
              type="button"
              variant="filled"
              color="primary"
              className="min-h-11"
            >
              Lihat Keunggulan
            </Button>
          </Link>
        </section>
      </div>
    </PortalShell>
  );
}
