"use client";

import { ArrowLeft, CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { JournalEntryResponseDTO } from "@/modules/journals/domain/dto/JournalResponseDTO";
import { useJournalApi } from "@/modules/journals/presentation/hooks/useJournalApi";
import { JournalDetailCard } from "@/sections/journals/molecules/JournalDetailCard";
import { RejectJournalModal } from "@/sections/journals/molecules/RejectJournalModal";
import type { RbacRole } from "@/security/rbacConfig";
import { PROTECTED_ROUTES } from "@/shared/constants/routes";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import { Modal } from "@/shared-ui/components/Modal";
import Skeleton from "@/shared-ui/components/Skeleton";
import TextField from "@/shared-ui/components/TextField";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export interface JournalDetailViewProps {
  readonly id: string;
  readonly role?: RbacRole;
}

export function JournalDetailView({ id, role }: JournalDetailViewProps) {
  const { getById, approve, rejectJournal, reverse, isLoading } =
    useJournalApi();
  const [entry, setEntry] = useState<JournalEntryResponseDTO | null>(null);
  const [isApproving, setIsApproving] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [reverseModalOpen, setReverseModalOpen] = useState(false);
  const [reverseReason, setReverseReason] = useState("");
  const [reverseError, setReverseError] = useState<string | undefined>();
  const [isReversing, setIsReversing] = useState(false);

  const canApprove = role === "OWNER";
  const canReverse = role === "OWNER" || role === "TREASURER";

  const loadDetail = useCallback(async () => {
    try {
      const data = await getById(id);
      setEntry(data);
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal memuat detail transaksi.",
      );
    }
  }, [getById, id]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleApprove = async () => {
    if (!entry) return;
    setIsApproving(true);
    try {
      const updated = await approve(entry.id);
      setEntry(updated);
      showSuccessToast(`Transaksi ${updated.entryNumber} berhasil disetujui.`);
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal menyetujui transaksi.",
      );
    } finally {
      setIsApproving(false);
    }
  };

  const handleConfirmReject = async (reason: string) => {
    if (!entry) return;
    setIsRejecting(true);
    try {
      const updated = await rejectJournal(entry.id, reason);
      setEntry(updated);
      setRejectModalOpen(false);
      showSuccessToast(`Transaksi ${updated.entryNumber} ditolak.`);
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal menolak transaksi.",
      );
    } finally {
      setIsRejecting(false);
    }
  };

  const handleConfirmReverse = async () => {
    if (!entry) return;
    if (reverseReason.trim().length < 5) {
      setReverseError("Alasan koreksi/reversal minimal 5 karakter.");
      return;
    }

    setIsReversing(true);
    setReverseError(undefined);
    try {
      await reverse(entry.id, { reason: reverseReason.trim() });
      showSuccessToast(
        `Jurnal pembalik untuk ${entry.entryNumber} berhasil dibuat.`,
      );
      setReverseModalOpen(false);
      setReverseReason("");
      await loadDetail();
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal membuat jurnal pembalik.",
      );
    } finally {
      setIsReversing(false);
    }
  };

  const showApprove =
    Boolean(entry) && canApprove && entry?.status === "PENDING_APPROVAL";
  const showReverse =
    Boolean(entry) &&
    canReverse &&
    entry?.status === "POSTED" &&
    !entry?.reversedEntryId;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link href={PROTECTED_ROUTES.JOURNALS} className="w-full sm:w-auto">
          <Button
            type="button"
            variant="outline"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
            className="min-h-11 w-full sm:w-auto"
          >
            Kembali ke Jurnal
          </Button>
        </Link>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {showApprove ? (
            <>
              <Button
                type="button"
                variant="filled"
                color="primary"
                loading={isApproving}
                leftIcon={<CheckCircle2 className="h-4 w-4" />}
                onClick={() => void handleApprove()}
                className="min-h-11 w-full sm:w-auto"
              >
                Approve Transaksi
              </Button>
              <Button
                type="button"
                variant="outline"
                color="error"
                leftIcon={<XCircle className="h-4 w-4" />}
                onClick={() => setRejectModalOpen(true)}
                className="min-h-11 w-full sm:w-auto"
              >
                Tolak
              </Button>
            </>
          ) : null}

          {showReverse ? (
            <Button
              type="button"
              variant="outline"
              color="error"
              leftIcon={<RotateCcw className="h-4 w-4" />}
              onClick={() => {
                setReverseModalOpen(true);
                setReverseReason("");
                setReverseError(undefined);
              }}
              className="min-h-11 w-full sm:w-auto"
            >
              Koreksi / Reversal
            </Button>
          ) : null}
        </div>
      </div>

      {isLoading && !entry ? (
        <Card className="space-y-4 p-6">
          <Skeleton height={32} />
          <Skeleton height={80} />
          <Skeleton height={160} />
        </Card>
      ) : entry ? (
        <JournalDetailCard entry={entry} />
      ) : (
        <Card className="p-6">
          <EmptyState
            title="Transaksi tidak ditemukan"
            description="Jurnal yang Anda cari tidak tersedia atau tidak berada pada masjid aktif."
          />
        </Card>
      )}

      <RejectJournalModal
        open={rejectModalOpen}
        entryNumber={entry?.entryNumber}
        description={entry?.description}
        isSubmitting={isRejecting}
        onClose={() => setRejectModalOpen(false)}
        onConfirm={handleConfirmReject}
      />

      <Modal
        open={reverseModalOpen}
        onClose={() => {
          if (!isReversing) {
            setReverseModalOpen(false);
            setReverseReason("");
            setReverseError(undefined);
          }
        }}
        title="Konfirmasi Koreksi / Jurnal Pembalik"
        subtitle={
          entry
            ? `Transaksi ${entry.entryNumber} (${entry.formattedTotalAmount}) berstatus POSTED dan tidak dapat dihapus permanen. Sistem akan menerbitkan jurnal pembalik.`
            : undefined
        }
        submitText="Buat Jurnal Pembalik"
        cancelText="Batal"
        submitColor="error"
        submitLoading={isReversing}
        onSubmit={() => void handleConfirmReverse()}
      >
        <div className="space-y-4">
          <TextField
            label="Alasan Koreksi / Reversal"
            placeholder="Jelaskan alasan koreksi jurnal..."
            value={reverseReason}
            onChange={(event) => {
              setReverseReason(event.target.value);
              setReverseError(undefined);
            }}
            error={reverseError}
            disabled={isReversing}
          />
        </div>
      </Modal>
    </div>
  );
}
