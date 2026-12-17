"use client";

import { Bar, BarChart, CartesianGrid, LabelList, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { shortDate } from "@/lib/format";

/**
 * Categorical series colors, in fixed order. Validated (light surface) with the dataviz palette
 * checker: lightness band, chroma, CVD separation, normal-vision floor and contrast all pass.
 * Text never uses these colors; they only mark identity.
 */
export const SERIES = { green: "#339406", blue: "#1D5FA8", orange: "#C2410C" } as const;

const AXIS = { fontSize: 11, fill: "#4c6355" };
const GRID = "#e6eee8";

type Point = Record<string, string | number>;

function ChartTooltip({ active, payload, label, labelFormat }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string; labelFormat?: (label: string) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-border bg-surface px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-semibold text-ink">{labelFormat && label ? labelFormat(label) : label}</p>
      {payload.map((entry) => (
        <p key={entry.name} className="flex items-center gap-2 text-ink-muted">
          <span className="size-2 rounded-full" style={{ background: entry.color }} />
          <span className="flex-1">{entry.name}</span>
          <span className="font-semibold text-ink tabular">{entry.value.toLocaleString()}</span>
        </p>
      ))}
    </div>
  );
}

const legendFormatter = (value: string) => <span className="text-xs text-ink-muted">{value}</span>;

/** Daily counts for a few series on one shared axis (all are counts per day). */
export function TrendChart({ data, series, height = 260 }: { data: Point[]; series: { key: string; name: string; color: string }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="date" tickFormatter={shortDate} tick={AXIS} tickLine={false} axisLine={{ stroke: GRID }} minTickGap={24} />
        <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} width={44} />
        <Tooltip content={<ChartTooltip labelFormat={shortDate} />} cursor={{ stroke: "#c3d3c7", strokeWidth: 1 }} />
        <Legend iconType="circle" iconSize={8} formatter={legendFormatter} wrapperStyle={{ paddingTop: 8 }} />
        {series.map((entry) => (
          <Line key={entry.key} type="monotone" dataKey={entry.key} name={entry.name} stroke={entry.color} strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

/** Stacked daily bars (e.g. confirmed vs expired), with a 2px surface gap between segments. */
export function StackedBars({ data, series, height = 240 }: { data: Point[]; series: { key: string; name: string; color: string }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -16 }} barCategoryGap="20%">
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="date" tickFormatter={shortDate} tick={AXIS} tickLine={false} axisLine={{ stroke: GRID }} minTickGap={24} />
        <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} width={44} />
        <Tooltip content={<ChartTooltip labelFormat={shortDate} />} cursor={{ fill: "rgba(16,59,40,0.05)" }} />
        <Legend iconType="circle" iconSize={8} formatter={legendFormatter} wrapperStyle={{ paddingTop: 8 }} />
        {series.map((entry, index) => (
          <Bar key={entry.key} dataKey={entry.key} name={entry.name} stackId="stack" fill={entry.color} stroke="#fff" strokeWidth={2} radius={index === series.length - 1 ? [4, 4, 0, 0] : 0} maxBarSize={28} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

/** One series of horizontal bars with the value written at the end of each bar (no legend needed). */
export function RankedBars({ data, name, color = SERIES.green }: { data: { name: string; count: number }[]; name: string; color?: string }) {
  const height = Math.max(120, data.length * 30 + 16);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 36, bottom: 4, left: 0 }} barCategoryGap={6}>
        <XAxis type="number" hide allowDecimals={false} />
        <YAxis type="category" dataKey="name" tick={AXIS} tickLine={false} axisLine={false} width={150} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(16,59,40,0.05)" }} />
        <Bar dataKey="count" name={name} fill={color} radius={[0, 4, 4, 0]} maxBarSize={18}>
          <LabelList dataKey="count" position="right" style={{ fontSize: 11, fill: "#103b28", fontWeight: 600 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
