"use client";

import {
  CheckCircle2,
  ExternalLink,
  MapPin,
  RefreshCw,
  Search,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import { useMosqueApi } from "@/modules/mosques/presentation/hooks/useMosqueApi";
import { ROUTES } from "@/shared/constants/routes";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import { Modal } from "@/shared-ui/components/Modal";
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

const TYPE_OPTIONS: readonly SelectOption[] = [
  { value: "ALL", label: "Semua Jenis" },
  { value: "MASJID", label: "Masjid" },
  { value: "MUSHOLLA", label: "Musholla" },
];

export function VerificationsView() {
  const router = useRouter();
  const { paginateAll, updateStatus, isLoading } = useMosqueApi();

  const [pendingTenants, setPendingTenants] = useState<
    readonly MosqueResponseDTO[]
  >([]);
  const [isInitializing, setIsInitializing] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [regionFilter, setRegionFilter] = useState("ALL");
  const [tenantToVerify, setTenantToVerify] =
    useState<MosqueResponseDTO | null>(null);

  const loadPending = useCallback(async () => {
    setIsInitializing(true);
    try {
      const res = await paginateAll({
        page: 1,
        limit: 100,
        status: "PENDING",
      });
      setPendingTenants(
        res.items.filter((item) => item.status.toUpperCase() === "PENDING"),
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal memuat antrean verifikasi tenant.";
      showErrorToast(message);
    } finally {
      setIsInitializing(false);
    }
  }, [paginateAll]);

  useEffect(() => {
    void loadPending();
  }, [loadPending]);

  const regionOptions = useMemo<readonly SelectOption[]>(() => {
    const unique = new Set<string>();
    for (const item of pendingTenants) {
      if (item.region?.trim()) {
        unique.add(item.region.trim());
      }
    }
    return [
      { value: "ALL", label: "Semua Wilayah" },
      ...Array.from(unique)
        .sort()
        .map((r) => ({ value: r, label: r })),
    ];
  }, [pendingTenants]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return pendingTenants.filter((item) => {
      const matchesType =
        typeFilter === "ALL" || item.mosqueType === typeFilter;
      const matchesRegion =
        regionFilter === "ALL" || (item.region?.trim() ?? "") === regionFilter;
      const matchesSearch =
        q.length === 0 ||
        item.name.toLowerCase().includes(q) ||
        (item.mosqueCode?.toLowerCase().includes(q) ?? false) ||
        (item.address?.toLowerCase().includes(q) ?? false) ||
        (item.region?.toLowerCase().includes(q) ?? false);
      return matchesType && matchesRegion && matchesSearch;
    });
  }, [pendingTenants, regionFilter, searchQuery, typeFilter]);

  const handleConfirmVerify = async () => {
    if (!tenantToVerify) return;
    const target = tenantToVerify;
    try {
      await updateStatus(target.id, { status: "ACTIVE" });
      setPendingTenants((prev) => prev.filter((item) => item.id !== target.id));
      showSuccessToast(`${target.name} berhasil diverifikasi & diaktifkan.`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Gagal memverifikasi tenant.";
      showErrorToast(message);
    } finally {
      setTenantToVerify(null);
    }
  };

  return (
    <>
      <Card
        title="Antrean Verifikasi Tenant Masjid & Musholla"
        subtitle="Tinjau identitas, kode LTMNU, dan alamat sebelum mengaktifkan operasional tenant."
        headerAction={
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={isInitializing}
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() => void loadPending()}
            className="min-h-11"
          >
            Muat Ulang
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <TextField
              aria-label="Cari tenant menunggu verifikasi"
              placeholder="Cari nama, kode LTMNU, alamat..."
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
          </div>

          {isInitializing ? (
            <div className="space-y-3" aria-busy="true">
              <Skeleton height={48} />
              <Skeleton height={48} />
              <Skeleton height={48} />
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              title="Tidak ada tenant menunggu verifikasi"
              description="Seluruh masjid dan musholla pada filter ini telah diverifikasi."
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>Masjid / Musholla</TableHeaderCell>
                    <TableHeaderCell>Alamat &amp; Wilayah</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                    <TableHeaderCell className="text-right">
                      Aksi
                    </TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filtered.map((tenant) => (
                    <TableRow key={tenant.id}>
                      <TableCell className="max-w-[260px]">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-semibold text-slate-900">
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
                      <TableCell className="max-w-[280px]">
                        <p className="truncate text-xs text-slate-800">
                          {tenant.address || "-"}
                        </p>
                        {tenant.region && (
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                            <MapPin className="h-3 w-3 shrink-0 text-[#059669]" />
                            <span className="truncate">{tenant.region}</span>
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <StatusPill label="Menunggu Verifikasi" tone="amber" />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
                            onClick={() =>
                              router.push(`${ROUTES.MOSQUES}/${tenant.id}`)
                            }
                            className="min-h-11"
                          >
                            Detail
                          </Button>
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            leftIcon={<CheckCircle2 className="h-4 w-4" />}
                            onClick={() => setTenantToVerify(tenant)}
                            className="min-h-11"
                          >
                            Verifikasi &amp; Aktifkan
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </Card>

      <Modal
        open={Boolean(tenantToVerify)}
        onClose={() => setTenantToVerify(null)}
        onSubmit={() => void handleConfirmVerify()}
        title="Konfirmasi Verifikasi & Aktivasi Tenant"
        subtitle="Tenant yang diaktifkan dapat mulai menggunakan ruang kerja keuangan otonom."
        submitText="Ya, Verifikasi & Aktifkan"
        cancelText="Batal"
        submitColor="primary"
        submitLoading={isLoading}
        size="sm"
      >
        <div className="space-y-2 text-sm text-slate-700">
          <p>
            Aktifkan tenant <strong>{tenantToVerify?.name}</strong>?
          </p>
          {tenantToVerify?.mosqueCode && (
            <p className="font-mono text-xs text-slate-500">
              Kode LTMNU: {tenantToVerify.mosqueCode}
            </p>
          )}
          {tenantToVerify?.address && (
            <p className="text-xs text-slate-500">
              Alamat: {tenantToVerify.address}
            </p>
          )}
        </div>
      </Modal>
    </>
  );
}
