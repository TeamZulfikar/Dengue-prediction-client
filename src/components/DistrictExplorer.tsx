"use client";

import { useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { DistrictSummary, RiskLevel } from "@/types/dengue";

interface DistrictExplorerProps {
  districts: DistrictSummary[];
  lang: "bn" | "en";
  onSelectDistrict: (district: string) => void;
}

const RISK_LABEL: Record<RiskLevel, { bn: string; en: string; cls: string }> = {
  high: {
    bn: "বেশি ঝুঁকি",
    en: "High",
    cls: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300",
  },
  medium: {
    bn: "মাঝারি",
    en: "Medium",
    cls: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  low: {
    bn: "কম",
    en: "Low",
    cls: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
};

export default function DistrictExplorer({
  districts,
  lang,
  onSelectDistrict,
}: DistrictExplorerProps) {
  const [query, setQuery] = useState("");
  const [divisionFilter, setDivisionFilter] = useState<string>("all");
  const [riskFilter, setRiskFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"pred" | "actual" | "name">("pred");

  const divisions = useMemo(
    () => Array.from(new Set(districts.map((d) => d.division))).sort(),
    [districts]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return districts
      .filter((d) => {
        if (divisionFilter !== "all" && d.division !== divisionFilter) {
          return false;
        }
        if (riskFilter !== "all" && d.risk_level !== riskFilter) {
          return false;
        }
        if (
          q &&
          !d.district.toLowerCase().includes(q) &&
          !d.division.toLowerCase().includes(q) &&
          !d.division_bn.includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "name") return a.district.localeCompare(b.district);
        if (sortBy === "actual") {
          return (b.actual_cases ?? 0) - (a.actual_cases ?? 0);
        }
        return b.pred_blend - a.pred_blend;
      });
  }, [districts, query, divisionFilter, riskFilter, sortBy]);

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base">
            {lang === "bn"
              ? `৬৪ জেলার পূর্ণ তালিকা ও তুলনা (${filtered.length}টি)`
              : `All 64 Districts Comparison (${filtered.length})`}
          </CardTitle>
          <CardDescription>
            {lang === "bn"
              ? "যেকোনো জেলায় ক্লিক করলে ম্যাপ ও চার্টসহ বিস্তারিত খুলবে"
              : "Click any row to open full district forecast & 2025 chart"}
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-2 size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === "bn" ? "জেলা খুঁজুন..." : "Filter district..."}
              className="h-8 w-44 pl-8 text-xs"
            />
          </div>

          <select
            value={divisionFilter}
            onChange={(e) => setDivisionFilter(e.target.value)}
            aria-label={lang === "bn" ? "বিভাগ ফিল্টার" : "Filter by division"}
            className="h-8 border border-input bg-background px-2.5 text-xs text-foreground outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50"
          >
            <option value="all">{lang === "bn" ? "সব বিভাগ" : "All Divisions"}</option>
            {divisions.map((div) => (
              <option key={div} value={div}>
                {div}
              </option>
            ))}
          </select>

          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            aria-label={lang === "bn" ? "ঝুঁকি ফিল্টার" : "Filter by risk"}
            className="h-8 border border-input bg-background px-2.5 text-xs text-foreground outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50"
          >
            <option value="all">{lang === "bn" ? "সব ঝুঁকি" : "All Risk"}</option>
            <option value="high">{lang === "bn" ? "বেশি ঝুঁকি" : "High"}</option>
            <option value="medium">{lang === "bn" ? "মাঝারি" : "Medium"}</option>
            <option value="low">{lang === "bn" ? "কম" : "Low"}</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "pred" | "actual" | "name")}
            aria-label={lang === "bn" ? "সাজান" : "Sort districts"}
            className="h-8 border border-input bg-background px-2.5 text-xs text-foreground outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50"
          >
            <option value="pred">{lang === "bn" ? "সাজান: পূর্বাভাস" : "Sort: Forecast"}</option>
            <option value="actual">{lang === "bn" ? "সাজান: আসল কেস" : "Sort: Observed"}</option>
            <option value="name">{lang === "bn" ? "সাজান: নাম (A–Z)" : "Sort: Name"}</option>
          </select>
        </div>
      </CardHeader>

      <CardContent>
        <div
          tabIndex={0}
          role="region"
          aria-label={
            lang === "bn" ? "৬৪ জেলার তুলনা সারণি" : "64 districts comparison table"
          }
          className="max-h-[70vh] overflow-auto border border-border"
        >
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-muted/95 backdrop-blur-sm">
              <TableRow>
                <TableHead className="w-10">#</TableHead>
                <TableHead>{lang === "bn" ? "জেলা" : "District"}</TableHead>
                <TableHead>{lang === "bn" ? "বিভাগ" : "Division"}</TableHead>
                <TableHead className="text-right">
                  {lang === "bn" ? "আসল (Observed)" : "Observed"}
                </TableHead>
                <TableHead className="text-right">
                  {lang === "bn" ? "পূর্বাভাস (১ সপ্তাহ)" : "1-Week Forecast"}
                </TableHead>
                <TableHead className="text-right">
                  {lang === "bn" ? "প্রবণতা" : "Trend"}
                </TableHead>
                <TableHead className="text-right">
                  {lang === "bn" ? "ঝুঁকি" : "Risk"}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((d, idx) => {
                const actual = d.actual_cases ?? 0;
                const diff = d.pred_blend - actual;
                const up = diff >= 0;
                const badge = RISK_LABEL[d.risk_level];
                return (
                  <TableRow
                    key={d.district}
                    onClick={() => onSelectDistrict(d.district)}
                    className="cursor-pointer"
                  >
                    <TableCell className="text-muted-foreground tabular-nums">
                      {idx + 1}
                    </TableCell>
                    <TableCell className="font-semibold text-foreground">
                      {d.district}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {lang === "bn" ? d.division_bn : d.division}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {d.actual_cases ?? "—"}
                    </TableCell>
                    <TableCell className="text-right font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                      {d.pred_blend}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <span
                        className={`inline-flex items-center gap-0.5 ${
                          up
                            ? "text-rose-600 dark:text-rose-300"
                            : "text-emerald-600 dark:text-emerald-300"
                        }`}
                      >
                        {up ? (
                          <ArrowUpRight className="size-3.5" aria-hidden="true" />
                        ) : (
                          <ArrowDownRight className="size-3.5" aria-hidden="true" />
                        )}
                        {diff >= 0 ? `+${diff.toFixed(1)}` : diff.toFixed(1)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant="outline" className={badge.cls}>
                        {lang === "bn" ? badge.bn : badge.en}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
