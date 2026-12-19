"use client";

import clsx from "clsx";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useMemo } from "react";
import { UserRole } from "@/libs/enums";
import type { DomainUserRole } from "@/modules/users/domain/types/UserTypes";
import {
  getSidebarMenu,
  type SidebarItem,
} from "@/security/sidebar/getSidebarMenu";
import { ROUTES } from "@/shared/constants/routes";
import {
  type BottomNavDisplayMode,
  MobileBottomNav,
  type MobileBottomNavItem,
} from "@/shared-ui/components/MobileBottomNav";
import { resolveSidebarIcon } from "@/shared-ui/layout/sidebar/RecursiveSidebarItem";

interface AppMobileBottomNavProps {
  readonly role?: DomainUserRole;
  readonly hasMosque?: boolean;
  readonly canUseFinance?: boolean;
  readonly items?: readonly MobileBottomNavItem[];
  readonly onSelect?: (item: MobileBottomNavItem) => void;
  readonly displayMode?: BottomNavDisplayMode;
  readonly maxSlots?: number;
  readonly ariaLabel?: string;
  readonly moreLabel?: string;
  readonly moreAriaLabel?: string;
  readonly className?: string;
  readonly onOpenMoreMenu?: () => void;
}

const SHORT_LABEL_MAP: Readonly<Record<string, string>> = {
  [ROUTES.DASHBOARD]: "Beranda",
  [ROUTES.JOURNALS]: "Jurnal",
  [ROUTES.RECONCILIATION]: "Rekonsiliasi",
  [ROUTES.FUNDS]: "Dana",
  [ROUTES.ACCOUNTS]: "Akun",
  [ROUTES.REPORTS]: "Laporan",
  [ROUTES.DONATIONS]: "Donasi",
  [ROUTES.MOSQUES]: "Masjid",
  [ROUTES.VERIFICATIONS]: "Verifikasi",
  [ROUTES.ADOPTION]: "Adopsi",
  [ROUTES.BILLING]: "Billing",
  [ROUTES.MONITORING]: "Monitor",
  [ROUTES.AUDIT_LOGS]: "Audit",
  [ROUTES.USERS]: "Pengurus",
};

function isItemActive(item: SidebarItem, pathname: string): boolean {
  if (!item.href) return false;
  if (item.href === ROUTES.DASHBOARD) {
    return pathname === ROUTES.DASHBOARD;
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function getShortLabel(item: SidebarItem): string {
  const mapped = item.href ? SHORT_LABEL_MAP[item.href] : undefined;
  if (mapped) {
    return mapped;
  }
  return item.label.split(" ")[0] ?? item.label;
}

export function AppMobileBottomNav({
  role = UserRole.PENGURUS_MASJID,
  hasMosque = false,
  canUseFinance = true,
  items,
  onSelect,
  displayMode = "icon-text",
  maxSlots = 4,
  ariaLabel = "Navigasi Utama Mobile",
  moreLabel = "Lainnya",
  moreAriaLabel = "Menu lainnya",
  className,
}: AppMobileBottomNavProps) {
  const pathname = usePathname();
  const router = useRouter();

  const navItems = useMemo<readonly MobileBottomNavItem[]>(() => {
    if (items) return items;
    const groups = getSidebarMenu(role, hasMosque, canUseFinance);
    return groups
      .flatMap((group) => group.items)
      .filter((item): item is SidebarItem & { readonly href: string } =>
        Boolean(item.href && !item.external),
      )
      .map((item) => ({
        id: item.href,
        label: item.label,
        shortLabel: getShortLabel(item),
        icon: resolveSidebarIcon(item.key),
        active: isItemActive(item, pathname),
      }));
  }, [items, role, hasMosque, canUseFinance, pathname]);

  const handleSelectItem = useCallback(
    (item: MobileBottomNavItem) => {
      if (onSelect) {
        onSelect(item);
        return;
      }
      router.push(item.id);
    },
    [onSelect, router],
  );

  return (
    <MobileBottomNav
      items={navItems}
      onSelect={handleSelectItem}
      displayMode={displayMode}
      maxSlots={maxSlots}
      ariaLabel={ariaLabel}
      moreLabel={moreLabel}
      moreAriaLabel={moreAriaLabel}
      className={clsx("pb-[env(safe-area-inset-bottom)] md:hidden", className)}
    />
  );
}
