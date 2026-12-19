"use client";

import { Landmark, Lock, Wallet } from "lucide-react";
import type { FundSummaryDTO } from "@/modules/funds/domain/dto/FundResponseDTO";
import { Badge } from "@/shared-ui/components/Badge";
import { Card } from "@/shared-ui/components/Card";
import Skeleton from "@/shared-ui/components/Skeleton";

export interface FundSummaryCardsProps {
  readonly summary: FundSummaryDTO | null;
  readonly isLoading?: boolean;
}

function formatRupiah(amount: number): string {
  return `Rp ${new Intl.NumberFormat("id-ID").format(Math.trunc(amount))}`;
}

export function FundSummaryCards({
  summary,
  isLoading = false,
}: FundSummaryCardsProps) {
  if (isLoading && !summary) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Skeleton height={116} />
        <Skeleton height={116} />
        <Skeleton height={116} />
      </div>
    );
  }

  const totalBalance = summary?.totalBalance ?? 0;
  const unrestrictedBalance = summary?.unrestrictedBalance ?? 0;
  const restrictedBalance = summary?.restrictedBalance ?? 0;
  const fundsCount = summary?.fundsCount ?? 0;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      <Card className="border-slate-200/90">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Total Saldo Kas &amp; Bank
            </p>
            <p className="font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
              {formatRupiah(totalBalance)}
            </p>
            <Badge variant="soft" color="primary">
              {fundsCount} Pos Dana ISAK 35
            </Badge>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#065F46]">
            <Wallet className="h-5 w-5" />
          </span>
        </div>
      </Card>

      <Card className="border-emerald-200/80">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Dana Tidak Terikat
            </p>
            <p className="font-mono text-2xl font-extrabold text-[#065F46] tabular-nums">
              {formatRupiah(unrestrictedBalance)}
            </p>
            <Badge variant="soft" color="success">
              Operasional Masjid
            </Badge>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#059669]">
            <Landmark className="h-5 w-5" />
          </span>
        </div>
      </Card>

      <Card className="border-amber-200/80">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Dana Terikat
            </p>
            <p className="font-mono text-2xl font-extrabold text-amber-800 tabular-nums">
              {formatRupiah(restrictedBalance)}
            </p>
            <Badge variant="soft" color="warning">
              Pembangunan, Zakat, &amp; Sosial
            </Badge>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <Lock className="h-5 w-5" />
          </span>
        </div>
      </Card>
    </div>
  );
}
