"use client";

import { XCircle } from "lucide-react";
import { useState } from "react";
import { useNetworkStatus } from "@/shared/lib/pwa/useNetworkStatus";
import { Button } from "@/shared-ui/components/Button";
import { Modal } from "@/shared-ui/components/Modal";
import TextAreaField from "@/shared-ui/components/TextAreaField";

export interface RejectJournalModalProps {
  readonly open: boolean;
  readonly entryNumber?: string | null;
  readonly description?: string | null;
  readonly isSubmitting?: boolean;
  readonly onClose: () => void;
  readonly onConfirm: (reason: string) => Promise<void>;
}

export function RejectJournalModal({
  open,
  entryNumber,
  description,
  isSubmitting = false,
  onClose,
  onConfirm,
}: RejectJournalModalProps) {
  const { isOnline } = useNetworkStatus();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | undefined>();

  const handleClose = () => {
    if (isSubmitting) return;
    setError(undefined);
    setReason("");
    onClose();
  };

  const handleConfirm = async () => {
    const trimmed = reason.trim();
    if (trimmed.length < 5) {
      setError("Alasan penolakan minimal 5 karakter.");
      return;
    }
    if (trimmed.length > 300) {
      setError("Alasan penolakan maksimal 300 karakter.");
      return;
    }
    setError(undefined);
    await onConfirm(trimmed);
    setReason("");
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Tolak Pengajuan Pengeluaran"
      subtitle="Pengajuan akan berstatus Ditolak (REJECTED) dengan catatan alasan tetap tersimpan di jejak audit."
      size="sm"
    >
      <div className="space-y-4">
        {entryNumber || description ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
            {entryNumber ? (
              <p className="font-mono font-semibold text-slate-900">
                {entryNumber}
              </p>
            ) : null}
            {description ? <p className="mt-0.5">{description}</p> : null}
          </div>
        ) : null}

        <TextAreaField
          label="Alasan Penolakan"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Contoh: Nominal tidak sesuai kwitansi lampiran, mohon unggah ulang bukti yang valid."
          maxLength={300}
          maxLengthValue={300}
          showCounter
          error={error}
          disabled={isSubmitting}
          required
        />

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <Button
            type="button"
            variant="outline"
            color="secondary"
            onClick={handleClose}
            disabled={isSubmitting}
            className="min-h-11"
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="filled"
            color="error"
            loading={isSubmitting}
            disabled={!isOnline || isSubmitting}
            leftIcon={<XCircle className="h-4 w-4" />}
            onClick={() => void handleConfirm()}
            className="min-h-11"
          >
            Tolak Pengajuan
          </Button>
        </div>
      </div>
    </Modal>
  );
}
