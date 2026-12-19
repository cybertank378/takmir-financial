"use client";

import { LogIn, Menu, ShieldCheck, UserPlus, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, Suspense, useEffect, useState } from "react";
import { ScrollToTopButton } from "@/sections/public-portal/atoms/ScrollToTopButton";
import { EXTERNAL_URLS, PUBLIC_ROUTES } from "@/shared/constants/routes";
import { Button } from "@/shared-ui/components/Button";
import { CurrentYear } from "@/shared-ui/components/CurrentYear";

interface PortalNavItem {
  readonly label: string;
  readonly href: string;
  readonly isActive: (pathname: string) => boolean;
}

const PORTAL_NAV_ITEMS: readonly PortalNavItem[] = [
  {
    label: "Beranda",
    href: PUBLIC_ROUTES.HOME,
    isActive: (p) => p === "/" || p === PUBLIC_ROUTES.PORTAL,
  },
  {
    label: "Tentang",
    href: PUBLIC_ROUTES.PORTAL_ABOUT,
    isActive: (p) => p.startsWith(PUBLIC_ROUTES.PORTAL_ABOUT),
  },
  {
    label: "Keunggulan",
    href: PUBLIC_ROUTES.PORTAL_FEATURES,
    isActive: (p) => p.startsWith(PUBLIC_ROUTES.PORTAL_FEATURES),
  },
  {
    label: "Direktori Masjid",
    href: PUBLIC_ROUTES.PORTAL_DIRECTORY,
    isActive: (p) => p.startsWith(PUBLIC_ROUTES.PORTAL_DIRECTORY),
  },
];

export interface PortalShellProps {
  readonly children: ReactNode;
}

