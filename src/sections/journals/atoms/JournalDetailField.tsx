"use client";

import clsx from "clsx";
import type { ReactNode } from "react";

export interface JournalDetailFieldProps {
  readonly label: string;
  readonly value: ReactNode;
  readonly mono?: boolean;
  readonly tabularNums?: boolean;
  readonly className?: string;
}

export function JournalDetailField({
  label,
  value,
  mono = false,
  tabularNums = false,
  className,
}: JournalDetailFieldProps) {
  return (
    <div className={clsx("space-y-1", className)}>
      <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-muted)]">
        {label}
      </p>
      <div
        className={clsx(
          "text-sm font-semibold text-[var(--color-text-primary)]",
          mono && "font-mono",
          tabularNums && "tabular-nums",
        )}
      >
        {value}
      </div>
    </div>
  );
}
