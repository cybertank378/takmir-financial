"use client";

import { ArrowLeft, BookOpenCheck, ShieldCheck, Tv } from "lucide-react";
import Link from "next/link";
import { ROUTES } from "@/shared/constants/routes";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { MasjidIcon } from "@/shared-ui/components/Icons";

const HERO_HIGHLIGHTS = [
  {
    icon: BookOpenCheck,
    title: "Akuntansi Double-Entry ISAK 35",
    description:
      "Pemisahan otomatis Dana Tidak Terikat & Dana Terikat sesuai standar pelaporan entitas nirlaba.",
  },
  {
    icon: ShieldCheck,
    title: "Otonomi Penuh Kas Masjid & Musholla",
    description:
      "Setiap masjid memegang kendali penuh atas jurnal, persetujuan pengeluaran, dan bukti kwitansi privat.",
  },
  {
    icon: Tv,
    title: "Transparansi Real-Time Jamaah & Layar TV",
    description:
      "Publikasi ringkasan saldo Jumat, portal jamaah, dan Mode Layar TV 16:9 terhubung langsung.",
  },
] as const;

export function AuthHeroCard() {
  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden bg-[var(--color-primary-800)] text-white">
      {/* Subtle geometric mihrab/dome SVG pattern */}
      <MasjidIcon className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]" />

      {/* Compact Mobile/Tablet Banner (< 1024px) */}
      <div className="relative z-10 flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-sm font-extrabold text-white ring-1 ring-white/25">
            TA
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-white">
              TakmirAmanah
            </p>
            <p className="truncate text-[11px] text-emerald-100/90">
              Ekosistem TakmirDigital · LTMNU Kota Tangerang
            </p>
          </div>
        </div>

        <Link href={ROUTES.HOME} className="shrink-0">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            className="min-h-11 border border-white/20 bg-white/10 text-white hover:bg-white/20"
          >
            Portal Publik
          </Button>
        </Link>
      </div>

      {/* Full Desktop Hero Panel (>= 1024px) */}
      <div className="relative z-10 hidden h-full flex-col justify-between p-10 xl:p-12 lg:flex">
        <div className="space-y-8">
          <div className="flex items-center justify-between gap-4">
            <Link href={ROUTES.HOME}>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                leftIcon={<ArrowLeft className="h-4 w-4" />}
                className="min-h-11 border border-white/20 bg-white/10 text-white hover:bg-white/20"
              >
                Portal Transparansi Publik
              </Button>
            </Link>
            <Badge
              color="success"
              variant="soft"
              className="border-emerald-300/30 bg-emerald-400/15 text-emerald-100"
            >
              ISAK 35
            </Badge>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-base font-extrabold text-white ring-1 ring-white/25">
                TA
              </span>
              <div>
                <p className="text-xl font-bold tracking-tight text-white">
                  TakmirAmanah
                </p>
                <p className="text-xs font-medium text-emerald-200">
                  Ekosistem TakmirDigital · LTMNU Kota Tangerang
                </p>
              </div>
            </div>

            <h1 className="pt-2 text-2xl font-bold leading-snug tracking-tight text-white xl:text-3xl">
              Sistem Akuntabilitas &amp; Transparansi Dana Umat Berstandar ISAK
              35
            </h1>
            <p className="text-sm leading-relaxed text-emerald-100/85">
              Tata Kelola Akuntabilitas &amp; Transparansi Keuangan
              Masjid-Musholla Berstandar ISAK 35 dengan pemisahan dana syariah
              dan laporan siap cetak setiap Jumat.
            </p>
          </div>

          <div className="space-y-3">
            {HERO_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-xs"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-100">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-semibold text-white">
                      {item.title}
                    </p>
                    <p className="text-xs leading-relaxed text-emerald-100/80">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="border-t border-white/15 pt-5 text-xs text-emerald-100/80">
          Dipercaya oleh pengurus DKM &amp; LTMNU Kota Tangerang · Data kas
          terisolasi penuh per masjid.
        </div>
      </div>
    </div>
  );
}
