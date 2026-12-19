"use client";

import { CheckCircle2 } from "lucide-react";
import type { MosqueResponseDTO } from "@/modules/mosques/domain/dto/MosqueResponseDTO";
import Badge from "@/shared-ui/components/Badge";
import { Button } from "@/shared-ui/components/Button";
import { Card } from "@/shared-ui/components/Card";
import { EmptyState } from "@/shared-ui/components/EmptyState";

export interface PendingVerificationQueueCardProps {
  readonly queue: readonly MosqueResponseDTO[];
  readonly isMutating?: boolean;
  readonly onOpenDetail: (id: string) => void;
  readonly onVerify: (tenant: MosqueResponseDTO) => void;
}

export function PendingVerificationQueueCard({
  queue,
  isMutating = false,
  onOpenDetail,
  onVerify,
}: PendingVerificationQueueCardProps) {
  return (
    <Card
      title="Antrean Verifikasi Tenant Baru"
      subtitle="Masjid & musholla berstatus PENDING yang menunggu persetujuan LTMNU."
      className="h-full"
    >
      {queue.length === 0 ? (
        <EmptyState
          title="Semua Tenant Terverifikasi"
          description="Tidak ada masjid atau musholla yang menunggu verifikasi saat ini."
        />
      ) : (
        <ul className="divide-y divide-slate-100">
          {queue.slice(0, 5).map((tenant) => (
            <li
              key={tenant.id}
              className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {tenant.name}
                  </p>
                  <Badge
                    color={
                      tenant.mosqueType === "MUSHOLLA" ? "info" : "primary"
                    }
                    variant="soft"
                  >
                    {tenant.mosqueType}
                  </Badge>
                </div>
                <p className="truncate text-xs text-slate-500">
                  {[tenant.mosqueCode, tenant.region]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onOpenDetail(tenant.id)}
                  className="min-h-11"
                >
                  Detail
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  loading={isMutating}
                  leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                  onClick={() => onVerify(tenant)}
                  className="min-h-11"
                >
                  Verifikasi
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
