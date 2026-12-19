"use client";

import {
  LTMNU_TIER_BADGE_LABELS,
  type LtmnuRegistrationTier,
} from "@/modules/mosques/domain/utils/ltmnuQrUtils";
import Badge, { type BadgeColor } from "@/shared-ui/components/Badge";

export interface LtmnuTierBadgeProps {
  readonly tier?: LtmnuRegistrationTier | null;
  readonly className?: string;
}

const TIER_COLOR_MAP: Readonly<Record<LtmnuRegistrationTier, BadgeColor>> = {
  T1: "info",
  T2: "success",
  T3: "warning",
};

export function LtmnuTierBadge({
  tier = "T1",
  className,
}: LtmnuTierBadgeProps) {
  const safeTier: LtmnuRegistrationTier =
    tier === "T2" || tier === "T3" ? tier : "T1";

  return (
    <Badge
      variant="soft"
      color={TIER_COLOR_MAP[safeTier]}
      className={className}
    >
      {LTMNU_TIER_BADGE_LABELS[safeTier]}
    </Badge>
  );
}
