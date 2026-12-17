"use client";

import clsx from "clsx";

export type ReportAmountTone = "neutral" | "income" | "expense" | "auto";

export interface ReportAmountCellProps {
  readonly amount: number;
  readonly tone?: ReportAmountTone;
  readonly bold?: boolean;
  readonly className?: string;
}

export function formatSignedRupiah(amount: number): string {
  const abs = Math.abs(Math.trunc(amount));
  const formatted = new Intl.NumberFormat("id-ID").format(abs);
  return amount < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function ReportAmountCell({
  amount,
  tone = "neutral",
  bold = false,
  className,
}: ReportAmountCellProps) {
  const resolvedTone =
    tone === "auto"
      ? amount > 0
        ? "income"
        : amount < 0
          ? "expense"
          : "neutral"
      : tone;

  const colorClass =
    resolvedTone === "income"
      ? "text-emerald-700"
      : resolvedTone === "expense"
        ? "text-red-600"
        : "text-[var(--color-text-primary)]";

  return (
    <span
      className={clsx(
        "whitespace-nowrap font-mono tabular-nums",
        bold ? "font-bold" : "font-medium",
        colorClass,
        className,
      )}
    >
      {formatSignedRupiah(amount)}
    </span>
  );
}
