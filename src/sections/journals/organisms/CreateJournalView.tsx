"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { AccountResponseDTO } from "@/modules/accounts/domain/dto/AccountResponseDTO";
import { useAccountsApi } from "@/modules/accounts/presentation/hooks/useAccountsApi";
import { useFileApi } from "@/modules/files/presentation/hooks/useFileApi";
import type { FundResponseDTO } from "@/modules/funds/domain/dto/FundResponseDTO";
import { useFundsApi } from "@/modules/funds/presentation/hooks/useFundsApi";
import type {
  CreateJournalRequestDTO,
  JournalTransactionType,
} from "@/modules/journals/domain/dto/JournalRequestDTO";
import { useJournalApi } from "@/modules/journals/presentation/hooks/useJournalApi";
import { JournalFormView } from "@/sections/journals/molecules/JournalFormView";
import { PROTECTED_ROUTES } from "@/shared/constants/routes";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import Skeleton from "@/shared-ui/components/Skeleton";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

function resolveInitialType(
  actionParam: string | null,
): JournalTransactionType {
  const normalized = actionParam?.toLowerCase();
  if (normalized === "expense") return "EXPENSE";
  if (normalized === "transfer") return "TRANSFER";
  return "INCOME";
}

export interface CreateJournalViewProps {
  readonly isDraftOnly?: boolean;
}

export function CreateJournalView({
  isDraftOnly: forceDraftOnly = false,
}: CreateJournalViewProps = {}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialType = resolveInitialType(searchParams.get("action"));
  const isDraftOnly = forceDraftOnly || searchParams.get("mode") === "draft";

  const { paginate: paginateFunds } = useFundsApi();
  const { paginate: paginateAccounts } = useAccountsApi();
  const { uploadReceipt, isUploading } = useFileApi();
  const { create, isLoading: isCreating } = useJournalApi();
  const isSubmitting = isUploading || isCreating;

  const [funds, setFunds] = useState<readonly FundResponseDTO[]>([]);
  const [accounts, setAccounts] = useState<readonly AccountResponseDTO[]>([]);
  const [isLoadingMaster, setIsLoadingMaster] = useState(true);

  useEffect(() => {
    let active = true;
    const loadMasterData = async () => {
      setIsLoadingMaster(true);
      try {
        const [fundsRes, accountsRes] = await Promise.all([
          paginateFunds({ page: 1, limit: 100 }),
          paginateAccounts({ page: 1, limit: 200 }),
        ]);
        if (!active) return;
        setFunds(fundsRes.items);
        setAccounts(accountsRes.items);
      } catch (err) {
        if (!active) return;
        showErrorToast(
          err instanceof Error
            ? err.message
            : "Gagal memuat daftar pos dana dan akun.",
        );
      } finally {
        if (active) setIsLoadingMaster(false);
      }
    };

    void loadMasterData();
    return () => {
      active = false;
    };
  }, [paginateAccounts, paginateFunds]);

  const handleSubmit = async (
    payload: CreateJournalRequestDTO,
    receiptFile: File | null,
  ) => {
    try {
      let receiptDocumentId = payload.receiptDocumentId;
      if (receiptFile) {
        const uploaded = await uploadReceipt(receiptFile);
        receiptDocumentId = uploaded.documentId;
      }

      const created = await create({
        ...payload,
        receiptDocumentId,
      });
      showSuccessToast(
        created.status === "PENDING_APPROVAL"
          ? `Transaksi ${created.entryNumber} tersimpan dan menunggu persetujuan Ketua DKM.`
          : `Transaksi ${created.entryNumber} berhasil dicatat.`,
      );
      router.push(PROTECTED_ROUTES.JOURNALS);
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal menyimpan transaksi.",
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[var(--color-text-primary)] sm:text-2xl">
            Catat Transaksi Keuangan
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Pilih jenis transaksi di bawah ini. Sistem otomatis menyusun jurnal
            berpasangan sesuai standar ISAK 35.
          </p>
        </div>

        <Link href={PROTECTED_ROUTES.JOURNALS} className="w-full sm:w-auto">
          <Button
            type="button"
            variant="outline"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            className="min-h-11 w-full sm:w-auto"
          >
            Kembali ke Daftar
          </Button>
        </Link>
      </div>

      {isLoadingMaster ? (
        <Card className="space-y-4 p-6">
          <Skeleton height={44} />
          <Skeleton height={44} />
          <Skeleton height={44} />
        </Card>
      ) : (
        <JournalFormView
          initialType={initialType}
          isDraftOnly={isDraftOnly}
          funds={funds}
          accounts={accounts}
          isSubmitting={isSubmitting}
          onSubmit={handleSubmit}
          onCancel={() => router.push(PROTECTED_ROUTES.JOURNALS)}
        />
      )}
    </div>
  );
}
