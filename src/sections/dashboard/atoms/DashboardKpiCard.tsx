"use client";

import clsx from "clsx";
import type { LucideIcon } from "lucide-react";
import type { ComponentType } from "react";
import Badge, { type BadgeColor } from "@/shared-ui/components/Badge";
import { Card } from "@/shared-ui/components/Card";

export interface DashboardKpiCardProps {
  readonly label: string;
  readonly value: string | number;
  readonly badgeText: string;
  readonly badgeColor?: BadgeColor;
  readonly icon: LucideIcon | ComponentType<{ className?: string }>;
  readonly tone?: "default" | "amber" | "emerald";
  readonly compactValue?: boolean;
}

export function DashboardKpiCard({
  label,
  value,
  badgeText,
  badgeColor = "success",
  icon: Icon,
  tone = "default",
  compactValue = false,
}: DashboardKpiCardProps) {
  const isAmber = tone === "amber";
  const isEmerald = tone === "emerald";

  return (
    <Card
      className={clsx(
        isAmber
          ? "border-amber-200/80 bg-amber-50/30"
          : "border-slate-200/80 bg-white",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <p
            className={clsx(
              "text-xs font-semibold tracking-wide uppercase",
              isAmber ? "text-amber-800" : "text-slate-500",
            )}
          >
            {label}
          </p>
          <p
            className={clsx(
              "font-mono font-bold tabular-nums",
              compactValue
                ? "truncate text-xl sm:text-2xl"
                : "text-2xl sm:text-3xl",
              isAmber
                ? "text-amber-900"
                : isEmerald
                  ? "text-[#065F46]"
                  : "text-slate-900",
            )}
          >
            {value}
          </p>
          <Badge color={badgeColor} variant="soft">
            {badgeText}
          </Badge>
        </div>

        <div
          className={clsx(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
            isAmber
              ? "bg-amber-100 text-amber-700"
              : isEmerald
                ? "bg-emerald-50 text-[#065F46]"
                : "bg-emerald-50 text-[#059669]",
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </Card>
  );
}
