"use client";

import { ArrowRight, Building2, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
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

const SAMPLE_SUBSCRIPTIONS = [
  {
    id: "t-1",
    name: "Masjid Agung Al-Ikhlas",
    slug: "masjid-al-ikhlas",
    plan: "Pro SaaS",
    status: "ACTIVE",
  },
  {
    id: "t-2",
    name: "Musholla Nurul Iman",
    slug: "musholla-nurul-iman",
    plan: "Starter",
    status: "ACTIVE",
  },
] as const;

export function SuperAdminDashboard() {
  const router = useRouter();

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card title="Total Masjid Aktif" subtitle="Tenant terverifikasi">
          <div className="flex items-center justify-between">
            <span className="font-mono text-3xl font-bold tabular-nums text-[var(--color-text-primary)]">
              24
            </span>
            <Building2 className="h-7 w-7 text-[var(--color-primary-600)]" />
          </div>
        </Card>

        <Card title="Status Langganan" subtitle="Paket SaaS aktif">
          <div className="flex items-center justify-between">
            <StatusPill label="Semua Layanan Normal" tone="emerald" />
            <ShieldCheck className="h-7 w-7 text-[var(--color-primary-600)]" />
          </div>
        </Card>

        <Card
          title="Manajemen Tenant"
          subtitle="Kelola direktori & konfigurasi"
        >
          <Button
            type="button"
            variant="primary"
            rightIcon={<ArrowRight className="h-4 w-4" />}
            onClick={() => router.push(ROUTES.MOSQUES)}
            className="w-full"
          >
            Buka Daftar Masjid
          </Button>
        </Card>
      </div>

      <Card
        title="Ringkasan Tenant Masjid"
        subtitle="Daftar tenant terbaru yang aktif di platform MasjidFin."
      >
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Nama Masjid</TableHeaderCell>
              <TableHeaderCell>Subdomain</TableHeaderCell>
              <TableHeaderCell>Paket</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {SAMPLE_SUBSCRIPTIONS.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-semibold">{item.name}</TableCell>
                <TableCell className="font-mono text-xs">{item.slug}</TableCell>
                <TableCell>{item.plan}</TableCell>
                <TableCell>
                  <StatusPill label="Aktif" tone="emerald" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
