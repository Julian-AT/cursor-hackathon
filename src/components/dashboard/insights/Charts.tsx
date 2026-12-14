"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from "recharts";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { type ChartConfig, ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { cn } from "@/lib/utils";

export interface Series {
  key: string;
  label: string;
  /** A theme slot such as `var(--chart-1)`; identity follows the series, never its rank. */
  color: string;
}

type Row = Record<string, string | number | null>;

function configOf(series: readonly Series[]): ChartConfig {
  return Object.fromEntries(series.map((s) => [s.key, { label: s.label, color: s.color }]));
}

function isEmpty(data: readonly Row[], series: readonly Series[]): boolean {
  return data.every((row) => series.every((s) => !row[s.key]));
}


const HEIGHT = "aspect-auto h-60 w-full";
const MIN_HEIGHT = 240;
const ROW_HEIGHT = 36;

/** Fits the category axis to its longest label (12px text), capped so bars keep room on a phone. */
function labelWidth(data: readonly Row[], category: string): number {
  const longest = Math.max(0, ...data.map((row) => String(row[category] ?? "").length));
  return Math.min(168, Math.max(40, Math.ceil(longest * 7.5) + 16));
}

function ticksOf([min, max]: [number, number]): number[] {
  return Array.from({ length: 6 }, (_, index) => min + ((max - min) * index) / 5);
}

const legend = <ChartLegend content={<ChartLegendContent className="flex-wrap gap-x-4 gap-y-1" />} />;

interface AreaTimelineProps {
  data: Row[];
  series: Series[];
  /** The x label to mark with a dashed line, e.g. the deadline. */
  marker?: { x: string; label: string } | null;
  /** Stack the areas (parts of a whole) instead of overlaying them. */
  stacked?: boolean;
  empty: string;
  className?: string;
}

/** Values over time as areas with a crosshair tooltip; x labels are pre-formatted on the server in event time. */
export function AreaTimeline({ data, series, marker, stacked = false, empty, className }: AreaTimelineProps) {
  if (data.length === 0 || isEmpty(data, series)) return <EmptyState className={cn("h-60", className)}>{empty}</EmptyState>;
  return (
    <ChartContainer config={configOf(series)} className={cn(HEIGHT, className)}>
      <AreaChart data={data} margin={{ left: 0, right: 12, top: 8 }}>
        <defs>
          {series.map((s) => (
            <linearGradient key={s.key} id={`fill-${s.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={`var(--color-${s.key})`} stopOpacity={0.35} />
              <stop offset="95%" stopColor={`var(--color-${s.key})`} stopOpacity={0.02} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={28} />
        <YAxis tickLine={false} axisLine={false} width={32} allowDecimals={false} />
        <ChartTooltip cursor={{ strokeDasharray: "3 3" }} content={<ChartTooltipContent indicator="line" />} />
        {marker ? <ReferenceLine x={marker.x} stroke="var(--muted-foreground)" strokeDasharray="4 4" label={{ value: marker.label, position: "insideTopRight", fill: "var(--muted-foreground)", fontSize: 11 }} /> : null}
        {series.map((s) => (
          <Area
            key={s.key}
            dataKey={s.key}
            type="monotone"
            stroke={`var(--color-${s.key})`}
            strokeWidth={2}
            fill={`url(#fill-${s.key})`}
            stackId={stacked ? "a" : undefined}
            dot={false}
            isAnimationActive={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
          />
        ))}
        {series.length > 1 ? legend : null}
      </AreaChart>
    </ChartContainer>
  );
}

interface BarsProps {
  data: Row[];
  /** The key holding each bar's category name. */
  category: string;
  series: Series[];
  stacked?: boolean;
  /** Horizontal bars, for long category names. */
  horizontal?: boolean;
  /** Fixed value axis, e.g. 0–10 for criterion averages. */
  domain?: [number, number];
  empty: string;
  className?: string;
}

/** Bars per category with a per-bar tooltip; stacked segments are split by a 2px gap in the card colour. */
export function Bars({ data, category, series, stacked = false, horizontal = false, domain, empty, className }: BarsProps) {
  if (data.length === 0 || isEmpty(data, series)) return <EmptyState className={cn("h-60", className)}>{empty}</EmptyState>;
  const last = series.length - 1;
  const radius = (index: number): [number, number, number, number] => {
    if (stacked && index !== last) return [0, 0, 0, 0];
    return horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0];
  };
  return (
    <ChartContainer
      config={configOf(series)}
      className={cn(HEIGHT, className)}
      style={horizontal ? { height: Math.max(MIN_HEIGHT, data.length * ROW_HEIGHT + (series.length > 1 ? 72 : 40)) } : undefined}
    >
      <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ left: 0, right: 12, top: 8 }} barCategoryGap="24%">
        <CartesianGrid vertical={horizontal} horizontal={!horizontal} />
        {horizontal ? (
          <>
            <XAxis type="number" tickLine={false} axisLine={false} domain={domain} ticks={domain ? ticksOf(domain) : undefined} allowDecimals={!!domain} />
            <YAxis type="category" dataKey={category} tickLine={false} axisLine={false} width={labelWidth(data, category)} />
          </>
        ) : (
          <>
            <XAxis dataKey={category} tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis tickLine={false} axisLine={false} width={32} domain={domain} ticks={domain ? ticksOf(domain) : undefined} allowDecimals={false} />
          </>
        )}
        <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
        {series.map((s, index) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            fill={`var(--color-${s.key})`}
            stackId={stacked ? "a" : undefined}
            radius={radius(index)}
            stroke="var(--card)"
            strokeWidth={stacked ? 2 : 0}
            maxBarSize={48}
            isAnimationActive={false}
          />
        ))}
        {series.length > 1 ? legend : null}
      </BarChart>
    </ChartContainer>
  );
}
