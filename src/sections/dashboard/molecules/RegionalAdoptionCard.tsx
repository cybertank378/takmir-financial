"use client";

import { MapPin } from "lucide-react";
import { Card } from "@/shared-ui/components/Card";

export interface RegionalStatItem {
  readonly region: string;
  readonly count: number;
  readonly percent: number;
}

export interface RegionalAdoptionCardProps {
  readonly stats: readonly RegionalStatItem[];
}

export function RegionalAdoptionCard({ stats }: RegionalAdoptionCardProps) {
  return (
    <Card
      title="Sebaran per Wilayah / Kecamatan"
      subtitle="Distribusi masjid & musholla binaan LTMNU berdasarkan wilayah."
      className="h-full"
    >
      {stats.length === 0 ? (
        <p className="text-sm text-slate-500">
          Belum ada data sebaran wilayah.
        </p>
      ) : (
        <ul className="space-y-3">
          {stats.slice(0, 6).map((item) => (
            <li key={item.region} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="flex min-w-0 items-center gap-1.5 font-medium text-slate-800">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#059669]" />
                  <span className="truncate">{item.region}</span>
                </span>
                <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-slate-600">
                  {item.count} unit ({item.percent}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#059669]"
                  style={{ width: `${item.percent}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
