"use client";

import { Activity, Award, Map as MapIcon, Table2 } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type ActiveTab = "map" | "explorer" | "model";

interface SiteHeaderProps {
  lang: "bn" | "en";
  onToggleLang: () => void;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  latestObservedWeek: string;
  isLiveApi: boolean;
  dataAsOf: string;
  dataAgeDays: number;
  isStaleData: boolean;
}

export default function SiteHeader({
  lang,
  onToggleLang,
  activeTab,
  onTabChange,
  latestObservedWeek,
  isLiveApi,
  dataAsOf,
  dataAgeDays,
  isStaleData,
}: SiteHeaderProps) {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center border border-sky-500/30 bg-sky-500/10 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400">
            <Activity className="size-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold tracking-tight text-foreground sm:text-base">
              {lang === "bn"
                ? "ডেঙ্গু পূর্বাভাস — ৬৪ জেলা"
                : "Dengue Outbreak Forecasting — 64 Districts"}
            </h1>
            <p className="truncate text-[11px] text-muted-foreground">
              {lang === "bn"
                ? `Last observed week: ${latestObservedWeek} • ১ সপ্তাহ আগের পূর্বাভাস (Blend)`
                : `Last observed week: ${latestObservedWeek} • 1-week-ahead Blend Forecast`}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <Tabs
          value={activeTab}
          onValueChange={(value) => onTabChange(value as ActiveTab)}
        >
          <TabsList className="border border-border">
            <TabsTrigger value="map" className="gap-1.5 px-2.5">
              <MapIcon className="size-3.5" aria-hidden="true" />
              <span>{lang === "bn" ? "ম্যাপ ও পূর্বাভাস" : "Map & Forecast"}</span>
            </TabsTrigger>
            <TabsTrigger value="explorer" className="gap-1.5 px-2.5">
              <Table2 className="size-3.5" aria-hidden="true" />
              <span>{lang === "bn" ? "৬৪ জেলার তুলনা" : "64 Districts"}</span>
            </TabsTrigger>
            <TabsTrigger value="model" className="gap-1.5 px-2.5">
              <Award className="size-3.5" aria-hidden="true" />
              <span>{lang === "bn" ? "মডেল ও সততা" : "Model & Caveats"}</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Status & Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="outline"
            className={
              isLiveApi
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300"
            }
          >
            <span
              className={`size-1.5 rounded-full ${
                isLiveApi ? "bg-emerald-500" : "bg-sky-500"
              }`}
              aria-hidden="true"
            />
            {isLiveApi
              ? "Demo API"
              : lang === "bn"
                ? "অফলাইন স্ন্যাপশট"
                : "Offline Snapshot"}
          </Badge>

          <Badge
            variant={isStaleData ? "destructive" : "secondary"}
            title={`Data as of: ${dataAsOf}`}
          >
            {isStaleData
              ? `Data as of: ${dataAsOf} (${dataAgeDays}d old)`
              : `Data as of: ${dataAsOf}`}
          </Badge>

          <Separator orientation="vertical" className="hidden h-5 sm:block" />

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onToggleLang}
          >
            {lang === "bn" ? "EN" : "বাংলা"}
          </Button>

          <ThemeToggle lang={lang} />
        </div>
      </div>
    </header>
  );
}
