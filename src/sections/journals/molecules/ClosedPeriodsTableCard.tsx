"use client";

import { Lock, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { FiscalPeriodDTO } from "@/modules/journals/domain/dto/JournalResponseDTO";
import { useJournalApi } from "@/modules/journals/presentation/hooks/useJournalApi";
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

const MONTH_NAMES = [
  "",
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function formatPeriodLabel(month: number, year: number): string {
  const name = MONTH_NAMES[month] ?? `Bulan ${month}`;
  return `${name} ${year}`;
}

export interface ClosedPeriodsTableCardProps {
  readonly refreshSignal?: number;
}

export function ClosedPeriodsTableCard({
  refreshSignal = 0,
}: ClosedPeriodsTableCardProps) {
  const { listFiscalPeriods, isLoading } = useJournalApi();
  const [periods, setPeriods] = useState<readonly FiscalPeriodDTO[]>([]);

  const loadPeriods = useCallback(async () => {
    try {
      const data = await listFiscalPeriods();
      setPeriods(data);
    } catch {
      // Fallback aman bila endpoint belum tersedia
    }
  }, [listFiscalPeriods]);

  useEffect(() => {
    void refreshSignal;
    void loadPeriods();
  }, [loadPeriods, refreshSignal]);

  return (
    <Card
      title="Riwayat Periode Tutup Buku"
      subtitle="Daftar bulan pembukuan yang telah dikunci oleh Ketua DKM."
      headerAction={
        <Button
          type="button"
          variant="outline"
          color="secondary"
          size="sm"
          loading={isLoading}
          leftIcon={<RefreshCw className="h-4 w-4" />}
          onClick={() => void loadPeriods()}
        >
          Muat Ulang
        </Button>
      }
    >
      {isLoading && periods.length === 0 ? (
        <div className="space-y-2.5">
          <Skeleton height={44} />
          <Skeleton height={44} />
        </div>
      ) : periods.length === 0 ? (
        <EmptyState
          title="Belum ada periode buku yang ditutup"
          description="Periode bulanan yang sudah dikunci oleh Ketua DKM akan tercatat di sini."
        />
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Periode</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell>Tanggal Tutup</TableHeaderCell>
                <TableHeaderCell>Catatan</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {periods.map((period) => (
                <TableRow key={period.id}>
                  <TableCell>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                      <Lock className="h-3.5 w-3.5 text-[#065F46]" />
                      {formatPeriodLabel(period.month, period.year)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <StatusPill
                      label={
                        period.status === "CLOSED" ? "Terkunci" : "Terbuka"
                      }
                      tone={period.status === "CLOSED" ? "emerald" : "amber"}
                    />
                  </TableCell>
                  <TableCell className="font-mono text-xs text-slate-500 tabular-nums">
                    {period.closedAt
                      ? new Date(period.closedAt).toLocaleDateString("id-ID")
                      : "-"}
                  </TableCell>
                  <TableCell className="text-xs text-slate-600">
                    {period.notes ?? "-"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </Card>
  );
}
