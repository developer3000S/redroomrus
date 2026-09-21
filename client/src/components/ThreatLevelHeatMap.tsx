import React, { useEffect, useRef, useState, useMemo, useCallback } from "react";
import * as d3 from "d3";
import * as topojson from "topojson-client";
import worldAtlas from "world-atlas/countries-110m.json";
import { trpc } from "@/lib/trpc";
import { MapTooltipContent } from "@/lib/tooltipHelper";
import {
  ShieldAlert, Activity, Filter, Eye, Maximize2, Minimize2, RefreshCw,
  Search, Globe, Layers, AlertTriangle, Zap, Radio, ChevronRight, X,
  MapPin, Flame, Database, Compass, Sliders, Info, BarChart2, Crosshair,
  FileSpreadsheet, FileText, Sparkles
} from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import GlobalThreatRadar from "./GlobalThreatRadar";
import RegionalSummaryModal from "./RegionalSummaryModal";

// ─── RISK DATA POINT INTERFACE ──────────────────────────────────────────────
export interface RiskDataPoint {
  id: string;
  title: string;
  type: "article" | "facility" | "hotspot";
  category: "Conflict" | "Security" | "Energy" | "Cyber" | "Facilities" | "Diplomacy";
  latitude: number;
  longitude: number;
  threatScore: number; // 0 - 100
  threatLevel: "low" | "medium" | "high" | "critical";
  country: string;
  region: string;
  summary?: string;
  isBreaking?: boolean;
  publishedAt?: string;
}

// ─── SAMPLE GLOBAL RISK POINTS (FALLBACK & SEED DATA) ──────────────────────
const FALLBACK_RISK_POINTS: RiskDataPoint[] = [
  { id: "fp-1", title: "Red Sea Shipping Corridor Missile Attacks", type: "article", category: "Conflict", latitude: 13.6, longitude: 42.7, threatScore: 92, threatLevel: "critical", country: "Yemen", region: "MENA", summary: "Anti-ship ballistic missile strikes targeting commercial maritime transit in Bab-el-Mandeb Strait.", isBreaking: true },
  { id: "fp-2", title: "Zaporizhzhia Nuclear Plant Perimeter Security Alert", type: "facility", category: "Facilities", latitude: 47.51, longitude: 34.58, threatScore: 96, threatLevel: "critical", country: "Ukraine", region: "Europe", summary: "High-voltage power line disruption and increased military drone activity around cooling towers.", isBreaking: true },
  { id: "fp-3", title: "Strait of Hormuz Naval Standoff & GPS Jamming", type: "hotspot", category: "Security", latitude: 26.56, longitude: 56.25, threatScore: 88, threatLevel: "critical", country: "Iran", region: "MENA", summary: "Widespread AIS deception and electronic warfare spoofing affecting tanker navigation.", isBreaking: true },
  { id: "fp-4", title: "Al-Udeid Air Base Force Readiness Escalation", type: "facility", category: "Facilities", latitude: 25.12, longitude: 51.31, threatScore: 78, threatLevel: "high", country: "Qatar", region: "MENA", summary: "Deployment of air defense systems and rapid reaction squadrons.", isBreaking: false },
  { id: "fp-5", title: "Ras Tanura Oil Terminal Cyber Reconnaissance", type: "hotspot", category: "Cyber", latitude: 26.64, longitude: 50.16, threatScore: 82, threatLevel: "high", country: "Saudi Arabia", region: "MENA", summary: "State-sponsored APT group probe detected targeting SCADA energy distribution systems.", isBreaking: true },
  { id: "fp-6", title: "Gaza Maritime Humanitarian Pier Border Incident", type: "article", category: "Conflict", latitude: 31.52, longitude: 34.44, threatScore: 94, threatLevel: "critical", country: "Palestine", region: "MENA", summary: "Mortar shelling reported near logistics drop zone.", isBreaking: true },
  { id: "fp-7", title: "Suwalki Gap Border Troop Deployments", type: "hotspot", category: "Security", latitude: 54.2, longitude: 23.3, threatScore: 74, threatLevel: "high", country: "Poland", region: "Europe", summary: "Joint military exercise involving mechanized infantry along border line.", isBreaking: false },
  { id: "fp-8", title: "Taiwan Strait Air Defense Zone Incursions", type: "hotspot", category: "Conflict", latitude: 24.2, longitude: 119.5, threatScore: 85, threatLevel: "critical", country: "Taiwan", region: "East Asia", summary: "Multi-aircraft sortie crosses median line with naval vessel escorts.", isBreaking: true },
  { id: "fp-9", title: "Nord Stream Pipeline Monitoring Anomaly", type: "facility", category: "Energy", latitude: 55.5, longitude: 15.7, threatScore: 68, threatLevel: "high", country: "Denmark", region: "Europe", summary: "Seismic sensor alert triggered near Baltic seabed infrastructure.", isBreaking: false },
  { id: "fp-10", title: "Sudan Khartoum Refinery Shelling & Fire", type: "article", category: "Energy", latitude: 15.6, longitude: 32.53, threatScore: 90, threatLevel: "critical", country: "Sudan", region: "Sub-Saharan Africa", summary: "Major fuel storage tanks ablaze following artillery duel.", isBreaking: true },
  { id: "fp-11", title: "South China Sea Second Thomas Shoal Interception", type: "hotspot", category: "Security", latitude: 9.75, longitude: 115.86, threatScore: 81, threatLevel: "high", country: "Philippines", region: "Asia-Pacific", summary: "Water cannon impact on supply boat during resupply mission.", isBreaking: false },
  { id: "fp-12", title: "Babel LNG Export Facility Cyber Outage", type: "facility", category: "Cyber", latitude: 25.28, longitude: 51.53, threatScore: 76, threatLevel: "high", country: "Qatar", region: "MENA", summary: "Telemetry network offline following ransomware attempt.", isBreaking: false },
  { id: "fp-13", title: "Damascus International Airport Radar Strike", type: "article", category: "Conflict", latitude: 33.41, longitude: 36.51, threatScore: 86, threatLevel: "critical", country: "Syria", region: "MENA", summary: "Air defense installation targeted by precision missile salvo.", isBreaking: true },
  { id: "fp-14", title: "Kola Peninsula Submarine Base Readiness Exercise", type: "facility", category: "Facilities", latitude: 69.1, longitude: 33.4, threatScore: 64, threatLevel: "medium", country: "Russia", region: "Europe", summary: "Strategic missile submarine sortie detected via satellite radar.", isBreaking: false },
  { id: "fp-15", title: "Panama Canal Drought & Freight Queue Surge", type: "hotspot", category: "Energy", latitude: 9.08, longitude: -79.68, threatScore: 58, threatLevel: "medium", country: "Panama", region: "Latin America", summary: "Daily vessel transit cap reduced, causing severe maritime supply bottleneck.", isBreaking: false },
  { id: "fp-16", title: "Kyiv Energy Grid Substation Missile Barrage", type: "article", category: "Conflict", latitude: 50.45, longitude: 30.52, threatScore: 91, threatLevel: "critical", country: "Ukraine", region: "Europe", summary: "Rolling blackouts enforced after multi-wave cruise missile barrage.", isBreaking: true },
  { id: "fp-17", title: "Incheon Subsea Fiber Optic Cable Repair", type: "facility", category: "Cyber", latitude: 37.45, longitude: 126.63, threatScore: 52, threatLevel: "medium", country: "South Korea", region: "East Asia", summary: "Unexplained signal attenuation on trans-Pacific backbone line.", isBreaking: false },
  { id: "fp-18", title: "Kurdish Region Oil Pipeline Sabotage", type: "article", category: "Energy", latitude: 36.19, longitude: 44.01, threatScore: 79, threatLevel: "high", country: "Iraq", region: "MENA", summary: "Explosion damages Ceyhan crude export conduit in Erbil province.", isBreaking: true },
  { id: "fp-19", title: "Kashmir Line of Control Small Arms Fire", type: "hotspot", category: "Security", latitude: 34.08, longitude: 74.8, threatScore: 62, threatLevel: "medium", country: "India", region: "South Asia", summary: "Ceasefire violation reported in Uri sector with artillery exchange.", isBreaking: false },
  { id: "fp-20", title: "Gibraltar Maritime Chokepoint Drone Reconnaissance", type: "hotspot", category: "Security", latitude: 36.14, longitude: -5.35, threatScore: 48, threatLevel: "medium", country: "UK", region: "Europe", summary: "Unregistered UAV tracked hovering over naval refueling depot.", isBreaking: false },
];

