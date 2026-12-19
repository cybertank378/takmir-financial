"use client";

import { Plus, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { CreateAccountRequestDTO } from "@/modules/accounts/domain/dto/AccountRequestDTO";
import type { AccountResponseDTO } from "@/modules/accounts/domain/dto/AccountResponseDTO";
import { useAccountsApi } from "@/modules/accounts/presentation/hooks/useAccountsApi";
import type { FundResponseDTO } from "@/modules/funds/domain/dto/FundResponseDTO";
import { useFundsApi } from "@/modules/funds/presentation/hooks/useFundsApi";
import { AccountTableView } from "@/sections/accounts/molecules/AccountTableView";
import { CreateAccountModal } from "@/sections/accounts/molecules/CreateAccountModal";
import { useNetworkStatus } from "@/shared/lib/pwa/useNetworkStatus";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { Modal } from "@/shared-ui/components/Modal";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export interface AccountsViewProps {
  readonly canManage?: boolean;
  readonly canCreate?: boolean;
  readonly canDeactivate?: boolean;
}

export function AccountsView({
  canManage = false,
  canCreate,
  canDeactivate,
}: AccountsViewProps) {
  const allowCreate = canCreate ?? canManage;
  const allowDeactivate = canDeactivate ?? canManage;
  const { isOnline } = useNetworkStatus();
  const { paginate, create, deactivate, isLoading } = useAccountsApi();
  const { paginate: paginateFunds } = useFundsApi();

  const [items, setItems] = useState<AccountResponseDTO[]>([]);
  const [funds, setFunds] = useState<FundResponseDTO[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [fundFilter, setFundFilter] = useState("ALL");
  const [createOpen, setCreateOpen] = useState(false);
  const [deactivateTarget, setDeactivateTarget] =
    useState<AccountResponseDTO | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [accountsRes, fundsRes] = await Promise.all([
        paginate({ page: 1, limit: 200 }),
        paginateFunds({ page: 1, limit: 100 }),
      ]);
      setItems(accountsRes.items);
      setFunds(fundsRes.items);
    } catch (err) {
      showErrorToast(
        err instanceof Error
          ? err.message
          : "Gagal memuat daftar Chart of Accounts (COA)",
      );
    }
  }, [paginate, paginateFunds]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== "ALL" && item.accountType !== typeFilter) {
        return false;
      }
      if (fundFilter !== "ALL" && item.fundId !== fundFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.code.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q)
      );
    });
  }, [items, search, typeFilter, fundFilter]);

  const handleCreate = async (dto: CreateAccountRequestDTO) => {
    try {
      await create(dto);
      showSuccessToast("Akun COA berhasil ditambahkan.");
      setCreateOpen(false);
      await loadData();
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal menambahkan akun COA",
      );
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!deactivateTarget) return;
    try {
      await deactivate(deactivateTarget.id);
      showSuccessToast(
        `Akun ${deactivateTarget.code} · ${deactivateTarget.name} dinonaktifkan.`,
      );
      setDeactivateTarget(null);
      await loadData();
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal menonaktifkan akun COA",
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Bagan Akun (Chart of Accounts)
          </h1>
          <p className="text-sm text-slate-600">
            Struktur akun Aset, Liabilitas, Aset Neto, Penghasilan, dan Beban
            berbasis ISAK 35.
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
              Tambah Akun
            </Button>
          ) : null}
        </div>
      </div>

      <Card
        title="Daftar Akun Pembukuan Masjid"
        subtitle="Akun sistem tidak dapat dihapus untuk menjaga keutuhan jejak audit double-entry."
      >
        <AccountTableView
          items={filteredItems}
          funds={funds}
          isLoading={isLoading}
          canManage={allowDeactivate}
          search={search}
          typeFilter={typeFilter}
          fundFilter={fundFilter}
          onSearchChange={setSearch}
          onTypeFilterChange={setTypeFilter}
          onFundFilterChange={setFundFilter}
          onRequestDeactivate={setDeactivateTarget}
        />
      </Card>

      {allowCreate ? (
        <CreateAccountModal
          open={createOpen}
          funds={funds}
          isSubmitting={isLoading}
          onClose={() => setCreateOpen(false)}
          onSubmit={handleCreate}
        />
      ) : null}

      {allowDeactivate ? (
        <Modal
          open={Boolean(deactivateTarget)}
          onClose={() => setDeactivateTarget(null)}
          title="Nonaktifkan Akun COA"
          size="sm"
        >
          <div className="space-y-4 text-sm text-slate-600">
            <p>
              Akun{" "}
              <strong className="text-slate-900">
                {deactivateTarget?.code} · {deactivateTarget?.name}
              </strong>{" "}
              akan dinonaktifkan (bukan dihapus permanen) agar histori jurnal
              tetap utuh.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                color="secondary"
                onClick={() => setDeactivateTarget(null)}
                className="min-h-11"
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="filled"
                color="error"
                loading={isLoading}
                disabled={!isOnline || isLoading}
                onClick={() => void handleConfirmDeactivate()}
                className="min-h-11"
              >
                Ya, Nonaktifkan
              </Button>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
