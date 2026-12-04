"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { Top10Item } from "@/types/dengue";

export interface DivisionStat {
  name: string;
  bn: string;
  count: number;
  predSum: number;
  obsSum: number;
  high: number;
  medium: number;
  low: number;
}

interface DivisionForecastChartProps {
  divisions: DivisionStat[];
  top10: Top10Item[];
  lang: "bn" | "en";
  onSelectDivision: (division: string) => void;
  onSelectDistrict: (district: string) => void;
}

export default function DivisionForecastChart({
  divisions,
  top10,
  lang,
  onSelectDivision,
  onSelectDistrict,
}: DivisionForecastChartProps) {
  const [view, setView] = useState<"divisions" | "top10">("divisions");

  const chartConfig = {
    observed: {
      label: lang === "bn" ? "সর্বশেষ আসল" : "Observed",
      theme: {
        light: "oklch(0.646 0.222 41.116)",
        dark: "oklch(0.705 0.213 47.604)",
      },
    },
    forecast: {
      label: lang === "bn" ? "পূর্বাভাস (Blend)" : "Forecast (Blend)",
      theme: {
        light: "oklch(0.546 0.245 262.881)",
        dark: "oklch(0.685 0.169 237.323)",
      },
    },
  } satisfies ChartConfig;

  const data =
    view === "divisions"
      ? divisions.map((d) => ({
          key: d.name,
          label: lang === "bn" ? d.bn : d.name,
          observed: Math.round(d.obsSum),
          forecast: Math.round(d.predSum),
        }))
      : top10.map((t) => ({
          key: t.district,
          label: t.district,
          observed: Math.round(t.actual_cases ?? 0),
          forecast: Math.round(t.pred_blend),
        }));

  function handleBarClick(entry: { key?: string } | undefined) {
    if (!entry?.key) return;
    if (view === "divisions") {
      onSelectDivision(entry.key);
    } else {
      onSelectDistrict(entry.key);
    }
  }

  return (
    <Card size="sm">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <CardTitle className="flex items-center gap-2 text-sm font-bold">
            <BarChart3
              className="size-4 text-sky-600 dark:text-sky-400"
              aria-hidden="true"
            />
            <span>
              {view === "divisions"
                ? lang === "bn"
                  ? "বিভাগভিত্তিক আসল বনাম পূর্বাভাস"
                  : "Division Forecast vs Observed"
                : lang === "bn"
                  ? "শীর্ষ ১০ জেলা: আসল বনাম পূর্বাভাস"
                  : "Top 10 Districts: Forecast vs Observed"}
            </span>
          </CardTitle>
          <CardDescription className="text-[11px]">
            {lang === "bn"
              ? "বারে ক্লিক করে বিস্তারিত দেখুন"
              : "Click any bar to drill down"}
          </CardDescription>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant={view === "divisions" ? "default" : "outline"}
            size="xs"
            onClick={() => setView("divisions")}
          >
            {lang === "bn" ? "৮ বিভাগ" : "8 Divisions"}
          </Button>
          <Button
            type="button"
            variant={view === "top10" ? "default" : "outline"}
            size="xs"
            onClick={() => setView("top10")}
          >
            {lang === "bn" ? "শীর্ষ ১০" : "Top 10"}
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        <ChartContainer config={chartConfig} className="h-[250px] w-full">
          <BarChart
            data={data}
            margin={{ top: 8, right: 8, left: -12, bottom: 4 }}
          >
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tickMargin={6}
              interval={0}
              angle={view === "top10" ? -25 : 0}
              textAnchor={view === "top10" ? "end" : "middle"}
              height={view === "top10" ? 48 : 28}
              fontSize={10}
            />
            <YAxis tickLine={false} axisLine={false} fontSize={10} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            <Bar
              dataKey="observed"
              fill="var(--color-observed)"
              radius={0}
              className="cursor-pointer"
              onClick={(d) => handleBarClick(d?.payload)}
            />
            <Bar
              dataKey="forecast"
              fill="var(--color-forecast)"
              radius={0}
              className="cursor-pointer"
              onClick={(d) => handleBarClick(d?.payload)}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
