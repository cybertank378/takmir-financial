"use client";

import { ExternalLink, PauseCircle, PlayCircle } from "lucide-react";
import Link from "next/link";
import type { CampaignResponseDTO } from "@/modules/donations/domain/dto/DonationResponseDTO";
import type { CampaignStatus } from "@/modules/donations/domain/entities/CampaignEntity";
import { CampaignProgressBar } from "@/sections/donations/atoms/CampaignProgressBar";
import { Button } from "@/shared-ui/components/Button";
import { EmptyState } from "@/shared-ui/components/EmptyState";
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

export interface CampaignTableViewProps {
  readonly items: readonly CampaignResponseDTO[];
  readonly isLoading: boolean;
  readonly canManage: boolean;
  readonly updatingId?: string | null;
  readonly onUpdateStatus: (
    campaign: CampaignResponseDTO,
    nextStatus: CampaignStatus,
  ) => void;
}

const STATUS_META: Record<
  CampaignStatus,
  { readonly label: string; readonly tone: StatusPillTone }
> = {
  ACTIVE: { label: "Aktif", tone: "emerald" },
  PAUSED: { label: "Dijeda", tone: "amber" },
  COMPLETED: { label: "Selesai", tone: "blue" },
};

export function CampaignTableView({
  items,
  isLoading,
  canManage,
  updatingId,
  onUpdateStatus,
}: CampaignTableViewProps) {
  if (isLoading) {
    return (
      <div className="space-y-3 p-4">
        <Skeleton height={48} />
        <Skeleton height={48} />
        <Skeleton height={48} />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title="Belum ada kampanye donasi"
        description="Buat kampanye infak, zakat, atau wakaf untuk menerima donasi jamaah melalui QRIS dan Virtual Account."
      />
    );
  }

  return (
    <Table>
      <TableHead>
        <TableRow>
          <TableHeaderCell>Kampanye &amp; Periode</TableHeaderCell>
          <TableHeaderCell>Progres Pengumpulan</TableHeaderCell>
          <TableHeaderCell>Status</TableHeaderCell>
          <TableHeaderCell align="right">Aksi</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {items.map((campaign) => {
          const statusMeta = STATUS_META[campaign.status];
          const isUpdating = updatingId === campaign.id;

          return (
            <TableRow key={campaign.id}>
              <TableCell>
                <p className="font-semibold text-[var(--color-text-primary)]">
                  {campaign.title}
                </p>
                <p className="font-mono text-xs tabular-nums text-[var(--color-text-muted)]">
                  {campaign.startDate}
                  {campaign.endDate
                    ? ` s/d ${campaign.endDate}`
                    : " — Berjalan"}
                </p>
              </TableCell>
              <TableCell className="min-w-[220px]">
                <CampaignProgressBar
                  collectedAmount={campaign.collectedAmount}
                  formattedCollectedAmount={campaign.formattedCollectedAmount}
                  targetAmount={campaign.targetAmount}
                  formattedTargetAmount={campaign.formattedTargetAmount}
                  progressPercentage={campaign.progressPercentage}
                />
              </TableCell>
              <TableCell>
                <StatusPill tone={statusMeta.tone} label={statusMeta.label} />
              </TableCell>
              <TableCell align="right">
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <Link href={`/donate/${campaign.slug}`} target="_blank">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
                      className="min-h-11 sm:min-h-9"
                    >
                      Halaman QRIS
                    </Button>
                  </Link>

                  {canManage && campaign.status === "ACTIVE" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      loading={isUpdating}
                      leftIcon={<PauseCircle className="h-3.5 w-3.5" />}
                      onClick={() => onUpdateStatus(campaign, "PAUSED")}
                      className="min-h-11 sm:min-h-9"
                    >
                      Jeda
                    </Button>
                  ) : null}

                  {canManage && campaign.status === "PAUSED" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="filled"
                      color="primary"
                      loading={isUpdating}
                      leftIcon={<PlayCircle className="h-3.5 w-3.5" />}
                      onClick={() => onUpdateStatus(campaign, "ACTIVE")}
                      className="min-h-11 sm:min-h-9"
                    >
                      Aktifkan
                    </Button>
                  ) : null}
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
