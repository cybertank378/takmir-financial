"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import Badge from "@/shared-ui/components/Badge";
import { Card } from "@/shared-ui/components/Card";
import DateField from "@/shared-ui/components/DateField";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import SelectField, {
  type SelectOption,
} from "@/shared-ui/components/SelectField";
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

interface PlatformAuditLogItem {
  readonly id: string;
  readonly date: string;
  readonly timestamp: string;
  readonly actor: string;
  readonly actionType:
    | "TENANT_ACTIVATE"
    | "TENANT_SUSPEND"
    | "MASTER_SYNC"
    | "DOMAIN_UPDATE";
  readonly targetTenant: string;
  readonly summary: string;
}

const ACTION_OPTIONS: readonly SelectOption[] = [
  { value: "ALL", label: "Semua Aktivitas" },
  { value: "TENANT_ACTIVATE", label: "Aktivasi Tenant" },
  { value: "TENANT_SUSPEND", label: "Suspend Tenant" },
  { value: "MASTER_SYNC", label: "Sync Master Data" },
  { value: "DOMAIN_UPDATE", label: "Subdomain / Custom Domain" },
];

const SAMPLE_PLATFORM_LOGS: readonly PlatformAuditLogItem[] = [
  {
    id: "aud-1",
    date: "2026-12-18",
    timestamp: "18 Des 2026, 01:40 WIB",
    actor: "Super Admin LTMNU",
    actionType: "TENANT_ACTIVATE",
    targetTenant: "Mushollah Birulwalidain",
    summary: "Mengaktifkan status tenant dari PENDING ke ACTIVE",
  },
  {
    id: "aud-2",
    date: "2026-12-18",
    timestamp: "18 Des 2026, 01:22 WIB",
    actor: "Super Admin LTMNU",
    actionType: "MASTER_SYNC",
    targetTenant: "Global Platform",
    summary: "Sinkronisasi master data masjid & musholla dari takmir-fund",
  },
  {
    id: "aud-3",
    date: "2026-12-17",
    timestamp: "17 Des 2026, 20:15 WIB",
    actor: "Super Admin LTMNU",
    actionType: "DOMAIN_UPDATE",
    targetTenant: "Masjid Agung Al-Ikhlas",
    summary: "Verifikasi DNS CNAME & TXT untuk keuangan.masjidalikhlas.or.id",
  },
  {
    id: "aud-4",
    date: "2026-12-16",
    timestamp: "16 Des 2026, 14:05 WIB",
    actor: "Super Admin LTMNU",
    actionType: "TENANT_SUSPEND",
    targetTenant: "Musholla Al-Falah Cipondoh",
    summary: "Menangguhkan sementara akses tenant atas permintaan pengurus",
  },
];

function getActionMeta(action: PlatformAuditLogItem["actionType"]): {
  label: string;
  tone: "emerald" | "red" | "blue" | "amber";
} {
  switch (action) {
    case "TENANT_ACTIVATE":
      return { label: "Aktivasi", tone: "emerald" };
    case "TENANT_SUSPEND":
      return { label: "Suspend", tone: "red" };
    case "MASTER_SYNC":
      return { label: "Sync Data", tone: "blue" };
    case "DOMAIN_UPDATE":
      return { label: "Domain", tone: "amber" };
  }
}

export function AuditLogsView() {
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("");

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SAMPLE_PLATFORM_LOGS.filter((log) => {
      const matchesAction =
        actionFilter === "ALL" || log.actionType === actionFilter;
      const matchesDate = !dateFilter || log.date === dateFilter;
      const matchesSearch =
        q.length === 0 ||
        log.targetTenant.toLowerCase().includes(q) ||
        log.summary.toLowerCase().includes(q) ||
        log.actor.toLowerCase().includes(q);
      return matchesAction && matchesDate && matchesSearch;
    });
  }, [actionFilter, dateFilter, searchQuery]);

  return (
    <Card
      title="Audit Log Platform Global"
      subtitle="Jejak aktivitas operasional lintas-platform (aktivasi, suspend, sync, domain) tanpa rincian transaksi finansial privat masjid."
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <TextField
            aria-label="Cari log audit platform"
            placeholder="Cari aktor, tenant, atau deskripsi..."
            leftIcon={Search}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <SelectField
            aria-label="Filter jenis aktivitas"
            options={ACTION_OPTIONS}
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
          />
          <DateField
            aria-label="Filter tanggal audit"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
        </div>

        {filteredLogs.length === 0 ? (
          <EmptyState
            title="Tidak ada log audit yang cocok"
            description="Coba ubah filter tanggal, kategori aktivitas, atau kata kunci pencarian."
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Waktu</TableHeaderCell>
                  <TableHeaderCell>Aktor</TableHeaderCell>
                  <TableHeaderCell>Kategori</TableHeaderCell>
                  <TableHeaderCell>Target Tenant</TableHeaderCell>
                  <TableHeaderCell>Aktivitas</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredLogs.map((log) => {
                  const meta = getActionMeta(log.actionType);
                  return (
                    <TableRow key={log.id}>
                      <TableCell className="whitespace-nowrap font-mono text-xs tabular-nums text-slate-500">
                        {log.timestamp}
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-medium text-slate-900">
                        {log.actor}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <StatusPill label={meta.label} tone={meta.tone} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge color="secondary" variant="soft">
                          {log.targetTenant}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-slate-700">
                        {log.summary}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </Card>
  );
}
