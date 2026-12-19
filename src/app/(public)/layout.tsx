"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import { ROUTES } from "@/shared/constants/routes";
import { CurrentYear } from "@/shared-ui/components/CurrentYear";

const AUTH_FULLSCREEN_PREFIXES = [
  ROUTES.PORTAL,
  ROUTES.PUBLIC_PREFIX,
  ROUTES.LOGIN,
  ROUTES.REGISTER,
  ROUTES.VERIFY_EMAIL,
  ROUTES.FORGOT_PASSWORD,
  ROUTES.RESET_PASSWORD,
  ROUTES.CHANGE_PASSWORD,
] as const;

function PublicAuthLayoutContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAuthFullscreen =
    AUTH_FULLSCREEN_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    ) || pathname.endsWith("/tv");

  if (isAuthFullscreen) {
    return <main className="min-h-[100dvh] w-full">{children}</main>;
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-gradient-to-br from-slate-50 via-emerald-50/40 to-slate-100">
      <header className="border-b border-[var(--color-border)] bg-white/80 backdrop-blur-sm">
        <div className="flex w-full items-center justify-between px-4 py-3 sm:px-6">
          <Link
            href={ROUTES.HOME}
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[var(--color-primary-800)]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-primary-600)] text-sm font-extrabold text-white">
              TA
            </span>
            <span>TakmirAmanah</span>
          </Link>
          <span className="text-xs font-medium text-[var(--color-text-muted)]">
            Transparansi Keuangan Masjid ISAK 35
          </span>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        {children}
      </main>

      <footer className="border-t border-[var(--color-border)] bg-white/60 py-4 text-center text-xs text-[var(--color-text-muted)]">
        © <CurrentYear /> TakmirAmanah • Amanah, Otonom, &amp; Transparan
        Berbasis ISAK 35
      </footer>
    </div>
  );
}

export default function PublicAuthLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={<main className="min-h-[100dvh] w-full">{children}</main>}
    >
      <PublicAuthLayoutContent>{children}</PublicAuthLayoutContent>
    </Suspense>
  );
}
