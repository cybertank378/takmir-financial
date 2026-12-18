"use client";

import { FileSpreadsheet, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { formatRupiah } from "@/libs/utils";
import { ROUTES } from "@/shared/constants/routes";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { StatusPill } from "@/shared-ui/components/StatusPill";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/shared-ui/components/Table";

const LATEST_REPORTS = [
  {
    id: "rep-1",
    title: "Laporan Kas Mingguan Jumat",
    period: "11 – 17 Des 2026",
    status: "TERVERIFIKASI",
  },
  {
    id: "rep-2",
    title: "Laporan Aktivitas & Posisi Keuangan ISAK 35",
    period: "November 2026",
    status: "TERTUTUP",
  },
] as const;

export function PengawasDashboardView() {
  const router = useRouter();

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card
          title="Total Aset Bersih (ISAK 35)"
          subtitle="Mode baca-saja (Read-Only)"
        >
          <p className="font-mono text-2xl font-bold tabular-nums text-[var(--color-text-primary)]">
            {formatRupiah(174000000)}
          </p>
        </Card>

        <Card
          title="Status Audit & Kepatuhan"
          subtitle="Tidak ada selisih saldo double-entry"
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
            >
              Lihat Laporan ISAK 35
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<ShieldAlert className="h-4 w-4" />}
              onClick={() => router.push(ROUTES.JOURNALS)}
            >
              Jejak Audit
            </Button>
          </div>
        </Card>
      </div>

      <Card
        title="Laporan Terbaru"
        subtitle="Ringkasan laporan resmi masjid untuk pengawasan DKM."
      >
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Nama Laporan</TableHeaderCell>
              <TableHeaderCell>Periode</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {LATEST_REPORTS.map((rep) => (
              <TableRow key={rep.id}>
                <TableCell className="font-medium">{rep.title}</TableCell>
                <TableCell className="tabular-nums text-xs text-[var(--color-text-muted)]">
                  {rep.period}
                </TableCell>
                <TableCell>
                  <StatusPill label={rep.status} tone="emerald" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
