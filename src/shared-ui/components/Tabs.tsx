// Files: src/shared-ui/components/Tabs.tsx

"use client";

import clsx from "clsx";
import { Check, ChevronDown, MoreHorizontal } from "lucide-react";
import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

export type TabsVariant = "underline" | "card" | "soft";

export interface TabItem<T extends string = string> {
  readonly value: T;
  readonly label: ReactNode;
  readonly description?: ReactNode;
  /** Rendered before the label. Pass a function to vary it by active state. */
  readonly icon?: ReactNode | ((active: boolean) => ReactNode);
  readonly disabled?: boolean;
}

export interface ResponsiveTabLimits {
  /** Lebar container < 540px (default: 2) */
  readonly mobile: number;
  /** Lebar container 540px - 899px (default: 3) */
  readonly tablet: number;
  /** Lebar container >= 900px (default: 3) */
  readonly desktop: number;
}

export interface TabsProps<T extends string = string> {
  readonly items: readonly TabItem<T>[];
  readonly value: T;
  readonly onChange: (value: T) => void;
  readonly variant?: TabsVariant;
  readonly ariaLabel?: string;
  readonly className?: string;
  /** Aktifkan menu overflow responsif saat jumlah tab melebihi batas (default: true). */
  readonly responsiveOverflow?: boolean;
  /** Jika diisi angka tetap, menonaktifkan penyesuaian otomatis ResizeObserver. */
  readonly maxVisibleTabs?: number;
  /** Konfigurasi batas jumlah tab otomatis berdasarkan lebar container */
  readonly responsiveLimits?: ResponsiveTabLimits;
  /** Label tombol menu overflow pada layar lebar (default: "Lainnya") */
  readonly menuLabel?: string;
}

const DEFAULT_RESPONSIVE_LIMITS: ResponsiveTabLimits = {
  mobile: 2,
  tablet: 3,
  desktop: 3,
};

function resolveLimitByWidth(
  width: number,
  mobile: number,
  tablet: number,
  desktop: number,
): number {
  if (width >= 900) return Math.max(1, desktop);
  if (width >= 540) return Math.max(1, tablet);
  return Math.max(1, mobile);
}

const containerStyles: Record<TabsVariant, string> = {
  underline:
    "flex w-full min-w-0 max-w-full items-stretch gap-1 border-b border-[#e2e8f0]",
  card: "flex w-full min-w-0 max-w-full items-stretch gap-2 sm:gap-2.5",
  soft: "flex w-full min-w-0 max-w-full items-stretch gap-1.5 rounded-xl border border-slate-200 bg-slate-50/80 p-1.5 sm:gap-2 sm:p-2",
};

const tabBase: Record<TabsVariant, string> = {
  underline:
    "flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 overflow-hidden border-b-2 px-2 py-2 text-center text-xs font-semibold leading-snug transition-colors sm:gap-2 sm:px-3 sm:text-sm",
  card: "flex min-h-[66px] min-w-0 flex-1 items-center gap-2.5 overflow-hidden rounded-xl border px-3 py-2.5 text-left transition-colors sm:gap-3 sm:px-4 sm:py-3",
  soft: "flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 overflow-hidden rounded-lg px-2 py-2 text-center text-xs font-semibold leading-snug transition-all sm:gap-2 sm:px-3 sm:text-sm",
};

const tabActive: Record<TabsVariant, string> = {
  underline: "border-[#16734f] text-[#16734f]",
  card: "border-[#16734f] bg-[#eaf5ef] text-[#105b3f]",
  soft: "bg-white text-emerald-800 shadow-sm ring-1 ring-emerald-200",
};

const tabInactive: Record<TabsVariant, string> = {
  underline: "border-transparent text-[#64748b] hover:text-[#172b24]",
  card: "border-[#e2e8f0] bg-white text-[#475569] hover:bg-slate-50",
  soft: "text-slate-500 hover:bg-white/60 hover:text-slate-700",
};

const menuTriggerBase: Record<TabsVariant, string> = {
  underline:
    "flex min-h-11 items-center justify-center gap-1 border-b-2 px-2.5 py-2 text-xs font-semibold transition-colors sm:px-3 sm:text-sm",
  card: "flex min-h-[66px] items-center justify-center gap-1 rounded-xl border px-2.5 py-2.5 text-xs font-semibold transition-colors sm:px-3.5 sm:text-sm",
  soft: "flex min-h-11 items-center justify-center gap-1 rounded-lg px-2.5 py-2 text-xs font-semibold transition-all sm:px-3 sm:text-sm",
};

