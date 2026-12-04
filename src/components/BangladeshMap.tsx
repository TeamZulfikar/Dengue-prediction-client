"use client";

import { useEffect, useRef, useState } from "react";
import type L from "leaflet";
import { Layers, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { DistrictSummary } from "@/types/dengue";

interface BangladeshMapProps {
  districts: DistrictSummary[];
  selectedDivision: string | null;
  selectedDistrict: string | null;
  onSelectDivision: (division: string) => void;
  onSelectDistrict: (district: string) => void;
  onResetView?: () => void;
}

type BaseMapStyle = "dark" | "satellite" | "minimal";
type MapMetric = "pred" | "actual";

function heatColor(value: number): string {
  if (value >= 150) return "#dc2626";
  if (value >= 100) return "#ef4444";
  if (value >= 50) return "#f97316";
  if (value >= 20) return "#f59e0b";
  if (value >= 5) return "#10b981";
  return "#059669";
}

export default function BangladeshMap({
  districts,
  selectedDivision,
  selectedDistrict,
  onSelectDivision,
  onSelectDistrict,
  onResetView,
}: BangladeshMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.GeoJSON | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const labelsRef = useRef<L.LayerGroup | null>(null);

  const [baseStyle, setBaseStyle] = useState<BaseMapStyle>("dark");
  const [metric, setMetric] = useState<MapMetric>("pred");

  const districtLookup = useRef<Map<string, DistrictSummary>>(new Map());
  districtLookup.current = new Map(districts.map((d) => [d.district, d]));

  const stateRef = useRef({
    selectedDivision,
    selectedDistrict,
    metric,
    onSelectDivision,
    onSelectDistrict,
  });
  stateRef.current = {
    selectedDivision,
    selectedDistrict,
    metric,
    onSelectDivision,
    onSelectDistrict,
  };

  useEffect(() => {
    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;

    async function initMap() {
      if (!containerRef.current || mapRef.current) return;
      const leaflet = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;

      const map = leaflet.map(containerRef.current, {
        center: [23.75, 90.35],
        zoom: 7,
        minZoom: 6,
        maxZoom: 12,
        zoomControl: true,
        attributionControl: false,
      });

      mapRef.current = map;

      if (typeof ResizeObserver !== "undefined" && containerRef.current) {
        resizeObserver = new ResizeObserver(() => {
          map.invalidateSize();
        });
        resizeObserver.observe(containerRef.current);
      }

      const tile = leaflet
        .tileLayer(
          "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
          { maxZoom: 19 }
        )
        .addTo(map);
      tileRef.current = tile;

      const res = await fetch("/bangladesh-districts.geojson");
      const geo = (await res.json()) as GeoJSON.FeatureCollection;
      if (cancelled) return;

      const layer = leaflet
        .geoJSON(geo, {
          style: (feature) => {
            const name = String(feature?.properties?.district ?? "");
            const div = String(feature?.properties?.division ?? "");
            const info = districtLookup.current.get(name);
            const val = info
              ? stateRef.current.metric === "pred"
                ? info.pred_blend
                : info.actual_cases ?? 0
              : 0;
            const color = heatColor(val);
            const isSelectedDist = stateRef.current.selectedDistrict === name;
            const isInSelectedDiv = stateRef.current.selectedDivision === div;
            const dimmed =
              stateRef.current.selectedDivision !== null &&
              !isInSelectedDiv &&
              !isSelectedDist;

            return {
              color: isSelectedDist
                ? "#ffffff"
                : isInSelectedDiv
                  ? "#e2e8f0"
                  : "#0f172a",
              weight: isSelectedDist ? 2.8 : isInSelectedDiv ? 1.5 : 0.9,
              fillColor: color,
              fillOpacity: dimmed ? 0.18 : isSelectedDist ? 0.9 : 0.72,
            };
          },
          onEachFeature: (feature, featureLayer) => {
            const name = String(feature.properties?.district ?? "");
            const div = String(feature.properties?.division ?? "");
            const info = districtLookup.current.get(name);
            const predText = info ? `${info.pred_blend}` : "N/A";
            const actualText =
              info?.actual_cases !== null && info?.actual_cases !== undefined
                ? `${info.actual_cases}`
                : "N/A";

            featureLayer.bindTooltip(
              `<div style="font-size:12px;line-height:1.45;min-width:130px">
                <div style="font-weight:700;color:#0f172a">${name} <span style="font-weight:400;color:#475569">(${div})</span></div>
                <div style="margin-top:2px">পূর্বাভাস: <b style="color:#0284c7">${predText}</b></div>
                <div>আসল (Observed): <b>${actualText}</b></div>
              </div>`,
              { sticky: true }
            );

            featureLayer.on("mouseover", () => {
              (featureLayer as L.Path).setStyle({
                weight: 2.2,
                color: "#38bdf8",
                fillOpacity: 0.88,
              });
            });

            featureLayer.on("mouseout", () => {
              layer.resetStyle(featureLayer as L.Path);
            });

            featureLayer.on("click", () => {
              if (
                !stateRef.current.selectedDivision ||
                stateRef.current.selectedDivision !== div
              ) {
                stateRef.current.onSelectDivision(div);
              } else {
                stateRef.current.onSelectDistrict(name);
              }
            });
          },
        })
        .addTo(map);

      layerRef.current = layer;

      const markersGroup = leaflet.layerGroup().addTo(map);
      markersRef.current = markersGroup;
      labelsRef.current = leaflet.layerGroup().addTo(map);

      const top3 = [...districts]
        .sort((a, b) => b.pred_blend - a.pred_blend)
        .slice(0, 3);
      for (const d of top3) {
        leaflet
          .circleMarker([d.lat, d.lon], {
            radius: 6,
            color: "#ffffff",
            weight: 1.5,
            fillColor: "#ef4444",
            fillOpacity: 0.95,
          })
          .bindTooltip(`শীর্ষ ঝুঁকি: ${d.district} (${d.pred_blend})`)
          .on("click", () => stateRef.current.onSelectDistrict(d.district))
          .addTo(markersGroup);
      }

      map.fitBounds(layer.getBounds(), { padding: [14, 14] });
    }

    initMap();

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerRef.current = null;
        tileRef.current = null;
        markersRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch tile layer style (zero-API-key Esri Dark Gray / Esri Satellite / Minimal)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    import("leaflet").then(({ default: leaflet }) => {
      if (tileRef.current) {
        map.removeLayer(tileRef.current);
        tileRef.current = null;
      }
      if (baseStyle === "dark") {
        tileRef.current = leaflet
          .tileLayer(
            "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
            { maxZoom: 19 }
          )
          .addTo(map);
        tileRef.current.bringToBack();
      } else if (baseStyle === "satellite") {
        tileRef.current = leaflet
          .tileLayer(
            "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
            { maxZoom: 19 }
          )
          .addTo(map);
        tileRef.current.bringToBack();
      }
    });
  }, [baseStyle]);

  // Update polygon styles & flyToBounds on selection or metric change
  useEffect(() => {
    const layer = layerRef.current;
    const map = mapRef.current;
    if (!layer || !map) return;

    layer.setStyle((feature) => {
      const name = String(feature?.properties?.district ?? "");
      const div = String(feature?.properties?.division ?? "");
      const info = districtLookup.current.get(name);
      const val = info
        ? metric === "pred"
          ? info.pred_blend
          : info.actual_cases ?? 0
        : 0;
      const color = heatColor(val);
      const isSelectedDist = selectedDistrict === name;
      const isInSelectedDiv = selectedDivision === div;
      const dimmed =
        selectedDivision !== null && !isInSelectedDiv && !isSelectedDist;

      return {
        color: isSelectedDist
          ? "#ffffff"
          : isInSelectedDiv
            ? "#e2e8f0"
            : "#0f172a",
        weight: isSelectedDist ? 2.8 : isInSelectedDiv ? 1.5 : 0.9,
        fillColor: color,
        fillOpacity: dimmed ? 0.18 : isSelectedDist ? 0.9 : 0.72,
      };
    });

    if (selectedDistrict) {
      let targetLayer: L.Layer | null = null;
      layer.eachLayer((l) => {
        const feat = (l as L.GeoJSON & { feature?: GeoJSON.Feature }).feature;
        if (feat?.properties?.district === selectedDistrict) {
          targetLayer = l;
        }
      });
      if (targetLayer) {
        const bounds = (targetLayer as L.Polygon).getBounds();
        map.flyToBounds(bounds, { padding: [36, 36], maxZoom: 9, duration: 0.6 });
      }
    } else if (selectedDivision) {
      const matchingLayers: L.Layer[] = [];
      layer.eachLayer((l) => {
        const feat = (l as L.GeoJSON & { feature?: GeoJSON.Feature }).feature;
        if (feat?.properties?.division === selectedDivision) {
          matchingLayers.push(l);
        }
      });
      if (matchingLayers.length > 0) {
        import("leaflet").then(({ default: leaflet }) => {
          const group = leaflet.featureGroup(matchingLayers);
          map.flyToBounds(group.getBounds(), {
            padding: [20, 20],
            maxZoom: 8,
            duration: 0.6,
          });
        });
      }
    } else {
      map.flyToBounds(layer.getBounds(), { padding: [14, 14], duration: 0.5 });
    }

    // Zoom-aware district name labels when a division is selected
    if (labelsRef.current) {
      labelsRef.current.clearLayers();
      if (selectedDivision) {
        import("leaflet").then(({ default: leaflet }) => {
          if (!labelsRef.current) return;
          for (const d of districts) {
            if (d.division !== selectedDivision) continue;
            leaflet
              .marker([d.lat, d.lon], {
                interactive: false,
                icon: leaflet.divIcon({
                  className: "",
                  html: `<div style="font-size:10px;font-weight:600;color:#f8fafc;text-shadow:0 1px 3px #020617;white-space:nowrap;transform:translate(-50%,-50%)">${d.district}</div>`,
                }),
              })
              .addTo(labelsRef.current);
          }
        });
      }
    }
  }, [districts, selectedDivision, selectedDistrict, metric]);

  function handleReset() {
    if (onResetView) onResetView();
    if (mapRef.current && layerRef.current) {
      mapRef.current.flyToBounds(layerRef.current.getBounds(), {
        padding: [14, 14],
        duration: 0.5,
      });
    }
  }

  return (
    <Card className="w-full min-w-0 max-w-full gap-0 overflow-hidden py-0">
      {/* Responsive Map Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3.5 py-2.5">
        <div className="inline-flex items-center border border-border bg-muted/40 p-0.5 text-[11px]">
          <Button
            type="button"
            variant={metric === "pred" ? "default" : "ghost"}
            size="xs"
            onClick={() => setMetric("pred")}
          >
            পূর্বাভাস
          </Button>
          <Button
            type="button"
            variant={metric === "actual" ? "default" : "ghost"}
            size="xs"
            onClick={() => setMetric("actual")}
          >
            আসল কেস
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() =>
              setBaseStyle((s) =>
                s === "dark" ? "satellite" : s === "satellite" ? "minimal" : "dark"
              )
            }
            title="বেস ম্যাপ পরিবর্তন করুন"
          >
            <Layers className="size-3.5 text-sky-600 dark:text-sky-400" />
            <span>
              {baseStyle === "dark"
                ? "ডার্ক"
                : baseStyle === "satellite"
                  ? "স্যাটেলাইট"
                  : "মিনিমাল"}
            </span>
          </Button>

          {(selectedDivision || selectedDistrict) && (
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={handleReset}
              className="text-sky-600 dark:text-sky-300"
            >
              <RotateCcw className="size-3" />
              <span>রিসেট</span>
            </Button>
          )}
        </div>
      </div>

      {/* Isolate Leaflet internal z-index stack so it never bleeds over sidebar/dropdowns */}
      <div className="relative isolate w-full max-w-full overflow-hidden">
        <div
          ref={containerRef}
          className="h-[320px] w-full max-w-full sm:h-[400px] lg:h-[480px]"
        />
      </div>

      {/* Gradient Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-3.5 py-2.5 text-[11px] text-muted-foreground">
        <div className="flex flex-wrap items-center gap-2.5">
          <span>
            {metric === "pred" ? "পূর্বাভাস:" : "আসল:"}
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block size-2.5 rounded-full bg-[#059669]" />
            &lt;৫
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block size-2.5 rounded-full bg-[#10b981]" />
            ৫–১৯
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block size-2.5 rounded-full bg-[#f59e0b]" />
            ২০–৪৯
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block size-2.5 rounded-full bg-[#f97316]" />
            ৫০–৯৯
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block size-2.5 rounded-full bg-[#ef4444]" />
            ১০০–১৪৯
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block size-2.5 rounded-full bg-[#dc2626]" />
            ১৫০+
          </span>
        </div>
        <span>
          লাল বিন্দু = শীর্ষ ৩ ঝুঁকিপূর্ণ জেলা
        </span>
      </div>
    </Card>
  );
}
