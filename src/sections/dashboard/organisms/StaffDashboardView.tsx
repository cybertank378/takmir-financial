"use client";

import {
  ClipboardList,
  ExternalLink,
  FilePlus2,
  Globe,
  RefreshCw,
  Tv,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { formatRupiah } from "@/libs/utils";
import type { JournalEntryResponseDTO } from "@/modules/journals/domain/dto/JournalResponseDTO";
import { useJournalApi } from "@/modules/journals/presentation/hooks/useJournalApi";
import { DashboardKpiCard } from "@/sections/dashboard/atoms/DashboardKpiCard";
import { CompactPrayerWidget } from "@/sections/public-portal/molecules/CompactPrayerWidget";
import { ROUTES } from "@/shared/constants/routes";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { EmptyState } from "@/shared-ui/components/EmptyState";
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

export interface StaffDashboardViewProps {
  readonly tenantSlug?: string | null;
}

export function StaffDashboardView({ tenantSlug }: StaffDashboardViewProps) {
  const router = useRouter();
  const { paginate, isLoading } = useJournalApi();
  const [entries, setEntries] = useState<readonly JournalEntryResponseDTO[]>(
    [],
  );

  const loadDrafts = useCallback(async () => {
    try {
      const res = await paginate({ page: 1, limit: 10 });
      setEntries(res.items);
    } catch {
      // Fallback aman saat API sementara tidak terjangkau
    }
  }, [paginate]);

  useEffect(() => {
    void loadDrafts();
  }, [loadDrafts]);

  const draftCount = entries.filter((e) => e.status === "DRAFT").length;
  const tvHref = tenantSlug?.trim()
    ? `/${encodeURIComponent(tenantSlug.trim())}/tv`
    : null;

  return (
    <div className="space-y-6">
      <CompactPrayerWidget slug={tenantSlug} />

      <section
        aria-label="Ringkasan Operasional Staf"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <DashboardKpiCard
          label="Draft Catatan Harian"
          value={draftCount}
          badgeText="Akses Staf Terbatas"
          badgeColor="secondary"
          icon={ClipboardList}
        />

        <Card
          title="Catat Draft Transaksi"
          subtitle="Siapkan draft bukti transaksi harian untuk ditinjau Bendahara."
        >
          <Button
            type="button"
            variant="primary"
            leftIcon={<FilePlus2 className="h-4 w-4" />}
            onClick={() => router.push(`${ROUTES.JOURNALS}/create?mode=draft`)}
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
              onClick={() => router.push(ROUTES.HOME)}
              className="min-h-11 flex-1"
            >
              Portal Publik
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={!tvHref}
              leftIcon={<Tv className="h-4 w-4" />}
              rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
              onClick={() => {
                if (tvHref) {
                  router.push(tvHref);
                }
              }}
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
        headerAction={
          <Button
            type="button"
            variant="outline"
            color="secondary"
            size="sm"
            loading={isLoading}
            leftIcon={<RefreshCw className="h-4 w-4" />}
            onClick={() => void loadDrafts()}
          >
            Muat Ulang
          </Button>
        }
      >
        {isLoading && entries.length === 0 ? (
          <div className="space-y-2.5">
            <Skeleton height={44} />
            <Skeleton height={44} />
          </div>
        ) : entries.length === 0 ? (
          <EmptyState
            title="Belum ada catatan harian"
            description="Klik Buat Catatan Harian untuk menyiapkan draft transaksi baru."
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Tanggal</TableHeaderCell>
                  <TableHeaderCell>Uraian Aktivitas</TableHeaderCell>
                  <TableHeaderCell>Jenis</TableHeaderCell>
                  <TableHeaderCell className="text-right">
                    Nominal
                  </TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {entries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="whitespace-nowrap font-mono text-xs text-slate-500 tabular-nums">
                      {entry.transactionDate}
                    </TableCell>
                    <TableCell className="font-semibold text-slate-900">
                      {entry.description}
                    </TableCell>
                    <TableCell>
                      <Badge color="secondary" variant="soft">
                        {entry.sourceType}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {entry.formattedTotalAmount ||
                        formatRupiah(entry.totalAmount)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <StatusPill
                        label={
                          entry.status === "DRAFT"
                            ? "Draft"
                            : entry.status === "PENDING_APPROVAL"
                              ? "Menunggu Persetujuan"
                              : entry.status === "REJECTED"
                                ? "Ditolak"
                                : "Tercatat"
                        }
                        tone={
                          entry.status === "DRAFT"
                            ? "slate"
                            : entry.status === "PENDING_APPROVAL"
                              ? "amber"
                              : entry.status === "REJECTED"
                                ? "red"
                                : "emerald"
                        }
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
