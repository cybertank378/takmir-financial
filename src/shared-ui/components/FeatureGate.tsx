"use client";

import { Crown, Lock } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { PROTECTED_ROUTES } from "@/shared/constants/routes";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";

export type SaaSPlanCode = "FREE" | "PRO" | "ENTERPRISE";

export type SaaSFeatureKey =
  | "custom_domain"
  | "bank_reconciliation"
  | "unlimited_users"
  | "recurring_pledges"
  | "annual_donor_summary";

export const SAAS_MEMBER_QUOTA: Readonly<Record<SaaSPlanCode, number | null>> =
  {
    FREE: 3,
    PRO: 15,
    ENTERPRISE: null,
  };

export interface SaaSFeatureDefinition {
  readonly key: SaaSFeatureKey;
  readonly label: string;
  readonly description: string;
  readonly minPlan: SaaSPlanCode;
}

const PLAN_RANK: Readonly<Record<SaaSPlanCode, number>> = {
  FREE: 0,
  PRO: 1,
  ENTERPRISE: 2,
};

export const SAAS_FEATURE_CATALOG: Readonly<
  Record<SaaSFeatureKey, SaaSFeatureDefinition>
> = {
  custom_domain: {
    key: "custom_domain",
    label: "Custom Domain Masjid",
    description:
      "Gunakan domain resmi masjid Anda sendiri (misal keuangan.masjidalikhlas.or.id) dengan SSL otomatis.",
    minPlan: "PRO",
  },
  bank_reconciliation: {
    key: "bank_reconciliation",
    label: "Rekonsiliasi Bank Otomatis",
    description:
      "Unggah mutasi rekening koran CSV dan cocokkan otomatis dengan jurnal POSTED masjid.",
    minPlan: "PRO",
  },
  recurring_pledges: {
    key: "recurring_pledges",
    label: "Ikrar & Donasi Rutin",
    description:
      "Kelola komitmen donatur tetap mingguan, bulanan, atau tahunan secara terstruktur.",
    minPlan: "PRO",
  },
  unlimited_users: {
    key: "unlimited_users",
    label: "Pengurus DKM Tanpa Batas",
    description:
      "Tambahkan seluruh anggota takmir, bendahara, dan pengawas tanpa batasan kuota akun.",
    minPlan: "ENTERPRISE",
  },
  annual_donor_summary: {
    key: "annual_donor_summary",
    label: "Ringkasan Donatur Tahunan",
    description:
      "Rekapitulasi kontribusi tahunan per donatur beserta ekspor rekapitulasi untuk masjid skala besar.",
    minPlan: "ENTERPRISE",
  },
};

export function normalizePlanCode(planCode?: string | null): SaaSPlanCode {
  const upper = planCode?.trim().toUpperCase() ?? "FREE";
  if (upper.includes("ENTERPRISE")) return "ENTERPRISE";
  if (upper.includes("PRO")) return "PRO";
  return "FREE";
}

export function isSubscriptionEntitled(
  subscriptionStatus?: string | null,
  planCode?: string | null,
): boolean {
  const upper = subscriptionStatus?.trim().toUpperCase() ?? "";
  if (normalizePlanCode(planCode) === "FREE") {
    return (
      upper === "" ||
      upper === "ACTIVE" ||
      upper === "TRIAL" ||
      upper === "INACTIVE"
    );
  }
  return upper === "ACTIVE" || upper === "TRIAL";
}

export function hasFeatureAccess(
  feature: SaaSFeatureKey,
  planCode?: string | null,
  subscriptionStatus?: string | null,
): boolean {
  const currentPlan = normalizePlanCode(planCode);
  const requiredPlan = SAAS_FEATURE_CATALOG[feature].minPlan;
  if (PLAN_RANK[currentPlan] < PLAN_RANK[requiredPlan]) {
    return false;
  }
  return isSubscriptionEntitled(subscriptionStatus, planCode);
}

export interface UpgradePromptCardProps {
  readonly feature: SaaSFeatureKey;
  readonly currentPlan?: string | null;
  readonly subscriptionStatus?: string | null;
  readonly onUpgradeClick?: () => void;
}

export function UpgradePromptCard({
  feature,
  currentPlan,
  subscriptionStatus,
  onUpgradeClick,
}: UpgradePromptCardProps) {
  const meta = SAAS_FEATURE_CATALOG[feature];
  const normalizedPlan = normalizePlanCode(currentPlan);
  const isEntitled = isSubscriptionEntitled(subscriptionStatus, currentPlan);

  return (
    <Card className="border-amber-200/80 bg-amber-50/40">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
            <Lock className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-bold text-slate-900">{meta.label}</p>
              <Badge color="warning" variant="soft">
                Paket {meta.minPlan}+
              </Badge>
              <Badge color="secondary" variant="soft">
                Saat ini: {normalizedPlan}
                {!isEntitled ? " (Nonaktif)" : ""}
              </Badge>
            </div>
            <p className="text-xs text-slate-600">{meta.description}</p>
            <p className="text-xs text-amber-900">
              {!isEntitled
                ? "Aktifkan langganan fitur manajemen keuangan untuk membuka fitur ini."
                : `Tingkatkan paket masjid Anda ke ${meta.minPlan} untuk mengaktifkan fitur ini.`}
            </p>
          </div>
        </div>

        {onUpgradeClick ? (
          <Button
            type="button"
            variant="primary"
            size="sm"
            leftIcon={<Crown className="h-4 w-4" />}
            onClick={onUpgradeClick}
            className="min-h-11 w-full shrink-0 sm:w-auto"
          >
            Upgrade ke {meta.minPlan}
          </Button>
        ) : (
          <Link
            href={`${PROTECTED_ROUTES.MOSQUES}?tab=domain_plan#subscription-upgrade`}
            className="w-full shrink-0 sm:w-auto"
          >
            <Button
              type="button"
              variant="primary"
              size="sm"
              leftIcon={<Crown className="h-4 w-4" />}
              className="min-h-11 w-full shrink-0 sm:w-auto"
            >
              Upgrade ke {meta.minPlan}
            </Button>
          </Link>
        )}
      </div>
    </Card>
  );
}

export interface FeatureGateProps {
  readonly feature: SaaSFeatureKey;
  readonly planCode?: string | null;
  readonly subscriptionStatus?: string | null;
  readonly fallback?: ReactNode;
  readonly onUpgradeClick?: () => void;
  readonly children: ReactNode;
}

export function FeatureGate({
  feature,
  planCode,
  subscriptionStatus,
  fallback,
  onUpgradeClick,
  children,
}: FeatureGateProps) {
  if (hasFeatureAccess(feature, planCode, subscriptionStatus)) {
    return <>{children}</>;
  }

  if (fallback !== undefined) {
    return <>{fallback}</>;
  }

  return (
    <UpgradePromptCard
      feature={feature}
      currentPlan={planCode}
      subscriptionStatus={subscriptionStatus}
      onUpgradeClick={onUpgradeClick}
    />
  );
}
