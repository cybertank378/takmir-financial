"use client";

import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { UserRole } from "@/libs/enums";
import type { DomainUserRole } from "@/modules/users/domain/types/UserTypes";
import { ROUTES } from "@/shared/constants/routes";
import { registerServiceWorker } from "@/shared/lib/pwa/registerServiceWorker";
import { DemoModeBanner } from "@/shared-ui/components/DemoModeBanner";
import { OfflineIndicator } from "@/shared-ui/components/OfflineIndicator";
import { PwaInstallBanner } from "@/shared-ui/components/PwaInstallBanner";
import { TrialBanner } from "@/shared-ui/components/TrialBanner";
import { AppMobileBottomNav } from "@/shared-ui/layout/AppMobileBottomNav";
import AppSidebar, {
  type SidebarUserSummary,
} from "@/shared-ui/layout/AppSidebar";
import AppTopbar from "@/shared-ui/layout/AppTopbar";

const SESSION_CHECK_INTERVAL_MS = 30_000;

interface AppLayoutProps {
  readonly children: ReactNode;
  readonly role?: DomainUserRole;
  readonly hasMosque?: boolean;
  readonly canUseFinance?: boolean;
  readonly planCode?: string | null;
  readonly subscriptionStatus?: string | null;
  readonly trialDaysRemaining?: number | null;
  readonly tenantName?: string | null;
  readonly tenantSlug?: string | null;
  readonly isDemo?: boolean;
  readonly user?: SidebarUserSummary | null;
}

export default function AppLayout({
  children,
  role = UserRole.PENGURUS_MASJID,
  hasMosque = false,
  canUseFinance = true,
  planCode,
  subscriptionStatus,
  trialDaysRemaining,
  tenantName,
  tenantSlug,
  isDemo = false,
  user,
}: AppLayoutProps) {
  const pathname = usePathname();
  const mainRef = useRef<HTMLElement>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    void registerServiceWorker();
  }, []);

  useEffect(() => {
    void pathname;
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
  }, [pathname]);

  useEffect(() => {
    let active = true;
    let checking = false;

    const verifyActiveSession = async () => {
      if (!active || checking || document.visibilityState === "hidden") return;
      checking = true;
      try {
        const res = await fetch("/api/auth/me", {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
        });
        if (active && res.status === 401) {
          window.location.replace(`${ROUTES.LOGIN}?reason=session_expired`);
        }
      } catch {
        // Ignore transient network errors; next check or request will retry.
      } finally {
        checking = false;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void verifyActiveSession();
      }
    };

    const handleFocus = () => {
      void verifyActiveSession();
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    const intervalId = window.setInterval(() => {
      void verifyActiveSession();
    }, SESSION_CHECK_INTERVAL_MS);

    return () => {
      active = false;
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.clearInterval(intervalId);
    };
  }, []);

  const handleOpenMobileSidebar = () => {
    setMobileOpen(true);
  };

  const handleCloseMobileSidebar = () => {
    setMobileOpen(false);
  };

  return (
    <div className="flex h-[100dvh] min-h-[100dvh] overflow-hidden bg-[#f4f7f5] print:h-auto print:overflow-visible print:bg-white">
      {/* SIDEBAR */}
      <AppSidebar
        role={role}
        hasMosque={hasMosque}
        canUseFinance={canUseFinance}
        tenantSlug={tenantSlug}
        user={user}
        mobileOpen={mobileOpen}
        onClose={handleCloseMobileSidebar}
      />

      {/* RIGHT LAYOUT */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {/* TOPBAR */}
        <div className="pt-[env(safe-area-inset-top)]">
          <AppTopbar
            role={role}
            username={user?.name ?? undefined}
            email={user?.email ?? undefined}
            tenantName={tenantName}
            tenantSlug={tenantSlug}
            avatarSrc={user?.avatar ?? null}
            onMenuClick={handleOpenMobileSidebar}
          />
        </div>

        <DemoModeBanner
          isDemo={isDemo}
          accountName={user?.name ?? user?.email ?? null}
          role={role}
        />
        <OfflineIndicator />
        <TrialBanner
          role={role}
          planCode={planCode}
          subscriptionStatus={subscriptionStatus}
          trialDaysRemaining={trialDaysRemaining}
        />
        <PwaInstallBanner />

        {/* SCROLLABLE CONTENT */}
        <main
          ref={mainRef}
          className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto scroll-smooth overscroll-y-contain"
        >
          <div className="w-full px-3 pt-4 pb-24 sm:px-4 md:px-6 md:py-6 md:pb-8">
            {children}
          </div>
        </main>
      </div>

      {/* MOBILE PWA FLOATING BOTTOM NAVBAR */}
      <AppMobileBottomNav
        role={role}
        hasMosque={hasMosque}
        canUseFinance={canUseFinance}
        onOpenMoreMenu={handleOpenMobileSidebar}
      />
    </div>
  );
}
