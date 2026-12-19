"use client";

import { Clock3, Sparkles } from "lucide-react";
import { isPlatformRole } from "@/security/rbacConfig";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";

export interface TrialBannerProps {
  readonly role?: string | null;
  readonly planCode?: string | null;
  readonly subscriptionStatus?: string | null;
  readonly trialDaysRemaining?: number | null;
  readonly onUpgradeClick?: () => void;
}

const EXPIRING_SOON_DAYS = 14;

export function TrialBanner({
  role,
  planCode,
  subscriptionStatus,
  trialDaysRemaining,
  onUpgradeClick,
}: TrialBannerProps) {
  // DILARANG tampil untuk SUPER_ADMIN atau ADMIN_LTMNU
  if (isPlatformRole(role)) {
    return null;
  }

  const normalizedStatus = subscriptionStatus?.trim().toUpperCase() ?? "";
  const isTrialExpiring =
    typeof trialDaysRemaining === "number" &&
    trialDaysRemaining >= 0 &&
    trialDaysRemaining <= EXPIRING_SOON_DAYS;
  const isTrialStatus = normalizedStatus === "TRIAL";
  const isExpiredOrInactive =
    normalizedStatus === "EXPIRED" || normalizedStatus === "PAST_DUE";

  if (!isTrialExpiring && !isTrialStatus && !isExpiredOrInactive) {
    return null;
  }

  const label = isExpiredOrInactive
    ? "Masa langganan fitur manajemen keuangan masjid telah berakhir."
    : typeof trialDaysRemaining === "number"
      ? `Masa percobaan paket ${planCode ?? "PRO"} tersisa ${trialDaysRemaining} hari lagi.`
      : `Masjid Anda sedang dalam masa percobaan paket ${planCode ?? "PRO"}.`;

  return (
    <output
      aria-live="polite"
      className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-950"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Clock3 className="h-4 w-4 shrink-0 text-amber-700" />
        <span className="font-medium">{label}</span>
        <Badge color="warning" variant="soft">
          {isExpiredOrInactive ? "Perlu Perpanjangan" : "Masa Trial"}
        </Badge>
      </div>

      {onUpgradeClick ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          leftIcon={<Sparkles className="h-3.5 w-3.5" />}
          onClick={onUpgradeClick}
          className="min-h-9 border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
        >
          Aktifkan Langganan
        </Button>
      ) : null}
    </output>
  );
}
