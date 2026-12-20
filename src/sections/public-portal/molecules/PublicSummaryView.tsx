"use client";

import { Download, HeartHandshake, Monitor } from "lucide-react";
import Link from "next/link";
import type { PublicDashboardDTO } from "@/modules/public-portal/domain/dto/PublicPortalDTO";
import { FundRestrictionBadge } from "@/sections/journals/atoms/FundRestrictionBadge";
import { PublicBalanceCard } from "@/sections/public-portal/atoms/PublicBalanceCard";
import { CompactPrayerWidget } from "@/sections/public-portal/molecules/CompactPrayerWidget";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import Skeleton from "@/shared-ui/components/Skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/shared-ui/components/Table";

export interface PublicSummaryViewProps {
  readonly dashboard: PublicDashboardDTO | null;
  readonly isLoading: boolean;
  readonly exportCsvUrl: string;
}

export function PublicSummaryView({
  dashboard,
  isLoading,
  exportCsvUrl,
}: PublicSummaryViewProps) {
  if (isLoading) {
    return (
      <Card className="space-y-4 p-6">
        <Skeleton height={36} />
        <Skeleton height={120} />
        <Skeleton height={160} />
      </Card>
    );
  }

  if (!dashboard) {
    return null;
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            Transparansi Keuangan Publik (ISAK 35)
          </p>
          <h2 className="text-xl font-bold text-[var(--color-text-primary)] sm:text-2xl">
            {dashboard.mosqueName}
          </h2>
          {dashboard.mosqueAddress ? (
            <p className="text-sm text-[var(--color-text-secondary)]">
              {dashboard.mosqueAddress}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <a href={exportCsvUrl} download className="w-full sm:w-auto">
            <Button
              type="button"
              variant="outline"
              leftIcon={<Download className="h-4 w-4" />}
              className="min-h-11 w-full sm:w-auto"
            >
              Unduh Kas (CSV)
            </Button>
          </a>
          <Link
            href={`/donate/${dashboard.mosqueSlug}`}
            className="w-full sm:w-auto"
          >
            <Button
              type="button"
              variant="outline"
              color="primary"
              leftIcon={<HeartHandshake className="h-4 w-4" />}
              className="min-h-11 w-full sm:w-auto"
            >
              Donasi QRIS
            </Button>
          </Link>
          <Link
            href={`/${dashboard.mosqueSlug}/tv`}
            className="w-full sm:w-auto"
          >
            <Button
              type="button"
              variant="filled"
              color="primary"
              leftIcon={<Monitor className="h-4 w-4" />}
              className="min-h-11 w-full sm:w-auto"
            >
              Buka Layar TV 16:9
            </Button>
          </Link>
        </div>
      </div>

      <CompactPrayerWidget
        slug={dashboard.mosqueSlug}
        locationLabel={dashboard.mosqueName}
        prayerTimes={dashboard.prayerTimes}
        hijriDate={dashboard.hijriDate}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <PublicBalanceCard
          label="Total Saldo Kas Masjid"
          formattedAmount={dashboard.formattedTotalBalance}
          subtitle={`Diperbarui ${new Date(dashboard.updatedAt).toLocaleString("id-ID")}`}
          accent="slate"
        />
        <PublicBalanceCard
          label="Dana Tidak Terikat"
          formattedAmount={dashboard.formattedUnrestrictedBalance}
          subtitle="Operasional & kegiatan rutin masjid"
          accent="emerald"
        />
        <PublicBalanceCard
          label="Dana Terikat"
          formattedAmount={dashboard.formattedRestrictedBalance}
          subtitle="Pembangunan, zakat, yatim & amanah khusus"
          accent="amber"
        />
      </div>

      {dashboard.funds.length > 0 ? (
        <Card className="overflow-hidden p-0">
          <div className="border-b border-[var(--color-border)] px-4 py-3 sm:px-6">
            <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
              Rincian Saldo Per Pos Dana
            </h3>
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Pos Dana</TableHeaderCell>
                  <TableHeaderCell>Klasifikasi ISAK 35</TableHeaderCell>
                  <TableHeaderCell align="right">
                    Saldo Saat Ini
                  </TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {dashboard.funds.map((fund) => (
                  <TableRow key={fund.fundCode}>
                    <TableCell>
                      <p className="font-semibold text-[var(--color-text-primary)]">
                        {fund.fundName}
                      </p>
                      <p className="font-mono text-xs text-[var(--color-text-muted)]">
                        {fund.fundCode}
                      </p>
                    </TableCell>
                    <TableCell>
                      <FundRestrictionBadge
                        restrictionType={fund.restrictionType}
                      />
                    </TableCell>
                    <TableCell
                      align="right"
                      className="font-mono font-bold tabular-nums text-[var(--color-text-primary)]"
                    >
                      {fund.formattedBalance}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      ) : null}
    </section>
  );
}
