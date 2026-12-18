"use client";

import { ArrowLeftRight, MinusCircle, PlusCircle } from "lucide-react";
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

const RECENT_TRANSACTIONS = [
  {
    id: "tx-1",
    date: "17 Des 2026",
    description: "Infaq Kotak Jumat",
    type: "INCOME",
    amount: 8450000,
    status: "POSTED",
  },
  {
    id: "tx-2",
    date: "16 Des 2026",
    description: "Pembayaran Listrik & Air",
    type: "EXPENSE",
    amount: 1450000,
    status: "POSTED",
  },
] as const;

export function BendaharaDashboardView() {
  const router = useRouter();

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card title="Saldo Kas Tunai" subtitle="Kas di tangan bendahara">
          <p className="font-mono text-2xl font-bold tabular-nums text-[var(--color-text-primary)]">
            {formatRupiah(12400000)}
          </p>
        </Card>

        <Card title="Saldo Bank Syariah" subtitle="Rekening resmi masjid">
          <p className="font-mono text-2xl font-bold tabular-nums text-[var(--color-income)]">
            {formatRupiah(161600000)}
          </p>
        </Card>

        <Card title="Catat Transaksi Cepat" subtitle="Pembukuan harian">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="primary"
              size="sm"
              leftIcon={<PlusCircle className="h-4 w-4" />}
              onClick={() => router.push(`${ROUTES.JOURNALS}?action=income`)}
            >
              + Pemasukan
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              color="error"
              leftIcon={<MinusCircle className="h-4 w-4" />}
              onClick={() => router.push(`${ROUTES.JOURNALS}?action=expense`)}
            >
              - Pengeluaran
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeftRight className="h-4 w-4" />}
              onClick={() => router.push(`${ROUTES.JOURNALS}?action=transfer`)}
            >
              ⇄ Pindah Buku
            </Button>
          </div>
        </Card>
      </div>

      <Card
        title="Transaksi Terakhir"
        subtitle="Catatan jurnal pemasukan dan pengeluaran terbaru."
      >
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Tanggal</TableHeaderCell>
              <TableHeaderCell>Keterangan</TableHeaderCell>
              <TableHeaderCell className="text-right">Nominal</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {RECENT_TRANSACTIONS.map((tx) => (
              <TableRow key={tx.id}>
                <TableCell className="tabular-nums text-xs text-[var(--color-text-muted)]">
                  {tx.date}
                </TableCell>
                <TableCell className="font-medium">{tx.description}</TableCell>
                <TableCell
                  className={
                    tx.type === "INCOME"
                      ? "text-right font-mono font-semibold tabular-nums text-[var(--color-income)]"
                      : "text-right font-mono font-semibold tabular-nums text-[var(--color-expense)]"
                  }
                >
                  {tx.type === "INCOME" ? "+" : "-"}
                  {formatRupiah(tx.amount)}
                </TableCell>
                <TableCell>
                  <StatusPill label={tx.status} tone="emerald" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
