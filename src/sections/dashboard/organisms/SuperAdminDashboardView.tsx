"use client";

import { BadgeCheck, Clock3, Globe } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ApiResponse } from "@/core/types/ApiResponse";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import { DashboardKpiCard } from "@/sections/dashboard/atoms/DashboardKpiCard";
import {
  type MicroserviceHealthItem,
  MicroservicesHealthCard,
} from "@/sections/dashboard/molecules/MicroservicesHealthCard";
import { PlatformGrowthChartCard } from "@/sections/dashboard/molecules/PlatformGrowthChartCard";
import { MosqueDirectoryView } from "@/sections/mosques/organisms/MosqueDirectoryView";
import { MasjidIcon } from "@/shared-ui/components/Icons";
import Skeleton from "@/shared-ui/components/Skeleton";
import type { TrendAreaDataPoint } from "@/shared-ui/components/TrendAreaChart";

export interface SuperAdminDashboardViewProps {
  readonly isLoading?: boolean;
  readonly initialMosques?: readonly MosqueResponseDTO[];
  readonly baseDomain?: string;
}

const DEFAULT_BASE_DOMAIN =
  process.env.NEXT_PUBLIC_BASE_DOMAIN || "ltmnukotatangerang.com";

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

function buildDynamicGrowthTrend(
  tenants: readonly MosqueResponseDTO[],
): readonly TrendAreaDataPoint[] {
  const now = new Date();
  const buckets: TrendAreaDataPoint[] = [];

  for (let offset = 5; offset >= 0; offset -= 1) {
    const bucketDate = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const monthEnd = new Date(
      bucketDate.getFullYear(),
      bucketDate.getMonth() + 1,
      0,
      23,
      59,
      59,
    );
    const label = MONTH_LABELS[bucketDate.getMonth()] ?? "Bln";

    const activeUpToMonth = tenants.filter((t) => {
      if (t.status.toUpperCase() !== "ACTIVE") return false;
      const created = t.createdAt ? Date.parse(t.createdAt) : Number.NaN;
      return Number.isNaN(created) || created <= monthEnd.getTime();
    }).length;

    const subscribedUpToMonth = tenants.filter((t) => {
      if (
        t.status.toUpperCase() !== "ACTIVE" ||
        t.subscriptionStatus.toUpperCase() !== "ACTIVE"
      ) {
        return false;
      }
      const created = t.createdAt ? Date.parse(t.createdAt) : Number.NaN;
      return Number.isNaN(created) || created <= monthEnd.getTime();
    }).length;

    buckets.push({
      label,
      value: activeUpToMonth,
      formattedValue: `${activeUpToMonth} Tenant Aktif`,
      secondaryLabel: "Berlangganan",
      secondaryValue: `${subscribedUpToMonth} Tenant`,
    });
  }

  return buckets;
}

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
  const [liveServices, setLiveServices] = useState<
    readonly MicroserviceHealthItem[]
  >([]);
  const [isHealthLoading, setIsHealthLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadHealth = async () => {
      try {
        const res = await fetch("/api/monitoring/health", {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
        });
        if (!res.ok || !active) return;
        const json = (await res.json()) as ApiResponse<{
          services?: Array<{
            id?: string;
            name: string;
            status: string;
            uptime: string;
            latencyMs: number;
          }>;
        }>;
        if (active && json.success && json.data?.services?.length) {
          setLiveServices(
            json.data.services.map((svc, idx) => ({
              id: svc.id ?? `${svc.name}-${idx}`,
              name: svc.name,
              status:
                svc.status.toUpperCase() === "HEALTHY" ||
                svc.status.toUpperCase() === "OK"
                  ? "healthy"
                  : "degraded",
              uptimePercent: svc.uptime,
              latencyMs: svc.latencyMs,
            })),
          );
        }
      } catch {
        // Biarkan kosong agar EmptyState tampil tanpa data statis palsu
      } finally {
        if (active) setIsHealthLoading(false);
      }
    };
    void loadHealth();
    return () => {
      active = false;
    };
  }, []);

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
  const growthTrendData = useMemo(
    () => buildDynamicGrowthTrend(liveTenants),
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
          icon={MasjidIcon}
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
          <PlatformGrowthChartCard data={growthTrendData} />
        </div>
        <div className="min-w-0 lg:col-span-5">
          <MicroservicesHealthCard
            services={liveServices}
            isLoading={isHealthLoading}
          />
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
