"use client";

import { CheckCircle2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { JournalEntryResponseDTO } from "@/modules/journals/domain/dto/JournalResponseDTO";
import type { BankTransactionResponseDTO } from "@/modules/reconciliation/domain/dto/ReconciliationResponseDTO";
import { useNetworkStatus } from "@/shared/lib/pwa/useNetworkStatus";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Modal } from "@/shared-ui/components/Modal";
import SelectField, {
  type SelectOption,
} from "@/shared-ui/components/SelectField";

export interface MatchingModalProps {
  readonly open: boolean;
  readonly transaction: BankTransactionResponseDTO | null;
  readonly postedJournals: readonly JournalEntryResponseDTO[];
  readonly isSubmitting?: boolean;
  readonly onClose: () => void;
  readonly onConfirmMatch: (
    transactionId: string,
    journalId: string,
  ) => Promise<void>;
}

export function MatchingModal({
  open,
  transaction,
  postedJournals,
  isSubmitting = false,
  onClose,
  onConfirmMatch,
}: MatchingModalProps) {
  const { isOnline } = useNetworkStatus();
  const [selectedJournalId, setSelectedJournalId] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | undefined>(
    undefined,
  );

  useEffect(() => {
    if (open && transaction) {
      setSelectedJournalId(transaction.matchedJournalId ?? "");
      setErrorMessage(undefined);
    }
  }, [open, transaction]);

  const journalOptions = useMemo<readonly SelectOption[]>(() => {
    const mapped = postedJournals
      .filter((journal) => journal.status === "POSTED")
      .map((journal) => ({
        value: journal.id,
        label: `${journal.entryNumber} · ${journal.transactionDate} · ${journal.description} (${journal.formattedTotalAmount})`,
      }));
    return [
      { value: "", label: "-- Pilih Jurnal POSTED yang Cocok --" },
      ...mapped,
    ];
  }, [postedJournals]);

  const handleSubmit = async () => {
    if (!transaction) return;
    if (!selectedJournalId) {
      setErrorMessage("Silakan pilih jurnal POSTED terlebih dahulu.");
      return;
    }

    setErrorMessage(undefined);
    await onConfirmMatch(transaction.id, selectedJournalId);
  };

  return (
    <Modal open={open} onClose={onClose} title="Cocokkan Transaksi Mutasi Bank">
      {transaction && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs text-slate-500">
                {transaction.transactionDate}
              </span>
              <Badge color="primary" variant="soft">
                {transaction.formattedAmount}
              </Badge>
            </div>
            <p className="mt-1.5 font-semibold text-slate-900">
              {transaction.description}
            </p>
            {transaction.referenceCode && (
              <p className="mt-0.5 font-mono text-xs text-slate-500">
                Ref: {transaction.referenceCode}
              </p>
            )}
          </div>

          <SelectField
            label="Pilih Jurnal POSTED"
            options={journalOptions}
            value={selectedJournalId}
            onChange={(e) => {
              setSelectedJournalId(e.target.value);
              setErrorMessage(undefined);
            }}
            error={errorMessage}
            helperText="Hanya jurnal berstatus POSTED yang dapat digunakan untuk rekonsiliasi bank."
          />

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="min-h-11"
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="primary"
              loading={isSubmitting}
              disabled={!isOnline || !selectedJournalId || isSubmitting}
              leftIcon={<CheckCircle2 className="h-4 w-4" />}
              onClick={() => void handleSubmit()}
              className="min-h-11"
            >
              Konfirmasi Rekonsiliasi
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
