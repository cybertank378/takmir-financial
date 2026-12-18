"use client";

import clsx from "clsx";
import { useId, useMemo, useState } from "react";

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

const VIEWBOX_WIDTH = 640;
const VIEWBOX_HEIGHT = 240;
const PAD_LEFT = 42;
const PAD_RIGHT = 20;
const PAD_TOP = 20;
const PAD_BOTTOM = 34;

function defaultFormat(value: number): string {
  return new Intl.NumberFormat("id-ID").format(value);
}

export function TrendAreaChart({
  data,
  ariaLabel = "Grafik tren pertumbuhan",
  height = 240,
  valueFormatter = defaultFormat,
  className,
}: TrendAreaChartProps) {
  const gradientId = useId();
  const [activeIndex, setActiveIndex] = useState<number | null>(
    data.length > 0 ? data.length - 1 : null,
  );

  const chart = useMemo(() => {
    if (data.length === 0) {
      return null;
    }

    const values = data.map((d) => d.value);
    const maxVal = Math.max(...values, 1);
    const minVal = Math.min(...values, 0);
    const range = Math.max(maxVal - minVal, 1);

    const innerWidth = VIEWBOX_WIDTH - PAD_LEFT - PAD_RIGHT;
    const innerHeight = VIEWBOX_HEIGHT - PAD_TOP - PAD_BOTTOM;

    const points = data.map((point, index) => {
      const x =
        data.length === 1
          ? PAD_LEFT + innerWidth / 2
          : PAD_LEFT + (index / (data.length - 1)) * innerWidth;
      const ratio = (point.value - minVal) / range;
      const y = PAD_TOP + innerHeight - ratio * innerHeight;
      return { ...point, x, y };
    });

    const linePath = points
      .map(
        (p, idx) =>
          `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`,
      )
      .join(" ");

    const baselineY = PAD_TOP + innerHeight;
    const first = points[0];
    const last = points[points.length - 1];
    const areaPath =
      first && last
        ? `${linePath} L ${last.x.toFixed(1)} ${baselineY.toFixed(1)} L ${first.x.toFixed(1)} ${baselineY.toFixed(1)} Z`
        : "";

    const gridLines = [0, 0.25, 0.5, 0.75, 1].map((step) => {
      const y = PAD_TOP + innerHeight - step * innerHeight;
      const tickValue = Math.round(minVal + step * range);
      return { y, tickValue };
    });

    return { points, linePath, areaPath, gridLines, baselineY };
  }, [data]);

  if (!chart || data.length === 0) {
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
    activeIndex !== null && chart.points[activeIndex]
      ? chart.points[activeIndex]
      : chart.points[chart.points.length - 1];

  return (
    <figure
      aria-label={ariaLabel}
      className={clsx("w-full space-y-3", className)}
    >
      {/* Interactive Summary Bar (Hover / Tap) */}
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

      {/* Responsive SVG Area Chart */}
      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
          style={{ height }}
          className="w-full select-none"
          role="img"
          aria-label={ariaLabel}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#059669" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#059669" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid & Y Labels */}
          {chart.gridLines.map((grid) => (
            <g key={grid.y}>
              <line
                x1={PAD_LEFT}
                y1={grid.y}
                x2={VIEWBOX_WIDTH - PAD_RIGHT}
                y2={grid.y}
                stroke="#E2E8F0"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
              <text
                x={PAD_LEFT - 8}
                y={grid.y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px]"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {grid.tickValue}
              </text>
            </g>
          ))}

          {/* Emerald Gradient Area */}
          <path d={chart.areaPath} fill={`url(#${gradientId})`} />

          {/* Main Trend Line */}
          <path
            d={chart.linePath}
            fill="none"
            stroke="#059669"
            strokeWidth="2.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Points & X Axis Labels */}
          {chart.points.map((point, index) => {
            const isSelected = activeIndex === index;
            return (
              <g key={point.label}>
                {isSelected && (
                  <line
                    x1={point.x}
                    y1={PAD_TOP}
                    x2={point.x}
                    y2={chart.baselineY}
                    stroke="#059669"
                    strokeOpacity="0.3"
                    strokeDasharray="3 3"
                  />
                )}
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={isSelected ? "5.5" : "4"}
                  fill={isSelected ? "#065F46" : "#FFFFFF"}
                  stroke="#059669"
                  strokeWidth="2.5"
                />
                <text
                  x={point.x}
                  y={VIEWBOX_HEIGHT - 10}
                  textAnchor="middle"
                  className={
                    isSelected
                      ? "fill-[#065F46] text-[11px] font-semibold"
                      : "fill-slate-500 text-[11px]"
                  }
                >
                  {point.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Interactive Month Selector (Accessible Hover/Tap Controls) */}
      <div className="flex flex-wrap gap-1.5">
        {data.map((point, index) => {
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
