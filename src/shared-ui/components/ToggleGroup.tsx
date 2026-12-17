// Files: src/shared-ui/components/ToggleGroup.tsx

"use client";

import clsx from "clsx";
import type { LucideIcon } from "lucide-react";
import { type ReactNode, useState } from "react";

type Size = "sm" | "md";

export interface ToggleGroupOption<T extends string = string> {
  label: ReactNode;
  value: T;
  icon?: LucideIcon;
}

interface Props<T extends string = string> {
  options: readonly ToggleGroupOption<T>[];
  value?: T;
  defaultValue?: T;
  onChange?: (val: T) => void;
  size?: Size;
  /** Accessible name for the whole group. */
  ariaLabel?: string;
  className?: string;
}

const sizeMap: Record<Size, string> = {
  sm: "min-h-10 px-3.5 py-1.5",
  md: "min-h-11 px-3 py-1.5",
};

/**
 * Segmented control: one option is always selected.
 * Each option is a toggle button exposing `aria-pressed`.
 */
export default function ToggleGroup<T extends string = string>({
  options,
  value,
  defaultValue,
  onChange,
  size = "sm",
  ariaLabel,
  className,
}: Props<T>) {
  const [internal, setInternal] = useState<T | undefined>(defaultValue);

  const isControlled = value !== undefined;
  const current = isControlled ? value : internal;

  const handleSelect = (val: T) => {
    if (!isControlled) setInternal(val);
    onChange?.(val);
  };

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={clsx(
        "inline-flex rounded-xl border border-[#e2e8f0] bg-[#f4f7f5] p-1",
        className,
      )}
    >
      {options.map((opt) => {
        const isActive = current === opt.value;
        const Icon = opt.icon;

        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={isActive}
            onClick={() => handleSelect(opt.value)}
            className={clsx(
              "inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40",
              sizeMap[size],
              isActive
                ? "bg-white text-[#064d36] shadow-xs"
                : "text-[#64748b] hover:text-[#172b24]",
            )}
          >
            {Icon ? (
              <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            ) : null}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
