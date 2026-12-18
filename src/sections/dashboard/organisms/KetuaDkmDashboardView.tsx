"use client";

import { CheckCircle2, Lock, Users } from "lucide-react";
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

const PENDING_EXPENSES = [
  {
    id: "j-101",
    date: "17 Des 2026",
    description: "Renovasi Atap Serambi Utara",
    fund: "Dana Pembangunan (Terikat)",
    amount: 7500000,
  },
  {
    id: "j-102",
    date: "16 Des 2026",
    description: "Pengadaan Sound System Aula",
    fund: "Dana Operasional (Tidak Terikat)",
    amount: 3200000,
  },
] as const;

export function KetuaDkmDashboardView() {
  const router = useRouter();

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card title="Dana Tidak Terikat" subtitle="Operasional & rutin masjid">
          <p className="font-mono text-2xl font-bold tabular-nums text-[var(--color-income)]">
            {formatRupiah(45250000)}
          </p>
        </Card>

        <Card
          title="Dana Terikat (ISAK 35)"
          subtitle="Zakat, Wakaf, & Pembangunan"
        >
          <p className="font-mono text-2xl font-bold tabular-nums text-[var(--color-secondary-500)]">
            {formatRupiah(128750000)}
          </p>
        </Card>

        <Card title="Aksi Tata Kelola DKM" subtitle="Persetujuan & pengurus">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<Users className="h-4 w-4" />}
              onClick={() => router.push(ROUTES.USERS)}
            >
              Pengurus DKM
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              leftIcon={<Lock className="h-4 w-4" />}
              onClick={() => router.push(ROUTES.REPORTS)}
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
          <Button
            type="button"
            variant="outline"
            size="sm"
            leftIcon={<CheckCircle2 className="h-4 w-4" />}
            onClick={() => router.push(ROUTES.JOURNALS)}
          >
            Kelola Jurnal
          </Button>
        }
      >
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Tanggal</TableHeaderCell>
              <TableHeaderCell>Keterangan</TableHeaderCell>
              <TableHeaderCell>Sumber Dana</TableHeaderCell>
              <TableHeaderCell className="text-right">Nominal</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {PENDING_EXPENSES.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="tabular-nums text-xs text-[var(--color-text-muted)]">
                  {item.date}
                </TableCell>
                <TableCell className="font-medium">
                  {item.description}
                </TableCell>
                <TableCell className="text-xs">{item.fund}</TableCell>
                <TableCell className="text-right font-mono font-semibold tabular-nums text-[var(--color-expense)]">
                  {formatRupiah(item.amount)}
                </TableCell>
                <TableCell>
                  <StatusPill label="PENDING_APPROVAL" tone="amber" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
