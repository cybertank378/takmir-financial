"use client";

import type {
  Isak35ActivityGroupDTO,
  Isak35ActivityReportDTO,
} from "@/modules/reports/domain/dto/ReportDTO";
import { FundRestrictionBadge } from "@/sections/journals/atoms/FundRestrictionBadge";
import { ReportAmountCell } from "@/sections/reports/atoms/ReportAmountCell";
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

export interface Isak35ActivityTableViewProps {
  readonly report: Isak35ActivityReportDTO | null;
  readonly isLoading: boolean;
}

function ActivityGroupCard({
  title,
  group,
}: {
  readonly title: string;
  readonly group: Isak35ActivityGroupDTO;
}) {
  return (
    <Card className="overflow-hidden p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] bg-[var(--color-bg-subtle)] px-4 py-3 sm:px-6">
        <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
          {title}
        </h3>
        <FundRestrictionBadge restrictionType={group.restrictionType} />
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Kode</TableHeaderCell>
              <TableHeaderCell>Pos Penghasilan / Beban</TableHeaderCell>
              <TableHeaderCell align="right">Nominal (Rp)</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {group.revenues.map((item) => (
              <TableRow key={`rev-${item.accountCode}`}>
                <TableCell className="font-mono text-xs text-[var(--color-text-muted)]">
                  {item.accountCode}
                </TableCell>
                <TableCell>{item.accountName}</TableCell>
                <TableCell align="right">
                  <ReportAmountCell amount={item.amount} tone="income" />
                </TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell colSpan={2} className="font-semibold">
                Subtotal Penghasilan
              </TableCell>
              <TableCell align="right">
                <ReportAmountCell
                  amount={group.totalRevenue}
                  tone="income"
                  bold
                />
              </TableCell>
            </TableRow>

            {group.expenses.map((item) => (
              <TableRow key={`exp-${item.accountCode}`}>
                <TableCell className="font-mono text-xs text-[var(--color-text-muted)]">
                  {item.accountCode}
                </TableCell>
                <TableCell>{item.accountName}</TableCell>
                <TableCell align="right">
                  <ReportAmountCell amount={item.amount} tone="expense" />
                </TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell colSpan={2} className="font-semibold">
                Subtotal Beban
              </TableCell>
              <TableCell align="right">
                <ReportAmountCell
                  amount={group.totalExpense}
                  tone="expense"
                  bold
                />
              </TableCell>
            </TableRow>

            <TableRow>
              <TableCell colSpan={2} className="font-bold">
                Kenaikan / (Penurunan) Aset Neto
              </TableCell>
              <TableCell align="right">
                <ReportAmountCell amount={group.netChange} tone="auto" bold />
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </Card>
  );
}

export function Isak35ActivityTableView({
  report,
  isLoading,
}: Isak35ActivityTableViewProps) {
  if (isLoading) {
    return (
      <Card className="space-y-4 p-6">
        <Skeleton height={48} />
        <Skeleton height={200} />
      </Card>
    );
  }

  if (!report) {
    return (
      <Card className="p-6">
        <EmptyState
          title="Belum ada Laporan Aktivitas ISAK 35"
          description="Pilih rentang tanggal untuk melihat rincian penghasilan, beban, dan perubahan aset neto."
        />
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ActivityGroupCard
          title="Aktivitas Dana Tanpa Pembatasan"
          group={report.unrestricted}
        />
        <ActivityGroupCard
          title="Aktivitas Dana Dengan Pembatasan"
          group={report.restricted}
        />
      </div>

      <Card className="grid grid-cols-1 gap-4 border-emerald-200 bg-emerald-50/40 p-5 sm:grid-cols-3">
        <div>
          <p className="text-xs font-medium uppercase text-[var(--color-text-muted)]">
            Total Penghasilan
          </p>
          <ReportAmountCell
            amount={report.totalRevenue}
            tone="income"
            bold
            className="text-lg"
          />
        </div>
        <div>
          <p className="text-xs font-medium uppercase text-[var(--color-text-muted)]">
            Total Beban
          </p>
          <ReportAmountCell
            amount={report.totalExpense}
            tone="expense"
            bold
            className="text-lg"
          />
        </div>
        <div>
          <p className="text-xs font-medium uppercase text-[var(--color-text-muted)]">
            Total Perubahan Aset Neto
          </p>
          <ReportAmountCell
            amount={report.totalNetChange}
            tone="auto"
            bold
            className="text-lg"
          />
        </div>
      </Card>
    </div>
  );
}
