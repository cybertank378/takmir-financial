"use client";

import clsx from "clsx";

export type StatusPillTone = "emerald" | "amber" | "red" | "slate" | "blue";

export interface StatusPillProps {
  readonly label: string;
  readonly tone?: StatusPillTone;
  readonly dot?: boolean;
  readonly className?: string;
}

const TONE_CLASSES: Record<StatusPillTone, string> = {
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  amber: "bg-amber-50 text-amber-700 border-amber-200",
  red: "bg-red-50 text-red-700 border-red-200",
  slate: "bg-slate-100 text-slate-700 border-slate-200",
  blue: "bg-blue-50 text-blue-700 border-blue-200",
};

const DOT_CLASSES: Record<StatusPillTone, string> = {
  emerald: "bg-emerald-600",
  amber: "bg-amber-600",
  red: "bg-red-600",
  slate: "bg-slate-500",
  blue: "bg-blue-600",
};

export function StatusPill({
  label,
  tone = "slate",
  dot = true,
  className,
}: StatusPillProps) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        TONE_CLASSES[tone],
        className,
      )}
    >
      {dot ? (
        <span
          aria-hidden="true"
          className={clsx("h-1.5 w-1.5 rounded-full", DOT_CLASSES[tone])}
        />
      ) : null}
      <span>{label}</span>
    </span>
  );
}

export default StatusPill;
