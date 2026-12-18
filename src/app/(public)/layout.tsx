import Link from "next/link";
import type { ReactNode } from "react";
import { ROUTES } from "@/shared/constants/routes";
import { CurrentYear } from "@/shared-ui/components/CurrentYear";

export default function PublicAuthLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-slate-50 via-emerald-50/40 to-slate-100">
      <header className="border-b border-[var(--color-border)] bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link
            href={ROUTES.HOME}
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[var(--color-primary-800)]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-primary-600)] text-sm font-extrabold text-white">
              MF
            </span>
            <span>MasjidFin</span>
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
        © <CurrentYear /> MasjidFin — Amanah &amp; Akuntabel
      </footer>
    </div>
  );
}
