"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ChevronRight,
  MapPin,
  Printer,
  Search,
  ShieldCheck,
} from "lucide-react";
import AppSidebar, { type ActiveTab } from "@/components/AppSidebar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import DistrictExplorer from "@/components/DistrictExplorer";
import DivisionForecastChart from "@/components/DivisionForecastChart";
import ModelIntelligence from "@/components/ModelIntelligence";
import TimeseriesChart from "@/components/TimeseriesChart";
import WhatIfSimulator from "@/components/WhatIfSimulator";
import {
  fetchDistrictPrediction,
  fetchDivision,
  loadInitialDashboardData,
} from "@/lib/api";
import type {
  DistrictPrediction,
  DistrictSummary,
  DivisionDetail,
  RiskLevel,
  SummaryResponse,
  TimeseriesPoint,
  Top10Item,
} from "@/types/dengue";

const BangladeshMap = dynamic(() => import("@/components/BangladeshMap"), {
  ssr: false,
  loading: () => (
    <Card className="flex h-[380px] items-center justify-center text-sm text-muted-foreground sm:h-[440px]">
      ম্যাপ লোড হচ্ছে...
    </Card>
  ),
});

const RISK_BADGE: Record<RiskLevel, { bn: string; en: string; cls: string }> = {
  high: {
    bn: "বেশি ঝুঁকি",
    en: "High Risk",
    cls: "bg-red-500/10 text-red-700 border-red-500/40 dark:bg-red-500/20 dark:text-red-300",
  },
  medium: {
    bn: "মাঝারি ঝুঁকি",
    en: "Medium Risk",
    cls: "bg-amber-500/10 text-amber-700 border-amber-500/40 dark:bg-amber-500/20 dark:text-amber-300",
  },
  low: {
    bn: "কম ঝুঁকি",
    en: "Low Risk",
    cls: "bg-emerald-500/10 text-emerald-700 border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-300",
  },
};

const RISK_DOT: Record<RiskLevel, string> = {
  high: "bg-red-500",
  medium: "bg-amber-500",
  low: "bg-emerald-500",
};

