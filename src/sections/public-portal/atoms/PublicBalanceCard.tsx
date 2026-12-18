"use client";

import clsx from "clsx";
import { Card } from "@/shared-ui/components/Card";

export interface PublicBalanceCardProps {
  readonly label: string;
  readonly formattedAmount: string;
  readonly subtitle?: string;
  readonly accent?: "emerald" | "amber" | "slate";
}

const ACCENT_STYLES: Record<
  NonNullable<PublicBalanceCardProps["accent"]>,
  string
> = {
  emerald: "border-emerald-200 bg-emerald-50/50 text-emerald-900",
  amber: "border-amber-200 bg-amber-50/50 text-amber-900",
  slate:
    "border-[var(--color-border)] bg-white text-[var(--color-text-primary)]",
};

export function PublicBalanceCard({
  label,
  formattedAmount,
  subtitle,
  accent = "slate",
}: PublicBalanceCardProps) {
  return (
    <Card className={clsx("space-y-1.5 p-5", ACCENT_STYLES[accent])}>
      <p className="text-xs font-semibold uppercase tracking-wide opacity-80">
        {label}
      </p>
      <p className="font-mono text-2xl font-bold tabular-nums">
        {formattedAmount}
      </p>
      {subtitle ? <p className="text-xs opacity-75">{subtitle}</p> : null}
    </Card>
  );
}
