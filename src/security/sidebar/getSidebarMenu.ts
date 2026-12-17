import { UserRole } from "@/libs/enums";
import { canAccess } from "@/security/fieldGuard";
import { type Permission, Permissions } from "@/security/Permissions";

export type SidebarBadgeTone = "primary" | "emerald" | "warning" | "neutral";

export interface SidebarItem {
  readonly key: string;
  readonly label: string;
  readonly href?: string;
  readonly permission?: Permission | readonly Permission[];
  readonly badge?: string;
  readonly badgeTone?: SidebarBadgeTone;
  readonly external?: boolean;
  readonly children?: readonly SidebarItem[];
}

export interface SidebarGroup {
  readonly key: string;
  readonly label: string;
  readonly items: readonly SidebarItem[];
}

const BASE_SIDEBAR_GROUPS: readonly SidebarGroup[] = [
  {
    key: "overview",
    label: "Ringkasan",
    items: [
      {
        key: "dashboard",
        label: "Dashboard",
        href: "/dashboard",
        permission: Permissions.DASHBOARD_VIEW,
      },
    ],
  },
  {
    key: "finance",
    label: "Keuangan ISAK 35",
    items: [
      {
        key: "journals",
        label: "Transaksi & Jurnal",
        href: "/dashboard/journals",
        permission: Permissions.JOURNALS_READ,
      },
      {
        key: "funds",
        label: "Dana Masjid",
        href: "/dashboard/funds",
        permission: Permissions.FUNDS_READ,
      },
      {
        key: "accounts",
        label: "Akun (COA)",
        href: "/dashboard/accounts",
        permission: Permissions.ACCOUNTS_READ,
      },
      {
        key: "reports",
        label: "Laporan ISAK 35",
        href: "/dashboard/reports",
        permission: Permissions.REPORTS_READ,
      },
    ],
  },
  {
    key: "donations",
    label: "Donasi & Publik",
    items: [
      {
        key: "campaigns",
        label: "Kampanye & QRIS",
        href: "/dashboard/donations",
        permission: Permissions.DONATIONS_READ,
      },
      {
        key: "tv-mode",
        label: "Mode Layar TV",
        href: "/public/tv",
        badge: "16:9",
        badgeTone: "emerald",
        external: true,
      },
    ],
  },
  {
    key: "administration",
    label: "Pengaturan DKM",
    items: [
      {
        key: "mosque",
        label: "Profil Masjid",
        href: "/dashboard/mosques",
        permission: Permissions.MOSQUES_READ,
      },
      {
        key: "users",
        label: "Pengurus DKM",
        href: "/dashboard/users",
        permission: Permissions.USERS_READ,
      },
    ],
  },
];

export function filterSidebarItems(
  items: readonly SidebarItem[],
  role: string,
): SidebarItem[] {
  const filtered: SidebarItem[] = [];

  for (const item of items) {
    if (!canAccess(role, item.permission)) {
      continue;
    }

    if (item.children?.length) {
      const visibleChildren = filterSidebarItems(item.children, role);
      if (visibleChildren.length === 0) {
        continue;
      }
      filtered.push({ ...item, children: visibleChildren });
    } else {
      filtered.push(item);
    }
  }

  return filtered;
}

export function getSidebarMenu(
  role: string = UserRole.PENGURUS_MASJID,
  hasMosque = true,
): SidebarGroup[] {
  const groups = hasMosque
    ? BASE_SIDEBAR_GROUPS
    : BASE_SIDEBAR_GROUPS.filter(
        (group) => group.key === "overview" || group.key === "administration",
      );

  return groups
    .map((group) => ({
      ...group,
      items: filterSidebarItems(group.items, role),
    }))
    .filter((group) => group.items.length > 0);
}
