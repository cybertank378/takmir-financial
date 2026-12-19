"use client";

import { CheckCircle2, Lock, RefreshCw, Users, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { formatRupiah } from "@/libs/utils";
import type { FundSummaryDTO } from "@/modules/funds/domain/dto/FundResponseDTO";
import { useFundsApi } from "@/modules/funds/presentation/hooks/useFundsApi";
import type { JournalEntryResponseDTO } from "@/modules/journals/domain/dto/JournalResponseDTO";
import { useJournalApi } from "@/modules/journals/presentation/hooks/useJournalApi";
import { ClosedPeriodsTableCard } from "@/sections/journals/molecules/ClosedPeriodsTableCard";
import { RejectJournalModal } from "@/sections/journals/molecules/RejectJournalModal";
import { CompactPrayerWidget } from "@/sections/public-portal/molecules/CompactPrayerWidget";
import { ROUTES } from "@/shared/constants/routes";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import FormControl from "@/shared-ui/components/Form/FormControl";
import { MasjidIcon } from "@/shared-ui/components/Icons";
import { Modal } from "@/shared-ui/components/Modal";
import SelectField from "@/shared-ui/components/SelectField";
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
import TextField from "@/shared-ui/components/TextField";
import { showErrorToast, showSuccessToast } from "@/shared-ui/components/Toast";

const MONTH_OPTIONS = [
  { label: "Januari", value: "1" },
  { label: "Februari", value: "2" },
  { label: "Maret", value: "3" },
  { label: "April", value: "4" },
  { label: "Mei", value: "5" },
  { label: "Juni", value: "6" },
  { label: "Juli", value: "7" },
  { label: "Agustus", value: "8" },
  { label: "September", value: "9" },
  { label: "Oktober", value: "10" },
  { label: "November", value: "11" },
  { label: "Desember", value: "12" },
];

export function KetuaDkmDashboardView() {
  const router = useRouter();
  const { getSummary, isLoading: isLoadingFunds } = useFundsApi();
  const {
    paginate: paginateJournals,
    approve,
    rejectJournal,
    closeFiscalPeriod,
    isLoading: isLoadingJournals,
  } = useJournalApi();

  const [summary, setSummary] = useState<FundSummaryDTO | null>(null);
  const [pendingEntries, setPendingEntries] = useState<
    readonly JournalEntryResponseDTO[]
  >([]);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] =
    useState<JournalEntryResponseDTO | null>(null);
  const [isRejecting, setIsRejecting] = useState(false);
  const [periodRefreshKey, setPeriodRefreshKey] = useState(0);
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [periodMonth, setPeriodMonth] = useState("12");
  const [periodYear, setPeriodYear] = useState("2026");
  const [periodNotes, setPeriodNotes] = useState("");
  const [isClosing, setIsClosing] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const [summaryRes, pendingRes] = await Promise.all([
        getSummary(),
        paginateJournals({ page: 1, limit: 10, status: "PENDING_APPROVAL" }),
      ]);
      setSummary(summaryRes);
      setPendingEntries(pendingRes.items);
    } catch {
      // Fallback aman saat API sementara tidak dapat dijangkau
    }
  }, [getSummary, paginateJournals]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleApprove = async (entry: JournalEntryResponseDTO) => {
    setApprovingId(entry.id);
    try {
      await approve(entry.id);
      showSuccessToast(`Jurnal ${entry.entryNumber} disetujui (POSTED).`);
      await loadDashboard();
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal menyetujui jurnal.",
      );
    } finally {
      setApprovingId(null);
    }
  };

  const handleConfirmReject = async (reason: string) => {
    if (!rejectTarget) return;
    setIsRejecting(true);
    try {
      await rejectJournal(rejectTarget.id, reason);
      showSuccessToast(`Pengajuan ${rejectTarget.entryNumber} ditolak.`);
      setRejectTarget(null);
      await loadDashboard();
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal menolak pengajuan jurnal.",
      );
    } finally {
      setIsRejecting(false);
    }
  };

  const handleClosePeriod = async () => {
    const year = Number.parseInt(periodYear, 10);
    const month = Number.parseInt(periodMonth, 10);
    if (!Number.isInteger(year) || !Number.isInteger(month)) {
      showErrorToast("Bulan dan tahun periode wajib valid.");
      return;
    }
    setIsClosing(true);
    try {
      const result = await closeFiscalPeriod({
        year,
        month,
        notes: periodNotes.trim() || undefined,
      });
      showSuccessToast(
        `Periode buku ${result.month}/${result.year} berhasil ditutup.`,
      );
      setCloseModalOpen(false);
      setPeriodNotes("");
      setPeriodRefreshKey((prev) => prev + 1);
      await loadDashboard();
    } catch (err) {
      showErrorToast(
        err instanceof Error ? err.message : "Gagal menutup periode buku.",
      );
    } finally {
      setIsClosing(false);
    }
  };

  const isLoading = isLoadingFunds || isLoadingJournals;

  return (
    <div className="space-y-6">
      <CompactPrayerWidget />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card title="Dana Tidak Terikat" subtitle="Operasional & rutin masjid">
          {isLoadingFunds && !summary ? (
            <Skeleton height={34} />
          ) : (
            <p className="font-mono text-2xl font-bold text-[var(--color-income)] tabular-nums">
              {formatRupiah(summary?.unrestrictedBalance ?? 0)}
            </p>
          )}
        </Card>

        <Card
          title="Dana Terikat (ISAK 35)"
          subtitle="Zakat, Wakaf, & Pembangunan"
        >
          {isLoadingFunds && !summary ? (
            <Skeleton height={34} />
          ) : (
            <p className="font-mono text-2xl font-bold text-[var(--color-secondary-500)] tabular-nums">
              {formatRupiah(summary?.restrictedBalance ?? 0)}
            </p>
          )}
        </Card>

        <Card title="Aksi Tata Kelola DKM" subtitle="Persetujuan & pengurus">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<MasjidIcon className="h-4 w-4" />}
              onClick={() => router.push(ROUTES.MOSQUES)}
              className="min-h-10"
            >
              Profil Masjid
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<Users className="h-4 w-4" />}
              onClick={() => router.push(ROUTES.USERS)}
              className="min-h-10"
            >
              Pengurus DKM
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              leftIcon={<Lock className="h-4 w-4" />}
              onClick={() => setCloseModalOpen(true)}
              className="min-h-10"
            >
              Tutup Buku
            </Button>
          </div>
        </Card>
      </div>

      <Card
        title="Pengeluaran Menunggu Persetujuan"
        subtitle="Transaksi di atas batas nominal approval yang memerlukan otorisasi Ketua DKM."
        headerAction={
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill label="PENDING_APPROVAL" tone="amber" />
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
              leftIcon={<CheckCircle2 className="h-4 w-4" />}
              onClick={() => router.push(ROUTES.JOURNALS)}
            >
              Kelola Jurnal
            </Button>
          </div>
        }
      >
        {isLoadingJournals && pendingEntries.length === 0 ? (
          <div className="space-y-2.5">
            <Skeleton height={44} />
            <Skeleton height={44} />
          </div>
        ) : pendingEntries.length === 0 ? (
          <EmptyState
            title="Tidak ada antrean persetujuan"
            description="Seluruh transaksi pengeluaran di atas batas approval sudah diproses."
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
                  <TableHeaderCell className="text-right">Aksi</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {pendingEntries.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="text-xs text-[var(--color-text-muted)] tabular-nums">
                      {item.transactionDate}
                    </TableCell>
                    <TableCell>
                      <p className="font-medium text-slate-900">
                        {item.description}
                      </p>
                      <p className="font-mono text-xs text-slate-500">
                        {item.entryNumber}
                      </p>
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold text-[var(--color-expense)] tabular-nums">
                      {item.formattedTotalAmount ||
                        formatRupiah(item.totalAmount)}
                    </TableCell>
                    <TableCell>
                      <StatusPill label="PENDING_APPROVAL" tone="amber" />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <Button
                          type="button"
                          variant="filled"
                          color="primary"
                          size="sm"
                          loading={approvingId === item.id}
                          leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                          onClick={() => void handleApprove(item)}
                          className="min-h-9"
                        >
                          Setujui
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          color="error"
                          size="sm"
                          leftIcon={<XCircle className="h-3.5 w-3.5" />}
                          onClick={() => setRejectTarget(item)}
                          className="min-h-9"
                        >
                          Tolak
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      <ClosedPeriodsTableCard refreshSignal={periodRefreshKey} />

      <RejectJournalModal
        open={Boolean(rejectTarget)}
        entryNumber={rejectTarget?.entryNumber}
        description={rejectTarget?.description}
        isSubmitting={isRejecting}
        onClose={() => setRejectTarget(null)}
        onConfirm={handleConfirmReject}
      />

      <Modal
        open={closeModalOpen}
        onClose={() => setCloseModalOpen(false)}
        title="Tutup Buku Periode Keuangan"
        subtitle="Setelah periode ditutup, jurnal pada rentang tanggal tersebut terkunci secara permanen."
        size="sm"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormControl>
              <SelectField
                label="Bulan"
                value={periodMonth}
                onChange={(val) => setPeriodMonth(String(val))}
                options={MONTH_OPTIONS}
              />
            </FormControl>
            <FormControl>
              <TextField
                label="Tahun"
                type="number"
                value={periodYear}
                onChange={(e) => setPeriodYear(e.target.value)}
                placeholder="2026"
              />
            </FormControl>
          </div>
          <FormControl>
            <TextField
              label="Catatan Tutup Buku (Opsional)"
              value={periodNotes}
              onChange={(e) => setPeriodNotes(e.target.value)}
              placeholder="Contoh: Tutup buku bulanan selesai diaudit"
            />
          </FormControl>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <Button
              type="button"
              variant="outline"
              color="secondary"
              onClick={() => setCloseModalOpen(false)}
              disabled={isClosing}
              className="min-h-11"
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="filled"
              color="primary"
              loading={isClosing}
              leftIcon={<Lock className="h-4 w-4" />}
              onClick={() => void handleClosePeriod()}
              className="min-h-11"
            >
              Konfirmasi Tutup Buku
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
