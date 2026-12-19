"use client";

import type { FundRestrictionType } from "@/modules/funds/domain/entities/FundEntity";
import { StatusPill } from "@/shared-ui/components/StatusPill";

export interface FundRestrictionBadgeProps {
  readonly restrictionType: FundRestrictionType;
  readonly className?: string;
}

export function FundRestrictionBadge({
  restrictionType,
  className,
}: FundRestrictionBadgeProps) {
  const isRestricted = restrictionType === "RESTRICTED";

  return (
    <StatusPill
      tone={isRestricted ? "amber" : "emerald"}
      label={isRestricted ? "Dana Terikat" : "Dana Tidak Terikat"}
      className={className}
    />
  );
}