const menuTriggerActive: Record<TabsVariant, string> = {
  underline: "border-[#16734f] text-[#16734f]",
  card: "border-[#16734f] bg-[#eaf5ef] text-[#105b3f]",
  soft: "bg-white text-emerald-800 shadow-sm ring-1 ring-emerald-200",
};

const menuTriggerInactive: Record<TabsVariant, string> = {
  underline: "border-transparent text-[#64748b] hover:text-[#172b24]",
  card: "border-[#e2e8f0] bg-white text-[#475569] hover:bg-slate-50",
  soft: "text-slate-600 hover:bg-white/70 hover:text-slate-800",
};

/**
 * Accessible & responsive tab list (WAI-ARIA tabs pattern):
 * - Roving tabindex, Arrow Left/Right, Home, and End navigation.
 * - Adaptive height for long labels (wraps cleanly without clipping).
 * - Automatic ResizeObserver chunking into an overflow dropdown menu on narrow containers.
 * - Panels stay owned by the caller.
 */
export default function Tabs<T extends string = string>({
  items,
  value,
  onChange,
  variant = "underline",
  ariaLabel,
  className,
  responsiveOverflow = true,
  maxVisibleTabs,
  responsiveLimits = DEFAULT_RESPONSIVE_LIMITS,
  menuLabel = "Lainnya",
}: TabsProps<T>) {
  const baseId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const { mobile, tablet, desktop } = responsiveLimits;
  const [menuOpen, setMenuOpen] = useState(false);
  const [autoMaxTabs, setAutoMaxTabs] = useState<number>(() =>
    Math.max(1, mobile),
  );

  useEffect(() => {
    if (!responsiveOverflow || typeof maxVisibleTabs === "number") return;

    const element = rootRef.current;
    if (!element) return;

    const updateLimit = (width: number) => {
      const nextLimit = resolveLimitByWidth(width, mobile, tablet, desktop);
      setAutoMaxTabs((prev) => (prev === nextLimit ? prev : nextLimit));
    };

    updateLimit(element.getBoundingClientRect().width);

    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        updateLimit(entry.contentRect.width);
      }
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, [desktop, maxVisibleTabs, mobile, responsiveOverflow, tablet]);

  const effectiveMaxVisibleTabs =
    typeof maxVisibleTabs === "number"
      ? Math.max(1, maxVisibleTabs)
      : autoMaxTabs;

  const hasOverflow =
    responsiveOverflow && items.length > effectiveMaxVisibleTabs;

  // Bagi tab per kelompok dengan clamping agar bar selalu penuh (misal tetap 2 item meski total tab ganjil)
  const { displayedItems, menuItems, isOverflowActive } = useMemo(() => {
    if (!hasOverflow) {
      return {
        displayedItems: items,
        menuItems: [] as readonly TabItem<T>[],
        isOverflowActive: false,
      };
    }

    const activeIndex = Math.max(
      0,
      items.findIndex((item) => item.value === value),
    );
    const activeGroupIndex = Math.floor(activeIndex / effectiveMaxVisibleTabs);
    const maxStartIndex = Math.max(0, items.length - effectiveMaxVisibleTabs);
    const startIndex = Math.min(
      activeGroupIndex * effectiveMaxVisibleTabs,
      maxStartIndex,
    );

    const currentGroup = items.slice(
      startIndex,
      startIndex + effectiveMaxVisibleTabs,
    );
    const currentGroupValues = new Set(currentGroup.map((item) => item.value));

    return {
      displayedItems: currentGroup,
      menuItems: items.filter((item) => !currentGroupValues.has(item.value)),
      isOverflowActive: startIndex > 0,
    };
  }, [effectiveMaxVisibleTabs, hasOverflow, items, value]);

  useEffect(() => {
    if (!menuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const enabledDisplayedIndexes = displayedItems.flatMap((item, index) =>
    item.disabled ? [] : [index],
  );

  const handleSelect = (nextValue: T) => {
    onChange(nextValue);
    setMenuOpen(false);
  };

  const focusAndSelect = (index: number) => {
    const item = displayedItems[index];
    if (!item) return;
    tabRefs.current[item.value]?.focus();
    handleSelect(item.value);
  };

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const position = enabledDisplayedIndexes.indexOf(index);
    if (position === -1 || enabledDisplayedIndexes.length === 0) return;

    let nextPosition: number | null = null;

    if (event.key === "ArrowRight") {
      nextPosition = (position + 1) % enabledDisplayedIndexes.length;
    }
    if (event.key === "ArrowLeft") {
      nextPosition =
        (position - 1 + enabledDisplayedIndexes.length) %
        enabledDisplayedIndexes.length;
    }
    if (event.key === "Home") nextPosition = 0;
    if (event.key === "End") nextPosition = enabledDisplayedIndexes.length - 1;

    if (nextPosition === null) return;

    event.preventDefault();
    const nextIndex = enabledDisplayedIndexes[nextPosition];
    if (nextIndex !== undefined) focusAndSelect(nextIndex);
  };

  return (
    <div
      ref={rootRef}
      className={clsx("relative w-full min-w-0 max-w-full", className)}
    >
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={containerStyles[variant]}
      >
        {displayedItems.map((item, index) => {
          const isActive = item.value === value;
          const icon =
            typeof item.icon === "function" ? item.icon(isActive) : item.icon;

          return (
            <button
              key={item.value}
              ref={(node) => {
                tabRefs.current[item.value] = node;
              }}
              id={`${baseId}-tab-${item.value}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              disabled={item.disabled}
              title={typeof item.label === "string" ? item.label : undefined}
              onClick={() => handleSelect(item.value)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={clsx(
                tabBase[variant],
                "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 disabled:cursor-not-allowed disabled:opacity-50",
                isActive ? tabActive[variant] : tabInactive[variant],
              )}
            >
              {variant === "card" && icon ? (
                <span
                  className={clsx(
                    "grid h-9 w-9 shrink-0 place-items-center rounded-lg",
                    isActive
                      ? "bg-[#d7ecdf] text-[#16734f]"
                      : "bg-[#f1f5f9] text-[#475569]",
                  )}
                >
                  {icon}
                </span>
              ) : icon ? (
                <span className="shrink-0">{icon}</span>
              ) : null}

              {variant === "card" ? (
                <span className="min-w-0 flex-1 overflow-hidden">
                  <span className="block break-words whitespace-normal [overflow-wrap:anywhere] text-xs font-bold leading-snug sm:text-sm">
                    {item.label}
                  </span>
                  {item.description ? (
                    <small className="mt-0.5 block break-words whitespace-normal [overflow-wrap:anywhere] text-[11px] font-normal leading-snug text-[#64748b]">
                      {item.description}
                    </small>
                  ) : null}
                </span>
              ) : (
                <span className="min-w-0 max-w-full overflow-hidden break-words whitespace-normal [overflow-wrap:anywhere]">
                  {item.label}
                </span>
              )}
            </button>
          );
        })}

        {hasOverflow ? (
          <div ref={menuContainerRef} className="relative flex shrink-0">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label={menuLabel}
              onClick={() => setMenuOpen((prev) => !prev)}
              className={clsx(
                menuTriggerBase[variant],
                "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40",
                menuOpen || isOverflowActive
                  ? menuTriggerActive[variant]
                  : menuTriggerInactive[variant],
              )}
            >
              <MoreHorizontal className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span className="hidden sm:inline">{menuLabel}</span>
              <ChevronDown
                className={clsx(
                  "h-3.5 w-3.5 shrink-0 transition-transform duration-200",
                  menuOpen && "rotate-180",
                )}
                strokeWidth={1.75}
              />
            </button>

            {menuOpen ? (
              <div
                role="menu"
                className="absolute right-0 top-full z-50 mt-2 max-h-72 w-60 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-[#e2e8f0] bg-white p-1.5 shadow-lg"
              >
                {menuItems.map((item) => {
                  const isActive = item.value === value;
                  const icon =
                    typeof item.icon === "function"
                      ? item.icon(isActive)
                      : item.icon;

                  return (
                    <button
                      key={item.value}
                      type="button"
                      role="menuitem"
                      disabled={item.disabled}
                      onClick={() => handleSelect(item.value)}
                      className={clsx(
                        "flex w-full cursor-pointer items-start justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-xs font-medium leading-snug transition-colors sm:text-sm disabled:cursor-not-allowed disabled:opacity-50",
                        isActive
                          ? "bg-[#eaf5ef] font-semibold text-[#105b3f]"
                          : "text-[#172b24] hover:bg-slate-50",
                      )}
                    >
                      <span className="flex min-w-0 flex-1 items-start gap-2.5 overflow-hidden">
                        {icon ? (
                          <span className="mt-0.5 shrink-0">{icon}</span>
                        ) : null}
                        <span className="min-w-0 flex-1 overflow-hidden">
                          <span className="block break-words whitespace-normal [overflow-wrap:anywhere]">
                            {item.label}
                          </span>
                          {item.description ? (
                            <small className="mt-0.5 block break-words whitespace-normal [overflow-wrap:anywhere] text-[11px] font-normal text-[#64748b]">
                              {item.description}
                            </small>
                          ) : null}
                        </span>
                      </span>
                      {isActive ? (
                        <Check
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#16734f]"
                          strokeWidth={2}
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
