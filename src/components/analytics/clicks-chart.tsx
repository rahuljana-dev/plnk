"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

const config = {
  clicks: { label: "Clicks", color: "var(--chart-1)" },
} satisfies ChartConfig;

const dayLabel = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

export function ClicksChart({ data }: { data: { date: string; clicks: number }[] }) {
  return (
    <ChartContainer config={config} className="aspect-auto h-72 w-full font-mono">
      <AreaChart accessibilityLayer data={data} margin={{ left: -20, right: 20, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={24}
          tickFormatter={dayLabel}
        />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
        <ChartTooltip
          content={
            <ChartTooltipContent labelFormatter={(value) => dayLabel(String(value))} />
          }
        />
        <Area
          dataKey="clicks"
          type="monotone"
          stroke="var(--color-clicks)"
          strokeWidth={2}
          fill="var(--color-clicks)"
          fillOpacity={0.08}
        />
      </AreaChart>
    </ChartContainer>
  );
}
