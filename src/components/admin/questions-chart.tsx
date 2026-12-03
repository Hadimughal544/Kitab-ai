"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import type { DailyPoint } from "@/lib/admin/analytics-shape";

const config = {
  in_book: { label: "From the book", color: "var(--success)" },
  general: { label: "General answer", color: "var(--warning)" },
  not_found: { label: "Not found", color: "var(--destructive)" },
} satisfies ChartConfig;

const shortDay = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export function QuestionsChart({ data }: { data: DailyPoint[] }) {
  return (
    <ChartContainer config={config} className="h-64 w-full" role="img" aria-label="Questions per day, split by outcome">
      <BarChart data={data} margin={{ left: 0, right: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="day" tickFormatter={shortDay} tickLine={false} axisLine={false} minTickGap={24} />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={(label) => shortDay(String(label))} />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="in_book" stackId="q" fill="var(--color-in_book)" />
        <Bar dataKey="general" stackId="q" fill="var(--color-general)" />
        <Bar dataKey="not_found" stackId="q" fill="var(--color-not_found)" radius={[2, 2, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}
