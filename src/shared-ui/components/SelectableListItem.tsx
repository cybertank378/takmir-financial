// Files: src/shared-ui/components/SelectableListItem.tsx

"use client";

import clsx from "clsx";
import type { ReactNode } from "react";

interface Props {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Extra content under the subtitle, e.g. a status badge. */
  meta?: ReactNode;
  active?: boolean;
  onSelect: () => void;
  className?: string;
}

/**
 * Card-like row in a master list whose selection drives a detail panel.
 * Exposes the selected state with `aria-current`.
 */
export default function SelectableListItem({
  title,
  subtitle,
  meta,
  active = false,
  onSelect,
  className,
}: Props) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={active ? "true" : undefined}
      className={clsx(
        "w-full rounded-xl border p-3.5 text-left transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40",
        active
          ? "border-[#16734f] bg-[#eef8f2]"
          : "border-[#e2e8f0] bg-white hover:bg-[#f8fafc]",
        className,
      )}
    >
      <p className="truncate text-sm font-bold text-[#172b24]">{title}</p>
      {subtitle ? (
        <p className="mt-0.5 text-xs text-[#64748b]">{subtitle}</p>
      ) : null}
      {meta ? <div className="mt-2">{meta}</div> : null}
    </button>
  );
}
