"use client";

import { Card } from "@/shared-ui/components/Card";
import {
  TrendAreaChart,
  type TrendAreaDataPoint,
} from "@/shared-ui/components/TrendAreaChart";

export interface PlatformGrowthChartCardProps {
  readonly data: readonly TrendAreaDataPoint[];
  readonly title?: string;
  readonly subtitle?: string;
}

export function PlatformGrowthChartCard({
  data,
  title = "Pertumbuhan Tenant Masjid & Musholla (6 Bulan Terakhir)",
  subtitle = "Tren adopsi tenant aktif dan status langganan fitur manajemen keuangan (tanpa data keuangan privat masjid).",
}: PlatformGrowthChartCardProps) {
  return (
    <Card title={title} subtitle={subtitle} className="h-full">
      <TrendAreaChart
        data={data}
        ariaLabel="Grafik pertumbuhan tenant masjid dan musholla 6 bulan terakhir"
      />
    </Card>
  );
}
