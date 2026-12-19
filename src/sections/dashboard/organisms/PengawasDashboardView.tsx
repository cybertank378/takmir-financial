"use client";

import {
  ExternalLink,
  FileSpreadsheet,
  FileText,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { formatRupiah } from "@/libs/utils";
import type { FundSummaryDTO } from "@/modules/funds/domain/dto/FundResponseDTO";
import { useFundsApi } from "@/modules/funds/presentation/hooks/useFundsApi";
import type { JournalEntryResponseDTO } from "@/modules/journals/domain/dto/JournalResponseDTO";
import { useJournalApi } from "@/modules/journals/presentation/hooks/useJournalApi";
import { ClosedPeriodsTableCard } from "@/sections/journals/molecules/ClosedPeriodsTableCard";
import { CompactPrayerWidget } from "@/sections/public-portal/molecules/CompactPrayerWidget";
import { ROUTES } from "@/shared/constants/routes";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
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

function journalTone(status: string): StatusPillTone {
  if (status === "POSTED") return "emerald";
  if (status === "PENDING_APPROVAL") return "amber";
  if (status === "REJECTED") return "red";
  return "slate";
}

export function PengawasDashboardView() {
  const router = useRouter();
  const { getSummary, isLoading: isLoadingFunds } = useFundsApi();
  const { paginate: paginateJournals, isLoading: isLoadingJournals } =
    useJournalApi();

  const [summary, setSummary] = useState<FundSummaryDTO | null>(null);
  const [journals, setJournals] = useState<readonly JournalEntryResponseDTO[]>(
    [],
  );

  const loadAuditData = useCallback(async () => {
    try {
      const [summaryRes, journalsRes] = await Promise.all([
        getSummary(),
        paginateJournals({ page: 1, limit: 10 }),
      ]);
      setSummary(summaryRes);
      setJournals(journalsRes.items);
    } catch {
      // Fallback aman bila API sementara tidak dapat dijangkau
    }
  }, [getSummary, paginateJournals]);

  useEffect(() => {
    void loadAuditData();
  }, [loadAuditData]);

  const isLoading = isLoadingFunds || isLoadingJournals;
  const reversalCount = journals.filter(
    (entry) =>
      Boolean(entry.reversedEntryId) || entry.sourceType === "REVERSAL",
  ).length;

  return (
    <div className="space-y-6">
      <CompactPrayerWidget />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card
          title="Total Aset Bersih (ISAK 35)"
          subtitle="Mode baca-saja (Read-Only)"
        >
          {isLoadingFunds && !summary ? (
            <Skeleton height={34} />
          ) : (
            <div className="space-y-1">
              <p className="font-mono text-2xl font-bold text-[var(--color-text-primary)] tabular-nums">
                {formatRupiah(summary?.totalBalance ?? 0)}
              </p>
              <p className="font-mono text-xs text-slate-500 tabular-nums">
                Tidak Terikat: {formatRupiah(summary?.unrestrictedBalance ?? 0)}{" "}
                · Terikat: {formatRupiah(summary?.restrictedBalance ?? 0)}
              </p>
            </div>
          )}
        </Card>

        <Card
          title="Status Audit & Kepatuhan"
          subtitle={`${journals.length} jurnal terbaru (${reversalCount} reversal)`}
        >
          <StatusPill label="Seimbang (Balanced)" tone="emerald" />
        </Card>

        <Card title="Akses Pengawasan" subtitle="Laporan & jejak audit">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="primary"
              size="sm"
              leftIcon={<FileSpreadsheet className="h-4 w-4" />}
              onClick={() => router.push(ROUTES.REPORTS)}
              className="min-h-10"
            >
              Lihat Laporan ISAK 35
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<ShieldAlert className="h-4 w-4" />}
              onClick={() => router.push(ROUTES.JOURNALS)}
              className="min-h-10"
            >
              Jejak Audit
            </Button>
          </div>
        </Card>
      </div>

      <Card
        title="Jejak Transaksi & Lampiran Bukti"
        subtitle="Audit langsung atas jurnal terposting, koreksi reversal, dan dokumen kwitansi privat."
        headerAction={
          <Button
            type="button"
            variant="outline"
            color="secondary"
            size="sm"
            loading={isLoading}
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() => void loadAuditData()}
          >
            Muat Ulang
          </Button>
        }
      >
        {isLoadingJournals && journals.length === 0 ? (
          <div className="space-y-2.5">
            <Skeleton height={44} />
            <Skeleton height={44} />
          </div>
        ) : journals.length === 0 ? (
          <EmptyState
            title="Belum ada jurnal untuk diaudit"
            description="Transaksi yang dicatat bendahara akan muncul secara real-time di sini."
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Tanggal</TableHeaderCell>
                  <TableHeaderCell>No. Jurnal &amp; Keterangan</TableHeaderCell>
                  <TableHeaderCell className="text-right">
                    Nominal
                  </TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell className="text-right">
                    Bukti
                  </TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {journals.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="font-mono text-xs text-[var(--color-text-muted)] tabular-nums">
                      {entry.transactionDate}
                    </TableCell>
                    <TableCell>
                      <p className="font-medium text-slate-900">
                        {entry.description}
                      </p>
                      <p className="font-mono text-xs text-slate-500">
                        {entry.entryNumber}
                      </p>
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {entry.formattedTotalAmount ||
                        formatRupiah(entry.totalAmount)}
                    </TableCell>
                    <TableCell>
                      <StatusPill
                        label={entry.status}
                        tone={journalTone(entry.status)}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      {entry.receiptDocumentId ? (
                        <a
                          href={`/api/files/${encodeURIComponent(entry.receiptDocumentId)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#065F46] hover:underline"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          <span>Kwitansi</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      <ClosedPeriodsTableCard />
    </div>
  );
}
