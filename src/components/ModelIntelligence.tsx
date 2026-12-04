"use client";

import { AlertTriangle, Award, ShieldCheck } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { SummaryResponse } from "@/types/dengue";

interface ModelIntelligenceProps {
  summary: SummaryResponse;
  lang: "bn" | "en";
}

export default function ModelIntelligence({
  summary,
  lang,
}: ModelIntelligenceProps) {
  const benchmarks = summary.benchmarks ?? {};
  const orderedKeys = [
    "Blend GBM-log+persist",
    "Blend GBM-L1+persist",
    "Persistence",
    "GBM-log + transfer",
    "GBM-log (no transfer)",
    "Seasonal naive",
    "Mean-3yr",
  ].filter((k) => benchmarks[k]);

  const maxMae = Math.max(
    32,
    ...orderedKeys.map((k) => benchmarks[k]?.MAE ?? 0)
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card size="sm">
          <CardHeader>
            <p className="text-xs text-muted-foreground">
              {lang === "bn" ? "সেরা মডেল MAE (২০২৫)" : "Best Model MAE (2025)"}
            </p>
            <CardTitle className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {summary.model_metrics.blend_mae}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[11px] text-muted-foreground">
              R² = 0.957 (3,264 জেলা-সপ্তাহ)
            </p>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader>
            <p className="text-xs text-muted-foreground">
              {lang === "bn" ? "Mean-3yr বেসলাইন MAE" : "Mean-3yr Baseline MAE"}
            </p>
            <CardTitle className="text-2xl font-bold text-rose-600 dark:text-rose-400 tabular-nums">
              {summary.model_metrics.mean3yr_mae}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[11px] text-muted-foreground">
              Blend {summary.model_metrics.mae_reduction_pct}% ভালো
            </p>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader>
            <p className="text-xs text-muted-foreground">
              {lang === "bn" ? "২০২৫ বাৎসরিক অনুমান" : "2025 Annual Prediction"}
            </p>
            <CardTitle className="text-2xl font-bold text-sky-600 dark:text-sky-400 tabular-nums">
              {Math.round(summary.model_metrics.test_pred_annual_2025).toLocaleString()}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[11px] text-muted-foreground">
              আসল: {Math.round(summary.model_metrics.test_actual_annual_2025).toLocaleString()} (+0.21%)
            </p>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader>
            <p className="text-xs text-muted-foreground">
              {lang === "bn" ? "জেলায় বেসলাইনকে হারিয়েছে" : "Districts Beating Baseline"}
            </p>
            <CardTitle className="text-2xl font-bold tabular-nums">
              {summary.model_metrics.beats_mean3yr_districts}/
              {summary.model_metrics.total_districts}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[11px] text-muted-foreground">
              শুধু নারায়ণগঞ্জে হারে
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Benchmark Comparison Bars */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="size-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            <span>
              {lang === "bn"
                ? "২০২৫ Held-out টেস্ট সেটে সব মডেলের তুলনা (MAE যত কম, তত ভালো)"
                : "2025 Held-out Benchmark Comparison (Lower MAE is better)"}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {orderedKeys.map((name) => {
            const m = benchmarks[name];
            const pct = Math.max(4, (m.MAE / maxMae) * 100);
            const isBest = name === "Blend GBM-log+persist";
            return (
              <div key={name} className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-2">
                    <span
                      className={
                        isBest
                          ? "font-bold text-sky-600 dark:text-sky-300"
                          : "text-foreground"
                      }
                    >
                      {name}
                    </span>
                    {isBest && (
                      <Badge
                        variant="outline"
                        className="border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300"
                      >
                        Headline
                      </Badge>
                    )}
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    MAE <b className="text-foreground">{m.MAE.toFixed(2)}</b> | R²{" "}
                    {m.R2.toFixed(3)} | বাৎসরিক ত্রুটি{" "}
                    {m.annual_err_pct >= 0 ? "+" : ""}
                    {m.annual_err_pct.toFixed(2)}%
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden bg-muted">
                  <div
                    className={`h-full transition-all ${
                      isBest
                        ? "bg-gradient-to-r from-sky-500 to-emerald-500"
                        : name === "Mean-3yr"
                          ? "bg-rose-500/80"
                          : "bg-muted-foreground/50"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Honest Caveats */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>
              {lang === "bn"
                ? "মডেলের সৎ সীমাবদ্ধতা (metrics.json থেকে যাচাইকৃত)"
                : "Honest Model Caveats (from metrics.json)"}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2.5 sm:grid-cols-2">
          {summary.caveats.map((c, i) => (
            <Alert key={i} className="bg-muted/40">
              <AlertTriangle className="size-4 text-amber-600 dark:text-amber-400" />
              <AlertDescription className="text-xs text-foreground">
                {c}
              </AlertDescription>
            </Alert>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
