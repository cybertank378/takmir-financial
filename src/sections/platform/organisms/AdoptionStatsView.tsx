"use client";

import { CheckCircle2, Clock3, Globe, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { AdoptionStatsResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import { useMosqueApi } from "@/modules/mosques/presentation/hooks/useMosqueApi";
import { DashboardKpiCard } from "@/sections/dashboard/atoms/DashboardKpiCard";
import { Badge } from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import { MasjidIcon } from "@/shared-ui/components/Icons";
import { ProgressBar } from "@/shared-ui/components/ProgressBar";
import Skeleton from "@/shared-ui/components/Skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/shared-ui/components/Table";
import { showErrorToast } from "@/shared-ui/components/Toast";

export function AdoptionStatsView() {
  const { getAdoptionStats, isLoading } = useMosqueApi();
  const [stats, setStats] = useState<AdoptionStatsResponseDTO | null>(null);

  const loadStats = useCallback(async () => {
    try {
      const data = await getAdoptionStats();
      setStats(data);
    } catch (err) {
      showErrorToast(
        err instanceof Error
          ? err.message
          : "Gagal memuat statistik adopsi wilayah",
      );
    }
  }, [getAdoptionStats]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Statistik Adopsi Wilayah
          </h1>
          <p className="text-sm text-slate-600">
            Pantau sebaran aktivasi tenant dan adopsi transparansi publik masjid
            &amp; musholla per kecamatan Kota Tangerang.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          color="secondary"
          size="sm"
          loading={isLoading}
          leftIcon={<RefreshCw className="h-4 w-4" />}
          onClick={() => void loadStats()}
          className="min-h-11 self-start sm:self-auto"
        >
          Muat Ulang
        </Button>
      </div>

      {isLoading && !stats ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton height={116} />
          <Skeleton height={116} />
          <Skeleton height={116} />
          <Skeleton height={116} />
        </div>
      ) : (
        <section
          aria-label="Ringkasan KPI Adopsi Wilayah"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <DashboardKpiCard
            label="Total Masjid & Musholla"
            value={stats?.totalTenants ?? 0}
            badgeText={`${stats?.districts.length ?? 0} Wilayah Terdata`}
            badgeColor="primary"
            icon={MasjidIcon}
          />
          <DashboardKpiCard
            label="Tenant Terverifikasi Aktif"
            value={stats?.activeTenants ?? 0}
            badgeText={`Adopsi ${stats?.overallAdoptionPercent ?? 0}%`}
            badgeColor="success"
            icon={CheckCircle2}
          />
          <DashboardKpiCard
            label="Menunggu Verifikasi"
            value={stats?.pendingTenants ?? 0}
            badgeText="Perlu Tindak Lanjut"
            badgeColor="warning"
            icon={Clock3}
          />
          <DashboardKpiCard
            label="Transparansi Publik Aktif"
            value={`${stats?.overallTransparencyPercent ?? 0}%`}
            badgeText={`${stats?.publicTransparencyCount ?? 0} Masjid Terbuka`}
            badgeColor="info"
            icon={Globe}
          />
        </section>
      )}

      <Card
        title="Rekapitulasi Adopsi per Kecamatan"
        subtitle="Data non-finansial agregat per wilayah binaan LTMNU Kota Tangerang."
      >
        {isLoading && !stats ? (
          <div className="space-y-2.5">
            <Skeleton height={44} />
            <Skeleton height={44} />
            <Skeleton height={44} />
          </div>
        ) : !stats || stats.districts.length === 0 ? (
          <EmptyState
            title="Belum ada data adopsi wilayah"
            description="Lakukan sinkronisasi data masjid dari takmir-fund untuk menampilkan sebaran per kecamatan."
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Kecamatan / Wilayah</TableHeaderCell>
                  <TableHeaderCell className="text-right">
                    Total Tenant
                  </TableHeaderCell>
                  <TableHeaderCell className="text-right">
                    Aktif
                  </TableHeaderCell>
                  <TableHeaderCell className="text-right">
                    Pending
                  </TableHeaderCell>
                  <TableHeaderCell>Progress Adopsi</TableHeaderCell>
                  <TableHeaderCell>Transparansi Publik</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {stats.districts.map((row) => (
                  <TableRow key={row.district}>
                    <TableCell>
                      <span className="font-semibold text-slate-900">
                        {row.district}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold text-slate-900 tabular-nums">
                      {row.totalTenants}
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant="soft" color="success">
                        <span className="font-mono tabular-nums">
                          {row.activeTenants}
                        </span>
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge
                        variant="soft"
                        color={row.pendingTenants > 0 ? "warning" : "secondary"}
                      >
                        <span className="font-mono tabular-nums">
                          {row.pendingTenants}
                        </span>
                      </Badge>
                    </TableCell>
                    <TableCell className="min-w-[180px]">
                      <ProgressBar
                        value={row.adoptionPercent}
                        max={100}
                        label={`${row.activeTenants}/${row.totalTenants} aktif`}
                      />
                    </TableCell>
                    <TableCell className="min-w-[180px]">
                      <ProgressBar
                        value={row.transparencyPercent}
                        max={100}
                        label={`${row.publicTransparencyCount}/${row.totalTenants} publik`}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </div>
  );
}
