"use client";

import { Link2, Search } from "lucide-react";
import type { BankTransactionResponseDTO } from "@/modules/reconciliation/domain/dto/ReconciliationResponseDTO";
import type { BankTransactionStatus } from "@/modules/reconciliation/domain/entities/BankTransactionEntity";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import Skeleton from "@/shared-ui/components/Skeleton";
import { StatusPill } from "@/shared-ui/components/StatusPill";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/shared-ui/components/Table";
import Tabs, { type TabItem } from "@/shared-ui/components/Tabs";
import TextField from "@/shared-ui/components/TextField";

export type ReconciliationStatusFilter = "ALL" | BankTransactionStatus;

const STATUS_TABS: readonly TabItem<ReconciliationStatusFilter>[] = [
  { value: "ALL", label: <span className="whitespace-nowrap">Semua</span> },
  {
    value: "PENDING",
    label: <span className="whitespace-nowrap">Pending</span>,
  },
  {
    value: "MATCHED",
    label: <span className="whitespace-nowrap">Matched</span>,
  },
  {
    value: "RECONCILED",
    label: <span className="whitespace-nowrap">Reconciled</span>,
  },
];

function getStatusPillProps(status: BankTransactionStatus): {
  label: string;
  tone: "emerald" | "amber" | "slate" | "blue";
} {
  switch (status) {
    case "RECONCILED":
      return { label: "Reconciled", tone: "emerald" };
    case "MATCHED":
      return { label: "Matched", tone: "blue" };
    case "PENDING":
      return { label: "Pending", tone: "amber" };
    case "IGNORED":
      return { label: "Diabaikan", tone: "slate" };
  }
}

export interface BankTransactionTableViewProps {
  readonly items: readonly BankTransactionResponseDTO[];
  readonly isLoading?: boolean;
  readonly statusFilter: ReconciliationStatusFilter;
  readonly onStatusFilterChange: (next: ReconciliationStatusFilter) => void;
  readonly searchQuery: string;
  readonly onSearchChange: (next: string) => void;
  readonly onOpenMatchModal: (transaction: BankTransactionResponseDTO) => void;
}

export function BankTransactionTableView({
  items,
  isLoading = false,
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchChange,
  onOpenMatchModal,
}: BankTransactionTableViewProps) {
  return (
    <Card
      title="Daftar Transaksi Mutasi Bank"
      subtitle="Cocokkan setiap mutasi rekening bank dengan jurnal POSTED masjid secara transparan."
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="w-full xl:max-w-sm">
            <TextField
              aria-label="Cari transaksi mutasi bank"
              placeholder="Cari uraian atau nomor referensi..."
              leftIcon={Search}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>

          <div className="w-full overflow-x-auto xl:w-auto xl:shrink-0">
            <div className="min-w-max">
              <Tabs<ReconciliationStatusFilter>
                items={STATUS_TABS}
                value={statusFilter}
                onChange={onStatusFilterChange}
                variant="soft"
                ariaLabel="Filter status rekonsiliasi bank"
                responsiveOverflow={false}
              />
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3" aria-busy="true">
            <Skeleton height={44} />
            <Skeleton height={44} />
            <Skeleton height={44} />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title="Belum ada transaksi mutasi bank"
            description="Unggah file CSV rekening koran bank atau ubah filter status untuk melihat transaksi."
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Tanggal</TableHeaderCell>
                  <TableHeaderCell>Uraian &amp; Referensi</TableHeaderCell>
                  <TableHeaderCell className="text-right">
                    Nominal (Rp)
                  </TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Kecocokan</TableHeaderCell>
                  <TableHeaderCell className="text-right">Aksi</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((item) => {
                  const pill = getStatusPillProps(item.status);
                  const canMatch =
                    item.status === "PENDING" || item.status === "MATCHED";
                  return (
                    <TableRow key={item.id}>
                      <TableCell className="whitespace-nowrap font-mono text-xs text-slate-600 tabular-nums">
                        {item.transactionDate}
                      </TableCell>
                      <TableCell className="max-w-[280px]">
                        <div className="space-y-0.5">
                          <p
                            className="truncate font-medium text-slate-900"
                            title={item.description}
                          >
                            {item.description}
                          </p>
                          {item.referenceCode && (
                            <p className="truncate font-mono text-[11px] text-slate-500">
                              Ref: {item.referenceCode}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {item.formattedAmount}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <StatusPill label={pill.label} tone={pill.tone} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {item.matchConfidence !== null ? (
                          <Badge color="success" variant="soft">
                            {Math.round(item.matchConfidence)}% Cocok
                          </Badge>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Belum dicocokkan
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        {canMatch ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            leftIcon={<Link2 className="h-3.5 w-3.5" />}
                            onClick={() => onOpenMatchModal(item)}
                            className="min-h-11"
                          >
                            Cocokkan
                          </Button>
                        ) : (
                          <Badge color="success" variant="soft">
                            Terekonsiliasi
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </Card>
  );
}