export interface ThreatLevelHeatMapProps {
  region?: string;
  focusedLocation?: {
    latitude: number;
    longitude: number;
    title?: string;
    severity?: string;
  } | null;
  onSelectPoint?: (point: RiskDataPoint) => void;
  onSelectCountry?: (country: string) => void;
  className?: string;
}

type VisMode = "heat" | "hex" | "choropleth";
type ProjectionType = "mercator" | "naturalEarth" | "orthographic";

export default function ThreatLevelHeatMap({
  region = "Global",
  focusedLocation,
  onSelectPoint,
  onSelectCountry,
  className = "",
}: ThreatLevelHeatMapProps) {
  const { theme } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // States
  const [visMode, setVisMode] = useState<VisMode>("heat");
  const [projectionType, setProjectionType] = useState<ProjectionType>("naturalEarth");
  const [minThreatFilter, setMinThreatFilter] = useState<number>(0);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedPoint, setSelectedPoint] = useState<RiskDataPoint | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<RiskDataPoint | null>(null);
  const [hoveredCountry, setHoveredCountry] = useState<string | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showInspector, setShowInspector] = useState(true);
  const [timeRange, setTimeRange] = useState<number>(72); // hours
  const [dimensions, setDimensions] = useState({ width: 900, height: 500 });
  const [rotation, setRotation] = useState<[number, number]>([ -20, -20 ]); // for orthographic
  const [showRadarView, setShowRadarView] = useState(false);
  const [showRegionalSummary, setShowRegionalSummary] = useState(false);
  const [summaryCountry, setSummaryCountry] = useState<string | undefined>(undefined);

  // Fetch real articles & facilities data via tRPC
  const { data: dbArticles } = trpc.articles.list.useQuery(
    { region: region !== "Global" ? region : undefined, limit: 150 },
    { refetchInterval: 45000 }
  );

  const { data: dbFacilities } = trpc.facilities.getFacilities.useQuery(
    { region: region !== "Global" ? region : undefined },
    { refetchInterval: 60000 }
  );

  const { data: countryMatrix } = trpc.intel.countryThreatMatrix.useQuery(
    { region: region !== "Global" ? region : undefined, hours: timeRange },
    { refetchInterval: 30000 }
  );

  // Combine real DB articles + facilities + fallback points into unified RiskDataPoints
  const riskPoints = useMemo<RiskDataPoint[]>(() => {
    const list: RiskDataPoint[] = [];

    // 1. Process DB Articles
    if (dbArticles && dbArticles.length > 0) {
      dbArticles.forEach((art) => {
        if (art.latitude && art.longitude) {
          const imp = art.importance ?? 5;
          const threatScore = Math.min(
            100,
            Math.max(
              15,
              Math.round(
                imp * 8 +
                  (art.isBreaking ? 25 : 0) +
                  (art.sentiment === "negative" ? 15 : 0)
              )
            )
          );
          const threatLevel =
            threatScore >= 80
              ? "critical"
              : threatScore >= 55
              ? "high"
              : threatScore >= 30
              ? "medium"
              : "low";

          const primaryTopic = art.topics?.[0] ?? "Conflict";
          let category: RiskDataPoint["category"] = "Conflict";
          if (primaryTopic.includes("WAR") || primaryTopic.includes("CONFLICT")) category = "Conflict";
          else if (primaryTopic.includes("SECURITY")) category = "Security";
          else if (primaryTopic.includes("ENERGY")) category = "Energy";
          else if (primaryTopic.includes("TECH") || primaryTopic.includes("CYBER")) category = "Cyber";
          else if (primaryTopic.includes("DIPLOMACY") || primaryTopic.includes("POLITICS")) category = "Diplomacy";

          list.push({
            id: `art-${art.id}`,
            title: art.title,
            type: "article",
            category,
            latitude: Number(art.latitude),
            longitude: Number(art.longitude),
            threatScore,
            threatLevel,
            country: art.country ?? "Unknown",
            region: art.region ?? "Global",
            summary: art.summary ?? undefined,
            isBreaking: !!art.isBreaking,
            publishedAt: art.publishedAt ? new Date(art.publishedAt).toLocaleTimeString() : undefined,
          });
        }
      });
    }

    // 2. Process DB Facilities
    if (dbFacilities && dbFacilities.length > 0) {
      dbFacilities.forEach((fac) => {
        if (fac.latitude && fac.longitude) {
          const lvl = fac.threatLevel ?? "medium";
          const threatScore =
            lvl === "critical"
              ? 92
              : lvl === "high"
              ? 75
              : lvl === "medium"
              ? 48
              : 25;

          list.push({
            id: `fac-${fac.id}`,
            title: `${fac.name} (${fac.type})`,
            type: "facility",
            category: "Facilities",
            latitude: Number(fac.latitude),
            longitude: Number(fac.longitude),
            threatScore,
            threatLevel: lvl as RiskDataPoint["threatLevel"],
            country: fac.country ?? "Unknown",
            region: fac.region ?? "Global",
            summary: fac.description ?? `Strategic ${fac.type} facility operated by ${fac.operator ?? "state agency"}.`,
            isBreaking: lvl === "critical",
          });
        }
      });
    }

    // 3. Include Fallback Points if list is sparse
    if (list.length < 10) {
      list.push(...FALLBACK_RISK_POINTS);
    } else {
      // Add top fallback hotspots for richness
      list.push(...FALLBACK_RISK_POINTS.filter((p) => p.type === "hotspot"));
    }

    return list;
  }, [dbArticles, dbFacilities]);

  // Synchronize map view when a notification coordinate is selected
  useEffect(() => {
    if (!focusedLocation) return;
    const { latitude, longitude, title, severity } = focusedLocation;
    if (typeof latitude !== "number" || typeof longitude !== "number" || isNaN(latitude) || isNaN(longitude)) return;

    // Rotate sphere if orthographic, or adjust center for Mercator / Natural Earth
    setRotation([-longitude, -latitude / 2]);

    // Check if point already exists in riskPoints, or create target focus point
    const match = riskPoints.find((p) => Math.abs(p.latitude - latitude) < 0.8 && Math.abs(p.longitude - longitude) < 0.8);
    if (match) {
      setSelectedPoint(match);
      if (onSelectPoint) onSelectPoint(match);
    } else {
      const newPoint: RiskDataPoint = {
        id: "focus-" + Date.now(),
        title: title || "Target Coordinates Alert",
        type: "hotspot",
        category: "Conflict",
        latitude,
        longitude,
        threatScore: 96,
        threatLevel: (severity as any) || "critical",
        country: "Target Coordinates",
        region: region || "Global",
        summary: `Synchronized location from Threat Notifications panel [${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°].`,
        isBreaking: true,
      };
      setSelectedPoint(newPoint);
      if (onSelectPoint) onSelectPoint(newPoint);
    }
  }, [focusedLocation, riskPoints, region, onSelectPoint]);

  // Filtered risk points based on active controls
  const filteredPoints = useMemo(() => {
    return riskPoints.filter((p) => {
      if (p.threatScore < minThreatFilter) return false;
      if (selectedCategory !== "All" && p.category !== selectedCategory) return false;
      if (region !== "Global" && p.region !== region && p.country !== region) {
        // match region or country
        if (!p.region.toLowerCase().includes(region.toLowerCase())) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          p.title.toLowerCase().includes(q) ||
          p.country.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [riskPoints, minThreatFilter, selectedCategory, region, searchQuery]);

  // ─── EXPORT FUNCTIONS (CSV & PDF REPORT) ──────────────────────────────────
  const handleExportCSV = useCallback(() => {
    const headers = ["ID", "Заголовок", "Тип", "Категория", "Уровень угрозы", "Индекс риска", "Страна", "Регион", "Широта", "Долгота", "Описание"];
    const rows = filteredPoints.map(p => [
      p.id,
      `"${(p.title || "").replace(/"/g, '""')}"`,
      p.type,
      p.category,
      p.threatLevel.toUpperCase(),
      p.threatScore,
      `"${p.country}"`,
      `"${p.region}"`,
      p.latitude,
      p.longitude,
      `"${(p.summary || "").replace(/"/g, '""')}"`
    ]);

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `OSINT_Threat_Map_State_${region}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [filteredPoints, region]);

  const handleExportPDF = useCallback(() => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const nowStr = new Date().toLocaleString("ru-RU");
    const criticals = filteredPoints.filter(p => p.threatLevel === "critical").length;
    const highs = filteredPoints.filter(p => p.threatLevel === "high").length;

    const rowsHtml = filteredPoints.map((p, i) => `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 8px; font-weight: bold; font-family: monospace;">${i + 1}</td>
        <td style="padding: 8px;">
          <div style="font-weight: 600; color: #0f172a; font-size: 12px;">${p.title}</div>
          <div style="font-size: 10px; color: #64748b; margin-top: 2px;">${p.summary || "Описание отсутствует"}</div>
        </td>
        <td style="padding: 8px; font-size: 11px;">${p.category}</td>
        <td style="padding: 8px;">
          <span style="display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: bold; background: ${
            p.threatLevel === "critical" ? "#ffe4e6; color: #e11d48;" :
            p.threatLevel === "high" ? "#fef3c7; color: #d97706;" :
            "#e0f2fe; color: #0284c7;"
          }">${p.threatLevel.toUpperCase()} (${p.threatScore})</span>
        </td>
        <td style="padding: 8px; font-size: 11px;">${p.country} (${p.region})</td>
        <td style="padding: 8px; font-family: monospace; font-size: 11px;">${p.latitude.toFixed(3)}°, ${p.longitude.toFixed(3)}°</td>
      </tr>
    `).join("");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>OSINT Threat Map Analytical Report - ${region}</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 24px; color: #1e293b; background: #fff; }
            .header { border-bottom: 2px solid #0284c7; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
            .title { font-size: 20px; font-weight: bold; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px; }
            .subtitle { font-size: 12px; color: #64748b; margin-top: 4px; }
            .meta-box { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; background: #f8fafc; padding: 12px 16px; border-radius: 6px; border: 1px solid #e2e8f0; margin-bottom: 20px; font-size: 12px; }
            .meta-item strong { display: block; color: #64748b; font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; }
            .meta-item span { font-size: 15px; font-weight: bold; color: #0284c7; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 10px; }
            th { background: #0f172a; color: #fff; text-align: left; padding: 10px 8px; font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; }
            .footer { margin-top: 30px; border-top: 1px solid #e2e8f0; padding-top: 12px; font-size: 10px; color: #94a3b8; display: flex; justify-content: space-between; }
            @media print {
              body { margin: 0; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="title">ОТЧЕТ ТЕКУЩЕГО СОСТОЯНИЯ КАРТЫ УГРОЗ</div>
              <div class="subtitle">Ситуационный аналитический отчёт · Проекция: ${projectionType} · Визуализация: ${visMode.toUpperCase()} · Регион: ${region}</div>
            </div>
            <div class="no-print">
              <button onclick="window.print()" style="padding: 8px 16px; background: #0284c7; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: bold; font-size: 12px;">Печать / Сохранить в PDF</button>
            </div>
          </div>

          <div class="meta-box">
            <div class="meta-item">
              <strong>Объектов на карте</strong>
              <span>${filteredPoints.length}</span>
            </div>
            <div class="meta-item">
              <strong>Критический уровень</strong>
              <span style="color: #e11d48;">${criticals}</span>
            </div>
            <div class="meta-item">
              <strong>Высокий уровень</strong>
              <span style="color: #d97706;">${highs}</span>
            </div>
            <div class="meta-item">
              <strong>Дата отчета</strong>
              <span style="font-size: 11px; color: #334155;">${nowStr}</span>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th style="width: 25px;">#</th>
                <th>Наименование объекта / Ид. угрозы</th>
                <th style="width: 100px;">Категория</th>
                <th style="width: 110px;">Индекс риска</th>
                <th style="width: 110px;">Страна / Регион</th>
                <th style="width: 120px;">Географические координаты</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>

          <div class="footer">
            <span>Сгенерировано платформой Ситуационного Анализа и Георазведки OSINT</span>
            <span>Конфиденциально</span>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  }, [filteredPoints, region, projectionType, visMode]);

  // Handle ResizeObserver
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          setDimensions({ width: Math.max(320, width), height: Math.max(300, height) });
        }
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Construct D3 Projection based on state
  const projection = useMemo(() => {
    const { width, height } = dimensions;
    if (projectionType === "orthographic") {
      return d3
        .geoOrthographic()
        .scale(Math.min(width, height) / 2.3)
        .translate([width / 2, height / 2])
        .rotate(rotation);
    } else if (projectionType === "mercator") {
      return d3
        .geoMercator()
        .scale(width / 6.2)
        .translate([width / 2, height / 1.6]);
    } else {
      // Natural Earth
      return d3
        .geoNaturalEarth1()
        .scale(width / 5.5)
        .translate([width / 2, height / 1.85]);
    }
  }, [dimensions, projectionType, rotation]);

  const geoPath = useMemo(() => d3.geoPath().projection(projection), [projection]);

  // TopoJSON GeoJSON Land & Countries
  const geoData = useMemo(() => {
    const countriesGeo = topojson.feature(
      worldAtlas as any,
      worldAtlas.objects.countries as any
    ) as any;
    return countriesGeo;
  }, []);

  // Country Threat Index Lookup (from DB matrix or computed from filtered points)
  const countryThreatMap = useMemo(() => {
    const map: Record<string, number> = {};
    if (countryMatrix && countryMatrix.length > 0) {
      countryMatrix.forEach((c) => {
        map[c.country.toLowerCase()] = c.threatScore;
      });
    }
    // Fallback compute from points
    filteredPoints.forEach((p) => {
      const key = p.country.toLowerCase();
      map[key] = Math.max(map[key] ?? 0, p.threatScore);
    });
    return map;
  }, [countryMatrix, filteredPoints]);

  // Render D3 Heatmap Canvas Layer
  const drawHeatmapCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height } = dimensions;
    canvas.width = width;
    canvas.height = height;

    ctx.clearRect(0, 0, width, height);

    if (visMode !== "heat") return;

    // Offscreen thermal intensity canvas
    const offCanvas = document.createElement("canvas");
    offCanvas.width = width;
    offCanvas.height = height;
    const offCtx = offCanvas.getContext("2d");
    if (!offCtx) return;

    // Draw Gaussian heat points onto offscreen alpha canvas
    filteredPoints.forEach((pt) => {
      const coords = projection([pt.longitude, pt.latitude]);
      if (!coords) return;
      const [x, y] = coords;

      // Check clipping if orthographic (behind globe)
      if (projectionType === "orthographic") {
        const gdistance = d3.geoDistance([pt.longitude, pt.latitude], [-rotation[0], -rotation[1]]);
        if (gdistance > Math.PI / 2) return; // behind horizon
      }

      const radius = 35 + (pt.threatScore / 100) * 45;
      const intensity = (pt.threatScore / 100) * 0.85;

      const grad = offCtx.createRadialGradient(x, y, 0, x, y, radius);
      grad.addColorStop(0, `rgba(255, 255, 255, ${intensity})`);
      grad.addColorStop(0.35, `rgba(255, 200, 0, ${intensity * 0.7})`);
      grad.addColorStop(0.7, `rgba(255, 50, 0, ${intensity * 0.3})`);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");

      offCtx.beginPath();
      offCtx.fillStyle = grad;
      offCtx.arc(x, y, radius, 0, Math.PI * 2);
      offCtx.fill();
    });

    // Colorize offscreen thermal canvas into tactical glowing heatmap
    const imgData = offCtx.getImageData(0, 0, width, height);
    const data = imgData.data;

    // Color ramp: Dark Blue -> Cyan -> Yellow -> Crimson -> Neon Magenta
    for (let i = 0; i < data.length; i += 4) {
      const alpha = data[i + 3];
      if (alpha > 3) {
        const norm = alpha / 255;
        let r = 0, g = 0, b = 0;

        if (norm < 0.25) {
          // Dark Blue to Cyan
          const t = norm / 0.25;
          r = Math.round(10 * (1 - t) + 6 * t);
          g = Math.round(15 * (1 - t) + 182 * t);
          b = Math.round(40 * (1 - t) + 212 * t);
        } else if (norm < 0.55) {
          // Cyan to Amber
          const t = (norm - 0.25) / 0.3;
          r = Math.round(6 * (1 - t) + 245 * t);
          g = Math.round(182 * (1 - t) + 158 * t);
          b = Math.round(212 * (1 - t) + 11 * t);
        } else if (norm < 0.82) {
          // Amber to Crimson
          const t = (norm - 0.55) / 0.27;
          r = Math.round(245 * (1 - t) + 239 * t);
          g = Math.round(158 * (1 - t) + 68 * t);
          b = Math.round(11 * (1 - t) + 68 * t);
        } else {
          // Crimson to Neon Magenta
          const t = (norm - 0.82) / 0.18;
          r = Math.round(239 * (1 - t) + 255 * t);
          g = Math.round(68 * (1 - t) + 0 * t);
          b = Math.round(68 * (1 - t) + 180 * t);
        }

        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
        data[i + 3] = Math.round(alpha * 0.78); // overall glow opacity
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }, [dimensions, visMode, filteredPoints, projection, projectionType, rotation]);

  // Main D3 SVG Map Drawing & Zooming
  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const { width, height } = dimensions;

    // Draw Heatmap Canvas first
    drawHeatmapCanvas();

    // D3 Zoom behavior
    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.8, 12])
      .on("zoom", (event) => {
        g.attr("transform", event.transform);
        if (canvasRef.current) {
          const canvas = canvasRef.current;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.save();
            ctx.setTransform(
              event.transform.k,
              0,
              0,
              event.transform.k,
              event.transform.x,
              event.transform.y
            );
            drawHeatmapCanvas();
            ctx.restore();
          }
        }
      });

    svg.call(zoom as any);

    // Main Group Container
    const g = svg.append("g").attr("class", "map-root-group");

    // 1. Graticule (Lat/Lng Grid Lines)
    const graticule = d3.geoGraticule().step([15, 15]);
    g.append("path")
      .datum(graticule)
      .attr("class", "graticule")
      .attr("d", geoPath as any)
      .attr("fill", "none")
      .attr("stroke", theme === "dark" ? "rgba(34, 211, 238, 0.08)" : "rgba(0,0,0,0.06)")
      .attr("stroke-width", 0.6)
      .attr("stroke-dasharray", "2,2");

    // 2. Globe Sphere background (for Orthographic)
    if (projectionType === "orthographic") {
      g.append("circle")
        .attr("cx", width / 2)
        .attr("cy", height / 2)
        .attr("r", (projection as any).scale())
        .attr("fill", theme === "dark" ? "#060a14" : "#e2e8f0")
        .attr("stroke", "rgba(34, 211, 238, 0.3)")
        .attr("stroke-width", 1.5);
    }

    // 3. Country Polygons (Choropleth or Base Landmass)
    const countriesG = g.append("g").attr("class", "countries-layer");

    // Color scale for Choropleth
    const choroplethScale = d3
      .scaleSequential()
      .domain([0, 100])
      .interpolator(d3.interpolateYlOrRd);

    countriesG
      .selectAll("path")
      .data(geoData.features)
      .enter()
      .append("path")
      .attr("d", geoPath as any)
      .attr("class", "country-path")
      .attr("fill", (d: any) => {
        const cName = d.properties?.name || d.properties?.ADMIN || "";
        const score = countryThreatMap[cName.toLowerCase()] ?? 0;

        if (visMode === "choropleth" && score > 0) {
          return choroplethScale(score);
        }
        return theme === "dark" ? "#111827" : "#cbd5e1";
      })
      .attr("stroke", (d: any) => {
        const cName = d.properties?.name || d.properties?.ADMIN || "";
        if (hoveredCountry === cName) return "#22d3ee";
        return theme === "dark" ? "rgba(255, 255, 255, 0.12)" : "rgba(0, 0, 0, 0.2)";
      })
      .attr("stroke-width", (d: any) => {
        const cName = d.properties?.name || d.properties?.ADMIN || "";
        return hoveredCountry === cName ? 1.5 : 0.6;
      })
      .style("cursor", "pointer")
      .on("mouseenter", (event, d: any) => {
        const cName = d.properties?.name || d.properties?.ADMIN || "";
        setHoveredCountry(cName);
      })
      .on("mouseleave", () => {
        setHoveredCountry(null);
      })
      .on("click", (event, d: any) => {
        const cName = d.properties?.name || d.properties?.ADMIN || "";
        if (cName && onSelectCountry) {
          onSelectCountry(cName);
        }
      });

    // 4. Hexbin Matrix Layer (if Mode == 'hex')
    if (visMode === "hex") {
      const hexG = g.append("g").attr("class", "hexbin-layer");
      const hexGridSize = 28; // grid cell pixel size

      // Bin points into grid cells
      const gridMap: Record<string, { x: number; y: number; count: number; maxScore: number; points: RiskDataPoint[] }> = {};

      filteredPoints.forEach((pt) => {
        const coords = projection([pt.longitude, pt.latitude]);
        if (!coords) return;
        const [x, y] = coords;

        const gx = Math.round(x / hexGridSize) * hexGridSize;
        const gy = Math.round(y / hexGridSize) * hexGridSize;
        const key = `${gx}_${gy}`;

        if (!gridMap[key]) {
          gridMap[key] = { x: gx, y: gy, count: 0, maxScore: 0, points: [] };
        }
        gridMap[key].count++;
        gridMap[key].maxScore = Math.max(gridMap[key].maxScore, pt.threatScore);
        gridMap[key].points.push(pt);
      });

      Object.values(gridMap).forEach((cell) => {
        const color =
          cell.maxScore >= 85
            ? "#ef4444"
            : cell.maxScore >= 60
            ? "#f59e0b"
            : cell.maxScore >= 35
            ? "#06b6d4"
            : "#3b82f6";

        const cellGroup = hexG
          .append("g")
          .attr("transform", `translate(${cell.x}, ${cell.y})`)
          .style("cursor", "pointer")
          .on("mouseenter", (event) => {
            setTooltipPos({ x: event.clientX, y: event.clientY });
            setHoveredPoint(cell.points[0]);
          })
          .on("mouseleave", () => {
            setHoveredPoint(null);
          });

        // Hexagon polygon
        const side = hexGridSize / 1.7;
        const angles = [0, 60, 120, 180, 240, 300];
        const pts = angles
          .map((a) => {
            const rad = (a * Math.PI) / 180;
            return `${Math.cos(rad) * side},${Math.sin(rad) * side}`;
          })
          .join(" ");

        cellGroup
          .append("polygon")
          .attr("points", pts)
          .attr("fill", color)
          .attr("fill-opacity", 0.45)
          .attr("stroke", color)
          .attr("stroke-width", 1.2);

        // Count label inside hex cell
        if (cell.count > 1) {
          cellGroup
            .append("text")
            .attr("text-anchor", "middle")
            .attr("dy", "0.3em")
            .attr("fill", "#ffffff")
            .attr("font-size", "10px")
            .attr("font-weight", "bold")
            .attr("font-family", "JetBrains Mono, monospace")
            .text(cell.count);
        }
      });
    }

    // 5. Data Points Layer (Markers & Pulsing Alert Rings)
    const pointsG = g.append("g").attr("class", "data-points-layer");

    filteredPoints.forEach((pt) => {
      const coords = projection([pt.longitude, pt.latitude]);
      if (!coords) return;
      const [x, y] = coords;

      // Skip rendering point if behind horizon in orthographic
      if (projectionType === "orthographic") {
        const gdistance = d3.geoDistance([pt.longitude, pt.latitude], [-rotation[0], -rotation[1]]);
        if (gdistance > Math.PI / 2) return;
      }

      const pointColor =
        pt.threatLevel === "critical"
          ? "#ef4444"
          : pt.threatLevel === "high"
          ? "#f59e0b"
          : pt.threatLevel === "medium"
          ? "#06b6d4"
          : "#22c55e";

      const nodeGroup = pointsG
        .append("g")
        .attr("transform", `translate(${x}, ${y})`)
        .style("cursor", "pointer")
        .on("mouseenter", (event) => {
          setTooltipPos({ x: event.clientX, y: event.clientY });
          setHoveredPoint(pt);
        })
        .on("mouseleave", () => {
          setHoveredPoint(null);
        })
        .on("click", (event) => {
          event.stopPropagation();
          setSelectedPoint(pt);
          if (onSelectPoint) onSelectPoint(pt);
        });

      // Pulsing outer ring for critical/breaking threats
      if (pt.threatLevel === "critical" || pt.isBreaking) {
        nodeGroup
          .append("circle")
          .attr("r", 12)
          .attr("fill", "none")
          .attr("stroke", pointColor)
          .attr("stroke-width", 1.2)
          .attr("opacity", 0.8)
          .append("animate")
          .attr("attributeName", "r")
          .attr("values", "6;18;6")
          .attr("dur", "1.8s")
          .attr("repeatCount", "indefinite");

        nodeGroup
          .append("circle")
          .attr("r", 12)
          .attr("fill", "none")
          .attr("stroke", pointColor)
          .attr("stroke-width", 0.8)
          .append("animate")
          .attr("attributeName", "opacity")
          .attr("values", "0.9;0.1;0.9")
          .attr("dur", "1.8s")
          .attr("repeatCount", "indefinite");
      }

      // Core point circle
      const rSize = pt.threatLevel === "critical" ? 6 : pt.threatLevel === "high" ? 4.5 : 3.5;
      nodeGroup
        .append("circle")
        .attr("r", rSize)
        .attr("fill", pointColor)
        .attr("stroke", "#ffffff")
        .attr("stroke-width", 1)
        .style("filter", `drop-shadow(0 0 6px ${pointColor})`);

      // Category Icon or Dot
      if (pt.isBreaking) {
        nodeGroup
          .append("circle")
          .attr("r", 2)
          .attr("fill", "#ffffff");
      }
    });
  }, [
    dimensions,
    visMode,
    projection,
    geoPath,
    geoData,
    filteredPoints,
    countryThreatMap,
    hoveredCountry,
    projectionType,
    rotation,
    theme,
    drawHeatmapCanvas,
    onSelectCountry,
    onSelectPoint,
  ]);

  // Drag-to-rotate for Orthographic Globe
  useEffect(() => {
    if (projectionType !== "orthographic" || !svgRef.current) return;
    const svg = d3.select(svgRef.current);

    const drag = d3.drag<SVGSVGElement, unknown>().on("drag", (event) => {
      setRotation(([lambda, phi]) => [
        lambda + event.dx * 0.4,
        Math.max(-80, Math.min(80, phi - event.dy * 0.4)),
      ]);
    });

    svg.call(drag as any);
  }, [projectionType]);

  // Toggle fullscreen mode
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full flex flex-col bg-[#090d16] text-slate-100 overflow-hidden font-mono select-none border border-border/40 ${className}`}
      style={{ minHeight: "480px" }}
    >
      {/* ─── Top Control Header & Tactical Bar ────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#0c1220]/95 border-b border-cyan-900/40 z-30 backdrop-blur-md">
        {/* Left: Title & Threatcon Badge */}
        <div className="flex items-center gap-2.5">
          <div className="relative flex items-center justify-center w-7 h-7 rounded bg-red-950/60 border border-red-500/50">
            <Flame size={15} className="text-red-400 animate-pulse" />
            <div className="absolute inset-0 rounded bg-red-500/10 animate-ping pointer-events-none" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold tracking-wider text-cyan-400 font-orbitron">
                GLOBAL THREAT HEATMAP
              </span>
              <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-red-900/60 text-red-300 border border-red-500/40">
                LIVE INTEL
              </span>
            </div>
            <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5">
              <span>ACTIVE RISKS: <strong className="text-amber-400">{filteredPoints.length}</strong></span>
              <span>•</span>
              <span>REGION: <strong className="text-cyan-300">{region}</strong></span>
            </div>
          </div>
        </div>

        {/* Center: Mode Toggles & Projections */}
        <div className="flex items-center gap-1.5 bg-[#12192a] p-1 rounded border border-cyan-900/30">
          <span className="text-[9px] text-slate-400 px-1 font-semibold uppercase">MODE:</span>
          {(["heat", "hex", "choropleth"] as VisMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => {
                setVisMode(mode);
                setShowRadarView(false);
              }}
              className={`px-2 py-0.5 text-[10px] font-bold rounded transition-all ${
                !showRadarView && visMode === mode
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/50"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {mode === "heat" ? "DENSITY" : mode === "hex" ? "HEXBIN" : "CHOROPLETH"}
            </button>
          ))}

          <button
            onClick={() => setShowRadarView(true)}
            className={`px-2 py-0.5 text-[10px] font-bold rounded transition-all flex items-center gap-1 ${
              showRadarView
                ? "bg-cyan-500/30 text-cyan-200 border border-cyan-400 font-extrabold shadow-md"
                : "text-cyan-400 hover:text-cyan-200 border border-cyan-900/40"
            }`}
          >
            <Radio size={11} className="animate-pulse text-cyan-400" />
            <span>RADAR D3</span>
          </button>

          <div className="w-[1px] h-4 bg-cyan-900/40 mx-1" />

          <span className="text-[9px] text-slate-400 px-1 font-semibold uppercase">PROJ:</span>
          {(["naturalEarth", "mercator", "orthographic"] as ProjectionType[]).map((proj) => (
            <button
              key={proj}
              onClick={() => setProjectionType(proj)}
              className={`px-2 py-0.5 text-[10px] font-bold rounded transition-all ${
                projectionType === proj
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/50"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {proj === "naturalEarth" ? "FLAT" : proj === "mercator" ? "MERCATOR" : "3D GLOBE"}
            </button>
          ))}
        </div>

        {/* Right: Search & View Controls */}
        <div className="flex items-center gap-2">
          {/* Search Box */}
          <div className="relative flex items-center">
            <Search className="absolute left-2 w-3 h-3 text-slate-400" />
            <input
              type="text"
              placeholder="Filter threat location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-7 pr-2 py-1 text-[10px] bg-slate-900/80 border border-cyan-900/50 rounded text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-400 w-36"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-1.5 text-slate-400 hover:text-slate-200"
              >
                <X size={10} />
              </button>
            )}
          </div>

          <button
            onClick={() => {
              setSummaryCountry(selectedPoint?.country);
              setShowRegionalSummary(true);
            }}
            className="px-2 py-1 rounded bg-cyan-950 hover:bg-cyan-900 border border-cyan-500/50 text-cyan-300 font-bold text-[10px] flex items-center gap-1.5 transition-colors shadow-sm"
            title="Автоматическая генерация текстовой сводки по региону на основе SQLite"
          >
            <Sparkles size={13} className="text-amber-400 animate-pulse" />
            <span className="hidden sm:inline">СВОДКА ИИ</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-400 hover:text-cyan-200 text-[10px] font-bold flex items-center gap-1.5 transition-colors"
            title="Экспорт списка угроз в CSV"
          >
            <FileSpreadsheet size={13} className="text-emerald-400" />
            <span className="hidden sm:inline">CSV</span>
          </button>

          <button
            onClick={handleExportPDF}
            className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-400 hover:text-cyan-200 text-[10px] font-bold flex items-center gap-1.5 transition-colors"
            title="Экспорт отчета карты в PDF / Печать"
          >
            <FileText size={13} className="text-sky-400" />
            <span className="hidden sm:inline">PDF ОТЧЕТ</span>
          </button>

          <button
            onClick={() => setShowInspector((prev) => !prev)}
            className={`p-1.5 rounded border transition-colors ${
              showInspector
                ? "bg-cyan-950 text-cyan-300 border-cyan-500/50"
                : "bg-slate-900 text-slate-400 border-slate-700"
            }`}
            title="Toggle Threat Inspector Panel"
          >
            <Sliders size={13} />
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-1.5 rounded bg-slate-900 border border-slate-700 text-slate-400 hover:text-slate-200 transition-colors"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </button>
        </div>
      </div>

      {/* ─── Secondary Filter Bar ─────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-2 px-3 py-1 bg-[#090d16]/90 border-b border-cyan-900/20 text-[10px] text-slate-400 z-20 overflow-x-auto">
        {/* Threat Level Filter */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-slate-400 font-semibold">MIN THREAT:</span>
          {[
            { label: "ALL", val: 0, color: "text-slate-300" },
            { label: "MODERATE (25+)", val: 25, color: "text-cyan-400" },
            { label: "HIGH (50+)", val: 50, color: "text-amber-400" },
            { label: "CRITICAL (75+)", val: 75, color: "text-red-400" },
          ].map((lvl) => (
            <button
              key={lvl.val}
              onClick={() => setMinThreatFilter(lvl.val)}
              className={`px-2 py-0.5 rounded border text-[9px] font-bold transition-all ${
                minThreatFilter === lvl.val
                  ? "bg-slate-800 text-slate-100 border-cyan-500/60"
                  : "bg-slate-900/50 text-slate-400 border-slate-800 hover:text-slate-200"
              }`}
            >
              <span className={lvl.color}>{lvl.label}</span>
            </button>
          ))}
        </div>

        {/* Category Filter Chips */}
        <div className="flex items-center gap-1 shrink-0">
          <span className="text-slate-400 font-semibold mr-1">CATEGORY:</span>
          {["All", "Conflict", "Security", "Energy", "Cyber", "Facilities", "Diplomacy"].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-2 py-0.5 text-[9px] rounded transition-all ${
                selectedCategory === cat
                  ? "bg-cyan-900/60 text-cyan-200 border border-cyan-500/50 font-bold"
                  : "bg-slate-900/40 text-slate-400 border border-transparent hover:text-slate-200"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* ─── Main Map Area ───────────────────────────────────────────────── */}
      <div className="relative flex-1 w-full h-full overflow-hidden">
        {showRadarView ? (
          <GlobalThreatRadar region={region} focusedLocation={focusedLocation} />
        ) : (
          <>
            {/* Offscreen/Overlay Thermal Heat Canvas */}
            <canvas
              ref={canvasRef}
              className="absolute inset-0 pointer-events-none z-10 opacity-90"
            />

            {/* D3 SVG Interactive Layer */}
            <svg
              ref={svgRef}
              className="w-full h-full block cursor-grab active:cursor-grabbing z-0"
            />
          </>
        )}

        {/* Legend Overlay */}
        <div className="absolute bottom-3 left-3 bg-[#0c1220]/90 border border-cyan-900/40 rounded p-2 z-20 backdrop-blur-md text-[10px]">
          <div className="text-[9px] font-bold text-slate-400 mb-1 flex items-center justify-between">
            <span>THREAT DENSITY INDEX</span>
            <span className="text-cyan-400">0 - 100</span>
          </div>
          <div className="w-36 h-2 rounded bg-gradient-to-r from-cyan-950 via-amber-500 via-red-500 to-pink-500 border border-cyan-900/50" />
          <div className="flex justify-between text-[8px] text-slate-400 mt-1">
            <span>LOW</span>
            <span>MODERATE</span>
            <span>HIGH</span>
            <span>CRITICAL</span>
          </div>
        </div>

        {/* Hover Tooltip Popover */}
        {hoveredPoint && tooltipPos && (
          <div
            className="fixed z-50 pointer-events-none bg-[#0c1220]/95 border border-cyan-500/60 rounded-lg p-2.5 shadow-2xl backdrop-blur-md max-w-sm"
            style={{
              left: Math.min(tooltipPos.x + 12, window.innerWidth - 310),
              top: Math.min(tooltipPos.y + 12, window.innerHeight - 300),
            }}
          >
            <MapTooltipContent item={hoveredPoint} />
          </div>
        )}

        {/* ─── Threat Inspector Side Panel ──────────────────────────────── */}
        {showInspector && (
          <div className="absolute top-2 right-2 bottom-2 w-80 bg-[#0c1220]/95 border border-cyan-900/50 rounded-lg shadow-2xl z-30 backdrop-blur-md flex flex-col overflow-hidden text-xs">
            {/* Inspector Header */}
            <div className="flex items-center justify-between px-3 py-2 border-b border-cyan-900/40 bg-slate-900/80">
              <div className="flex items-center gap-1.5 font-bold text-cyan-400 font-orbitron">
                <Crosshair size={14} />
                <span>THREAT INSPECTOR</span>
              </div>
              <button
                onClick={() => setShowInspector(false)}
                className="text-slate-400 hover:text-slate-200 p-1"
              >
                <X size={14} />
              </button>
            </div>

            {/* Inspector Content */}
            <div className="flex-1 overflow-y-auto p-3 space-y-3 scrollbar-thin scrollbar-thumb-cyan-900">
              {selectedPoint ? (
                /* Selected Risk Point Details */
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="px-2 py-0.5 text-[9px] font-bold rounded bg-cyan-950 text-cyan-300 border border-cyan-500/40 uppercase">
                      {selectedPoint.type}
                    </span>
                    <button
                      onClick={() => setSelectedPoint(null)}
                      className="text-[10px] text-slate-400 hover:text-cyan-300 underline"
                    >
                      Clear selection
                    </button>
                  </div>

                  <div>
                    <h4 className="font-bold text-slate-100 text-sm leading-tight">
                      {selectedPoint.title}
                    </h4>
                    <p className="text-[10px] text-cyan-400 mt-0.5">
                      {selectedPoint.country} • {selectedPoint.region}
                    </p>
                  </div>

                  {/* Threat Meter */}
                  <div className="bg-slate-900/80 p-2.5 rounded border border-slate-800 space-y-1.5">
                    <div className="flex justify-between text-[10px]">
                      <span className="text-slate-400">THREAT INDEX:</span>
                      <span className="font-bold text-red-400">{selectedPoint.threatScore} / 100</span>
                    </div>
                    <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                      <div
                        className="bg-gradient-to-r from-amber-500 to-red-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${selectedPoint.threatScore}%` }}
                      />
                    </div>
                  </div>

                  {selectedPoint.summary && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400">INTELLIGENCE BRIEF:</span>
                      <p className="text-[10px] text-slate-300 bg-slate-900/60 p-2 rounded border border-slate-800/80 leading-relaxed">
                        {selectedPoint.summary}
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <div className="bg-slate-900/60 p-2 rounded border border-slate-800">
                      <span className="text-slate-400 block">CATEGORY</span>
                      <span className="font-bold text-cyan-300">{selectedPoint.category}</span>
                    </div>
                    <div className="bg-slate-900/60 p-2 rounded border border-slate-800">
                      <span className="text-slate-400 block">COORDINATES</span>
                      <span className="font-bold text-slate-200">
                        {selectedPoint.latitude.toFixed(2)}°, {selectedPoint.longitude.toFixed(2)}°
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                /* Regional Threat Summary Overview */
                <div className="space-y-3">
                  <div className="bg-slate-900/80 p-2.5 rounded border border-cyan-900/40 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-200">REGIONAL PROFILE</span>
                      <span className="text-cyan-400 font-bold">{region}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 leading-normal">
                      Aggregated D3 spatial density analysis calculated from active geopolitical incidents, defense facilities, and news intelligence.
                    </p>
                  </div>

                  {/* Top Critical Risk Hotspots */}
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 block mb-1.5 uppercase">
                      CRITICAL RISK LOCATIONS ({filteredPoints.filter((p) => p.threatLevel === "critical").length})
                    </span>
                    <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                      {filteredPoints
                        .filter((p) => p.threatLevel === "critical" || p.threatScore >= 80)
                        .slice(0, 8)
                        .map((pt) => (
                          <div
                            key={pt.id}
                            onClick={() => setSelectedPoint(pt)}
                            className="p-2 rounded bg-slate-900/60 hover:bg-cyan-950/40 border border-slate-800 hover:border-cyan-500/50 cursor-pointer transition-all space-y-1"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-slate-200 truncate text-[11px]">{pt.title}</span>
                              <span className="text-red-400 font-bold shrink-0">{pt.threatScore}</span>
                            </div>
                            <div className="flex items-center justify-between text-[9px] text-slate-400">
                              <span>{pt.country}</span>
                              <span className="text-cyan-400">{pt.category}</span>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Inspector Footer */}
            <div className="p-2.5 border-t border-cyan-900/40 bg-slate-900/90 text-[9px] text-slate-400 flex items-center justify-between">
              <span>D3 ENGINE v7.9</span>
              <span className="text-cyan-400 font-semibold">SPATIAL HEAT DENSITY</span>
            </div>
          </div>
        )}

        {/* Regional Summary Modal Overlay */}
        <RegionalSummaryModal
          isOpen={showRegionalSummary}
          onClose={() => {
            setShowRegionalSummary(false);
            setSummaryCountry(undefined);
          }}
          region={region}
          country={summaryCountry}
        />
      </div>
    </div>
  );
}
