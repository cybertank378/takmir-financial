"use client";

import type { PledgeResponseDTO } from "@/modules/donations/domain/dto/DonationResponseDTO";
import type {
  PledgeFrequency,
  PledgeStatus,
} from "@/modules/donations/domain/entities/PledgeEntity";
import { Badge } from "@/shared-ui/components/Badge";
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

export interface PledgeTableViewProps {
  readonly items: readonly PledgeResponseDTO[];
  readonly isLoading: boolean;
}

const FREQUENCY_LABEL: Record<PledgeFrequency, string> = {
  WEEKLY: "Mingguan",
  MONTHLY: "Bulanan",
  YEARLY: "Tahunan",
};

const STATUS_META: Record<
  PledgeStatus,
  { readonly label: string; readonly tone: StatusPillTone }
> = {
  ACTIVE: { label: "Aktif", tone: "emerald" },
  PAUSED: { label: "Dijeda", tone: "amber" },
  COMPLETED: { label: "Selesai", tone: "slate" },
};

export function PledgeTableView({ items, isLoading }: PledgeTableViewProps) {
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
        title="Belum ada ikrar donasi rutin"
        description="Catat komitmen donatur tetap mingguan, bulanan, atau tahunan untuk memudahkan pemantauan."
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell>Donatur Tetap</TableHeaderCell>
            <TableHeaderCell>Frekuensi</TableHeaderCell>
            <TableHeaderCell align="right">Nominal Ikrar</TableHeaderCell>
            <TableHeaderCell>Jatuh Tempo Berikutnya</TableHeaderCell>
            <TableHeaderCell>Status</TableHeaderCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {items.map((pledge) => {
            const statusMeta = STATUS_META[pledge.status];
            return (
              <TableRow key={pledge.id}>
                <TableCell>
                  <p className="font-semibold text-[var(--color-text-primary)]">
                    {pledge.donorName}
                  </p>
                  {pledge.donorContact ? (
                    <span className="text-xs text-[var(--color-text-muted)]">
                      {pledge.donorContact}
                    </span>
                  ) : null}
                </TableCell>
                <TableCell>
                  <Badge color="info" variant="soft">
                    {FREQUENCY_LABEL[pledge.frequency]}
                  </Badge>
                </TableCell>
                <TableCell
                  align="right"
                  className="font-mono font-semibold tabular-nums text-[var(--color-text-primary)]"
                >
                  {pledge.formattedAmount}
                </TableCell>
                <TableCell className="whitespace-nowrap font-mono text-xs tabular-nums text-[var(--color-text-muted)]">
                  {pledge.nextDueDate}
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  <StatusPill tone={statusMeta.tone} label={statusMeta.label} />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
