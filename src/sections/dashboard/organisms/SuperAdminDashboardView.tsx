"use client";

import { BadgeCheck, Building2, Clock3, Globe } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import { DashboardKpiCard } from "@/sections/dashboard/atoms/DashboardKpiCard";
import {
  type MicroserviceHealthItem,
  MicroservicesHealthCard,
} from "@/sections/dashboard/molecules/MicroservicesHealthCard";
import { PlatformGrowthChartCard } from "@/sections/dashboard/molecules/PlatformGrowthChartCard";
import { MosqueDirectoryView } from "@/sections/mosques/organisms/MosqueDirectoryView";
import Skeleton from "@/shared-ui/components/Skeleton";
import type { TrendAreaDataPoint } from "@/shared-ui/components/TrendAreaChart";

export interface SuperAdminDashboardViewProps {
  readonly isLoading?: boolean;
  readonly initialMosques?: readonly MosqueResponseDTO[];
  readonly baseDomain?: string;
}

const DEFAULT_BASE_DOMAIN =
  process.env.NEXT_PUBLIC_BASE_DOMAIN || "ltmnukotatangerang.com";

const GROWTH_TREND_DATA: readonly TrendAreaDataPoint[] = [
  {
    label: "Jul",
    value: 14,
    formattedValue: "14 Tenant Aktif",
    secondaryLabel: "Berlangganan",
    secondaryValue: "6 Tenant",
  },
  {
    label: "Agu",
    value: 17,
    formattedValue: "17 Tenant Aktif",
    secondaryLabel: "Berlangganan",
    secondaryValue: "8 Tenant",
  },
  {
    label: "Sep",
    value: 19,
    formattedValue: "19 Tenant Aktif",
    secondaryLabel: "Berlangganan",
    secondaryValue: "10 Tenant",
  },
  {
    label: "Okt",
    value: 21,
    formattedValue: "21 Tenant Aktif",
    secondaryLabel: "Berlangganan",
    secondaryValue: "12 Tenant",
  },
  {
    label: "Nov",
    value: 23,
    formattedValue: "23 Tenant Aktif",
    secondaryLabel: "Berlangganan",
    secondaryValue: "14 Tenant",
  },
  {
    label: "Des",
    value: 26,
    formattedValue: "26 Tenant Aktif",
    secondaryLabel: "Berlangganan",
    secondaryValue: "17 Tenant",
  },
];

const MICROSERVICES_HEALTH: readonly MicroserviceHealthItem[] = [
  {
    name: "API Gateway",
    status: "healthy",
    uptimePercent: "99.98%",
    latencyMs: 14,
  },
  {
    name: "Tenant & IAM Service",
    status: "healthy",
    uptimePercent: "99.96%",
    latencyMs: 19,
  },
  {
    name: "Ledger Service",
    status: "healthy",
    uptimePercent: "99.99%",
    latencyMs: 22,
  },
  {
    name: "Donation Service",
    status: "healthy",
    uptimePercent: "99.95%",
    latencyMs: 26,
  },
  {
    name: "Audit & Notification",
    status: "healthy",
    uptimePercent: "99.92%",
    latencyMs: 18,
  },
  {
    name: "NATS JetStream",
    status: "healthy",
    uptimePercent: "100.00%",
    latencyMs: 4,
  },
  {
    name: "PostgreSQL RLS",
    status: "healthy",
    uptimePercent: "99.99%",
    latencyMs: 7,
  },
];

export function SuperAdminDashboardView({
  isLoading = false,
  initialMosques,
  baseDomain = DEFAULT_BASE_DOMAIN,
}: SuperAdminDashboardViewProps) {
  const [liveTenants, setLiveTenants] = useState<readonly MosqueResponseDTO[]>(
    initialMosques ?? [],
  );
  const [totalTenants, setTotalTenants] = useState<number>(
    initialMosques?.length ?? 0,
  );

  const handleTenantsLoaded = useCallback(
    (items: readonly MosqueResponseDTO[], total: number) => {
      setLiveTenants(items);
      setTotalTenants(total);
    },
    [],
  );

  const activeCount = useMemo(
    () => liveTenants.filter((t) => t.status.toUpperCase() === "ACTIVE").length,
    [liveTenants],
  );
  const subscribedCount = useMemo(
    () =>
      liveTenants.filter(
        (t) =>
          t.status.toUpperCase() === "ACTIVE" &&
          t.subscriptionStatus.toUpperCase() === "ACTIVE",
      ).length,
    [liveTenants],
  );
  const publicTransparencyCount = useMemo(
    () => liveTenants.filter((t) => t.publicTransparencyEnabled).length,
    [liveTenants],
  );
  const pendingCount = useMemo(
    () =>
      liveTenants.filter((t) => t.status.toUpperCase() === "PENDING").length,
    [liveTenants],
  );

  if (isLoading) {
    return (
      <section
        className="space-y-6"
        aria-busy="true"
        aria-label="Memuat dashboard"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton height={116} />
          <Skeleton height={116} />
          <Skeleton height={116} />
          <Skeleton height={116} />
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Skeleton height={300} />
          </div>
          <div className="lg:col-span-5">
            <Skeleton height={300} />
          </div>
        </div>
        <Skeleton height={320} />
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <section
        aria-label="Ringkasan KPI Platform"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <DashboardKpiCard
          label="Total Masjid Aktif"
          value={activeCount}
          badgeText={`Dari ${totalTenants} total tenant`}
          badgeColor="success"
          icon={Building2}
        />
        <DashboardKpiCard
          label="Berlangganan Keuangan Aktif"
          value={subscribedCount}
          badgeText="Terverifikasi & Berlangganan"
          badgeColor="success"
          icon={BadgeCheck}
          tone="emerald"
        />
        <DashboardKpiCard
          label="Transparansi Publik Aktif"
          value={publicTransparencyCount}
          badgeText="Portal & Layar TV"
          badgeColor="info"
          icon={Globe}
        />
        <DashboardKpiCard
          label="Menunggu Verifikasi"
          value={pendingCount}
          badgeText="Butuh Review"
          badgeColor="warning"
          icon={Clock3}
          tone="amber"
        />
      </section>

      <section
        aria-label="Analitik dan Kesehatan Sistem"
        className="grid grid-cols-1 gap-4 lg:grid-cols-12"
      >
        <div className="min-w-0 lg:col-span-7">
          <PlatformGrowthChartCard data={GROWTH_TREND_DATA} />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <MicroservicesHealthCard services={MICROSERVICES_HEALTH} />
        </div>
      </section>

      <section aria-label="Manajemen Tenant Masjid">
        <MosqueDirectoryView
          baseDomain={baseDomain}
          initialMosques={initialMosques}
          onTenantsLoaded={handleTenantsLoaded}
        />
      </section>
    </div>
  );
}
