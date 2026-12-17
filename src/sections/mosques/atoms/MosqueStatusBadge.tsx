"use client";

import type { MosqueStatus } from "@/modules/mosques/domain/entities/MosqueEntity";
import {
  StatusPill,
  type StatusPillTone,
} from "@/shared-ui/components/StatusPill";

export interface MosqueStatusBadgeProps {
  readonly status: MosqueStatus;
}

const STATUS_MAP: Record<string, { label: string; tone: StatusPillTone }> = {
  ACTIVE: { label: "Aktif", tone: "emerald" },
  INACTIVE: { label: "Nonaktif", tone: "slate" },
  SUSPENDED: { label: "Ditangguhkan", tone: "red" },
};

export function MosqueStatusBadge({ status }: MosqueStatusBadgeProps) {
  const mapped = STATUS_MAP[status] ?? { label: status, tone: "amber" };
  return <StatusPill label={mapped.label} tone={mapped.tone} />;
}
