"use client";

import { Plus, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  CreateFundRequestDTO,
  UpdateFundRequestDTO,
} from "@/modules/funds/domain/dto/FundRequestDTO";
import type {
  FundResponseDTO,
  FundSummaryDTO,
} from "@/modules/funds/domain/dto/FundResponseDTO";
import { useFundsApi } from "@/modules/funds/presentation/hooks/useFundsApi";
import { FundFormModal } from "@/sections/funds/molecules/FundFormModal";
import { FundSummaryCards } from "@/sections/funds/molecules/FundSummaryCards";
import { FundTableView } from "@/sections/funds/molecules/FundTableView";
import { useNetworkStatus } from "@/shared/lib/pwa/useNetworkStatus";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export interface FundsViewProps {
  readonly canManage?: boolean;
  readonly canCreate?: boolean;
  readonly canUpdate?: boolean;
}

export function FundsView({
  canManage = false,
  canCreate,
  canUpdate,
}: FundsViewProps) {
  const allowCreate = canCreate ?? canManage;
  const allowUpdate = canUpdate ?? canManage;
  const { isOnline } = useNetworkStatus();

  const { paginate, getSummary, create, update, isLoading } = useFundsApi();
  const [items, setItems] = useState<FundResponseDTO[]>([]);
  const [summary, setSummary] = useState<FundSummaryDTO | null>(null);
  const [search, setSearch] = useState("");
  const [restrictionFilter, setRestrictionFilter] = useState("ALL");
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<FundResponseDTO | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [listRes, summaryRes] = await Promise.all([
        paginate({ page: 1, limit: 100 }),
        getSummary(),
      ]);
      setItems(listRes.items);
      setSummary(summaryRes);
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal memuat daftar dana ISAK 35",
      );
    }
  }, [paginate, getSummary]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (
        restrictionFilter !== "ALL" &&
        item.restrictionType !== restrictionFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.code.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q)
      );
    });
  }, [items, search, restrictionFilter]);

  const handleCreateFund = async (dto: CreateFundRequestDTO) => {
    try {
      await create(dto);
      showSuccessToast(`Pos dana ${dto.name} berhasil ditambahkan.`);
      setCreateOpen(false);
      await loadData();
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal menambahkan pos dana baru",
      );
    }
  };

  const handleUpdateFund = async (id: string, dto: UpdateFundRequestDTO) => {
    try {
      await update(id, dto);
      showSuccessToast("Nama pos dana berhasil diperbarui.");
      setEditTarget(null);
      await loadData();
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal memperbarui pos dana",
      );
    }
  };

  const handleToggleActive = async (fund: FundResponseDTO) => {
    setTogglingId(fund.id);
    try {
      await update(fund.id, { isActive: !fund.isActive });
      showSuccessToast(
        fund.isActive
          ? `Pos dana ${fund.name} dinonaktifkan.`
          : `Pos dana ${fund.name} diaktifkan kembali.`,
      );
      await loadData();
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal memperbarui status dana",
      );
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Dana ISAK 35
          </h1>
          <p className="text-sm text-slate-600">
            Pemisahan saldo Dana Tidak Terikat (Operasional) dan Dana Terikat
            (Pembangunan, Zakat, &amp; Sosial) secara otonom.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            color="secondary"
            size="sm"
            loading={isLoading}
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() => void loadData()}
            className="min-h-11"
          >
            Muat Ulang
          </Button>
          {allowCreate ? (
            <Button
              type="button"
              variant="filled"
              color="primary"
              size="sm"
              disabled={!isOnline}
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setCreateOpen(true)}
              className="min-h-11"
            >
              Tambah Pos Dana
            </Button>
          ) : null}
        </div>
      </div>

      <FundSummaryCards summary={summary} isLoading={isLoading} />

      <Card
        title="Daftar Pos Dana Masjid"
        subtitle="Seluruh saldo dihitung secara akurat dari jurnal double-entry berstatus POSTED."
      >
        <FundTableView
          items={filteredItems}
          isLoading={isLoading}
          canManage={allowUpdate}
          togglingId={togglingId}
          search={search}
          restrictionFilter={restrictionFilter}
          onSearchChange={setSearch}
          onRestrictionFilterChange={setRestrictionFilter}
          onEditFund={allowUpdate ? setEditTarget : undefined}
          onToggleActive={(fund) => void handleToggleActive(fund)}
        />
      </Card>

      {allowCreate || allowUpdate ? (
        <FundFormModal
          open={createOpen || Boolean(editTarget)}
          initialFund={editTarget}
          isSubmitting={isLoading}
          onClose={() => {
            setCreateOpen(false);
            setEditTarget(null);
          }}
          onSubmit={handleCreateFund}
          onUpdate={handleUpdateFund}
        />
      ) : null}
    </div>
  );
}
