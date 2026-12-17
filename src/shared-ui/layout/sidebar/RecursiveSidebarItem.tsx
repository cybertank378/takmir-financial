"use client";

import { ChevronDown, ExternalLink } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Dispatch, SetStateAction } from "react";
import { useMemo } from "react";
import { UserRole } from "@/libs/enums";
import { canAccess } from "@/security/fieldGuard";
import type {
  SidebarBadgeTone,
  SidebarItem,
} from "@/security/sidebar/getSidebarMenu";

interface RecursiveSidebarItemProps {
  readonly item: SidebarItem;
  readonly role?: UserRole;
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

function getCollapsedDotColor(tone: SidebarBadgeTone = "primary"): string {
  switch (tone) {
    case "emerald":
      return "bg-emerald-300";
    case "warning":
      return "bg-amber-300";
    default:
      return "bg-white";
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
    if (item.path && pathname === item.path) {
      return true;
    }

    if (
      item.activeMatchPrefixes?.some((prefix) => pathname.startsWith(prefix))
    ) {
      return true;
    }

    return (
      item.children?.some((child) =>
        child.path ? pathname.startsWith(child.path) : false,
      ) ?? false
    );
  }, [item.activeMatchPrefixes, item.children, item.path, pathname]);

  const itemKey = item.path ?? item.label;
  const open = openKey === itemKey;

  if (!allowed) {
    return null;
  }

  const Icon = item.icon;
  const paddingLeft = collapsed ? 0 : 12 + depth * 16;

  const expandedItemClass = `group flex h-11 w-full items-center justify-between rounded-xl pr-3 transition-all duration-150 ${
    isActive
      ? "bg-white font-semibold text-[#16734f] shadow-sm"
      : "border border-transparent font-medium text-emerald-50/90 hover:border-white/15 hover:bg-white/10 hover:text-white"
  }`;

  const collapsedItemClass = `group relative mx-auto flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-150 ${
    isActive
      ? "bg-white text-[#16734f] shadow-sm"
      : "border border-transparent text-emerald-100/85 hover:border-white/15 hover:bg-white/10 hover:text-white"
  }`;

  const handleToggle = () => {
    setOpenKey((prev) => (prev === itemKey ? null : itemKey));
  };

  if (collapsed) {
    return (
      <div className="flex justify-center py-0.5">
        <Link
          href={item.path ?? "#"}
          onClick={onNavigate}
          title={item.label}
          aria-label={item.label}
          className={collapsedItemClass}
        >
          {Icon ? (
            <Icon
              size={19}
              className={`shrink-0 transition-colors ${
                isActive
                  ? "text-[#16734f]"
                  : "text-emerald-100/85 group-hover:text-white"
              }`}
            />
          ) : null}

          {!isActive && item.badge ? (
            <span
              className={`absolute top-1.5 right-1.5 h-2 w-2 rounded-full ring-2 ring-[#16734f] ${getCollapsedDotColor(
                item.badge.tone,
              )}`}
            />
          ) : null}
        </Link>
      </div>
    );
  }

  const rightBadgeElement = isActive ? (
    <span className="rounded-lg bg-[#16734f]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#16734f]">
      Aktif
    </span>
  ) : item.badge ? (
    <span className={getBadgeToneClasses(item.badge.tone)}>
      {item.badge.label}
    </span>
  ) : item.external ? (
    <ExternalLink
      size={14}
      className="shrink-0 text-emerald-200/75 transition-colors group-hover:text-white"
    />
  ) : null;

  return (
    <div className="space-y-1">
      {hasChildren ? (
        <button
          type="button"
          onClick={handleToggle}
          style={{ paddingLeft }}
          className={expandedItemClass}
        >
          <div className="flex min-w-0 items-center gap-3">
            {Icon ? (
              <Icon
                size={18}
                className={`shrink-0 transition-colors ${
                  isActive
                    ? "text-[#16734f]"
                    : "text-emerald-200/80 group-hover:text-white"
                }`}
              />
            ) : null}
            <span className="truncate text-[13px]">{item.label}</span>
          </div>

          <ChevronDown
            size={15}
            className={`shrink-0 transition-transform duration-200 ${
              isActive
                ? "text-[#16734f]"
                : "text-emerald-200/80 group-hover:text-white"
            } ${open ? "rotate-180" : ""}`}
          />
        </button>
      ) : (
        <Link
          href={item.path ?? "#"}
          onClick={onNavigate}
          style={{ paddingLeft }}
          className={expandedItemClass}
        >
          <div className="flex min-w-0 items-center gap-3">
            {Icon ? (
              <Icon
                size={18}
                className={`shrink-0 transition-colors ${
                  isActive
                    ? "text-[#16734f]"
                    : "text-emerald-200/80 group-hover:text-white"
                }`}
              />
            ) : null}
            <span className="truncate text-[13px]">{item.label}</span>
          </div>

          {rightBadgeElement}
        </Link>
      )}

      {hasChildren && open ? (
        <div className="space-y-1 pt-1">
          {item.children?.map((child) => (
            <RecursiveSidebarItem
              key={child.path ?? child.label}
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
      ) : null}
    </div>
  );
}
