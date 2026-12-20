"use client";

import {
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { PublicDashboardDTO } from "@/modules/public-portal/domain/dto/PublicPortalDTO";
import { usePublicPortalApi } from "@/modules/public-portal/presentation/hooks/usePublicPortalApi";
import { PortalHeroSlider } from "@/sections/public-portal/molecules/PortalHeroSlider";
import { PublicSummaryView } from "@/sections/public-portal/molecules/PublicSummaryView";
import { PortalShell } from "@/sections/public-portal/organisms/PortalShell";
import { EXTERNAL_URLS, PUBLIC_ROUTES } from "@/shared/constants/routes";
import { Badge } from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { MasjidIcon } from "@/shared-ui/components/Icons";

const HERO_HIGHLIGHTS = [
  "Pemisahan Dana Tidak Terikat & Dana Terikat (ISAK 35)",
  "Otonomi penuh kas masjid dengan persetujuan berjenjang",
  "Transparansi publik & Mode Layar TV 16:9 otomatis",
] as const;

export interface PublicPortalViewProps {
  readonly initialSlug?: string;
}

const GATEWAY_PAGES = [
  {
    href: PUBLIC_ROUTES.PORTAL_ABOUT,
    icon: ShieldCheck,
    title: "Tentang TakmirAmanah & ISAK 35",
    description:
      "Pelajari bagaimana pemisahan Dana Tidak Terikat dan Dana Terikat menjaga otonomi penuh kas masjid.",
    cta: "Baca Tentang TakmirAmanah",
  },
  {
    href: PUBLIC_ROUTES.PORTAL_FEATURES,
    icon: BookOpenCheck,
    title: "Keunggulan & Alur Pengurus DKM",
    description:
      "Persetujuan pengeluaran berjenjang, koreksi Reversal, kwitansi QRIS, rekonsiliasi bank CSV, dan Layar TV 16:9.",
    cta: "Lihat Semua Keunggulan",
  },
  {
    href: PUBLIC_ROUTES.PORTAL_DIRECTORY,
    icon: MasjidIcon,
    title: "Direktori & Transparansi Masjid",
    description:
      "Cari masjid atau musholla di lingkungan LTMNU Kota Tangerang dan pantau ringkasan kas Jumat secara terbuka.",
    cta: "Buka Direktori Masjid",
  },
] as const;

export function PublicPortalView({ initialSlug }: PublicPortalViewProps) {
  const { getDashboard, buildPublicExportUrl, isLoading } =
    usePublicPortalApi();
  const [dashboard, setDashboard] = useState<PublicDashboardDTO | null>(null);

  useEffect(() => {
    if (!initialSlug) {
      setDashboard(null);
      return;
    }

    let cancelled = false;
    getDashboard(initialSlug)
      .then((data) => {
        if (!cancelled) {
          setDashboard(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDashboard(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [getDashboard, initialSlug]);

  return (
    <PortalShell>
      <div className="space-y-16 lg:space-y-20">
        {initialSlug && (isLoading || dashboard) ? (
          <section
            aria-label="Transparansi Keuangan Masjid"
            className="rounded-3xl border border-emerald-100/90 bg-white p-6 shadow-xs sm:p-8"
          >
            <PublicSummaryView
              dashboard={dashboard}
              isLoading={isLoading}
              exportCsvUrl={buildPublicExportUrl(initialSlug)}
            />
          </section>
        ) : null}

        {/* Hero Asimetris + Animated Editorial Slider */}
        <section className="relative overflow-hidden rounded-3xl border border-emerald-100/90 bg-gradient-to-br from-white via-emerald-50/30 to-slate-50/80 p-6 shadow-xs sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="space-y-6 lg:col-span-5">
              <div className="inline-flex">
                <Badge variant="soft" color="success">
                  Standar ISAK 35 · LTMNU Kota Tangerang
                </Badge>
              </div>

              <div className="space-y-3">
                <h1 className="text-3xl font-extrabold leading-[1.15] tracking-tight text-slate-900 sm:text-4xl lg:text-[2.5rem]">
                  Pembukuan Masjid{" "}
                  <span className="text-[#059669]">ISAK 35</span> yang Amanah
                  dan Terbuka untuk Jamaah
                </h1>
                <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
                  Platform keuangan multi-tenant bagi masjid dan musholla untuk
                  mencatat pemasukan, mengelola persetujuan pengeluaran,
                  rekonsiliasi bank CSV, dan menyajikan transparansi kas secara
                  langsung.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <a
                  href={EXTERNAL_URLS.TAKMIR_DIGITAL_REGISTER}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto"
                >
                  <Button
                    type="button"
                    variant="filled"
                    color="primary"
                    size="lg"
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                    className="min-h-11 w-full sm:w-auto"
                  >
                    Aktifkan Masjid Anda
                  </Button>
                </a>
                <Link
                  href={PUBLIC_ROUTES.PORTAL_DIRECTORY}
                  className="w-full sm:w-auto"
                >
                  <Button
                    type="button"
                    variant="outline"
                    color="secondary"
                    size="lg"
                    className="min-h-11 w-full bg-white sm:w-auto"
                  >
                    Lihat Direktori Masjid
                  </Button>
                </Link>
              </div>

              <ul className="space-y-2 border-t border-slate-200/80 pt-5">
                {HERO_HIGHLIGHTS.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-xs font-medium text-slate-700 sm:text-sm"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-7">
              <PortalHeroSlider />
            </div>
          </div>
        </section>

        {/* Navigasi Terarah ke Halaman Dedikasi */}
        <section
          aria-label="Eksplorasi halaman portal"
          className="space-y-6 border-t border-slate-200 pt-12"
        >
          <div className="max-w-2xl space-y-1.5">
            <p className="text-xs font-semibold tracking-wide text-[#065F46] uppercase">
              Jelajahi TakmirAmanah
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Setiap informasi disusun pada halamannya sendiri agar mudah
              ditelusuri
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {GATEWAY_PAGES.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.href} className="flex h-full flex-col">
                  <div className="flex flex-1 flex-col justify-between gap-5">
                    <div className="space-y-3">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#065F46]">
                        <Icon className="h-5 w-5" />
                      </span>
                      <h3 className="text-base font-bold text-slate-900">
                        {item.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-slate-600">
                        {item.description}
                      </p>
                    </div>
                    <Link href={item.href} className="w-full">
                      <Button
                        type="button"
                        variant="outline"
                        color="secondary"
                        size="sm"
                        fullWidth
                        className="min-h-11"
                      >
                        {item.cta}
                      </Button>
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Band Ajakan Penutup */}
        <section className="rounded-3xl bg-[#065F46] px-6 py-10 text-white sm:px-10 sm:py-12">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl space-y-2">
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Siap merapikan pembukuan kas masjid Anda?
              </h2>
              <p className="text-sm leading-relaxed text-emerald-100/90 sm:text-base">
                Daftarkan masjid atau musholla Anda untuk mendapatkan subdomain
                transparansi resmi, pencatatan ISAK 35, dan layar TV laporan kas
                Jumat.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <a
                href={EXTERNAL_URLS.TAKMIR_DIGITAL_REGISTER}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto"
              >
                <Button
                  type="button"
                  variant="filled"
                  color="primary"
                  size="lg"
                  className="min-h-11 w-full !bg-[#059669] font-semibold !text-white ring-1 ring-emerald-300/40 hover:!bg-[#10B981] sm:w-auto"
                >
                  Daftarkan Masjid Sekarang
                </Button>
              </a>
              <Link href={PUBLIC_ROUTES.LOGIN} className="w-full sm:w-auto">
                <Button
                  type="button"
                  variant="filled"
                  color="primary"
                  size="lg"
                  className="min-h-11 w-full !bg-[#059669] font-semibold !text-white ring-1 ring-emerald-300/40 hover:!bg-[#10B981] sm:w-auto"
                >
                  Masuk Pengurus
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </PortalShell>
  );
}