export default function HomePage() {
  const [lang, setLang] = useState<"bn" | "en">("bn");
  const [activeTab, setActiveTab] = useState<ActiveTab>("map");
  const [loading, setLoading] = useState(true);
  const [isLiveApi, setIsLiveApi] = useState(false);

  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [districts, setDistricts] = useState<DistrictSummary[]>([]);
  const [top10, setTop10] = useState<Top10Item[]>([]);

  const [selectedDivision, setSelectedDivision] = useState<string | null>(null);
  const [divisionDetail, setDivisionDetail] = useState<DivisionDetail | null>(
    null
  );
  const [selectedDistrict, setSelectedDistrict] = useState<string | null>(null);
  const [districtPred, setDistrictPred] = useState<DistrictPrediction | null>(
    null
  );
  const [districtTs, setDistrictTs] = useState<TimeseriesPoint[]>([]);
  const [districtTs2026, setDistrictTs2026] = useState<TimeseriesPoint[]>([]);
  const [chartYear, setChartYear] = useState<"2026" | "2025">("2026");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    loadInitialDashboardData()
      .then((res) => {
        setSummary(res.summary);
        setDistricts(res.districts);
        setTop10(res.top10);
        setIsLiveApi(res.isLiveApi);
        const paramDist = new URLSearchParams(window.location.search).get(
          "district"
        );
        if (paramDist) {
          const match = res.districts.find(
            (d) => d.district.toLowerCase() === paramDist.toLowerCase()
          );
          if (match) {
            setSelectedDivision(match.division);
            setSelectedDistrict(match.district);
            fetchDivision(match.division).then(setDivisionDetail);
            fetchDistrictPrediction(match.district).then((p) => {
              setDistrictPred(p.prediction);
              setDistrictTs(p.timeseries);
              setDistrictTs2026(p.timeseries2026);
            });
          }
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSelectDivision(div: string) {
    setActiveTab("map");
    setSelectedDivision(div);
    setSelectedDistrict(null);
    setDistrictPred(null);
    window.history.replaceState(null, "", window.location.pathname);
    const detail = await fetchDivision(div);
    setDivisionDetail(detail);
  }

  async function handleSelectDistrict(districtName: string) {
    setActiveTab("map");
    const found = districts.find(
      (d) => d.district.toLowerCase() === districtName.toLowerCase()
    );
    const canonical = found ? found.district : districtName;
    if (found && found.division !== selectedDivision) {
      setSelectedDivision(found.division);
      const detail = await fetchDivision(found.division);
      setDivisionDetail(detail);
    }
    setSelectedDistrict(canonical);
    setSearchQuery("");
    window.history.replaceState(
      null,
      "",
      `?district=${encodeURIComponent(canonical)}`
    );
    const res = await fetchDistrictPrediction(canonical);
    setDistrictPred(res.prediction);
    setDistrictTs(res.timeseries);
    setDistrictTs2026(res.timeseries2026);
  }

  function resetToNational() {
    setSelectedDivision(null);
    setDivisionDetail(null);
    setSelectedDistrict(null);
    setDistrictPred(null);
    setDistrictTs([]);
    setDistrictTs2026([]);
    window.history.replaceState(null, "", window.location.pathname);
  }

  const divisionsStats = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        bn: string;
        count: number;
        predSum: number;
        obsSum: number;
        high: number;
        medium: number;
        low: number;
      }
    >();
    for (const d of districts) {
      const cur = map.get(d.division) ?? {
        name: d.division,
        bn: d.division_bn,
        count: 0,
        predSum: 0,
        obsSum: 0,
        high: 0,
        medium: 0,
        low: 0,
      };
      cur.count += 1;
      cur.predSum += d.pred_blend;
      cur.obsSum += d.actual_cases ?? 0;
      cur[d.risk_level] += 1;
      map.set(d.division, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.predSum - a.predSum);
  }, [districts]);

  const highRiskCount = useMemo(
    () => districts.filter((d) => d.risk_level === "high").length,
    [districts]
  );

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return districts
      .filter(
        (d) =>
          d.district.toLowerCase().includes(q) ||
          d.division.toLowerCase().includes(q) ||
          d.division_bn.includes(q)
      )
      .slice(0, 8);
  }, [districts, searchQuery]);

  if (loading || !summary) {
    return (
      <main className="mx-auto flex min-h-screen max-w-6xl items-center justify-center px-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Activity className="size-4 animate-pulse text-sky-500" />
          <span>ড্যাশবোর্ড লোড হচ্ছে...</span>
        </div>
      </main>
    );
  }

  const dataAsOf = summary.data_as_of ?? summary.latest_observed_week;
  const dataAgeDays = Math.max(
    0,
    Math.floor((Date.now() - Date.parse(`${dataAsOf}T00:00:00Z`)) / 86400000)
  );
  const isStaleData = Number.isFinite(dataAgeDays) && dataAgeDays > 3;

  const tickerText = `Last observed week: ${summary.latest_observed_week} (আসল কেস ${Math.round(
    summary.national_actual_latest_week
  ).toLocaleString()}) | Forecast week: ${summary.latest_week} (built from data up to ${
    summary.latest_observed_week
  }): ${Math.round(
    summary.national_pred_next_week
  ).toLocaleString()} | শীর্ষ ৩ ঝুঁকিপূর্ণ জেলা: ${top10
    .slice(0, 3)
    .map((t) => `${t.district} (${t.pred_blend})`)
    .join(", ")} | মডেল MAE ${summary.model_metrics.blend_mae} বনাম Mean-3yr ${
    summary.model_metrics.mean3yr_mae
  } (${summary.model_metrics.beats_mean3yr_districts}/64 জেলায় জয়)`;

  return (
    <SidebarProvider>
      <AppSidebar
        lang={lang}
        onToggleLang={() => setLang((l) => (l === "bn" ? "en" : "bn"))}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        latestObservedWeek={summary.latest_observed_week}
        isLiveApi={isLiveApi}
        dataAsOf={dataAsOf}
        dataAgeDays={dataAgeDays}
        isStaleData={isStaleData}
      />
      <SidebarInset className="min-w-0 overflow-x-hidden">
        {/* Top Attribution Watermark */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-1 text-[11px] text-muted-foreground">
          <span>
            Developed by{" "}
            <strong className="font-semibold text-foreground">
              Team Zulfikar
            </strong>
          </span>
          <a
            href="https://www.facebook.com/profile.php?id=61596799916776"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-sky-600 hover:underline dark:text-sky-400"
          >
            Facebook Page →
          </a>
        </div>

        {/* Live Ticker Bar with Sidebar Toggle */}
        <div className="no-print flex items-center border-b border-sky-500/20 bg-sky-500/10 text-xs text-sky-900 dark:bg-sky-950/40 dark:text-sky-200">
          <div className="flex shrink-0 items-center border-r border-sky-500/20 px-2 py-1">
            <SidebarTrigger />
          </div>
          <div className="min-w-0 flex-1 overflow-hidden py-1.5">
            <div className="animate-ticker whitespace-nowrap">
              <span className="mx-8">{tickerText}</span>
              <span className="mx-8">{tickerText}</span>
            </div>
          </div>
        </div>

        <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6">
        {/* Hero KPI Strip */}
        <section className="no-print grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card size="sm">
            <CardHeader>
              <CardDescription className="text-xs">
                {lang === "bn"
                  ? "আগামী ১ সপ্তাহে সারাদেশে পূর্বাভাস"
                  : "Next-week National Forecast"}
              </CardDescription>
              <CardTitle className="text-2xl font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                {Math.round(summary.national_pred_next_week).toLocaleString()}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-[11px] text-muted-foreground">
                {`Forecast week: ${summary.latest_week} (built from data up to ${summary.latest_observed_week})`}
              </p>
            </CardContent>
          </Card>

          <Card size="sm">
            <CardHeader>
              <CardDescription className="text-xs">
                {lang === "bn"
                  ? "সর্বশেষ সপ্তাহের আসল কেস (Observed)"
                  : "Latest Observed Weekly Cases"}
              </CardDescription>
              <CardTitle className="text-2xl font-bold tabular-nums">
                {Math.round(summary.national_actual_latest_week).toLocaleString()}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-[11px] text-muted-foreground">
                {`Last observed week: ${summary.latest_observed_week}`}
              </p>
            </CardContent>
          </Card>

          <Card size="sm">
            <CardHeader>
              <CardDescription className="text-xs">
                {lang === "bn"
                  ? "মডেল নির্ভুলতা (২০২৫ Held-out)"
                  : "Model Accuracy (2025 Held-out)"}
              </CardDescription>
              <CardTitle className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                MAE {summary.model_metrics.blend_mae}{" "}
                <span className="text-sm font-normal text-muted-foreground">
                  vs {summary.model_metrics.mean3yr_mae}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-[11px] text-muted-foreground">
                {lang === "bn"
                  ? `${summary.model_metrics.mae_reduction_pct}% কম ভুল (${summary.model_metrics.beats_mean3yr_districts}/64 জেলায় জয়)`
                  : `${summary.model_metrics.mae_reduction_pct}% lower MAE (${summary.model_metrics.beats_mean3yr_districts}/64 districts)`}
              </p>
            </CardContent>
          </Card>

          <Card size="sm">
            <CardHeader>
              <CardDescription className="text-xs">
                {lang === "bn"
                  ? "উচ্চ ঝুঁকিপূর্ণ জেলা (≥১০০ কেস)"
                  : "High-Risk Districts (≥100 cases)"}
              </CardDescription>
              <CardTitle className="text-2xl font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                {highRiskCount}{" "}
                <span className="text-sm font-normal text-muted-foreground">/ 64</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-[11px] text-muted-foreground">
                {top10[0]
                  ? `${lang === "bn" ? "শীর্ষে" : "Top"}: ${top10[0].district} (${top10[0].pred_blend})`
                  : ""}
              </p>
            </CardContent>
          </Card>
        </section>

        {activeTab === "explorer" ? (
          <DistrictExplorer
            districts={districts}
            lang={lang}
            onSelectDistrict={handleSelectDistrict}
          />
        ) : activeTab === "model" ? (
          <ModelIntelligence summary={summary} lang={lang} />
        ) : (
          <>
            {/* Search + Breadcrumb */}
            <section className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <nav className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
                <Button
                  type="button"
                  variant={!selectedDivision ? "secondary" : "ghost"}
                  size="sm"
                  onClick={resetToNational}
                >
                  {lang === "bn" ? "বাংলাদেশ" : "Bangladesh"}
                </Button>
                {selectedDivision && (
                  <>
                    <ChevronRight className="size-4 text-muted-foreground" />
                    <Button
                      type="button"
                      variant={!selectedDistrict ? "secondary" : "ghost"}
                      size="sm"
                      onClick={() => handleSelectDivision(selectedDivision)}
                    >
                      {selectedDivision}
                    </Button>
                  </>
                )}
                {selectedDistrict && (
                  <>
                    <ChevronRight className="size-4 text-muted-foreground" />
                    <Badge variant="secondary" className="px-2.5 py-1 text-xs">
                      {selectedDistrict}
                    </Badge>
                  </>
                )}
              </nav>

              <div className="relative w-full sm:w-80">
                <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
                <Input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    lang === "bn"
                      ? "যেকোনো জেলা খুঁজুন (Dhaka, Cumilla)..."
                      : "Search district (Dhaka, Cumilla)..."
                  }
                  className="h-9 pl-9 text-sm"
                />
                {searchMatches.length > 0 && (
                  <div className="absolute z-30 mt-1 w-full overflow-hidden border border-border bg-popover text-popover-foreground shadow-xl">
                    {searchMatches.map((m) => (
                      <button
                        key={m.district}
                        type="button"
                        onClick={() => handleSelectDistrict(m.district)}
                        className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs transition hover:bg-muted"
                      >
                        <span>
                          <strong className="text-foreground">{m.district}</strong>{" "}
                          <span className="text-muted-foreground">
                            ({m.division_bn})
                          </span>
                        </span>
                        <span className="font-semibold text-sky-600 dark:text-sky-300 tabular-nums">
                          {m.pred_blend}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Map + Drill-down Panel */}
            <section className="grid gap-6 lg:grid-cols-12">
              <div className="no-print min-w-0 space-y-4 lg:col-span-6">
                <BangladeshMap
                  districts={districts}
                  selectedDivision={selectedDivision}
                  selectedDistrict={selectedDistrict}
                  onSelectDivision={handleSelectDivision}
                  onSelectDistrict={handleSelectDistrict}
                  onResetView={resetToNational}
                />

                {/* 8 Division Summary Cards */}
                <Card size="sm">
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-xs font-semibold">
                      {lang === "bn"
                        ? "৮ বিভাগের সারসংক্ষেপ (ক্লিক করে ড্রিল-ডাউন করুন)"
                        : "8 Divisions Overview (Click to drill-down)"}
                    </CardTitle>
                    {selectedDivision && (
                      <Button
                        type="button"
                        variant="link"
                        size="xs"
                        onClick={resetToNational}
                      >
                        {lang === "bn" ? "সব বিভাগ দেখুন" : "Reset"}
                      </Button>
                    )}
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {divisionsStats.map((div) => {
                      const active = selectedDivision === div.name;
                      return (
                        <button
                          key={div.name}
                          type="button"
                          onClick={() => handleSelectDivision(div.name)}
                          className={`border p-2.5 text-left transition ${
                            active
                              ? "border-sky-500 bg-sky-500/10"
                              : "border-border bg-muted/30 hover:border-foreground/30 hover:bg-muted/60"
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="truncate font-semibold text-foreground">
                              {lang === "bn" ? div.bn : div.name}
                            </span>
                            <span className="text-[10px] text-muted-foreground">
                              {div.count}
                            </span>
                          </div>
                          <p className="mt-1 text-sm font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                            {Math.round(div.predSum)}
                          </p>
                          <div className="mt-1.5 flex h-1 w-full overflow-hidden bg-muted">
                            {div.high > 0 && (
                              <div
                                className="bg-red-500"
                                style={{ width: `${(div.high / div.count) * 100}%` }}
                              />
                            )}
                            {div.medium > 0 && (
                              <div
                                className="bg-amber-500"
                                style={{
                                  width: `${(div.medium / div.count) * 100}%`,
                                }}
                              />
                            )}
                            {div.low > 0 && (
                              <div
                                className="bg-emerald-500"
                                style={{ width: `${(div.low / div.count) * 100}%` }}
                              />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </CardContent>
                </Card>
              </div>

              <div className="min-w-0 space-y-4 lg:col-span-6">
                {districtPred ? (
                  <div className="space-y-4">
                    <Card className="print-card">
                      <CardHeader className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <CardTitle className="flex items-center gap-2 text-xl font-bold">
                            <MapPin className="size-4 text-sky-600 dark:text-sky-400" />
                            <span>
                              {districtPred.district}{" "}
                              <span className="text-sm font-normal text-muted-foreground">
                                ({districtPred.division_bn})
                              </span>
                            </span>
                          </CardTitle>
                          <CardDescription className="mt-0.5 text-xs">
                            {`Forecast week: ${districtPred.week_start} (built from data up to ${
                              districtPred.actual_week ?? summary.latest_observed_week
                            })`}
                          </CardDescription>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {districtPred.actual_cases !== null &&
                            districtPred.actual_cases > 0 && (() => {
                              const pct =
                                ((districtPred.pred_blend -
                                  districtPred.actual_cases) /
                                  districtPred.actual_cases) *
                                100;
                              const isUp = pct >= 0;
                              return (
                                <Badge
                                  variant="outline"
                                  className={`tabular-nums ${
                                    isUp
                                      ? "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                                      : "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                  }`}
                                >
                                  {isUp ? "↑" : "↓"}{" "}
                                  {pct >= 0 ? `+${pct.toFixed(1)}%` : `${pct.toFixed(1)}%`}
                                </Badge>
                              );
                            })()}
                          <Badge
                            variant="outline"
                            className={RISK_BADGE[districtPred.risk_level].cls}
                          >
                            {lang === "bn"
                              ? RISK_BADGE[districtPred.risk_level].bn
                              : RISK_BADGE[districtPred.risk_level].en}
                          </Badge>
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => window.print()}
                            className="no-print"
                            title="Print / Save 1-Page PDF Report"
                          >
                            <Printer className="size-3.5" />
                            <span>PDF</span>
                          </Button>
                        </div>
                      </CardHeader>

                      <CardContent className="space-y-3">
                        <div className="grid grid-cols-3 gap-3">
                          <div className="border border-border bg-muted/30 p-3">
                            <p className="text-[11px] text-muted-foreground">
                              {lang === "bn"
                                ? "পূর্বাভাস (Blend)"
                                : "Forecast (Blend)"}
                            </p>
                            <p className="mt-1 text-2xl font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                              {districtPred.pred_blend}
                            </p>
                          </div>
                          <div className="border border-border bg-muted/30 p-3">
                            <p className="text-[11px] text-muted-foreground">
                              {lang === "bn" ? "সর্বশেষ আসল" : "Latest Observed"}
                            </p>
                            <p className="mt-1 text-2xl font-bold tabular-nums">
                              {districtPred.actual_cases ?? "—"}
                            </p>
                          </div>
                          <div className="border border-border bg-muted/30 p-3">
                            <p className="text-[11px] text-muted-foreground">
                              GBM / Persist
                            </p>
                            <p className="mt-1 text-base font-semibold tabular-nums">
                              {districtPred.pred_gbm} /{" "}
                              {districtPred.pred_persist}
                            </p>
                          </div>
                        </div>

                        {/* 50/50 Blend Split Bar */}
                        <div className="border border-border bg-muted/20 p-3">
                          <div className="mb-1.5 flex flex-wrap justify-between gap-2 text-[11px] text-muted-foreground">
                            <span>GBM-log (+transfer): 50%</span>
                            <span>Persistence: 50% (weights fixed in advance)</span>
                          </div>
                          <div className="flex h-2 w-full overflow-hidden bg-muted">
                            <div className="w-1/2 bg-sky-500" />
                            <div className="w-1/2 bg-emerald-500" />
                          </div>
                        </div>

                        {/* Explainability Bars */}
                        <div className="border border-border bg-muted/20 p-3.5">
                          <h3 className="text-xs font-semibold">
                            {lang === "bn"
                              ? "কেন এই পূর্বাভাস? (মডেলের ব্যাখ্যা)"
                              : "Why this forecast? (Model breakdown)"}
                          </h3>
                          <div className="mt-2.5 space-y-2">
                            {districtPred.reasons.slice(0, 7).map((r, idx) => {
                              const maxImp = Math.max(
                                1,
                                ...districtPred.reasons.map((x) => x.impact)
                              );
                              const barPct =
                                r.impact > 0
                                  ? Math.max(8, (r.impact / maxImp) * 100)
                                  : 0;
                              return (
                                <div key={idx} className="space-y-1 text-xs">
                                  <div className="flex items-center justify-between gap-2 text-muted-foreground">
                                    <span>{r.label}</span>
                                    {r.impact > 0 && (
                                      <span className="font-mono font-semibold text-sky-600 dark:text-sky-300">
                                        +{r.impact}
                                      </span>
                                    )}
                                  </div>
                                  {r.impact > 0 && (
                                    <div className="h-1.5 w-full overflow-hidden bg-muted">
                                      <div
                                        className="h-full bg-sky-500"
                                        style={{ width: `${barPct}%` }}
                                      />
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                          <p className="mt-2.5 text-[11px] text-amber-700 dark:text-amber-300/90">
                            SHAP অবদান দেখায়, কার্যকারণ প্রমাণ করে না।
                          </p>
                        </div>

                        {/* Precautions */}
                        <div className="border border-border bg-muted/20 p-3.5">
                          <h3 className="text-xs font-semibold">
                            {lang === "bn" ? "সতর্কতা ও করণীয়" : "Precautions"}
                          </h3>
                          <ul className="mt-1.5 space-y-1 text-xs text-muted-foreground">
                            {districtPred.actions.map((a, idx) => (
                              <li key={idx}>• {a}</li>
                            ))}
                          </ul>
                        </div>
                      </CardContent>
                    </Card>

                    <div className="space-y-2">
                      <div className="no-print flex justify-end gap-1.5">
                        <Button
                          type="button"
                          variant={chartYear === "2026" ? "default" : "outline"}
                          size="xs"
                          onClick={() => setChartYear("2026")}
                        >
                          ২০২৬ সাম্প্রতিক
                        </Button>
                        <Button
                          type="button"
                          variant={chartYear === "2025" ? "default" : "outline"}
                          size="xs"
                          onClick={() => setChartYear("2025")}
                        >
                          ২০২৫ টেস্ট
                        </Button>
                      </div>
                      <TimeseriesChart
                        points={
                          chartYear === "2026" && districtTs2026.length > 0
                            ? districtTs2026
                            : districtTs
                        }
                        title={
                          chartYear === "2026" && districtTs2026.length > 0
                            ? lang === "bn"
                              ? `${districtPred.district} — ২০২৬ সাম্প্রতিক ট্রেন্ড ও পূর্বাভাস`
                              : `${districtPred.district} — 2026 Recent Trend & Forecast`
                            : lang === "bn"
                              ? `${districtPred.district} — ২০২৫ আসল বনাম পূর্বাভাস`
                              : `${districtPred.district} — 2025 Actual vs Forecast`
                        }
                      />
                    </div>

                    <div className="no-print">
                      <WhatIfSimulator
                        district={districtPred.district}
                        initialCases={districtPred.actual_cases ?? 20}
                        isLiveApi={isLiveApi}
                      />
                    </div>
                  </div>
                ) : divisionDetail ? (
                  <div className="space-y-4">
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between gap-2">
                        <div>
                          <CardTitle className="text-lg font-bold">
                            {lang === "bn"
                              ? `${divisionDetail.division_bn} বিভাগ`
                              : `${divisionDetail.division} Division`}
                          </CardTitle>
                          <CardDescription className="text-xs">
                            {lang === "bn"
                              ? "বিভাগের মোট = তার জেলাগুলোর যোগফল"
                              : "Division total = exact sum of districts"}
                          </CardDescription>
                        </div>
                        <Badge
                          variant="outline"
                          className={RISK_BADGE[divisionDetail.risk_level].cls}
                        >
                          {lang === "bn"
                            ? RISK_BADGE[divisionDetail.risk_level].bn
                            : RISK_BADGE[divisionDetail.risk_level].en}
                        </Badge>
                      </CardHeader>

                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="border border-border bg-muted/30 p-3">
                            <p className="text-xs text-muted-foreground">
                              {lang === "bn"
                                ? "বিভাগের পূর্বাভাস"
                                : "Division Forecast"}
                            </p>
                            <p className="mt-1 text-2xl font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                              {divisionDetail.pred_total}
                            </p>
                          </div>
                          <div className="border border-border bg-muted/30 p-3">
                            <p className="text-xs text-muted-foreground">
                              {lang === "bn" ? "সর্বশেষ আসল" : "Latest Observed"}
                            </p>
                            <p className="mt-1 text-2xl font-bold tabular-nums">
                              {divisionDetail.actual_total}
                            </p>
                          </div>
                        </div>

                        <div>
                          <p className="mb-2 text-xs font-semibold text-muted-foreground">
                            {lang === "bn"
                              ? "জেলা বেছে নিন:"
                              : "Select a district:"}
                          </p>
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                            {divisionDetail.districts.map((d) => (
                              <button
                                key={d.district}
                                type="button"
                                onClick={() => handleSelectDistrict(d.district)}
                                className="flex items-center justify-between border border-border bg-muted/30 px-3 py-2 text-left text-xs transition hover:border-sky-500 hover:bg-muted/60"
                              >
                                <span className="flex items-center gap-1.5 truncate">
                                  <span
                                    className={`inline-block size-2 shrink-0 rounded-full ${
                                      RISK_DOT[d.risk_level]
                                    }`}
                                  />
                                  <span className="truncate font-medium">
                                    {d.district}
                                  </span>
                                </span>
                                <span className="ml-1 font-bold text-sky-600 dark:text-sky-300 tabular-nums">
                                  {d.pred_blend}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <TimeseriesChart
                      points={divisionDetail.timeseries}
                      title={
                        lang === "bn"
                          ? `${divisionDetail.division_bn} বিভাগ — ২০২৫ আসল বনাম পূর্বাভাস`
                          : `${divisionDetail.division} Division — 2025 Actual vs Forecast`
                      }
                    />
                  </div>
                ) : (
                  <div className="space-y-4">
                    <DivisionForecastChart
                      divisions={divisionsStats}
                      top10={top10}
                      lang={lang}
                      onSelectDivision={handleSelectDivision}
                      onSelectDistrict={handleSelectDistrict}
                    />
                    <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                      <div>
                        <CardTitle className="text-base font-bold">
                          {lang === "bn"
                            ? "আগামী সপ্তাহে সবচেয়ে ঝুঁকিপূর্ণ ১০ জেলা"
                            : "Top 10 High-Risk Districts"}
                        </CardTitle>
                        <CardDescription className="text-xs">
                          {lang === "bn"
                            ? "জেলায় ক্লিক করে বিস্তারিত, চার্ট ও সিমুলেটর দেখুন"
                            : "Click any district to view forecast, chart & simulator"}
                        </CardDescription>
                      </div>
                      <Button
                        type="button"
                        variant="link"
                        size="xs"
                        onClick={() => setActiveTab("explorer")}
                      >
                        {lang === "bn" ? "সব ৬৪ জেলা →" : "All 64 →"}
                      </Button>
                    </CardHeader>

                    <CardContent className="space-y-1.5">
                      {top10.map((item) => {
                        const maxTop = Math.max(1, top10[0]?.pred_blend ?? 1);
                        const barW = Math.max(6, (item.pred_blend / maxTop) * 100);
                        return (
                          <button
                            key={item.district}
                            type="button"
                            onClick={() => handleSelectDistrict(item.district)}
                            className="w-full border border-border bg-muted/25 px-3 py-2 text-left transition hover:border-sky-500/50 hover:bg-muted/60"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <div className="flex items-center gap-2">
                                <span className="w-5 font-semibold text-muted-foreground tabular-nums">
                                  #{item.rank}
                                </span>
                                <span
                                  className={`inline-block size-2 rounded-full ${
                                    RISK_DOT[item.risk_level]
                                  }`}
                                />
                                <span className="font-semibold text-foreground">
                                  {item.district}
                                </span>
                                <span className="text-muted-foreground">
                                  ({lang === "bn" ? item.division_bn : item.division})
                                </span>
                              </div>
                              <div className="tabular-nums">
                                <span className="font-bold text-sky-600 dark:text-sky-400">
                                  {item.pred_blend}
                                </span>
                                <span className="ml-2 text-muted-foreground">
                                  ({lang === "bn" ? "আসল" : "obs"}:{" "}
                                  {item.actual_cases ?? "—"})
                                </span>
                              </div>
                            </div>
                            <div className="mt-1.5 h-1 w-full overflow-hidden bg-muted">
                              <div
                                className="h-full bg-gradient-to-r from-sky-500 to-rose-500"
                                style={{ width: `${barW}%` }}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </CardContent>
                  </Card>
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {/* Compact Honesty Footer */}
        <footer className="no-print">
          <Card size="sm">
            <CardContent className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5 text-foreground">
                <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
                সব টার্গেট Figshare/DGHS আসল ডেটা (অনুমান-করা কেস নয়) • শুধু ১
                সপ্তাহের পূর্বাভাস
              </span>
              <span className="flex items-center gap-1 text-amber-700 dark:text-amber-300">
                <AlertTriangle className="size-3.5" />
                Blend MAE {summary.model_metrics.blend_mae} vs Mean-3yr{" "}
                {summary.model_metrics.mean3yr_mae} (৬৩/৬৪ জেলায় জয়, নারায়ণগঞ্জে হারে)
              </span>
            </CardContent>
          </Card>
        </footer>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
