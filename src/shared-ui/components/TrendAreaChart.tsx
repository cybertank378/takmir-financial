"use client";

import clsx from "clsx";
import { useId, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface TrendAreaDataPoint {
  readonly label: string;
  readonly value: number;
  readonly formattedValue?: string;
  readonly secondaryLabel?: string;
  readonly secondaryValue?: string;
}

export interface TrendAreaChartProps {
  readonly data: readonly TrendAreaDataPoint[];
  readonly ariaLabel?: string;
  readonly height?: number;
  readonly valueFormatter?: (value: number) => string;
  readonly className?: string;
}

interface CustomTooltipPayloadItem {
  readonly payload?: TrendAreaDataPoint;
}

interface CustomTooltipProps {
  readonly active?: boolean;
  readonly payload?: readonly CustomTooltipPayloadItem[];
  readonly valueFormatter: (value: number) => string;
}

function defaultFormat(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value);
}

function TrendTooltip({ active, payload, valueFormatter }: CustomTooltipProps) {
  const point = payload?.[0]?.payload;
  if (!active || !point) {
    return null;
  }

  return (
    <div className="rounded-xl border border-emerald-200/90 bg-white/95 px-3.5 py-2.5 text-xs shadow-lg backdrop-blur-xs">
      <div className="mb-1 flex items-center gap-1.5 font-semibold text-slate-700">
        <span className="h-2 w-2 rounded-full bg-[#059669]" />
        <span>{point.label}</span>
      </div>
      <p className="font-mono text-sm font-bold text-[#065F46] tabular-nums">
        {point.formattedValue ?? valueFormatter(point.value)}
      </p>
      {point.secondaryLabel && point.secondaryValue ? (
        <p className="mt-0.5 font-mono text-[11px] text-slate-600 tabular-nums">
          {point.secondaryLabel}:{" "}
          <strong className="font-semibold text-slate-900">
            {point.secondaryValue}
          </strong>
        </p>
      ) : null}
    </div>
  );
}

export function TrendAreaChart({
  data,
  ariaLabel = "Grafik tren pertumbuhan",
  height = 240,
  valueFormatter = defaultFormat,
  className,
}: TrendAreaChartProps) {
  const rawGradientId = useId();
  const gradientId = `trend-area-${rawGradientId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [activeIndex, setActiveIndex] = useState<number | null>(
    data.length > 0 ? data.length - 1 : null,
  );

  const chartData = useMemo(() => data.map((item) => ({ ...item })), [data]);

  if (chartData.length === 0) {
    return (
      <div
        className={clsx(
          "flex h-48 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-500",
          className,
        )}
      >
        Belum ada data tren untuk ditampilkan.
      </div>
    );
  }

  const activePoint =
    activeIndex !== null && chartData[activeIndex]
      ? chartData[activeIndex]
      : chartData[chartData.length - 1];

  return (
    <figure
      aria-label={ariaLabel}
      className={clsx("w-full space-y-3", className)}
    >
      {/* Interactive Summary Bar */}
      {activePoint && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3.5 py-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
            <span className="font-semibold text-slate-700">
              {activePoint.label}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
            <span className="font-bold text-[#065F46]">
              {activePoint.formattedValue ?? valueFormatter(activePoint.value)}
            </span>
            {activePoint.secondaryLabel && activePoint.secondaryValue && (
              <span className="text-slate-600">
                {activePoint.secondaryLabel}:{" "}
                <strong className="text-slate-900">
                  {activePoint.secondaryValue}
                </strong>
              </span>
            )}
          </div>
        </div>
      )}

      {/* Responsive Recharts Area Chart */}
      <div className="w-full" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <AreaChart
            data={chartData}
            margin={{ top: 12, right: 16, left: -12, bottom: 4 }}
            onMouseMove={(state) => {
              const idx =
                typeof state?.activeTooltipIndex === "number"
                  ? state.activeTooltipIndex
                  : null;
              if (idx !== null && idx >= 0 && idx < chartData.length) {
                setActiveIndex(idx);
              }
            }}
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#059669" stopOpacity={0.32} />
                <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
              </linearGradient>
            </defs>

            <CartesianGrid
              stroke="#E2E8F0"
              strokeDasharray="4 4"
              vertical={false}
            />

            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#64748B", fontSize: 11 }}
              dy={6}
            />

            <YAxis
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
              tick={{ fill: "#94A3B8", fontSize: 11 }}
              tickFormatter={(val: number) => defaultFormat(val)}
            />

            <Tooltip
              cursor={{
                stroke: "#059669",
                strokeWidth: 1,
                strokeDasharray: "3 3",
              }}
              content={<TrendTooltip valueFormatter={valueFormatter} />}
            />

            <Area
              type="monotone"
              dataKey="value"
              stroke="#059669"
              strokeWidth={2.75}
              fill={`url(#${gradientId})`}
              activeDot={{
                r: 6,
                fill: "#065F46",
                stroke: "#FFFFFF",
                strokeWidth: 2,
              }}
              dot={{
                r: 4,
                fill: "#FFFFFF",
                stroke: "#059669",
                strokeWidth: 2,
              }}
              animationDuration={450}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Interactive Month Selector (Accessible Hover/Tap Controls) */}
      <div className="flex flex-wrap gap-1.5">
        {chartData.map((point, index) => {
          const isSelected = activeIndex === index;
          return (
            <button
              key={point.label}
              type="button"
              onMouseEnter={() => setActiveIndex(index)}
              onFocus={() => setActiveIndex(index)}
              onClick={() => setActiveIndex(index)}
              className={clsx(
                "min-h-9 rounded-lg px-2.5 text-xs font-medium transition-colors",
                isSelected
                  ? "bg-[#059669] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-[#065F46]",
              )}
            >
              {point.label}
            </button>
          );
        })}
      </div>
    </figure>
  );
}

export default TrendAreaChart;
