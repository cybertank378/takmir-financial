"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useMemo } from "react";
import { APP_ROUTES } from "@/libs/Constants";
import { UserRole } from "@/libs/enums";
import type { DomainUserRole } from "@/modules/users/domain/types/UserTypes";
import {
  getSidebarMenu,
  type SidebarItem,
} from "@/security/sidebar/getSidebarMenu";
import {
  type BottomNavDisplayMode,
  MobileBottomNav,
  type MobileBottomNavItem,
} from "@/shared-ui/components/MobileBottomNav";

interface AppMobileBottomNavProps {
  readonly role?: DomainUserRole;
  readonly hasMosque?: boolean;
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
  [APP_ROUTES.DASHBOARD]: "Beranda",
  [APP_ROUTES.DASHBOARD_PROFILE]: "Profil",
  [APP_ROUTES.DASHBOARD_TAKMIRS]: "Takmir",
  [APP_ROUTES.DASHBOARD_FACILITIES]: "Fasilitas",
  [APP_ROUTES.DASHBOARD_ACTIVITIES]: "Kegiatan",
  [APP_ROUTES.DASHBOARD_HELP]: "Bantuan",
  [APP_ROUTES.DASHBOARD_MOSQUES]: "Masjid",
  [APP_ROUTES.DASHBOARD_VERIFICATIONS]: "Verifikasi",
  [APP_ROUTES.DASHBOARD_APPROVALS]: "Setujui",
  [APP_ROUTES.DASHBOARD_PUBLICATIONS]: "Publikasi",
  [APP_ROUTES.DASHBOARD_PUBLICATION_REQUEST]: "Publikasi",
  [APP_ROUTES.DASHBOARD_PAPANISASI]: "Papanisasi",
  [APP_ROUTES.DASHBOARD_REPORTS]: "Laporan",
  [APP_ROUTES.DASHBOARD_USERS]: "Pengguna",
};

function isItemActive(item: SidebarItem, pathname: string): boolean {
  if (!item.path) return false;
  if (item.path === APP_ROUTES.DASHBOARD) {
    return pathname === APP_ROUTES.DASHBOARD;
  }
  if (pathname === item.path) return true;
  if (item.activeMatchPrefixes?.some((prefix) => pathname.startsWith(prefix))) {
    return true;
  }
  return pathname.startsWith(`${item.path}/`);
}

function getShortLabel(item: SidebarItem): string {
  const mapped = item.path ? SHORT_LABEL_MAP[item.path] : undefined;
  if (mapped) {
    return mapped;
  }
  return item.label.split(" ")[0] ?? item.label;
}

function DashboardRouteMobileBottomNav({
  role = UserRole.PENGURUS_MASJID,
  hasMosque = false,
  items,
  onSelect,
  displayMode = "icon-text",
  maxSlots,
  ariaLabel = "Navigasi Utama Mobile",
  moreLabel = "More",
  moreAriaLabel = "Menu lainnya",
  className,
}: AppMobileBottomNavProps) {
  const pathname = usePathname();
  const router = useRouter();

  const navItems = useMemo<readonly MobileBottomNavItem[]>(() => {
    if (items) return items;
    const groups = getSidebarMenu(role, hasMosque);
    return groups
      .flatMap((group) => group.items)
      .filter((item): item is SidebarItem & { readonly path: string } =>
        Boolean(item.path),
      )
      .map((item) => ({
        id: item.path,
        label: item.label,
        shortLabel: getShortLabel(item),
        icon: item.icon,
        active: isItemActive(item, pathname),
      }));
  }, [items, role, hasMosque, pathname]);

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
      className={className}
    />
  );
}

export function AppMobileBottomNav(props: AppMobileBottomNavProps) {
  if (props.items && props.onSelect) {
    return (
      <MobileBottomNav
        items={props.items}
        onSelect={props.onSelect}
        displayMode={props.displayMode ?? "icon-text"}
        maxSlots={props.maxSlots}
        ariaLabel={props.ariaLabel ?? "Navigasi Utama Mobile"}
        moreLabel={props.moreLabel ?? "More"}
        moreAriaLabel={props.moreAriaLabel ?? "Menu lainnya"}
        className={props.className}
      />
    );
  }

  return <DashboardRouteMobileBottomNav {...props} />;
}
