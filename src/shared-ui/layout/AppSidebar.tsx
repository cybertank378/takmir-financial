"use client";

import { ChevronsLeft, ChevronsRight, LogOut, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { UserRole } from "@/libs/enums";
import { useAuthApi } from "@/modules/auth/presentation/hooks/useAuthApi";
import type { DomainUserRole } from "@/modules/users/domain/types/UserTypes";
import { roleConfig } from "@/security/rbacConfig";
import { getSidebarMenu } from "@/security/sidebar/getSidebarMenu";
import { ROUTES } from "@/shared/constants/routes";
import Avatar from "@/shared-ui/components/Avatar";
import { Button } from "@/shared-ui/components/Button";
import { RecursiveSidebarItem } from "@/shared-ui/layout/sidebar/RecursiveSidebarItem";

export interface SidebarUserSummary {
  readonly id?: string;
  readonly name?: string | null;
  readonly email?: string | null;
  readonly role?: DomainUserRole;
  readonly avatar?: string | null;
}

interface AppSidebarProps {
  readonly role?: DomainUserRole;
  readonly hasMosque?: boolean;
  readonly canUseFinance?: boolean;
  readonly tenantSlug?: string | null;
  readonly user?: SidebarUserSummary | null;
  readonly avatarSrc?: string | null;
  readonly mobileOpen: boolean;
  readonly onClose: () => void;
}

export default function AppSidebar({
  role = UserRole.PENGURUS_MASJID,
  hasMosque = false,
  canUseFinance = true,
  tenantSlug,
  user,
  avatarSrc,
  mobileOpen,
  onClose,
}: AppSidebarProps) {
  const router = useRouter();
  const { logout } = useAuthApi();

  const [collapsed, setCollapsed] = useState(false);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const groups = useMemo(
    () => getSidebarMenu(role, hasMosque, canUseFinance, tenantSlug),
    [role, hasMosque, canUseFinance, tenantSlug],
  );

  const displayName = user?.name?.trim() || user?.email?.trim() || "Pengurus";
  const roleLabel =
    roleConfig[role]?.label ??
    roleConfig[String(role).toUpperCase()]?.label ??
    String(role);
  const resolvedAvatar = avatarSrc ?? user?.avatar ?? undefined;

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
      onClose();
      router.push(ROUTES.LOGIN);
      router.refresh();
    }
  };

  const sidebarContent = (isMobileDrawer: boolean) => {
    const isCollapsed = isMobileDrawer ? false : collapsed;

    return (
      <div className="flex h-full flex-col bg-gradient-to-b from-[#065F46] to-[#064E3B] text-white">
        {/* BRAND */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-4">
          {!isCollapsed && (
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15 text-xs font-extrabold tracking-tight text-white ring-1 ring-white/25">
                TA
              </span>
              <div className="min-w-0">
                <p className="truncate text-base font-bold tracking-tight text-white">
                  TakmirAmanah
                </p>
                <p className="truncate text-[11px] text-emerald-200/90">
                  Keuangan Masjid ISAK 35
                </p>
              </div>
            </div>
          )}

          {isMobileDrawer ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label="Tutup navigasi"
              onClick={onClose}
              className="text-white hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={isCollapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
              onClick={() => setCollapsed((prev) => !prev)}
              className="text-emerald-100 hover:bg-white/10 hover:text-white"
            >
              {isCollapsed ? (
                <ChevronsRight className="h-4 w-4" />
              ) : (
                <ChevronsLeft className="h-4 w-4" />
              )}
            </Button>
          )}
        </div>

        {/* NAVIGATION */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {groups.map((group) => (
            <div key={group.key} className="space-y-1.5">
              {!isCollapsed && (
                <p className="px-3 text-[11px] font-semibold tracking-wider text-emerald-200/75 uppercase">
                  {group.label}
                </p>
              )}
              <div className="space-y-1">
                {group.items.map((item) => (
                  <RecursiveSidebarItem
                    key={item.key}
                    item={item}
                    role={role}
                    collapsed={isCollapsed}
                    onNavigate={isMobileDrawer ? onClose : undefined}
                    openKey={openKey}
                    setOpenKey={setOpenKey}
                  />
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* USER FOOTER */}
        <div className="shrink-0 border-t border-white/10 p-3">
          {!isCollapsed && (
            <div className="mb-3 flex items-center gap-3 rounded-xl bg-white/10 p-2.5">
              <Avatar name={displayName} image={resolvedAvatar} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">
                  {displayName}
                </p>
                <p className="truncate text-xs text-emerald-200">{roleLabel}</p>
              </div>
            </div>
          )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            loading={isLoggingOut}
            onClick={handleLogout}
            leftIcon={<LogOut className="h-4 w-4" />}
            className="w-full justify-center border border-white/15 bg-white/5 text-white hover:bg-white/15"
          >
            {!isCollapsed && "Keluar"}
          </Button>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop / Tablet Sidebar */}
      <aside
        className={`hidden shrink-0 transition-all duration-200 md:block ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] shadow-xl">
            {sidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
