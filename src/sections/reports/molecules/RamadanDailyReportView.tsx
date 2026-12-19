"use client";

import { MoonStar, RefreshCw } from "lucide-react";
import type { RamadanDailyReportDTO } from "@/modules/reports/domain/dto/ReportDTO";
import { formatSignedRupiah } from "@/sections/reports/atoms/ReportAmountCell";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import DateField from "@/shared-ui/components/DateField";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import SelectField, {
  type SelectOption,
} from "@/shared-ui/components/SelectField";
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

export interface RamadanDailyReportViewProps {
  readonly report: RamadanDailyReportDTO | null;
  readonly isLoading?: boolean;
  readonly selectedDate: string;
  readonly hijriOffset: number;
  readonly onDateChange: (date: string) => void;
  readonly onHijriOffsetChange: (offset: number) => void;
  readonly onRefresh: () => void;
}

const HIJRI_OFFSET_OPTIONS: readonly SelectOption[] = [
  { value: "-2", label: "Koreksi Hisab -2 Hari" },
  { value: "-1", label: "Koreksi Hisab -1 Hari" },
  { value: "0", label: "Standar Kemenag (0)" },
  { value: "1", label: "Koreksi Hisab +1 Hari" },
  { value: "2", label: "Koreksi Hisab +2 Hari" },
];

export function RamadanDailyReportView({
  report,
  isLoading = false,
  selectedDate,
  hijriOffset,
  onDateChange,
  onHijriOffsetChange,
  onRefresh,
}: RamadanDailyReportViewProps) {
  return (
    <div className="space-y-4">
      <Card>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-4">
            <DateField
              label="Tanggal Laporan Masehi"
              value={selectedDate}
              onChange={(e) => onDateChange(e.target.value)}
            />
          </div>
          <div className="sm:col-span-5">
            <SelectField
              label="Penyesuaian Sidang Isbat (Hijriah)"
              value={String(hijriOffset)}
              onChange={(val) =>
                onHijriOffsetChange(Number.parseInt(String(val), 10) || 0)
              }
              options={HIJRI_OFFSET_OPTIONS}
            />
          </div>
          <div className="sm:col-span-3">
            <Button
              type="button"
              variant="outline"
              color="secondary"
              loading={isLoading}
              leftIcon={<RefreshCw className="h-4 w-4" />}
              onClick={onRefresh}
              className="min-h-11 w-full"
            >
              Muat Laporan
            </Button>
          </div>
        </div>
      </Card>

      {isLoading && !report ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton height={84} />
          <Skeleton height={180} />
        </div>
      ) : !report ? (
        <EmptyState
          title="Laporan kas harian Ramadan belum tersedia"
          description="Pilih tanggal Masehi atau klik Muat Laporan untuk menampilkan ringkasan infak & pengeluaran harian."
        />
      ) : (
        <div className="space-y-4">
          <Card
            title="Ringkasan Kas Harian Ramadan"
            subtitle={`Tanggal ${report.gregorianDate} · ${report.hijriDateFormatted}`}
            headerAction={
              <div className="flex items-center gap-2">
                {report.isRamadan ? (
                  <Badge color="warning" variant="soft">
                    <span className="inline-flex items-center gap-1">
                      <MoonStar className="h-3.5 w-3.5" />
                      Ramadan Hari ke-{report.ramadanDay}
                    </span>
                  </Badge>
                ) : (
                  <Badge color="secondary" variant="soft">
                    {report.hijriDateFormatted}
                  </Badge>
                )}
              </div>
            }
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-4">
                <p className="text-xs font-semibold text-emerald-700 uppercase">
                  Pemasukan Hari Ini
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-[#065F46] tabular-nums">
                  {formatSignedRupiah(report.totalIncome)}
                </p>
              </div>
              <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 p-4">
                <p className="text-xs font-semibold text-rose-700 uppercase">
                  Pengeluaran Hari Ini
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-rose-700 tabular-nums">
                  {formatSignedRupiah(report.totalExpense)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                <p className="text-xs font-semibold text-slate-600 uppercase">
                  Saldo Bersih Harian
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
                  {formatSignedRupiah(report.netBalance)}
                </p>
              </div>
            </div>
          </Card>

          <Card title="Rincian Transaksi Harian">
            {report.transactions.length === 0 ? (
              <EmptyState
                title="Belum ada transaksi pada tanggal ini"
                description="Belum terdapat pemasukan atau pengeluaran yang diposting pada tanggal terpilih."
              />
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeaderCell>Keterangan</TableHeaderCell>
                      <TableHeaderCell>Pos Dana</TableHeaderCell>
                      <TableHeaderCell>Jenis</TableHeaderCell>
                      <TableHeaderCell className="text-right">
                        Nominal (Rp)
                      </TableHeaderCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {report.transactions.map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell className="font-medium text-slate-900">
                          {tx.description}
                        </TableCell>
                        <TableCell className="text-xs text-slate-600">
                          {tx.fundName}
                        </TableCell>
                        <TableCell>
                          <StatusPill
                            label={
                              tx.type === "INCOME" ? "Pemasukan" : "Pengeluaran"
                            }
                            tone={tx.type === "INCOME" ? "emerald" : "red"}
                          />
                        </TableCell>
                        <TableCell className="text-right font-mono font-bold text-slate-900 tabular-nums">
                          {formatSignedRupiah(tx.amount)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
