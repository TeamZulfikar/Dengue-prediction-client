"use client";

import { useEffect, useState } from "react";
import { Sliders } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { runWhatIfSimulation } from "@/lib/api";
import type { WhatIfResponse } from "@/types/dengue";

interface WhatIfSimulatorProps {
  district: string;
  initialCases: number;
  isLiveApi: boolean;
}

export default function WhatIfSimulator({
  district,
  initialCases,
  isLiveApi,
}: WhatIfSimulatorProps) {
  const maxCases = Math.max(600, Math.ceil((initialCases * 2) / 50) * 50);
  const [casesLastWeek, setCasesLastWeek] = useState<number>(
    Math.round(initialCases)
  );
  const [rainMm, setRainMm] = useState<number>(60);
  const [result, setResult] = useState<WhatIfResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCasesLastWeek(Math.round(initialCases));
    setResult(null);
    setError(null);
  }, [district, initialCases]);

  async function handleSimulate() {
    setLoading(true);
    setError(null);
    try {
      const res = await runWhatIfSimulation(district, casesLastWeek, rainMm);
      setResult(res);
    } catch {
      setError(
        "লাইভ FastAPI সার্ভার চালু নেই — অফলাইন মোডে সিমুলেটর চলে না।"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card size="sm">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Sliders className="size-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
          <span>What-if সিমুলেটর ({district})</span>
        </CardTitle>
        <Badge
          variant="outline"
          className={
            isLiveApi
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
          }
        >
          সেন্সিটিভিটি সিমুলেশন — প্রি-কম্পিউটেড পূর্বাভাসের ওপর অনুমান
        </Badge>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-xs text-muted-foreground">
            <div className="mb-1 flex justify-between">
              <span>গত সপ্তাহের কেস</span>
              <strong className="text-foreground tabular-nums">{casesLastWeek}</strong>
            </div>
            <input
              type="range"
              min={0}
              max={maxCases}
              step={5}
              value={casesLastWeek}
              onChange={(e) => setCasesLastWeek(Number(e.target.value))}
              className="w-full accent-sky-500"
            />
          </label>

          <label className="block text-xs text-muted-foreground">
            <div className="mb-1 flex justify-between">
              <span>৩ সপ্তাহ আগের বৃষ্টি (mm)</span>
              <strong className="text-foreground tabular-nums">{rainMm} mm</strong>
            </div>
            <input
              type="range"
              min={0}
              max={300}
              step={5}
              value={rainMm}
              onChange={(e) => setRainMm(Number(e.target.value))}
              className="w-full accent-sky-500"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            size="sm"
            onClick={handleSimulate}
            disabled={loading}
          >
            {loading ? "হিসাব হচ্ছে..." : "নতুন পূর্বাভাস দেখুন"}
          </Button>

          {result && (
            <div className="text-xs text-foreground tabular-nums">
              নতুন Blend পূর্বাভাস:{" "}
              <strong className="text-sky-600 dark:text-sky-300">
                {result.pred_blend}
              </strong>{" "}
              (GBM: {result.pred_gbm}, Persistence: {result.pred_persist})
            </div>
          )}
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription className="text-xs">{error}</AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
