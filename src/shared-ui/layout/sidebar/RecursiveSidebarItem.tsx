"use client";

import {
  Activity,
  BarChart3,
  BookOpen,
  CheckSquare,
  ChevronDown,
  CreditCard,
  ExternalLink,
  FileBarChart2,
  HeartHandshake,
  Landmark,
  LayoutDashboard,
  ListTree,
  ShieldCheck,
  Tv,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType, Dispatch, SetStateAction } from "react";
import { useMemo } from "react";
import { UserRole } from "@/libs/enums";
import type { DomainUserRole } from "@/modules/users/domain/types/UserTypes";
import { canAccess } from "@/security/fieldGuard";
import type {
  SidebarBadgeTone,
  SidebarItem,
} from "@/security/sidebar/getSidebarMenu";
import { MasjidIcon } from "@/shared-ui/components/Icons";

export type SidebarIconComponent = ComponentType<{ className?: string }>;

const SIDEBAR_ICON_MAP: Readonly<Record<string, SidebarIconComponent>> = {
  dashboard: LayoutDashboard,
  journals: BookOpen,
  reconciliation: Landmark,
  funds: Wallet,
  accounts: ListTree,
  reports: FileBarChart2,
  campaigns: HeartHandshake,
  "tv-mode": Tv,
  mosque: MasjidIcon,
  verifications: CheckSquare,
  adoption: BarChart3,
  billing: CreditCard,
  monitoring: Activity,
  "audit-logs": ShieldCheck,
  users: Users,
};

export function resolveSidebarIcon(key: string): SidebarIconComponent {
  return SIDEBAR_ICON_MAP[key] ?? LayoutDashboard;
}

interface RecursiveSidebarItemProps {
  readonly item: SidebarItem;
  readonly role?: DomainUserRole;
  readonly depth?: number;
  readonly collapsed?: boolean;
  readonly onNavigate?: () => void;
  readonly openKey: string | null;
  readonly setOpenKey: Dispatch<SetStateAction<string | null>>;
}

function getBadgeToneClasses(tone: SidebarBadgeTone = "primary"): string {
  switch (tone) {
    case "primary":
      return "rounded-full border border-white/25 bg-white/15 px-2.5 py-0.5 text-[11px] font-bold text-white";
    case "emerald":
      return "rounded-full border border-emerald-300/35 bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-100";
    case "warning":
      return "rounded-full border border-amber-300/35 bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-100";
    case "neutral":
      return "px-1.5 text-xs font-semibold text-emerald-200/80 group-hover:text-white";
  }
}

export function RecursiveSidebarItem({
  item,
  role = UserRole.PENGURUS_MASJID,
  depth = 0,
  collapsed = false,
  onNavigate,
  openKey,
  setOpenKey,
}: RecursiveSidebarItemProps) {
  const pathname = usePathname();
  const hasChildren = Boolean(item.children?.length);

  const allowed = useMemo(() => {
    if (!item.permission) {
      return true;
    }
    return canAccess(role, item.permission);
  }, [item.permission, role]);

  const isActive = useMemo(() => {
    if (item.href) {
      if (item.href === "/dashboard") {
        return pathname === "/dashboard";
      }
      if (pathname === item.href || pathname.startsWith(`${item.href}/`)) {
        return true;
      }
    }

    return (
      item.children?.some((child) =>
        child.href ? pathname.startsWith(child.href) : false,
      ) ?? false
    );
  }, [item.children, item.href, pathname]);

  const itemKey = item.href ?? item.key;
  const open = openKey === itemKey;

  if (!allowed) {
    return null;
  }

  const Icon = resolveSidebarIcon(item.key);
  const paddingLeft = collapsed ? 0 : 12 + depth * 16;

  const expandedItemClass = `group flex min-h-11 w-full items-center justify-between rounded-xl pr-3 transition-all duration-150 ${
    isActive
      ? "bg-white font-semibold text-[#065F46] shadow-sm"
      : "border border-transparent font-medium text-emerald-50/90 hover:border-white/15 hover:bg-white/10 hover:text-white"
  }`;

  const collapsedItemClass = `group relative mx-auto flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-150 ${
    isActive
      ? "bg-white text-[#065F46] shadow-sm"
      : "border border-transparent text-emerald-100/85 hover:border-white/15 hover:bg-white/10 hover:text-white"
  }`;

  if (collapsed) {
    return (
      <div className="flex justify-center py-0.5">
        <Link
          href={item.href ?? "#"}
          target={item.external ? "_blank" : undefined}
          rel={item.external ? "noopener noreferrer" : undefined}
          onClick={onNavigate}
          title={item.label}
          aria-label={item.label}
          className={collapsedItemClass}
        >
          <Icon className="h-5 w-5" />
        </Link>
      </div>
    );
  }

  if (hasChildren) {
    return (
      <div className="space-y-1">
        <button
          type="button"
          onClick={() =>
            setOpenKey((prev) => (prev === itemKey ? null : itemKey))
          }
          style={{ paddingLeft }}
          className={expandedItemClass}
        >
          <span className="flex items-center gap-3">
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate text-sm">{item.label}</span>
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </button>

        {open && (
          <div className="space-y-1">
            {item.children?.map((child) => (
              <RecursiveSidebarItem
                key={child.key}
                item={child}
                role={role}
                depth={depth + 1}
                collapsed={collapsed}
                onNavigate={onNavigate}
                openKey={openKey}
                setOpenKey={setOpenKey}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <Link
      href={item.href ?? "#"}
      target={item.external ? "_blank" : undefined}
      rel={item.external ? "noopener noreferrer" : undefined}
      onClick={onNavigate}
      style={{ paddingLeft }}
      className={expandedItemClass}
    >
      <span className="flex min-w-0 items-center gap-3">
        <Icon className="h-4 w-4 shrink-0" />
        <span className="truncate text-sm">{item.label}</span>
      </span>

      <span className="flex items-center gap-1.5">
        {item.badge && (
          <span className={getBadgeToneClasses(item.badgeTone)}>
            {item.badge}
          </span>
        )}
        {item.external && <ExternalLink className="h-3.5 w-3.5 opacity-75" />}
      </span>
    </Link>
  );
}