function PortalHeader() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    void pathname;
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-xs">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Identity */}
        <Link
          href={PUBLIC_ROUTES.HOME}
          className="flex shrink-0 items-center gap-2.5"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#065F46] text-white shadow-2xs">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <p className="text-base font-extrabold tracking-tight text-[#065F46]">
              TakmirAmanah
            </p>
            <p className="text-[11px] font-medium text-slate-500">
              LTMNU Kota Tangerang
            </p>
          </div>
        </Link>

        {/* Desktop Segmented Navigation */}
        <nav
          aria-label="Navigasi utama portal"
          className="hidden items-center gap-1 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-1 md:flex"
        >
          {PORTAL_NAV_ITEMS.map((item) => {
            const active = item.isActive(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={[
                  "rounded-xl px-3.5 py-2 text-sm font-semibold transition-all",
                  active
                    ? "bg-white text-[#065F46] shadow-2xs ring-1 ring-slate-200/80"
                    : "text-slate-600 hover:bg-white/60 hover:text-slate-900",
                ].join(" ")}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions + Mobile Trigger */}
        <div className="flex items-center gap-2">
          <Link href={PUBLIC_ROUTES.LOGIN} className="hidden sm:inline-flex">
            <Button
              type="button"
              variant="outline"
              color="secondary"
              size="sm"
              leftIcon={<LogIn className="h-4 w-4" />}
              className="min-h-10 rounded-xl border-slate-200/90 bg-white"
            >
              Masuk
            </Button>
          </Link>
          <a
            href={EXTERNAL_URLS.TAKMIR_DIGITAL_REGISTER}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden lg:inline-flex"
          >
            <Button
              type="button"
              variant="filled"
              color="primary"
              size="sm"
              leftIcon={<UserPlus className="h-4 w-4" />}
              className="min-h-10 rounded-xl"
            >
              Aktifkan Masjid
            </Button>
          </a>

          <Button
            type="button"
            variant="outline"
            color="secondary"
            size="md"
            iconOnly
            aria-label={
              mobileMenuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"
            }
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            leftIcon={mobileMenuOpen ? X : Menu}
            className="min-h-11 min-w-11 rounded-xl border-slate-200/90 bg-white text-slate-700 md:hidden"
          />
        </div>
      </div>

      {/* Mobile Collapsible Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Navigasi portal mobile"
          className="border-t border-slate-200/80 bg-white px-4 py-4 shadow-lg md:hidden"
        >
          <div className="space-y-1.5">
            {PORTAL_NAV_ITEMS.map((item) => {
              const active = item.isActive(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={[
                    "flex min-h-11 items-center rounded-xl px-3.5 text-sm font-semibold transition-colors",
                    active
                      ? "bg-emerald-50 text-[#065F46]"
                      : "text-slate-700 hover:bg-slate-50",
                  ].join(" ")}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <Link href={PUBLIC_ROUTES.LOGIN} className="w-full">
              <Button
                type="button"
                variant="outline"
                color="secondary"
                fullWidth
                leftIcon={<LogIn className="h-4 w-4" />}
                className="min-h-11"
              >
                Masuk Pengurus
              </Button>
            </Link>
            <a
              href={EXTERNAL_URLS.TAKMIR_DIGITAL_REGISTER}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full"
            >
              <Button
                type="button"
                variant="filled"
                color="primary"
                fullWidth
                leftIcon={<UserPlus className="h-4 w-4" />}
                className="min-h-11"
              >
                Aktifkan Masjid
              </Button>
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}

function PortalHeaderFallback() {
  return (
    <header className="sticky top-0 z-30 h-16 border-b border-slate-200/80 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-xs" />
  );
}

export function PortalShell({ children }: PortalShellProps) {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#F8FAFC] text-slate-900">
      {/* Modern Sticky Topbar */}
      <Suspense fallback={<PortalHeaderFallback />}>
        <PortalHeader />
      </Suspense>

      {/* Page Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        {children}
      </main>

      {/* Modern Multi-Column Footer */}
      <footer className="mt-16 border-t border-slate-200 bg-white">
        <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            {/* Brand Summary */}
            <div className="space-y-4 md:col-span-5">
              <Link
                href={PUBLIC_ROUTES.HOME}
                className="inline-flex items-center gap-2.5"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#065F46] text-white">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-base font-extrabold tracking-tight text-[#065F46]">
                    TakmirAmanah
                  </p>
                  <p className="text-xs font-medium text-slate-500">
                    LTMNU Kota Tangerang
                  </p>
                </div>
              </Link>
              <p className="max-w-sm text-sm leading-relaxed text-slate-600">
                Sistem pembukuan double-entry ISAK 35 dan transparansi kas
                otonom bagi pengurus masjid dan musholla, terhubung langsung
                dengan portal publik dan layar TV 16:9.
              </p>
            </div>

            {/* Navigasi Portal */}
            <div className="space-y-3 md:col-span-4">
              <p className="text-xs font-bold tracking-wide text-slate-900 uppercase">
                Portal Publik
              </p>
              <ul className="space-y-2.5 text-sm text-slate-600">
                {PORTAL_NAV_ITEMS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="transition-colors hover:text-[#065F46]"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Akses Pengurus */}
            <div className="space-y-3 md:col-span-3">
              <p className="text-xs font-bold tracking-wide text-slate-900 uppercase">
                Akses Pengurus
              </p>
              <ul className="space-y-2.5 text-sm text-slate-600">
                <li>
                  <Link
                    href={PUBLIC_ROUTES.LOGIN}
                    className="transition-colors hover:text-[#065F46]"
                  >
                    Masuk Dashboard DKM
                  </Link>
                </li>
                <li>
                  <a
                    href={EXTERNAL_URLS.TAKMIR_DIGITAL_REGISTER}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[#065F46]"
                  >
                    Aktivasi Masjid Baru
                  </a>
                </li>
                <li>
                  <a
                    href={EXTERNAL_URLS.TAKMIR_DIGITAL_FORGOT_PASSWORD}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-[#065F46]"
                  >
                    Atur Ulang Kata Sandi
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p>
              © <CurrentYear /> TakmirAmanah · Ekosistem TakmirDigital · LTMNU
              Kota Tangerang. Seluruh hak cipta dilindungi.
            </p>
            <p>Otonomi kas penuh per masjid berbasis standar ISAK 35.</p>
          </div>
        </div>
      </footer>

      {/* Floating Back-to-Top Button */}
      <ScrollToTopButton />
    </div>
  );
}
