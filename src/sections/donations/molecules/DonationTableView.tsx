"use client";

import { Receipt } from "lucide-react";
import type { DonationResponseDTO } from "@/modules/donations/domain/dto/DonationResponseDTO";
import type { DonationStatus } from "@/modules/donations/domain/entities/DonationEntity";
import { Badge } from "@/shared-ui/components/Badge";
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

export interface DonationTableViewProps {
  readonly items: readonly DonationResponseDTO[];
  readonly isLoading: boolean;
  readonly onOpenReceipt?: (donation: DonationResponseDTO) => void;
}

const STATUS_META: Record<
  DonationStatus,
  { readonly label: string; readonly tone: StatusPillTone }
> = {
  PENDING: { label: "Menunggu", tone: "amber" },
  PAID: { label: "Lunas", tone: "emerald" },
  EXPIRED: { label: "Kedaluwarsa", tone: "slate" },
  FAILED: { label: "Gagal", tone: "red" },
};

export function DonationTableView({
  items,
  isLoading,
  onOpenReceipt,
}: DonationTableViewProps) {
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
        title="Belum ada transaksi donasi"
        description="Riwayat donasi masuk dari jamaah melalui QRIS maupun Virtual Account akan muncul secara otomatis di sini."
      />
    );
  }

  return (
    <Table>
      <TableHead>
        <TableRow>
          <TableHeaderCell>Donatur</TableHeaderCell>
          <TableHeaderCell>Metode</TableHeaderCell>
          <TableHeaderCell align="right">Nominal</TableHeaderCell>
          <TableHeaderCell>Status</TableHeaderCell>
          <TableHeaderCell>Waktu Bayar</TableHeaderCell>
          {onOpenReceipt ? (
            <TableHeaderCell align="right">Kwitansi</TableHeaderCell>
          ) : null}
        </TableRow>
      </TableHead>
      <TableBody>
        {items.map((donation) => {
          const statusMeta = STATUS_META[donation.status];
          return (
            <TableRow key={donation.id}>
              <TableCell>
                <p className="font-semibold text-[var(--color-text-primary)]">
                  {donation.donorName}
                </p>
                {donation.isAnonymous ? (
                  <span className="text-xs text-[var(--color-text-muted)]">
                    Anonim
                  </span>
                ) : null}
              </TableCell>
              <TableCell>
                <Badge color="info" variant="soft">
                  {donation.paymentMethod === "QRIS"
                    ? "QRIS"
                    : "Virtual Account"}
                </Badge>
              </TableCell>
              <TableCell
                align="right"
                className="font-mono font-semibold tabular-nums text-[var(--color-text-primary)]"
              >
                {donation.formattedAmount}
              </TableCell>
              <TableCell>
                <StatusPill tone={statusMeta.tone} label={statusMeta.label} />
              </TableCell>
              <TableCell className="font-mono text-xs tabular-nums text-[var(--color-text-muted)]">
                {donation.paidAt
                  ? new Date(donation.paidAt).toLocaleString("id-ID")
                  : "—"}
              </TableCell>
              {onOpenReceipt ? (
                <TableCell align="right" className="whitespace-nowrap">
                  {donation.status === "PAID" ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      leftIcon={<Receipt className="h-3.5 w-3.5" />}
                      onClick={() => onOpenReceipt(donation)}
                      className="min-h-11"
                    >
                      Kwitansi
                    </Button>
                  ) : (
                    <span className="text-xs text-slate-400">—</span>
                  )}
                </TableCell>
              ) : null}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
