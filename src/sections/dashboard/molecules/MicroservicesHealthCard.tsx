"use client";

import { Activity } from "lucide-react";
import { Card } from "@/shared-ui/components/Card";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import Skeleton from "@/shared-ui/components/Skeleton";

export interface MicroserviceHealthItem {
  readonly id?: string;
  readonly name: string;
  readonly status: "healthy" | "degraded";
  readonly uptimePercent: string;
  readonly latencyMs: number;
}

export interface MicroservicesHealthCardProps {
  readonly services: readonly MicroserviceHealthItem[];
  readonly isLoading?: boolean;
}

export function MicroservicesHealthCard({
  services,
  isLoading = false,
}: MicroservicesHealthCardProps) {
  return (
    <Card
      title="Kesehatan Layanan Microservices"
      subtitle="Status real-time layanan inti TakmirAmanah."
      headerAction={
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669]">
          <Activity className="h-3.5 w-3.5" />
          Live
        </span>
      }
      className="h-full"
    >
      {isLoading && services.length === 0 ? (
        <div className="space-y-2.5" aria-busy="true">
          <Skeleton height={32} />
          <Skeleton height={32} />
          <Skeleton height={32} />
          <Skeleton height={32} />
        </div>
      ) : services.length === 0 ? (
        <EmptyState
          title="Status layanan belum tersedia"
          description="Menunggu metrik kesehatan langsung dari API Gateway."
        />
      ) : (
        <ul className="divide-y divide-slate-100">
          {services.map((service, idx) => {
            const isHealthy = service.status === "healthy";
            return (
              <li
                key={service.id ?? `${service.name}-${idx}`}
                className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      isHealthy ? "bg-[#059669]" : "bg-rose-500"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate text-sm font-medium text-slate-800">
                    {service.name}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-3 font-mono text-xs tabular-nums">
                  <span className="font-semibold text-[#065F46]">
                    {service.uptimePercent}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">
                    {service.latencyMs} ms
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
