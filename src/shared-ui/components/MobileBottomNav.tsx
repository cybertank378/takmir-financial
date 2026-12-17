"use client";

import { Check, LayoutGrid, MoreHorizontal } from "lucide-react";
import { type ElementType, useEffect, useRef, useState } from "react";
import { Button } from "@/shared-ui/components/Button";

export type BottomNavDisplayMode = "icon-text" | "icon-only" | "text-only";

export type MobileBottomNavIcon = ElementType;

export interface MobileBottomNavItem {
  readonly id: string;
  readonly label: string;
  readonly shortLabel?: string;
  readonly icon?: MobileBottomNavIcon;
  readonly active?: boolean;
}

export interface MobileBottomNavProps {
  readonly items: readonly MobileBottomNavItem[];
  readonly onSelect: (item: MobileBottomNavItem) => void;
  readonly displayMode?: BottomNavDisplayMode;
  readonly maxSlots?: number;
  readonly ariaLabel?: string;
  readonly moreLabel?: string;
  readonly moreAriaLabel?: string;
  readonly className?: string;
}

const DEFAULT_MAX_SLOTS = 5;

const GRID_COLS_CLASS: Readonly<Record<number, string>> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
  5: "grid-cols-5",
};

export function MobileBottomNav({
  items,
  onSelect,
  displayMode = "icon-text",
  maxSlots = DEFAULT_MAX_SLOTS,
  ariaLabel = "Navigasi Utama Mobile",
  moreLabel = "More",
  moreAriaLabel = "Menu lainnya",
  className = "",
}: MobileBottomNavProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  const clampedMaxSlots = Math.min(
    DEFAULT_MAX_SLOTS,
    Math.max(2, Math.floor(maxSlots)),
  );
  const hasOverflow = items.length > clampedMaxSlots;
  const visibleItems = hasOverflow
    ? items.slice(0, clampedMaxSlots - 1)
    : items.slice(0, clampedMaxSlots);
  const overflowItems = hasOverflow ? items.slice(clampedMaxSlots - 1) : [];
  const isOverflowActive = overflowItems.some((item) => Boolean(item.active));
  const slotCount = visibleItems.length + (hasOverflow ? 1 : 0);
  const gridColsClass = GRID_COLS_CLASS[slotCount] ?? "grid-cols-5";

  useEffect(() => {
    if (!moreOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setMoreOpen(false);
      }
    };

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setMoreOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown, {
      passive: true,
    });
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [moreOpen]);

  const handleSelectItem = (item: MobileBottomNavItem) => () => {
    setMoreOpen(false);
    onSelect(item);
  };

  const handleToggleMore = () => {
    setMoreOpen((prev) => !prev);
  };

  if (visibleItems.length === 0) {
    return null;
  }

  return (
    <nav
      ref={navRef}
      aria-label={ariaLabel}
      className={`mobile-safe-bottom fixed right-3 bottom-4 left-3 z-50 mx-auto max-w-md md:hidden print:hidden ${className}`.trim()}
    >
      {hasOverflow && moreOpen ? (
        <div
          role="menu"
          aria-label={moreAriaLabel}
          className="glass-nav-menu absolute right-0 bottom-full mb-2.5 max-h-72 w-60 max-w-[calc(100vw-1.5rem)] overflow-y-auto overscroll-contain p-1.5"
        >
          <div className="space-y-1">
            {overflowItems.map((item) => {
              const active = Boolean(item.active);
              const Icon = item.icon ?? LayoutGrid;

              return (
                <Button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  variant="ghost"
                  color={active ? "primary" : "secondary"}
                  fullWidth
                  onClick={handleSelectItem(item)}
                  aria-current={active ? "page" : undefined}
                  className={`h-auto min-h-[44px] justify-between px-3.5 py-2 text-left text-xs transition-transform focus:!ring-0 focus:!ring-offset-0 active:scale-[0.98] ${
                    active ? "glass-nav-btn-active" : "glass-nav-btn"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {displayMode !== "text-only" ? (
                      <Icon
                        className="h-4 w-4 shrink-0"
                        strokeWidth={active ? 2.1 : 1.75}
                        aria-hidden={true}
                      />
                    ) : null}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {active ? (
                    <Check
                      className="h-4 w-4 shrink-0 text-[#16734f]"
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                  ) : null}
                </Button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div
        className={`glass-nav-pill grid w-full items-center gap-1 overflow-hidden p-1.5 ${gridColsClass}`}
      >
        {visibleItems.map((item) => {
          const active = Boolean(item.active);
          const Icon = item.icon ?? LayoutGrid;
          const displayLabel = item.shortLabel ?? item.label;

          return (
            <Button
              key={item.id}
              type="button"
              variant="ghost"
              color={active ? "primary" : "secondary"}
              onClick={handleSelectItem(item)}
              aria-current={active ? "page" : undefined}
              aria-label={item.label}
              title={displayMode === "icon-only" ? item.label : undefined}
              className={`h-auto min-h-[48px] w-full min-w-0 !px-1 !py-1.5 transition-transform focus:!ring-0 focus:!ring-offset-0 active:scale-95 ${
                active ? "glass-nav-btn-active" : "glass-nav-btn"
              }`}
            >
              {displayMode === "icon-only" ? (
                <span className="flex w-full min-w-0 items-center justify-center">
                  <Icon
                    className="h-5 w-5 shrink-0"
                    strokeWidth={active ? 2.1 : 1.75}
                    aria-hidden={true}
                  />
                  <span className="sr-only">{item.label}</span>
                </span>
              ) : displayMode === "text-only" ? (
                <span className="w-full truncate px-1 text-center text-xs leading-tight font-medium">
                  {displayLabel}
                </span>
              ) : (
                <span className="flex w-full min-w-0 flex-col items-center justify-center gap-1">
                  <Icon
                    className="h-5 w-5 shrink-0"
                    strokeWidth={active ? 2.1 : 1.75}
                    aria-hidden={true}
                  />
                  <span className="w-full truncate text-center text-[10px] leading-none">
                    {displayLabel}
                  </span>
                </span>
              )}
            </Button>
          );
        })}

        {hasOverflow ? (
          <Button
            type="button"
            variant="ghost"
            color={moreOpen || isOverflowActive ? "primary" : "secondary"}
            onClick={handleToggleMore}
            aria-haspopup="menu"
            aria-expanded={moreOpen}
            aria-label={moreAriaLabel}
            title={displayMode === "icon-only" ? moreAriaLabel : undefined}
            className={`h-auto min-h-[48px] w-full min-w-0 !px-1 !py-1.5 transition-transform focus:!ring-0 focus:!ring-offset-0 active:scale-95 ${
              moreOpen || isOverflowActive
                ? "glass-nav-btn-active"
                : "glass-nav-btn"
            }`}
          >
            {displayMode === "icon-only" ? (
              <span className="flex w-full min-w-0 items-center justify-center">
                <MoreHorizontal
                  className="h-5 w-5 shrink-0"
                  strokeWidth={1.9}
                  aria-hidden="true"
                />
                <span className="sr-only">{moreAriaLabel}</span>
              </span>
            ) : displayMode === "text-only" ? (
              <span className="w-full truncate px-1 text-center text-xs leading-tight font-medium">
                {moreLabel}
              </span>
            ) : (
              <span className="flex w-full min-w-0 flex-col items-center justify-center gap-1">
                <MoreHorizontal
                  className="h-5 w-5 shrink-0"
                  strokeWidth={1.9}
                  aria-hidden="true"
                />
                <span className="w-full truncate text-center text-[10px] leading-none">
                  {moreLabel}
                </span>
              </span>
            )}
          </Button>
        ) : null}
      </div>
    </nav>
  );
}
