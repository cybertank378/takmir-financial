"use client";

import { RefreshCw, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { ApiResponse, PaginationMeta } from "@/core/types/ApiResponse";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import DateField from "@/shared-ui/components/DateField";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import Pagination from "@/shared-ui/components/Pagination";
import SelectField, {
  type SelectOption,
} from "@/shared-ui/components/SelectField";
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
import TextField from "@/shared-ui/components/TextField";
import { showErrorToast } from "@/shared-ui/components/Toast";

export interface PlatformAuditLogItem {
  readonly id: string;
  readonly date: string;
  readonly timestamp: string;
  readonly actor: string;
  readonly actionType: string;
  readonly targetTenant: string;
  readonly summary: string;
}

const ACTION_OPTIONS: readonly SelectOption[] = [
  { value: "ALL", label: "Semua Aktivitas" },
  { value: "TENANT_ACTIVATE", label: "Aktivasi Tenant" },
  { value: "TENANT_SUSPEND", label: "Suspend Tenant" },
  { value: "MASTER_SYNC", label: "Sync Master Data" },
  { value: "DOMAIN_UPDATE", label: "Subdomain / Custom Domain" },
  { value: "JOURNAL_POSTED", label: "Posting Jurnal" },
  { value: "PERIOD_CLOSED", label: "Tutup Buku Periode" },
];

function getActionMeta(action: string): {
  label: string;
  tone: StatusPillTone;
} {
  const upper = action.toUpperCase();
  if (upper.includes("ACTIVATE") || upper.includes("APPROVE")) {
    return { label: action, tone: "emerald" };
  }
  if (upper.includes("SUSPEND") || upper.includes("REJECT")) {
    return { label: action, tone: "red" };
  }
  if (upper.includes("SYNC") || upper.includes("POST")) {
    return { label: action, tone: "blue" };
  }
  if (upper.includes("DOMAIN") || upper.includes("CLOSE")) {
    return { label: action, tone: "amber" };
  }
  return { label: action || "EVENT", tone: "slate" };
}

const PAGE_LIMIT = 20;

export function AuditLogsView() {
  const [logs, setLogs] = useState<readonly PlatformAuditLogItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const loadLogs = useCallback(async () => {
    setIsLoading(true);
    try {
      const sp = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_LIMIT),
      });
      if (searchQuery.trim()) sp.set("search", searchQuery.trim());
      if (actionFilter !== "ALL") sp.set("action", actionFilter);
      if (dateFilter) sp.set("date", dateFilter);

      const res = await fetch(`/api/audit-logs?${sp.toString()}`, {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
      });
      const json = (await res.json().catch(() => null)) as ApiResponse<{
        items?: readonly PlatformAuditLogItem[];
        pagination?: PaginationMeta;
      }> | null;

      if (!res.ok || !json?.success) {
        throw new Error(json?.message ?? "Gagal memuat data audit log.");
      }

      setLogs(json.data?.items ?? []);
      setPagination(json.data?.pagination ?? null);
    } catch (err) {
      setLogs([]);
      showErrorToast(
        err instanceof Error ? err.message : "Gagal memuat audit log platform.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [actionFilter, dateFilter, page, searchQuery]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  return (
    <Card
      title="Audit Log Platform Global"
      subtitle="Jejak aktivitas immutable dari Audit Service tanpa rincian transaksi finansial privat masjid."
      headerAction={
        <Button
          type="button"
          variant="outline"
          color="secondary"
          size="sm"
          loading={isLoading}
          leftIcon={<RefreshCw className="h-4 w-4" />}
          onClick={() => void loadLogs()}
          className="min-h-11"
        >
          Muat Ulang
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <TextField
            aria-label="Cari log audit platform"
            placeholder="Cari aktor, tenant, atau deskripsi..."
            leftIcon={Search}
            value={searchQuery}
            onChange={(e) => {
              setPage(1);
              setSearchQuery(e.target.value);
            }}
          />
          <SelectField
            aria-label="Filter jenis aktivitas"
            options={ACTION_OPTIONS}
            value={actionFilter}
            onChange={(e) => {
              setPage(1);
              setActionFilter(e.target.value);
            }}
          />
          <DateField
            aria-label="Filter tanggal audit"
            value={dateFilter}
            onChange={(e) => {
              setPage(1);
              setDateFilter(e.target.value);
            }}
          />
        </div>

        {isLoading && logs.length === 0 ? (
          <div className="space-y-2.5" aria-busy="true">
            <Skeleton height={44} />
            <Skeleton height={44} />
            <Skeleton height={44} />
          </div>
        ) : logs.length === 0 ? (
          <EmptyState
            title="Belum ada log audit yang cocok"
            description="Belum terdapat jejak aktivitas pada filter saat ini atau ubah filter tanggal/pencarian."
          />
        ) : (
          <div className="space-y-3">
            <div className="overflow-x-auto">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>Waktu</TableHeaderCell>
                    <TableHeaderCell>Aktor</TableHeaderCell>
                    <TableHeaderCell>Kategori</TableHeaderCell>
                    <TableHeaderCell>Target</TableHeaderCell>
                    <TableHeaderCell>Aktivitas</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {logs.map((log) => {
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

            {pagination && pagination.total > 0 ? (
              <Pagination
                currentPage={pagination.page}
                totalItems={pagination.total}
                itemsPerPage={pagination.limit}
                onPageChangeAction={setPage}
              />
            ) : null}
          </div>
        )}
      </div>
    </Card>
  );
}
