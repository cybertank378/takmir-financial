"use client";

import { CheckCircle2, Eye, RotateCcw, Send, XCircle } from "lucide-react";
import Link from "next/link";
import type { JournalEntryResponseDTO } from "@/modules/journals/domain/dto/JournalResponseDTO";
import type { JournalEntryStatus } from "@/modules/journals/domain/entities/JournalEntryEntity";
import { PROTECTED_ROUTES } from "@/shared/constants/routes";
import { Button } from "@/shared-ui/components/Button";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import Skeleton from "@/shared-ui/components/Skeleton";
import {
  StatusPill,
  type StatusPillTone,
} from "@/shared-ui/components/StatusPill";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/shared-ui/components/Table";

export interface JournalTableViewProps {
  readonly items: readonly JournalEntryResponseDTO[];
  readonly isLoading: boolean;
  readonly canApprove: boolean;
  readonly canReverse: boolean;
  readonly canSubmitDraft?: boolean;
  readonly onApprove: (entry: JournalEntryResponseDTO) => void;
  readonly onRequestReject?: (entry: JournalEntryResponseDTO) => void;
  readonly onSubmitDraft?: (entry: JournalEntryResponseDTO) => void;
  readonly onRequestReverse: (entry: JournalEntryResponseDTO) => void;
  readonly approvingId?: string | null;
  readonly submittingDraftId?: string | null;
}

const STATUS_META: Record<
  JournalEntryStatus,
  { readonly label: string; readonly tone: StatusPillTone }
> = {
  DRAFT: { label: "Draft", tone: "slate" },
  PENDING_APPROVAL: { label: "Menunggu Persetujuan", tone: "amber" },
  POSTED: { label: "Tercatat", tone: "emerald" },
  REJECTED: { label: "Ditolak", tone: "red" },
};

const SOURCE_LABELS: Record<string, string> = {
  INCOME: "Pemasukan",
  EXPENSE: "Pengeluaran",
  TRANSFER: "Pindah Buku",
  DONATION: "Donasi QRIS",
  REVERSAL: "Jurnal Pembalik",
  MANUAL: "Manual",
};

export function JournalTableView({
  items,
  isLoading,
  canApprove,
  canReverse,
  canSubmitDraft = false,
  onApprove,
  onRequestReject,
  onSubmitDraft,
  onRequestReverse,
  approvingId,
  submittingDraftId,
}: JournalTableViewProps) {
  if (isLoading) {
    return (
      <div className="space-y-3 p-4">
        <Skeleton height={44} />
        <Skeleton height={44} />
        <Skeleton height={44} />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title="Belum ada catatan transaksi"
        description="Catat pemasukan, pengeluaran, atau pindah buku kas masjid untuk mulai menyusun laporan keuangan ISAK 35."
      />
    );
  }

  return (
    <Table>
      <TableHead>
        <TableRow>
          <TableHeaderCell>Tanggal & Nomor</TableHeaderCell>
          <TableHeaderCell>Keterangan</TableHeaderCell>
          <TableHeaderCell>Jenis</TableHeaderCell>
          <TableHeaderCell align="right">Nominal</TableHeaderCell>
          <TableHeaderCell>Status</TableHeaderCell>
          <TableHeaderCell align="right">Aksi</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {items.map((entry) => {
          const statusMeta = STATUS_META[entry.status];
          const showApprove = canApprove && entry.status === "PENDING_APPROVAL";
          const showReverse =
            canReverse && entry.status === "POSTED" && !entry.reversedEntryId;

          return (
            <TableRow key={entry.id}>
              <TableCell>
                <div className="font-mono text-xs font-semibold tabular-nums text-[var(--color-text-primary)]">
                  {entry.transactionDate}
                </div>
                <div className="font-mono text-xs text-[var(--color-text-muted)]">
                  {entry.entryNumber}
                </div>
              </TableCell>
              <TableCell>
                <p className="max-w-xs truncate font-medium text-[var(--color-text-primary)]">
                  {entry.description}
                </p>
                {entry.reversedEntryId ? (
                  <p className="text-xs text-amber-700">
                    Membalik jurnal #{entry.reversedEntryId}
                  </p>
                ) : null}
              </TableCell>
              <TableCell>
                <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                  {SOURCE_LABELS[entry.sourceType] ?? entry.sourceType}
                </span>
              </TableCell>
              <TableCell
                align="right"
                className="font-mono font-semibold tabular-nums text-[var(--color-text-primary)]"
              >
                {entry.formattedTotalAmount}
              </TableCell>
              <TableCell>
                <StatusPill tone={statusMeta.tone} label={statusMeta.label} />
              </TableCell>
              <TableCell align="right">
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <Link href={`${PROTECTED_ROUTES.JOURNALS}/${entry.id}`}>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      leftIcon={<Eye className="h-3.5 w-3.5" />}
                      className="min-h-11 sm:min-h-9"
                    >
                      Detail
                    </Button>
                  </Link>

                  {canSubmitDraft &&
                  onSubmitDraft &&
                  entry.status === "DRAFT" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="filled"
                      color="primary"
                      loading={submittingDraftId === entry.id}
                      leftIcon={<Send className="h-3.5 w-3.5" />}
                      onClick={() => onSubmitDraft(entry)}
                      className="min-h-11 sm:min-h-9"
                    >
                      Ajukan / Posting Draft
                    </Button>
                  ) : null}

                  {showApprove ? (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="filled"
                        color="primary"
                        loading={approvingId === entry.id}
                        leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                        onClick={() => onApprove(entry)}
                        className="min-h-11 sm:min-h-9"
                      >
                        Approve
                      </Button>
                      {onRequestReject ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          color="error"
                          leftIcon={<XCircle className="h-3.5 w-3.5" />}
                          onClick={() => onRequestReject(entry)}
                          className="min-h-11 sm:min-h-9"
                        >
                          Tolak
                        </Button>
                      ) : null}
                    </>
                  ) : null}

                  {showReverse ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      color="error"
                      leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                      onClick={() => onRequestReverse(entry)}
                      className="min-h-11 sm:min-h-9"
                    >
                      Koreksi / Reversal
                    </Button>
                  ) : null}
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
