"use client";

import { Plus, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { JournalEntryResponseDTO } from "@/modules/journals/domain/dto/JournalResponseDTO";
import type { JournalEntryStatus } from "@/modules/journals/domain/entities/JournalEntryEntity";
import { useJournalApi } from "@/modules/journals/presentation/hooks/useJournalApi";
import { JournalTableView } from "@/sections/journals/molecules/JournalTableView";
import { RejectJournalModal } from "@/sections/journals/molecules/RejectJournalModal";
import type { RbacRole } from "@/security/rbacConfig";
import { PROTECTED_ROUTES } from "@/shared/constants/routes";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { Modal } from "@/shared-ui/components/Modal";
import Pagination from "@/shared-ui/components/Pagination";
import SelectField, {
  type SelectOption,
} from "@/shared-ui/components/SelectField";
import TextField from "@/shared-ui/components/TextField";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

export interface JournalViewProps {
  readonly role?: RbacRole;
}

const STATUS_OPTIONS: readonly SelectOption[] = [
  { value: "", label: "Semua Status" },
  { value: "POSTED", label: "Tercatat (Posted)" },
  { value: "PENDING_APPROVAL", label: "Menunggu Persetujuan" },
  { value: "DRAFT", label: "Draft" },
  { value: "REJECTED", label: "Ditolak" },
];

const PAGE_LIMIT = 15;

export function JournalView({ role }: JournalViewProps) {
  const { paginate, approve, submitDraft, rejectJournal, reverse, isLoading } =
    useJournalApi();
  const [items, setItems] = useState<readonly JournalEntryResponseDTO[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [submittingDraftId, setSubmittingDraftId] = useState<string | null>(
    null,
  );
  const [rejectTarget, setRejectTarget] =
    useState<JournalEntryResponseDTO | null>(null);
  const [isRejecting, setIsRejecting] = useState(false);
  const [reverseTarget, setReverseTarget] =
    useState<JournalEntryResponseDTO | null>(null);
  const [reverseReason, setReverseReason] = useState("");
  const [reverseError, setReverseError] = useState<string | undefined>();
  const [isReversing, setIsReversing] = useState(false);

  const canCreate = role === "OWNER" || role === "TREASURER";
  const canApprove = role === "OWNER";
  const canReverse = role === "OWNER" || role === "TREASURER";
  const canSubmitDraft = role === "OWNER" || role === "TREASURER";

  const loadJournals = useCallback(async () => {
    try {
      const response = await paginate({
        page,
        limit: PAGE_LIMIT,
        search: search.trim() || undefined,
        status: (statusFilter || undefined) as JournalEntryStatus | undefined,
      });
      setItems(response.items);
      setTotalItems(response.pagination?.total ?? response.items.length);
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal memuat daftar transaksi.",
      );
    }
  }, [page, paginate, search, statusFilter]);

  useEffect(() => {
    void loadJournals();
  }, [loadJournals]);

  const handleApprove = async (entry: JournalEntryResponseDTO) => {
    setApprovingId(entry.id);
    try {
      await approve(entry.id);
      showSuccessToast(`Transaksi ${entry.entryNumber} berhasil disetujui.`);
      await loadJournals();
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal menyetujui transaksi.",
      );
    } finally {
      setApprovingId(null);
    }
  };

  const handleSubmitDraft = async (entry: JournalEntryResponseDTO) => {
    setSubmittingDraftId(entry.id);
    try {
      await submitDraft(entry.id);
      showSuccessToast(
        `Draft ${entry.entryNumber} berhasil diajukan/diposting.`,
      );
      await loadJournals();
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal memposting draft jurnal.",
      );
    } finally {
      setSubmittingDraftId(null);
    }
  };

  const handleConfirmReject = async (reason: string) => {
    if (!rejectTarget) return;
    setIsRejecting(true);
    try {
      await rejectJournal(rejectTarget.id, reason);
      showSuccessToast(`Pengajuan ${rejectTarget.entryNumber} ditolak.`);
      setRejectTarget(null);
      await loadJournals();
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal menolak transaksi.",
      );
    } finally {
      setIsRejecting(false);
    }
  };

  const handleConfirmReverse = async () => {
    if (!reverseTarget) return;
    if (reverseReason.trim().length < 5) {
      setReverseError("Alasan koreksi/reversal minimal 5 karakter.");
      return;
    }

    setIsReversing(true);
    setReverseError(undefined);
    try {
      await reverse(reverseTarget.id, { reason: reverseReason.trim() });
      showSuccessToast(
        `Jurnal pembalik untuk ${reverseTarget.entryNumber} berhasil dibuat.`,
      );
      setReverseTarget(null);
      setReverseReason("");
      await loadJournals();
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal membuat jurnal pembalik.",
      );
    } finally {
      setIsReversing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-[var(--color-text-primary)] sm:text-2xl">
            Buku Kas &amp; Jurnal Transaksi
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Pencatatan pemasukan, pengeluaran, dan pindah buku kas masjid
            berbasis ISAK 35.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button
            type="button"
            variant="outline"
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() => void loadJournals()}
            disabled={isLoading}
            className="min-h-11 w-full sm:w-auto"
          >
            Muat Ulang
          </Button>
          {canCreate ? (
            <Link
              href={`${PROTECTED_ROUTES.JOURNALS}/create`}
              className="w-full sm:w-auto"
            >
              <Button
                type="button"
                variant="filled"
                color="primary"
                leftIcon={<Plus className="h-4 w-4" />}
                className="min-h-11 w-full sm:w-auto"
              >
                Catat Transaksi
              </Button>
            </Link>
          ) : null}
        </div>
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <TextField
              label="Cari Keterangan / Nomor"
              placeholder="Cari infak, listrik, nomor jurnal..."
              value={search}
              onChange={(event) => {
                setPage(1);
                setSearch(event.target.value);
              }}
            />
          </div>
          <SelectField
            label="Status Transaksi"
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(event) => {
              setPage(1);
              setStatusFilter(event.target.value);
            }}
          />
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        <JournalTableView
          items={items}
          isLoading={isLoading}
          canApprove={canApprove}
          canReverse={canReverse}
          canSubmitDraft={canSubmitDraft}
          onApprove={(entry) => void handleApprove(entry)}
          onRequestReject={setRejectTarget}
          onSubmitDraft={(entry) => void handleSubmitDraft(entry)}
          onRequestReverse={(entry) => {
            setReverseTarget(entry);
            setReverseReason("");
            setReverseError(undefined);
          }}
          approvingId={approvingId}
          submittingDraftId={submittingDraftId}
        />

        {totalItems > 0 ? (
          <div className="border-t border-[var(--color-border)] px-4 py-2">
            <Pagination
              currentPage={page}
              totalItems={totalItems}
              itemsPerPage={PAGE_LIMIT}
              onPageChangeAction={setPage}
            />
          </div>
        ) : null}
      </Card>

      <RejectJournalModal
        open={Boolean(rejectTarget)}
        entryNumber={rejectTarget?.entryNumber}
        description={rejectTarget?.description}
        isSubmitting={isRejecting}
        onClose={() => setRejectTarget(null)}
        onConfirm={handleConfirmReject}
      />

      <Modal
        open={Boolean(reverseTarget)}
        onClose={() => {
          if (!isReversing) {
            setReverseTarget(null);
            setReverseReason("");
            setReverseError(undefined);
          }
        }}
        title="Konfirmasi Koreksi / Jurnal Pembalik"
        subtitle={
          reverseTarget
            ? `Transaksi ${reverseTarget.entryNumber} (${reverseTarget.formattedTotalAmount}) tidak dapat dihapus permanen. Sistem akan membuat jurnal pembalik otomatis.`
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
            placeholder="Contoh: Salah input nominal, seharusnya Rp 1.500.000"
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
