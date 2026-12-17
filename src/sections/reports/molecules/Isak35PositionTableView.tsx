"use client";

import type {
  Isak35LineItemDTO,
  Isak35PositionReportDTO,
} from "@/modules/reports/domain/dto/ReportDTO";
import { ReportAmountCell } from "@/sections/reports/atoms/ReportAmountCell";
import { Badge } from "@/shared-ui/components/Badge";
import { Card } from "@/shared-ui/components/Card";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import Skeleton from "@/shared-ui/components/Skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/shared-ui/components/Table";

export interface Isak35PositionTableViewProps {
  readonly report: Isak35PositionReportDTO | null;
  readonly isLoading: boolean;
}

function SectionBlock({
  title,
  items,
  totalLabel,
  totalAmount,
}: {
  readonly title: string;
  readonly items: readonly Isak35LineItemDTO[];
  readonly totalLabel: string;
  readonly totalAmount: number;
}) {
  return (
    <Card className="overflow-hidden p-0">
      <div className="border-b border-[var(--color-border)] bg-[var(--color-bg-subtle)] px-4 py-3 sm:px-6">
        <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
          {title}
        </h3>
      </div>
      <div className="overflow-x-auto">
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Kode Akun</TableHeaderCell>
              <TableHeaderCell>Nama Akun</TableHeaderCell>
              <TableHeaderCell align="right">Saldo (Rp)</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => (
              <TableRow key={`${title}-${item.accountCode}`}>
                <TableCell className="font-mono text-xs text-[var(--color-text-muted)]">
                  {item.accountCode}
                </TableCell>
                <TableCell>{item.accountName}</TableCell>
                <TableCell align="right">
                  <ReportAmountCell amount={item.amount} />
                </TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell colSpan={2} className="font-bold">
                {totalLabel}
              </TableCell>
              <TableCell align="right">
                <ReportAmountCell amount={totalAmount} bold />
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </Card>
  );
}

export function Isak35PositionTableView({
  report,
  isLoading,
}: Isak35PositionTableViewProps) {
  if (isLoading) {
    return (
      <Card className="space-y-4 p-6">
        <Skeleton height={48} />
        <Skeleton height={180} />
      </Card>
    );
  }

  if (!report) {
    return (
      <Card className="p-6">
        <EmptyState
          title="Belum ada Laporan Posisi Keuangan"
          description="Pilih periode pelaporan untuk memuat Neraca ISAK 35 masjid."
        />
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-[var(--color-text-secondary)]">
          Per tanggal:{" "}
          <span className="font-mono font-semibold tabular-nums text-[var(--color-text-primary)]">
            {report.asOfDate}
          </span>
        </p>
        <Badge color={report.isBalanced ? "success" : "error"} variant="soft">
          {report.isBalanced
            ? "Seimbang (Aset = Liabilitas + Aset Neto)"
            : "Perlu Rekonsiliasi (Tidak Seimbang)"}
        </Badge>
      </div>

      <SectionBlock
        title="ASET"
        items={report.assets}
        totalLabel="Total Aset"
        totalAmount={report.totalAssets}
      />

      <SectionBlock
        title="LIABILITAS"
        items={report.liabilities}
        totalLabel="Total Liabilitas"
        totalAmount={report.totalLiabilities}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SectionBlock
          title="ASET NETO — TANPA PEMBATASAN"
          items={report.netAssetsUnrestricted}
          totalLabel="Subtotal Aset Neto Tanpa Pembatasan"
          totalAmount={report.totalNetAssetsUnrestricted}
        />
        <SectionBlock
          title="ASET NETO — DENGAN PEMBATASAN"
          items={report.netAssetsRestricted}
          totalLabel="Subtotal Aset Neto Dengan Pembatasan"
          totalAmount={report.totalNetAssetsRestricted}
        />
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-3 border-emerald-200 bg-emerald-50/50 px-5 py-4">
        <span className="text-sm font-bold text-emerald-900">
          Total Liabilitas + Aset Neto
        </span>
        <ReportAmountCell
          amount={report.totalLiabilities + report.totalNetAssets}
          tone="income"
          bold
          className="text-lg"
        />
      </Card>
    </div>
  );
}
