"use client";

import {
  ArrowLeftRight,
  MinusCircle,
  PlusCircle,
  RefreshCw,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { formatRupiah } from "@/libs/utils";
import type { FundSummaryDTO } from "@/modules/funds/domain/dto/FundResponseDTO";
import { useFundsApi } from "@/modules/funds/presentation/hooks/useFundsApi";
import type { JournalEntryResponseDTO } from "@/modules/journals/domain/dto/JournalResponseDTO";
import { useJournalApi } from "@/modules/journals/presentation/hooks/useJournalApi";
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

function statusTone(status: string): StatusPillTone {
  if (status === "POSTED") return "emerald";
  if (status === "PENDING_APPROVAL") return "amber";
  if (status === "REJECTED") return "red";
  return "slate";
}

export function BendaharaDashboardView() {
  const router = useRouter();
  const { getSummary, isLoading: isLoadingFunds } = useFundsApi();
  const { paginate: paginateJournals, isLoading: isLoadingJournals } =
    useJournalApi();

  const [summary, setSummary] = useState<FundSummaryDTO | null>(null);
  const [recentTransactions, setRecentTransactions] = useState<
    readonly JournalEntryResponseDTO[]
  >([]);

  const loadDashboard = useCallback(async () => {
    try {
      const [summaryRes, journalsRes] = await Promise.all([
        getSummary(),
        paginateJournals({ page: 1, limit: 8 }),
      ]);
      setSummary(summaryRes);
      setRecentTransactions(journalsRes.items);
    } catch {
      // Fallback aman jika API sementara tidak terjangkau
    }
  }, [getSummary, paginateJournals]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const isLoading = isLoadingFunds || isLoadingJournals;

  return (
    <div className="space-y-6">
      <CompactPrayerWidget />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card
          title="Dana Tidak Terikat"
          subtitle="Operasional & kas harian masjid"
        >
          {isLoadingFunds && !summary ? (
            <Skeleton height={34} />
          ) : (
            <p className="font-mono text-2xl font-bold text-[var(--color-text-primary)] tabular-nums">
              {formatRupiah(summary?.unrestrictedBalance ?? 0)}
            </p>
          )}
        </Card>

        <Card
          title="Total Saldo Kas & Bank"
          subtitle={`${summary?.fundsCount ?? 0} pos dana ISAK 35 aktif`}
        >
          {isLoadingFunds && !summary ? (
            <Skeleton height={34} />
          ) : (
            <p className="font-mono text-2xl font-bold text-[var(--color-income)] tabular-nums">
              {formatRupiah(summary?.totalBalance ?? 0)}
            </p>
          )}
        </Card>

        <Card title="Catat Transaksi Cepat" subtitle="Pembukuan harian ISAK 35">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="primary"
              size="sm"
              leftIcon={<PlusCircle className="h-4 w-4" />}
              onClick={() =>
                router.push(`${ROUTES.JOURNALS}/create?action=income`)
              }
              className="min-h-10"
            >
              + Pemasukan
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              color="error"
              leftIcon={<MinusCircle className="h-4 w-4" />}
              onClick={() =>
                router.push(`${ROUTES.JOURNALS}/create?action=expense`)
              }
              className="min-h-10"
            >
              - Pengeluaran
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeftRight className="h-4 w-4" />}
              onClick={() =>
                router.push(`${ROUTES.JOURNALS}/create?action=transfer`)
              }
              className="min-h-10"
            >
              ⇄ Pindah Buku
            </Button>
          </div>
        </Card>
      </div>

      <Card
        title="Transaksi Terakhir"
        subtitle="Catatan jurnal pemasukan, pengeluaran, dan pindah buku terbaru."
        headerAction={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              color="secondary"
              size="sm"
              loading={isLoading}
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={() => void loadDashboard()}
            >
              Muat Ulang
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => router.push(ROUTES.JOURNALS)}
            >
              Lihat Semua
            </Button>
          </div>
        }
      >
        {isLoadingJournals && recentTransactions.length === 0 ? (
          <div className="space-y-2.5">
            <Skeleton height={44} />
            <Skeleton height={44} />
          </div>
        ) : recentTransactions.length === 0 ? (
          <EmptyState
            title="Belum ada transaksi tercatat"
            description="Gunakan tombol + Pemasukan atau - Pengeluaran di atas untuk mulai mencatat kas masjid."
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
                </TableRow>
              </TableHead>
              <TableBody>
                {recentTransactions.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell className="text-xs text-[var(--color-text-muted)] tabular-nums">
                      {tx.transactionDate}
                    </TableCell>
                    <TableCell>
                      <p className="font-medium text-slate-900">
                        {tx.description}
                      </p>
                      <p className="font-mono text-xs text-slate-500">
                        {tx.entryNumber}
                      </p>
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {tx.formattedTotalAmount || formatRupiah(tx.totalAmount)}
                    </TableCell>
                    <TableCell>
                      <StatusPill
                        label={tx.status}
                        tone={statusTone(tx.status)}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </div>
  );
}
