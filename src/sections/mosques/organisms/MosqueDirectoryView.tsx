"use client";

import {
  CheckCircle2,
  Download,
  ExternalLink,
  QrCode,
  RefreshCw,
  Search,
  ShieldAlert,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CsvExportAdapter } from "@/core/utils/CsvExportAdapter";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import {
  isMosqueQrEligible,
  parseLtmnuRegistrationTier,
} from "@/modules/mosques/domain/utils/ltmnuQrUtils";
import { useMosqueApi } from "@/modules/mosques/presentation/hooks/useMosqueApi";
import { LtmnuTierBadge } from "@/sections/mosques/atoms/LtmnuTierBadge";
import {
  MosqueOfficialQrModal,
  type MosqueOfficialQrTarget,
} from "@/sections/mosques/molecules/MosqueOfficialQrModal";
import { ROUTES } from "@/shared/constants/routes";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import { Modal } from "@/shared-ui/components/Modal";
import Pagination from "@/shared-ui/components/Pagination";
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
import Tabs, { type TabItem } from "@/shared-ui/components/Tabs";
import TextField from "@/shared-ui/components/TextField";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export type TenantStatusFilter = "ALL" | "ACTIVE" | "PENDING" | "SUSPENDED";

export interface MosqueDirectoryViewProps {
  readonly baseDomain?: string;
  readonly initialMosques?: readonly MosqueResponseDTO[];
  readonly onTenantsLoaded?: (
    items: readonly MosqueResponseDTO[],
    total: number,
  ) => void;
}

const DEFAULT_BASE_DOMAIN =
  process.env.NEXT_PUBLIC_BASE_DOMAIN || "ltmnukotatangerang.com";

const STATUS_TABS: readonly TabItem<TenantStatusFilter>[] = [
  { value: "ALL", label: <span className="whitespace-nowrap">Semua</span> },
  { value: "ACTIVE", label: <span className="whitespace-nowrap">Aktif</span> },
  {
    value: "PENDING",
    label: <span className="whitespace-nowrap">Menunggu Verifikasi</span>,
  },
  {
    value: "SUSPENDED",
    label: <span className="whitespace-nowrap">Ditangguhkan</span>,
  },
];

const ITEMS_PER_PAGE = 5;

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

