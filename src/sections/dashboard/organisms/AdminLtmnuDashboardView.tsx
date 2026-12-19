"use client";

import { Clock3, ExternalLink, Eye, Home, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import { useMosqueApi } from "@/modules/mosques/presentation/hooks/useMosqueApi";
import { DashboardKpiCard } from "@/sections/dashboard/atoms/DashboardKpiCard";
import { PendingVerificationQueueCard } from "@/sections/dashboard/molecules/PendingVerificationQueueCard";
import { RegionalAdoptionCard } from "@/sections/dashboard/molecules/RegionalAdoptionCard";
import { ROUTES } from "@/shared/constants/routes";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import { MasjidIcon } from "@/shared-ui/components/Icons";
import SelectField, {
  type SelectOption,
} from "@/shared-ui/components/SelectField";
import Skeleton from "@/shared-ui/components/Skeleton";
import { StatusPill } from "@/shared-ui/components/StatusPill";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/shared-ui/components/Table";
import TextField from "@/shared-ui/components/TextField";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export interface AdminLtmnuDashboardViewProps {
  readonly isLoading?: boolean;
  readonly initialMosques?: readonly MosqueResponseDTO[];
  readonly baseDomain?: string;
}

const DEFAULT_BASE_DOMAIN =
  process.env.NEXT_PUBLIC_BASE_DOMAIN || "ltmnukotatangerang.com";

const TYPE_OPTIONS: readonly SelectOption[] = [
  { value: "ALL", label: "Semua Jenis" },
  { value: "MASJID", label: "Masjid" },
  { value: "MUSHOLLA", label: "Musholla" },
];

const STATUS_OPTIONS: readonly SelectOption[] = [
  { value: "ALL", label: "Semua Status" },
  { value: "ACTIVE", label: "Aktif" },
  { value: "PENDING", label: "Menunggu Verifikasi" },
  { value: "SUSPENDED", label: "Ditangguhkan" },
];

function getStatusPillProps(status: string): {
  label: string;
  tone: "emerald" | "amber" | "red" | "slate";
} {
  switch (status.toUpperCase()) {
    case "ACTIVE":
      return { label: "Aktif", tone: "emerald" };
    case "PENDING":
      return { label: "Menunggu Verifikasi", tone: "amber" };
    case "SUSPENDED":
      return { label: "Ditangguhkan", tone: "red" };
    default:
      return { label: status, tone: "slate" };
  }
}

export function AdminLtmnuDashboardView({
  isLoading: forcedLoading = false,
  initialMosques,
  baseDomain = DEFAULT_BASE_DOMAIN,
}: AdminLtmnuDashboardViewProps) {
  const router = useRouter();
  const { paginateAll, updateStatus, isLoading: isMutating } = useMosqueApi();

  const [mosques, setMosques] = useState<readonly MosqueResponseDTO[]>(
    initialMosques ?? [],
  );
  const [isFetching, setIsFetching] = useState(!initialMosques);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [regionFilter, setRegionFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const loadMosques = useCallback(async () => {
    try {
      const res = await paginateAll({ page: 1, limit: 100 });
      setMosques(res.items);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal memuat data masjid binaan.";
      showErrorToast(message);
    } finally {
      setIsFetching(false);
    }
  }, [paginateAll]);

  useEffect(() => {
    if (initialMosques) return;
    void loadMosques();
  }, [initialMosques, loadMosques]);

  const masjidCount = useMemo(
    () => mosques.filter((m) => m.mosqueType === "MASJID").length,
    [mosques],
  );
  const mushollaCount = useMemo(
    () => mosques.filter((m) => m.mosqueType === "MUSHOLLA").length,
    [mosques],
  );
  const pendingQueue = useMemo(
    () => mosques.filter((m) => m.status.toUpperCase() === "PENDING"),
    [mosques],
  );
  const adoptionRatePercent = useMemo(() => {
    if (mosques.length === 0) return 0;
    const enabledCount = mosques.filter(
      (m) => m.publicTransparencyEnabled,
    ).length;
    return Math.round((enabledCount / mosques.length) * 100);
  }, [mosques]);

  const regionStats = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of mosques) {
      const label = item.region?.trim() || "Wilayah Belum Diisi";
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([region, count]) => ({
        region,
        count,
        percent:
          mosques.length > 0 ? Math.round((count / mosques.length) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [mosques]);

  const regionOptions = useMemo<readonly SelectOption[]>(() => {
    const dynamic = regionStats.map((r) => ({
      value: r.region,
      label: r.region,
    }));
    return [{ value: "ALL", label: "Semua Wilayah" }, ...dynamic];
  }, [regionStats]);

  const filteredMosques = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mosques.filter((item) => {
      const matchesType =
        typeFilter === "ALL" || item.mosqueType === typeFilter;
      const itemRegion = item.region?.trim() || "Wilayah Belum Diisi";
      const matchesRegion =
        regionFilter === "ALL" || itemRegion === regionFilter;
      const matchesStatus =
        statusFilter === "ALL" ||
        item.status.toUpperCase() === statusFilter.toUpperCase();
      const matchesSearch =
        q.length === 0 ||
        item.name.toLowerCase().includes(q) ||
        (item.mosqueCode?.toLowerCase().includes(q) ?? false) ||
        item.slug.toLowerCase().includes(q) ||
        itemRegion.toLowerCase().includes(q);
      return matchesType && matchesRegion && matchesStatus && matchesSearch;
    });
  }, [mosques, regionFilter, searchQuery, statusFilter, typeFilter]);

  const handleVerifyTenant = async (tenant: MosqueResponseDTO) => {
    if (initialMosques) {
      setMosques((prev) =>
        prev.map((m) => (m.id === tenant.id ? { ...m, status: "ACTIVE" } : m)),
      );
      return;
    }

    try {
      const updated = await updateStatus(tenant.id, { status: "ACTIVE" });
      setMosques((prev) =>
        prev.map((m) => (m.id === updated.id ? updated : m)),
      );
      showSuccessToast(`${tenant.name} berhasil diverifikasi & diaktifkan.`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Gagal memverifikasi tenant.";
      showErrorToast(message);
    }
  };

  if (forcedLoading || isFetching) {
    return (
      <section
        className="space-y-6"
        aria-busy="true"
        aria-label="Memuat dashboard LTMNU"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton height={116} />
          <Skeleton height={116} />
          <Skeleton height={116} />
          <Skeleton height={116} />
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <Skeleton height={240} />
          </div>
          <div className="lg:col-span-6">
            <Skeleton height={240} />
          </div>
        </div>
        <Skeleton height={300} />
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <section
        aria-label="Ringkasan KPI LTMNU"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <DashboardKpiCard
          label="Total Masjid Binaan"
          value={masjidCount}
          badgeText="Kategori Masjid"
          badgeColor="primary"
          icon={MasjidIcon}
        />
        <DashboardKpiCard
          label="Total Musholla Binaan"
          value={mushollaCount}
          badgeText="Kategori Musholla"
          badgeColor="info"
          icon={Home}
        />
        <DashboardKpiCard
          label="Menunggu Verifikasi"
          value={pendingQueue.length}
          badgeText="Butuh Verifikasi"
          badgeColor="warning"
          icon={Clock3}
          tone="amber"
        />
        <DashboardKpiCard
          label="Adopsi Transparansi Publik"
          value={`${adoptionRatePercent}%`}
          badgeText="Portal & Layar TV"
          badgeColor="success"
          icon={Eye}
          tone="emerald"
        />
      </section>

      <section
        aria-label="Sebaran Wilayah dan Antrean Verifikasi"
        className="grid grid-cols-1 gap-4 lg:grid-cols-12"
      >
        <div className="min-w-0 lg:col-span-6">
          <RegionalAdoptionCard stats={regionStats} />
        </div>
        <div className="min-w-0 lg:col-span-6">
          <PendingVerificationQueueCard
            queue={pendingQueue}
            isMutating={isMutating}
            onOpenDetail={(id) => router.push(`${ROUTES.MOSQUES}/${id}`)}
            onVerify={(tenant) => void handleVerifyTenant(tenant)}
          />
        </div>
      </section>

      <section aria-label="Direktori Masjid dan Musholla Binaan">
        <Card
          title="Direktori Masjid & Musholla Binaan"
          subtitle="Pemantauan status aktivasi & transparansi publik binaan LTMNU (tanpa akses saldo kas privat)."
        >
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <TextField
                aria-label="Cari masjid binaan"
                placeholder="Cari nama, kode, wilayah..."
                leftIcon={Search}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <SelectField
                aria-label="Filter jenis tempat ibadah"
                options={TYPE_OPTIONS}
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              />
              <SelectField
                aria-label="Filter wilayah"
                options={regionOptions}
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value)}
              />
              <SelectField
                aria-label="Filter status aktivasi"
                options={STATUS_OPTIONS}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              />
            </div>

            {filteredMosques.length === 0 ? (
              <EmptyState
                title="Data masjid binaan tidak ditemukan"
                description="Coba ubah filter pencarian, jenis, wilayah, atau status."
                action={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearchQuery("");
                      setTypeFilter("ALL");
                      setRegionFilter("ALL");
                      setStatusFilter("ALL");
                    }}
                    className="min-h-11"
                  >
                    Reset Filter
                  </Button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeaderCell>Masjid / Musholla</TableHeaderCell>
                      <TableHeaderCell>Wilayah</TableHeaderCell>
                      <TableHeaderCell>Subdomain</TableHeaderCell>
                      <TableHeaderCell>Transparansi</TableHeaderCell>
                      <TableHeaderCell>Status</TableHeaderCell>
                      <TableHeaderCell className="text-right">
                        Aksi
                      </TableHeaderCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredMosques.map((tenant) => {
                      const pill = getStatusPillProps(tenant.status);
                      const fullSubdomain = `${tenant.slug}.${baseDomain}`;
                      return (
                        <TableRow key={tenant.id}>
                          <TableCell className="max-w-[240px]">
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className="truncate font-semibold text-slate-900"
                                  title={tenant.name}
                                >
                                  {tenant.name}
                                </span>
                                <Badge
                                  color={
                                    tenant.mosqueType === "MUSHOLLA"
                                      ? "info"
                                      : "primary"
                                  }
                                  variant="soft"
                                  className="shrink-0"
                                >
                                  {tenant.mosqueType}
                                </Badge>
                              </div>
                              {tenant.mosqueCode && (
                                <p className="truncate font-mono text-[11px] text-slate-500">
                                  {tenant.mosqueCode}
                                </p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-slate-600">
                            {tenant.region || "-"}
                          </TableCell>
                          <TableCell className="max-w-[200px]">
                            <p
                              className="truncate font-mono text-xs text-slate-700"
                              title={fullSubdomain}
                            >
                              {fullSubdomain}
                            </p>
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            <Badge
                              color={
                                tenant.publicTransparencyEnabled
                                  ? "success"
                                  : "secondary"
                              }
                              variant="soft"
                            >
                              {tenant.publicTransparencyEnabled
                                ? "Publik Aktif"
                                : "Privat"}
                            </Badge>
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            <StatusPill label={pill.label} tone={pill.tone} />
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-right">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              rightIcon={
                                <ExternalLink className="h-3.5 w-3.5" />
                              }
                              onClick={() =>
                                router.push(`${ROUTES.MOSQUES}/${tenant.id}`)
                              }
                              className="min-h-11"
                            >
                              Detail
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </Card>
      </section>
    </div>
  );
}
