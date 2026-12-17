"use client";

import type { FridayCashReportDTO } from "@/modules/reports/domain/dto/ReportDTO";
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

export interface FridayCashReportViewProps {
  readonly report: FridayCashReportDTO | null;
  readonly isLoading: boolean;
}

export function FridayCashReportView({
  report,
  isLoading,
}: FridayCashReportViewProps) {
  if (isLoading) {
    return (
      <Card className="space-y-4 p-6">
        <Skeleton height={80} />
        <Skeleton height={160} />
      </Card>
    );
  }

  if (!report) {
    return (
      <Card className="p-6">
        <EmptyState
          title="Belum ada data Laporan Jumat"
          description="Pilih rentang tanggal pekan berjalan lalu klik Tampilkan Laporan."
        />
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="space-y-1 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-muted)]">
            Saldo Awal Pekan
          </p>
          <p className="text-xl">
            <ReportAmountCell amount={report.totalOpeningBalance} bold />
          </p>
        </Card>

        <Card className="space-y-1 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-muted)]">
            Total Pemasukan
          </p>
          <p className="text-xl">
            <ReportAmountCell amount={report.totalIncome} tone="income" bold />
          </p>
        </Card>

        <Card className="space-y-1 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-muted)]">
            Total Pengeluaran
          </p>
          <p className="text-xl">
            <ReportAmountCell
              amount={report.totalExpense}
              tone="expense"
              bold
            />
          </p>
        </Card>

        <Card className="space-y-1 border-emerald-200 bg-emerald-50/50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
            Saldo Akhir Kas Jumat
          </p>
          <p className="text-xl">
            <ReportAmountCell
              amount={report.totalClosingBalance}
              tone="income"
              bold
            />
          </p>
        </Card>
      </div>

      <Card className="overflow-hidden p-0">
        <div className="border-b border-[var(--color-border)] px-4 py-3 sm:px-6">
          <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
            Rekapitulasi Kas Per Pos Dana ({report.startDate} s/d{" "}
            {report.endDate})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Pos Dana</TableHeaderCell>
                <TableHeaderCell>Klasifikasi ISAK 35</TableHeaderCell>
                <TableHeaderCell align="right">Saldo Awal</TableHeaderCell>
                <TableHeaderCell align="right">Pemasukan</TableHeaderCell>
                <TableHeaderCell align="right">Pengeluaran</TableHeaderCell>
                <TableHeaderCell align="right">Saldo Akhir</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {report.funds.map((fund) => (
                <TableRow key={fund.fundId}>
                  <TableCell>
                    <p className="font-semibold text-[var(--color-text-primary)]">
                      {fund.fundName}
                    </p>
                    <p className="font-mono text-xs text-[var(--color-text-muted)]">
                      {fund.fundCode}
                    </p>
                  </TableCell>
                  <TableCell>
                    <FundRestrictionBadge
                      restrictionType={fund.restrictionType}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <ReportAmountCell amount={fund.openingBalance} />
                  </TableCell>
                  <TableCell align="right">
                    <ReportAmountCell amount={fund.totalIncome} tone="income" />
                  </TableCell>
                  <TableCell align="right">
                    <ReportAmountCell
                      amount={fund.totalExpense}
                      tone="expense"
                    />
                  </TableCell>
                  <TableCell align="right">
                    <ReportAmountCell amount={fund.closingBalance} bold />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
