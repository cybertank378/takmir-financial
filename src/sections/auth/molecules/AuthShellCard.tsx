"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { PublicTenantIdentityDTO } from "@/modules/auth/domain/dto/AuthResponseDTO";
import { AuthHeroCard } from "@/sections/auth/atoms/AuthHeroCard";
import { TenantContextBadge } from "@/sections/auth/atoms/TenantContextBadge";
import { EXTERNAL_URLS, ROUTES } from "@/shared/constants/routes";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { CurrentYear } from "@/shared-ui/components/CurrentYear";

export interface AuthShellCardProps {
  readonly activeTab?: "login" | "register" | "none";
  readonly showTenantBadge?: boolean;
  readonly initialTenantIdentity?: PublicTenantIdentityDTO | null;
  readonly children: ReactNode;
}

export function AuthShellCard({
  activeTab = "login",
  showTenantBadge = true,
  initialTenantIdentity,
  children,
}: AuthShellCardProps) {
  return (
    <div className="grid min-h-[100dvh] w-full grid-cols-1 bg-[#F8FAFC] lg:grid-cols-12">
      {/* Left Hero Panel (5 cols on desktop, compact banner on mobile/tablet) */}
      <section className="lg:col-span-5">
        <AuthHeroCard />
      </section>

      {/* Right Auth Form Panel (7 cols on desktop) */}
      <section className="flex flex-col justify-between px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-8 lg:col-span-7 lg:px-12">
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center space-y-5 py-4">
          {showTenantBadge ? (
            <TenantContextBadge initialIdentity={initialTenantIdentity} />
          ) : null}

          {activeTab !== "none" ? (
            <div
              role="tablist"
              aria-label="Navigasi autentikasi"
              className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-100/80 p-1"
            >
              <Link href={ROUTES.LOGIN} className="w-full">
                <Button
                  type="button"
                  variant={activeTab === "login" ? "primary" : "ghost"}
                  size="sm"
                  className="min-h-11 w-full"
                >
                  Masuk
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
                  variant={activeTab === "register" ? "primary" : "ghost"}
                  size="sm"
                  className="min-h-11 w-full"
                >
                  Aktivasi Masjid
                </Button>
              </a>
            </div>
          ) : null}

          <Card elevated className="w-full">
            {children}
          </Card>
        </div>

        <footer className="pt-4 text-center text-xs text-[var(--color-text-muted)]">
          © <CurrentYear /> TakmirAmanah · Ekosistem TakmirDigital · LTMNU Kota
          Tangerang — Amanah, Otonom, &amp; Transparan Berbasis ISAK 35
          Akuntabel
        </footer>
      </section>
    </div>
  );
}
