"use client";

import clsx from "clsx";
import { ProgressBar } from "@/shared-ui/components/ProgressBar";

export interface CampaignProgressBarProps {
  readonly collectedAmount: number;
  readonly formattedCollectedAmount: string;
  readonly targetAmount: number;
  readonly formattedTargetAmount: string;
  readonly progressPercentage: number;
  readonly className?: string;
}

export function CampaignProgressBar({
  collectedAmount,
  formattedCollectedAmount,
  targetAmount,
  formattedTargetAmount,
  progressPercentage,
  className,
}: CampaignProgressBarProps) {
  return (
    <div className={clsx("space-y-2", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
        <div>
          <span className="text-[var(--color-text-muted)]">Terkumpul: </span>
          <span className="font-mono font-bold tabular-nums text-emerald-700">
            {formattedCollectedAmount}
          </span>
        </div>
        <div>
          <span className="text-[var(--color-text-muted)]">Target: </span>
          <span className="font-mono font-semibold tabular-nums text-[var(--color-text-primary)]">
            {formattedTargetAmount}
          </span>
        </div>
      </div>

      <ProgressBar
        value={collectedAmount}
        max={targetAmount > 0 ? targetAmount : 100}
      />

      <p className="text-right font-mono text-xs font-semibold tabular-nums text-emerald-700">
        {progressPercentage.toFixed(1)}% tercapai
      </p>
    </div>
  );
}
