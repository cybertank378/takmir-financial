"use client";

import { ExternalLink, FileText } from "lucide-react";
import { useState } from "react";
import type { JournalEntryResponseDTO } from "@/modules/journals/domain/dto/JournalResponseDTO";
import type { JournalEntryStatus } from "@/modules/journals/domain/entities/JournalEntryEntity";
import { JournalDetailField } from "@/sections/journals/atoms/JournalDetailField";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { formatRupiahInput } from "@/shared-ui/components/CurrencyField";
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

export interface JournalDetailCardProps {
  readonly entry: JournalEntryResponseDTO;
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

export function JournalDetailCard({ entry }: JournalDetailCardProps) {
  const [imagePreviewFailed, setImagePreviewFailed] = useState(false);
  const statusMeta = STATUS_META[entry.status];
  const receiptUrl = entry.receiptDocumentId
    ? `/api/files/${encodeURIComponent(entry.receiptDocumentId)}`
    : null;

  return (
    <div className="space-y-6">
      <Card className="p-4 sm:p-6">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-[var(--color-border)] pb-4">
          <div className="space-y-1">
            <p className="font-mono text-xs font-medium text-[var(--color-text-muted)]">
              {entry.entryNumber}
            </p>
            <h2 className="text-lg font-bold text-[var(--color-text-primary)]">
              {entry.description}
            </h2>
          </div>
          <StatusPill tone={statusMeta.tone} label={statusMeta.label} />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <JournalDetailField
            label="Tanggal Transaksi"
            value={entry.transactionDate}
            mono
            tabularNums
          />
          <JournalDetailField
            label="Total Nominal"
            value={entry.formattedTotalAmount}
            mono
            tabularNums
          />
          <JournalDetailField
            label="Sumber Transaksi"
            value={entry.sourceType}
          />
          <JournalDetailField
            label="Referensi Reversal"
            value={entry.reversedEntryId ?? "—"}
            mono
          />
        </div>

        {entry.status === "REJECTED" && entry.rejectionReason ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900"
          >
            <p className="font-bold text-red-800">Alasan Penolakan Ketua DKM</p>
            <p className="mt-1 leading-relaxed">{entry.rejectionReason}</p>
          </div>
        ) : null}
      </Card>

      <Card className="p-4 sm:p-6">
        <h3 className="mb-4 text-sm font-semibold text-[var(--color-text-primary)]">
          Rincian Baris Pembukuan
        </h3>
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>ID Akun</TableHeaderCell>
              <TableHeaderCell>ID Pos Dana</TableHeaderCell>
              <TableHeaderCell>Catatan</TableHeaderCell>
              <TableHeaderCell align="right">Masuk (Debit)</TableHeaderCell>
              <TableHeaderCell align="right">Keluar (Kredit)</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {entry.lines.map((line, index) => (
              <TableRow key={`${line.accountId}-${line.fundId}-${index}`}>
                <TableCell className="font-mono text-xs">
                  {line.accountId}
                </TableCell>
                <TableCell className="font-mono text-xs">
                  {line.fundId}
                </TableCell>
                <TableCell>{line.memo ?? "—"}</TableCell>
                <TableCell
                  align="right"
                  className="font-mono font-semibold tabular-nums text-emerald-700"
                >
                  {line.debit > 0 ? formatRupiahInput(line.debit) : "—"}
                </TableCell>
                <TableCell
                  align="right"
                  className="font-mono font-semibold tabular-nums text-slate-700"
                >
                  {line.credit > 0 ? formatRupiahInput(line.credit) : "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Card className="p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-emerald-700" />
            <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">
              Bukti Kwitansi / Dokumen Pendukung
            </h3>
          </div>
          {receiptUrl ? (
            <a href={receiptUrl} target="_blank" rel="noopener noreferrer">
              <Button
                type="button"
                variant="outline"
                size="sm"
                rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
                className="min-h-11 sm:min-h-9"
              >
                Buka Dokumen
              </Button>
            </a>
          ) : null}
        </div>

        {receiptUrl ? (
          <div className="overflow-hidden rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-subtle)] p-2">
            {imagePreviewFailed ? (
              <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
                <FileText className="h-8 w-8 text-[var(--color-text-muted)]" />
                <p className="text-sm text-[var(--color-text-secondary)]">
                  Pratinjau gambar tidak tersedia (kemungkinan dokumen PDF).
                  Gunakan tombol &ldquo;Buka Dokumen&rdquo; di atas untuk
                  melihat file.
                </p>
              </div>
            ) : (
              /* biome-ignore lint/performance/noImgElement: private authenticated API stream */
              <img
                src={receiptUrl}
                alt={`Bukti kwitansi ${entry.entryNumber}`}
                onError={() => setImagePreviewFailed(true)}
                className="max-h-96 w-full rounded object-contain"
              />
            )}
          </div>
        ) : (
          <p className="text-sm text-[var(--color-text-muted)]">
            Tidak ada lampiran bukti kwitansi pada transaksi ini.
          </p>
        )}
      </Card>
    </div>
  );
}