export function MosqueDirectoryView({
  baseDomain = DEFAULT_BASE_DOMAIN,
  initialMosques,
  onTenantsLoaded,
}: MosqueDirectoryViewProps) {
  const router = useRouter();
  const { paginateAll, updateStatus, syncMosques, isLoading } = useMosqueApi();

  const [mosques, setMosques] = useState<readonly MosqueResponseDTO[]>(
    initialMosques ?? [],
  );
  const [totalItems, setTotalItems] = useState<number>(
    initialMosques?.length ?? 0,
  );
  const [isInitialLoading, setIsInitialLoading] = useState(!initialMosques);
  const [isSyncing, setIsSyncing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<TenantStatusFilter>("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [tenantToSuspend, setTenantToSuspend] =
    useState<MosqueResponseDTO | null>(null);
  const [qrTarget, setQrTarget] = useState<MosqueOfficialQrTarget | null>(null);

  const loadMosques = useCallback(async () => {
    try {
      const res = await paginateAll({
        page: currentPage,
        limit: ITEMS_PER_PAGE,
        search: searchQuery.trim() || undefined,
        status: statusFilter === "ALL" ? undefined : statusFilter,
      });
      const total = res.pagination?.total ?? res.items.length;
      setMosques(res.items);
      setTotalItems(total);
      onTenantsLoaded?.(res.items, total);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal memuat daftar masjid dari server.";
      showErrorToast(message);
    } finally {
      setIsInitialLoading(false);
    }
  }, [currentPage, onTenantsLoaded, paginateAll, searchQuery, statusFilter]);

  useEffect(() => {
    if (initialMosques) {
      return;
    }
    void loadMosques();
  }, [initialMosques, loadMosques]);

  const displayedMosques = useMemo(() => {
    if (!initialMosques) {
      return mosques;
    }
    const q = searchQuery.trim().toLowerCase();
    return mosques.filter((item) => {
      const matchesStatus =
        statusFilter === "ALL" || item.status.toUpperCase() === statusFilter;
      const matchesSearch =
        q.length === 0 ||
        item.name.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        (item.mosqueCode?.toLowerCase().includes(q) ?? false) ||
        (item.region?.toLowerCase().includes(q) ?? false) ||
        item.planCode.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [initialMosques, mosques, searchQuery, statusFilter]);

  const pagedMosques = useMemo(() => {
    if (!initialMosques) {
      return displayedMosques;
    }
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return displayedMosques.slice(start, start + ITEMS_PER_PAGE);
  }, [currentPage, displayedMosques, initialMosques]);

  const effectiveTotal = initialMosques ? displayedMosques.length : totalItems;

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      const result = await syncMosques();
      showSuccessToast(
        `Sinkronisasi selesai (${result.syncedCount} data masjid/musholla diperbarui).`,
      );
      if (!initialMosques) {
        await loadMosques();
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal menyinkronkan data masjid.";
      showErrorToast(message);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleConfirmSuspend = async () => {
    if (!tenantToSuspend) return;
    const target = tenantToSuspend;
    if (initialMosques) {
      setMosques((prev) =>
        prev.map((m) =>
          m.id === target.id ? { ...m, status: "SUSPENDED" } : m,
        ),
      );
      setTenantToSuspend(null);
      return;
    }

    try {
      const updated = await updateStatus(target.id, { status: "SUSPENDED" });
      setMosques((prev) =>
        prev.map((m) => (m.id === updated.id ? updated : m)),
      );
      showSuccessToast(`${target.mosqueName} berhasil ditangguhkan.`);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal menangguhkan tenant masjid.";
      showErrorToast(message);
    } finally {
      setTenantToSuspend(null);
    }
  };

  const handleActivate = async (tenant: MosqueResponseDTO) => {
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
      showSuccessToast(`${tenant.mosqueName} berhasil diaktifkan kembali.`);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal mengaktifkan tenant masjid.";
      showErrorToast(message);
    }
  };

  const handleExportCsv = () => {
    const csv = CsvExportAdapter.generate(
      displayedMosques.map((tenant) => ({
        name: tenant.mosqueName,
        code: tenant.mosqueCode ?? "-",
        type: tenant.mosqueType,
        subdomain: `${tenant.slug}.${baseDomain}`,
        customDomain: tenant.customDomain ?? "-",
        plan: tenant.subscriptionPlan,
        monthlyTransactions: tenant.monthlyTransactions,
        status: tenant.status,
      })),
      [
        { key: "name", header: "Nama Masjid/Musholla" },
        { key: "code", header: "Kode" },
        { key: "type", header: "Jenis" },
        { key: "subdomain", header: "Subdomain" },
        { key: "customDomain", header: "Custom Domain" },
        { key: "plan", header: "Paket" },
        { key: "monthlyTransactions", header: "Transaksi/Bulan" },
        { key: "status", header: "Status" },
      ],
    );

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "daftar-tenant-takmir-amanah.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <Card
        title="Manajemen Tenant Masjid"
        subtitle="Daftar masjid & musholla tersinkronisasi dari takmir-fund API Gateway."
        headerAction={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="primary"
              size="sm"
              loading={isSyncing}
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={() => void handleSync()}
              className="min-h-11"
            >
              Sinkronkan Data Masjid
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={handleExportCsv}
              className="min-h-11"
            >
              Unduh CSV
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="w-full xl:max-w-xs">
              <TextField
                aria-label="Cari tenant masjid"
                placeholder="Cari masjid, kode, wilayah..."
                leftIcon={Search}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>

            <div className="w-full overflow-x-auto xl:w-auto xl:shrink-0">
              <div className="min-w-max">
                <Tabs<TenantStatusFilter>
                  items={STATUS_TABS}
                  value={statusFilter}
                  onChange={(next) => {
                    setStatusFilter(next);
                    setCurrentPage(1);
                  }}
                  variant="soft"
                  ariaLabel="Filter status tenant"
                  responsiveOverflow={false}
                />
              </div>
            </div>
          </div>

          {isInitialLoading ? (
            <div className="space-y-3" aria-busy="true">
              <Skeleton height={44} />
              <Skeleton height={44} />
              <Skeleton height={44} />
            </div>
          ) : pagedMosques.length === 0 ? (
            <EmptyState
              title="Tenant masjid tidak ditemukan"
              description="Coba ubah kata kunci pencarian, pilih filter status lain, atau klik Sinkronkan Data Masjid."
              action={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("ALL");
                    setCurrentPage(1);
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
                    <TableHeaderCell>Domain</TableHeaderCell>
                    <TableHeaderCell>Paket</TableHeaderCell>
                    <TableHeaderCell>Transparansi</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                    <TableHeaderCell className="text-right">
                      Aksi
                    </TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {pagedMosques.map((tenant) => {
                    const pill = getStatusPillProps(tenant.status);
                    const isActive = tenant.status.toUpperCase() === "ACTIVE";
                    const ltmnuCode =
                      tenant.ltmnuCode ?? tenant.mosqueCode ?? "";
                    const qrEligible =
                      tenant.qrEligible ??
                      isMosqueQrEligible(tenant.verificationStatus, ltmnuCode);
                    const ltmnuTier =
                      tenant.ltmnuTier ??
                      parseLtmnuRegistrationTier(
                        ltmnuCode,
                        tenant.verificationStatus,
                        tenant.publicationStatus,
                      );
                    const subtitleParts = [ltmnuCode, tenant.region].filter(
                      Boolean,
                    );
                    const subtitleText = subtitleParts.join(" · ");
                    const fullSubdomain = `${tenant.slug}.${baseDomain}`;
                    return (
                      <TableRow key={tenant.id}>
                        <TableCell className="max-w-[260px]">
                          <div className="space-y-1">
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
                            {subtitleText && (
                              <p
                                className="truncate font-mono text-xs text-slate-500"
                                title={subtitleText}
                              >
                                {subtitleText}
                              </p>
                            )}
                            <LtmnuTierBadge tier={ltmnuTier} />
                          </div>
                        </TableCell>
                        <TableCell className="max-w-[210px]">
                          <div className="space-y-0.5">
                            <p
                              className="truncate font-mono text-xs text-slate-700"
                              title={fullSubdomain}
                            >
                              {fullSubdomain}
                            </p>
                            {tenant.customDomain ? (
                              <div className="flex items-center gap-1.5">
                                <span
                                  className="truncate font-mono text-[11px] text-slate-500"
                                  title={tenant.customDomain}
                                >
                                  {tenant.customDomain}
                                </span>
                                <Badge
                                  color={
                                    tenant.customDomainStatus === "VERIFIED"
                                      ? "success"
                                      : "warning"
                                  }
                                  variant="soft"
                                  className="shrink-0"
                                >
                                  {tenant.customDomainStatus === "VERIFIED"
                                    ? "SSL"
                                    : "DNS"}
                                </Badge>
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-400">
                                Subdomain default
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <div className="flex flex-col gap-0.5">
                            <Badge
                              color="secondary"
                              variant="soft"
                              className="w-fit"
                            >
                              {tenant.planCode}
                            </Badge>
                            <span className="text-[11px] text-slate-500">
                              {tenant.subscriptionStatus === "ACTIVE"
                                ? "Aktif"
                                : "Nonaktif"}
                            </span>
                          </div>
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
                          <div className="flex items-center justify-end gap-1.5">
                            {qrEligible ? (
                              <Button
                                type="button"
                                variant="outline"
                                color="primary"
                                size="sm"
                                leftIcon={<QrCode className="h-3.5 w-3.5" />}
                                onClick={() =>
                                  setQrTarget({
                                    name: tenant.mosqueName || tenant.name,
                                    mosqueType: tenant.mosqueType,
                                    ltmnuCode,
                                    districtName: tenant.districtName,
                                    subDistrictName: tenant.subDistrictName,
                                    verifiedAt: tenant.verifiedAt,
                                    ltmnuTier,
                                    publicProfileUrl: tenant.publicProfileUrl,
                                  })
                                }
                                className="min-h-10 px-2.5"
                              >
                                Kartu QR LTMNU
                              </Button>
                            ) : null}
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
                              className="min-h-10 px-2.5"
                            >
                              Detail
                            </Button>
                            {isActive ? (
                              <Button
                                type="button"
                                variant="danger"
                                size="sm"
                                disabled={isLoading}
                                onClick={() => setTenantToSuspend(tenant)}
                                className="min-h-10 px-2.5"
                              >
                                Suspend
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                variant="primary"
                                size="sm"
                                loading={isLoading}
                                leftIcon={
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                }
                                onClick={() => void handleActivate(tenant)}
                                className="min-h-10 px-2.5"
                              >
                                Aktifkan
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          <Pagination
            currentPage={currentPage}
            totalItems={effectiveTotal}
            itemsPerPage={ITEMS_PER_PAGE}
            onPageChangeAction={setCurrentPage}
          />
        </div>
      </Card>

      <Modal
        open={Boolean(tenantToSuspend)}
        onClose={() => setTenantToSuspend(null)}
        onSubmit={() => void handleConfirmSuspend()}
        title="Konfirmasi Penangguhan Tenant"
        subtitle="Tindakan ini akan menghentikan sementara akses operasional tenant."
        submitText="Ya, Tangguhkan Tenant"
        cancelText="Batal"
        submitColor="error"
        submitLoading={isLoading}
        size="sm"
      >
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 text-sm text-rose-900">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div className="space-y-1">
            <p className="font-semibold">
              Tangguhkan akses untuk {tenantToSuspend?.mosqueName}?
            </p>
            <p className="text-xs text-rose-800">
              Subdomain{" "}
              <span className="font-mono font-semibold">
                {tenantToSuspend?.slug}.{baseDomain}
              </span>{" "}
              tidak akan dapat mencatat transaksi baru hingga diaktifkan kembali
              oleh Super Admin.
            </p>
          </div>
        </div>
      </Modal>

      <MosqueOfficialQrModal
        open={Boolean(qrTarget)}
        onClose={() => setQrTarget(null)}
        mosque={qrTarget}
      />
    </>
  );
}
