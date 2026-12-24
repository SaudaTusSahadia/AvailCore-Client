"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatMoney, formatNumber } from "@/lib/format";

export type ChartPoint = { label: string; value: number };

const axisTick = { fill: "var(--subtle)", fontSize: 11, fontWeight: 600 };
const tooltipStyle = {
  background: "var(--surface)",
  border: "1px solid var(--line-strong)",
  borderRadius: 12,
  boxShadow: "var(--shadow-pop)",
  fontSize: 12,
  color: "var(--ink)",
  padding: "8px 12px",
};

/** Used on light surfaces in both themes; reads CSS vars so dark mode follows the tokens. */
function gridStroke() {
  return "var(--line)";
}

export function EarningsChart({
  data,
  height = 240,
  seriesLabel = "Earnings",
}: {
  data: ChartPoint[];
  height?: number;
  seriesLabel?: string;
}) {
  const empty = data.every((point) => point.value === 0);
  return (
    <div className="relative w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="earningsFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--brand)" stopOpacity={0.3} />
              <stop offset="100%" stopColor="var(--brand)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 5" vertical={false} stroke={gridStroke()} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} dy={8} />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={axisTick}
            width={54}
            tickFormatter={(value: number) => formatMoney(value, { compact: true })}
          />
          <Tooltip
            cursor={{ stroke: "var(--line-strong)", strokeDasharray: "4 4" }}
            contentStyle={tooltipStyle}
            labelStyle={{ color: "var(--muted)", fontWeight: 600, marginBottom: 2 }}
            itemStyle={{ color: "var(--ink)", fontWeight: 700 }}
            formatter={(value) => [formatMoney(Number(value)), seriesLabel]}
          />
          <Area
            type="monotone"
            dataKey="value"
            name={seriesLabel}
            stroke="var(--brand)"
            strokeWidth={2.5}
            fill="url(#earningsFill)"
            dot={{ r: 3, fill: "var(--surface)", stroke: "var(--brand)", strokeWidth: 2 }}
            activeDot={{ r: 5, fill: "var(--brand)", stroke: "var(--surface)", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
      {empty ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <p className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-muted shadow-sm">
            No recorded earnings in this period yet
          </p>
        </div>
      ) : null}
    </div>
  );
}

export function BookingsBarChart({
  data,
  height = 240,
  seriesLabel = "Bookings",
}: {
  data: ChartPoint[];
  height?: number;
  seriesLabel?: string;
}) {
  const empty = data.every((point) => point.value === 0);
  return (
    <div className="relative w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 8, left: -18, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid strokeDasharray="3 5" vertical={false} stroke={gridStroke()} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} dy={8} />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={axisTick}
            width={44}
            allowDecimals={false}
            tickFormatter={(value: number) => formatNumber(value)}
          />
          <Tooltip
            cursor={{ fill: "var(--surface-2)", opacity: 0.7 }}
            contentStyle={tooltipStyle}
            labelStyle={{ color: "var(--muted)", fontWeight: 600, marginBottom: 2 }}
            itemStyle={{ color: "var(--ink)", fontWeight: 700 }}
            formatter={(value) => [formatNumber(Number(value)), seriesLabel]}
          />
          <Bar dataKey="value" name={seriesLabel} fill="var(--brand)" radius={[7, 7, 3, 3]} maxBarSize={38} />
        </BarChart>
      </ResponsiveContainer>
      {empty ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <p className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-muted shadow-sm">
            No bookings in this period yet
          </p>
        </div>
      ) : null}
    </div>
  );
}
