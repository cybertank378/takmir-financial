"use client";

import {
  ClipboardList,
  ExternalLink,
  FilePlus2,
  Globe,
  Tv,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { DashboardKpiCard } from "@/sections/dashboard/atoms/DashboardKpiCard";
import { ROUTES } from "@/shared/constants/routes";
import Badge from "@/shared-ui/components/Badge";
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

const DAILY_DRAFT_NOTES = [
  {
    id: "st-1",
    date: "Hari ini",
    title: "Draft Catatan Kotak Amal Sholat Dzuhur",
    category: "Pemasukan Harian",
    status: "DRAFT",
  },
  {
    id: "st-2",
    date: "Kemarin",
    title: "Lampiran Kwitansi Pembelian Air Mineral Jamaah",
    category: "Operasional Harian",
    status: "PENDING_APPROVAL",
  },
] as const;

export function StaffDashboardView() {
  const router = useRouter();

  return (
    <div className="space-y-6">
      <section
        aria-label="Ringkasan Operasional Staf"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <DashboardKpiCard
          label="Draft Catatan Harian"
          value={DAILY_DRAFT_NOTES.length}
          badgeText="Akses Staf Terbatas"
          badgeColor="secondary"
          icon={ClipboardList}
        />

        <Card
          title="Catat Draft Transaksi"
          subtitle="Bantu bendahara menyiapkan draft bukti transaksi harian."
        >
          <Button
            type="button"
            variant="primary"
            leftIcon={<FilePlus2 className="h-4 w-4" />}
            onClick={() => router.push(`${ROUTES.JOURNALS}/create`)}
            className="min-h-11 w-full"
          >
            Buat Catatan Harian
          </Button>
        </Card>

        <Card
          title="Portal & Layar TV Masjid"
          subtitle="Akses cepat papan transparansi jamaah."
        >
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              leftIcon={<Globe className="h-4 w-4" />}
              onClick={() => router.push(ROUTES.PUBLIC_PREFIX)}
              className="min-h-11 flex-1"
            >
              Portal Publik
            </Button>
            <Button
              type="button"
              variant="secondary"
              leftIcon={<Tv className="h-4 w-4" />}
              rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
              onClick={() => router.push(ROUTES.PUBLIC_TV)}
              className="min-h-11 flex-1"
            >
              Layar TV
            </Button>
          </div>
        </Card>
      </section>

      <Card
        title="Aktivitas & Draft Catatan Harian"
        subtitle="Daftar catatan harian yang disiapkan untuk ditinjau Bendahara atau Ketua DKM."
      >
        <div className="overflow-x-auto">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Waktu</TableHeaderCell>
                <TableHeaderCell>Uraian Aktivitas</TableHeaderCell>
                <TableHeaderCell>Kategori</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {DAILY_DRAFT_NOTES.map((note) => (
                <TableRow key={note.id}>
                  <TableCell className="whitespace-nowrap text-xs text-slate-500">
                    {note.date}
                  </TableCell>
                  <TableCell className="font-semibold text-slate-900">
                    {note.title}
                  </TableCell>
                  <TableCell>
                    <Badge color="secondary" variant="soft">
                      {note.category}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <StatusPill
                      label={
                        note.status === "DRAFT"
                          ? "Draft"
                          : "Menunggu Review Bendahara"
                      }
                      tone={note.status === "DRAFT" ? "slate" : "amber"}
                    />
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
