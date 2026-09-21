import React, { useEffect, useRef, useState, useMemo, useCallback } from "react";
import * as d3 from "d3";
import * as topojson from "topojson-client";
import worldAtlas from "world-atlas/countries-110m.json";
import { trpc } from "@/lib/trpc";
import { MapTooltipContent } from "@/lib/tooltipHelper";
import {
  Radio, ShieldAlert, Zap, Globe, Compass, Volume2, VolumeX, Play, Pause,
  RotateCcw, Sliders, AlertTriangle, Maximize2, Minimize2, X, MapPin, Eye,
  Flame, Activity, Filter, Crosshair, RefreshCw, ChevronRight, Layers,
  ExternalLink, Search, Clock, Calendar, FastForward, PlayCircle, StopCircle,
  Download, FileText, FileSpreadsheet
} from "lucide-react";

// ─── RISK INCIDENT INTERFACE ──────────────────────────────────────────────────
export interface ThreatIncident {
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
  timestampMs: number;
}

const NOW = Date.now();
const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;

// ─── SEED OSINT INCIDENTS WITH HISTORICAL TIMESTAMPS ──────────────────────────
const FALLBACK_INCIDENTS: ThreatIncident[] = [
  { id: "tr-1", title: "Ракетные атаки в Баб-эль-Мандебском проливе", type: "article", category: "Conflict", latitude: 12.6, longitude: 43.3, threatScore: 96, threatLevel: "critical", country: "Йемен", region: "MENA", summary: "Зафиксирован запуск противокорабельных баллистических ракет по коммерческим танкерам.", isBreaking: true, timestampMs: NOW - 2 * HOUR, publishedAt: new Date(NOW - 2 * HOUR).toISOString() },
  { id: "tr-2", title: "Периметр Запорожской АЭС: Тревога BDA", type: "facility", category: "Facilities", latitude: 47.51, longitude: 34.58, threatScore: 98, threatLevel: "critical", country: "Украина", region: "Europe", summary: "Повреждение ЛЭП высокого напряжения и активность ударных БПЛА.", isBreaking: true, timestampMs: NOW - 6 * HOUR, publishedAt: new Date(NOW - 6 * HOUR).toISOString() },
  { id: "tr-3", title: "Ормузский пролив: GPS-спуфинг и блокировка РЭБ", type: "hotspot", category: "Security", latitude: 26.56, longitude: 56.25, threatScore: 91, threatLevel: "critical", country: "Иран", region: "MENA", summary: "Массовое искажение сигналов AIS и спутниковой навигации над морским коридором.", isBreaking: true, timestampMs: NOW - 14 * HOUR, publishedAt: new Date(NOW - 14 * HOUR).toISOString() },
  { id: "tr-4", title: "ВБ Рас-Таннура: Кибер-разведка APT-группы", type: "hotspot", category: "Cyber", latitude: 26.64, longitude: 50.16, threatScore: 84, threatLevel: "high", country: "Саудовская Аравия", region: "MENA", summary: "Внедрение вредоносного ПО в SCADA-системы нефтяного терминала.", isBreaking: true, timestampMs: NOW - 1 * DAY, publishedAt: new Date(NOW - 1 * DAY).toISOString() },
  { id: "tr-5", title: "Тайваньский пролив: Формирование ВМС и ВВС", type: "hotspot", category: "Conflict", latitude: 24.2, longitude: 119.5, threatScore: 89, threatLevel: "critical", country: "Тайвань", region: "East Asia", summary: "Пересечение срединной линии группой истребителей и ракетоносцев.", isBreaking: true, timestampMs: NOW - 2 * DAY, publishedAt: new Date(NOW - 2 * DAY).toISOString() },
  { id: "tr-6", title: "НПЗ Хартум: Артиллерийский дуэт и пожар", type: "article", category: "Energy", latitude: 15.6, longitude: 32.53, threatScore: 92, threatLevel: "critical", country: "Судан", region: "Sub-Saharan Africa", summary: "Возгорание резервуаров с сырой нефтью после обстрела.", isBreaking: true, timestampMs: NOW - 3 * DAY, publishedAt: new Date(NOW - 3 * DAY).toISOString() },
  { id: "tr-7", title: "ВМБ Полярный: Повышенная готовность АПЛ", type: "facility", category: "Facilities", latitude: 69.2, longitude: 33.4, threatScore: 78, threatLevel: "high", country: "Россия", region: "Europe", summary: "Спутниковый радар зафиксировал экстренный выход ПЛАРК в Баренцево море.", isBreaking: false, timestampMs: NOW - 4 * DAY, publishedAt: new Date(NOW - 4 * DAY).toISOString() },
  { id: "tr-8", title: "Киевский энергоузел: Ракетный налет", type: "article", category: "Conflict", latitude: 50.45, longitude: 30.52, threatScore: 95, threatLevel: "critical", country: "Украина", region: "Europe", summary: "Удары по ключевым подстанциям 750кВ, аварийные отключения.", isBreaking: true, timestampMs: NOW - 5 * DAY, publishedAt: new Date(NOW - 5 * DAY).toISOString() },
  { id: "tr-9", title: "Сувалкский коридор: Учения бронетанковых сил", type: "hotspot", category: "Security", latitude: 54.2, longitude: 23.3, threatScore: 73, threatLevel: "high", country: "Польша", region: "Europe", summary: "Концентрация сил быстрого реагирования вдоль границы.", isBreaking: false, timestampMs: NOW - 7 * DAY, publishedAt: new Date(NOW - 7 * DAY).toISOString() },
  { id: "tr-10", title: "Аэропорт Дамаска: Удар по радиолокаторам", type: "article", category: "Conflict", latitude: 33.41, longitude: 36.51, threatScore: 87, threatLevel: "critical", country: "Сирия", region: "MENA", summary: "Выведение из строя обзорного локатора ПВО высокоточным боеприпасом.", isBreaking: true, timestampMs: NOW - 10 * DAY, publishedAt: new Date(NOW - 10 * DAY).toISOString() },
  { id: "tr-11", title: "Мель Риф Второго Томаса: Столкновение катеров", type: "hotspot", category: "Security", latitude: 9.75, longitude: 115.86, threatScore: 82, threatLevel: "high", country: "Филиппины", region: "Asia-Pacific", summary: "Применение водометов и опасное маневрирование береговой охраны.", isBreaking: false, timestampMs: NOW - 14 * DAY, publishedAt: new Date(NOW - 14 * DAY).toISOString() },
  { id: "tr-12", title: "Балтийский газопровод: Аномалия сейсмодатчиков", type: "facility", category: "Energy", latitude: 55.5, longitude: 15.7, threatScore: 71, threatLevel: "high", country: "Дания", region: "Europe", summary: "Акустический импульс неподалеку от подводного трубопровода.", isBreaking: false, timestampMs: NOW - 18 * DAY, publishedAt: new Date(NOW - 18 * DAY).toISOString() },
  { id: "tr-13", title: "Панамский канал: Ограничение осадки и затор", type: "hotspot", category: "Energy", latitude: 9.08, longitude: -79.68, threatScore: 61, threatLevel: "medium", country: "Панама", region: "Latin America", summary: "Очередь из 140 сухогрузов из-за засухи в озере Гатун.", isBreaking: false, timestampMs: NOW - 22 * DAY, publishedAt: new Date(NOW - 22 * DAY).toISOString() },
  { id: "tr-14", title: "Инчхон: Повреждение подводного ВОЛС", type: "facility", category: "Cyber", latitude: 37.45, longitude: 126.63, threatScore: 65, threatLevel: "medium", country: "Южная Корея", region: "East Asia", summary: "Затухание оптического сигнала транстихоокеанской магистрали.", isBreaking: false, timestampMs: NOW - 25 * DAY, publishedAt: new Date(NOW - 25 * DAY).toISOString() },
  { id: "tr-15", title: "Эрбиль: Подрыв участка нефтепровода", type: "article", category: "Energy", latitude: 36.19, longitude: 44.01, threatScore: 79, threatLevel: "high", country: "Ирак", region: "MENA", summary: "Диверсия на экспортной ветке Киркук-Джейхан.", isBreaking: true, timestampMs: NOW - 28 * DAY, publishedAt: new Date(NOW - 28 * DAY).toISOString() },
];

export interface GlobalThreatRadarProps {
  region?: string;
  focusedLocation?: { latitude: number; longitude: number; title?: string; severity?: string } | null;
  onSelectIncident?: (incident: ThreatIncident) => void;
  onClose?: () => void;
  isModal?: boolean;
  className?: string;
}

type RadarProjectionMode = "orthographic" | "mercator" | "equirectangular";
type TimePreset = "24h" | "7d" | "30d" | "all" | "custom";

export default function GlobalThreatRadar({
  region = "Global",
  focusedLocation,
  onSelectIncident,
  onClose,
  isModal = false,
  className = "",
}: GlobalThreatRadarProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // States
  const [projectionMode, setProjectionMode] = useState<RadarProjectionMode>("orthographic");
  const [sweepActive, setSweepActive] = useState(true);
  const [sweepSpeed, setSweepSpeed] = useState<number>(1);
  const [sweepAngle, setSweepAngle] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [minScore, setMinScore] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedIncident, setSelectedIncident] = useState<ThreatIncident | null>(null);
  const [hoveredIncident, setHoveredIncident] = useState<ThreatIncident | null>(null);
  const [hoveredCoords, setHoveredCoords] = useState<{ x: number; y: number } | null>(null);
  const [rotation, setRotation] = useState<[number, number]>([-25, -15]);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; rot: [number, number] }>({ x: 0, y: 0, rot: [-25, -15] });
  const [dimensions, setDimensions] = useState({ width: 900, height: 580 });
  const [showDensityGrid, setShowDensityGrid] = useState(true);
  const [activeFlares, setActiveFlares] = useState<Set<string>>(new Set());

  // ─── TIMELINE & HISTORICAL SQLITE DATA FILTER STATES ──────────────────────────
  const [timePreset, setTimePreset] = useState<TimePreset>("30d");
  const [maxAgeDays, setMaxAgeDays] = useState<number>(30); // 1 to 30 days
  const [timelinePlaying, setTimelinePlaying] = useState<boolean>(false);
  const [timelinePlaybackDays, setTimelinePlaybackDays] = useState<number>(30); // 30 (oldest) to 0 (now)

  // Web Audio Context for Radar Sound FX
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playSonarPing = useCallback((freq = 880, duration = 0.15) => {
    if (!soundEnabled) return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") ctx.resume();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq / 2, ctx.currentTime + duration);

      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Audio fallback
    }
  }, [soundEnabled]);

  // Fetch real articles from SQLite database via tRPC
  const { data: dbArticles } = trpc.articles.list.useQuery(
    { region: region !== "Global" ? region : undefined, limit: 150 },
    { refetchInterval: 30000 }
  );

  // Combine real articles with fallback incidents
  const allIncidents = useMemo<ThreatIncident[]>(() => {
    if (!dbArticles || dbArticles.length === 0) {
      return FALLBACK_INCIDENTS;
    }
    const mapped: ThreatIncident[] = dbArticles
      .filter(a => a.latitude !== null && a.longitude !== null && !isNaN(Number(a.latitude)) && !isNaN(Number(a.longitude)))
      .map(a => {
        const score = a.sentimentScore ? Math.round(Math.abs(Number(a.sentimentScore)) * 100) : (a.isBreaking ? 90 : 65);
        let level: "low" | "medium" | "high" | "critical" = "medium";
        if (score >= 85) level = "critical";
        else if (score >= 70) level = "high";
        else if (score < 40) level = "low";

        const category = (a.topics && a.topics[0]) ? (
          ["Conflict", "Security", "Energy", "Cyber", "Facilities", "Diplomacy"].includes(a.topics[0])
            ? (a.topics[0] as any)
            : "Conflict"
        ) : "Security";

        const ts = a.publishedAt ? new Date(a.publishedAt).getTime() : NOW - Math.random() * 10 * DAY;

        return {
          id: `db-${a.id}`,
          title: a.title,
          type: "article",
          category,
          latitude: Number(a.latitude),
          longitude: Number(a.longitude),
          threatScore: score,
          threatLevel: level,
          country: a.country || "Глобально",
          region: a.region || "MENA",
          summary: a.summary || undefined,
          isBreaking: !!a.isBreaking,
          publishedAt: a.publishedAt ? new Date(a.publishedAt).toLocaleDateString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : undefined,
          timestampMs: ts,
        };
      });

    return mapped.length >= 5 ? mapped : [...mapped, ...FALLBACK_INCIDENTS];
  }, [dbArticles]);

  // Timeline Filtered Incidents (using SQLite historical timestamps)
  const filteredIncidents = useMemo(() => {
    const cutoffMs = NOW - maxAgeDays * DAY;

    return allIncidents.filter(item => {
      // Timeline date filter
      if (item.timestampMs < cutoffMs) return false;

      // Category filter
      if (selectedCategory !== "All" && item.category !== selectedCategory) return false;

      // Threat Score threshold
      if (item.threatScore < minScore) return false;

      // Text Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.country.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allIncidents, maxAgeDays, selectedCategory, minScore, searchQuery]);

  // Timeline Playback Animation Loop
  useEffect(() => {
    if (!timelinePlaying) return;

    const interval = setInterval(() => {
      setTimelinePlaybackDays(prev => {
        const next = prev - 1; // Advance from 30 days ago to 0 (now)
        if (next < 1) {
          setTimelinePlaying(false);
          setMaxAgeDays(30);
          return 30;
        }
        setMaxAgeDays(30 - next + 1);
        playSonarPing(800 + (30 - next) * 15, 0.1);
        return next;
      });
    }, 600);

    return () => clearInterval(interval);
  }, [timelinePlaying, playSonarPing]);

  // Handle Preset Clicks
  const handlePresetChange = (preset: TimePreset) => {
    setTimePreset(preset);
    setTimelinePlaying(false);
    switch (preset) {
      case "24h":
        setMaxAgeDays(1);
        break;
      case "7d":
        setMaxAgeDays(7);
        break;
      case "30d":
        setMaxAgeDays(30);
        break;
      case "all":
        setMaxAgeDays(365);
        break;
      default:
        break;
    }
  };

  // Center radar projection when focusedLocation is updated
  useEffect(() => {
    if (focusedLocation && typeof focusedLocation.latitude === "number" && typeof focusedLocation.longitude === "number") {
      if (!isNaN(focusedLocation.latitude) && !isNaN(focusedLocation.longitude)) {
        setRotation([-focusedLocation.longitude, -focusedLocation.latitude]);
        playSonarPing(1100, 0.2);
      }
    }
  }, [focusedLocation, playSonarPing]);

  // ─── EXPORT FUNCTIONS (CSV & PDF REPORT) ──────────────────────────────────
  // Critical & High counts
  const criticalCount = useMemo(() => filteredIncidents.filter(i => i.threatLevel === "critical").length, [filteredIncidents]);
  const highCount = useMemo(() => filteredIncidents.filter(i => i.threatLevel === "high").length, [filteredIncidents]);

  const handleExportCSV = useCallback(() => {
    const headers = ["ID", "Заголовок", "Категория", "Уровень угрозы", "Индекс риска", "Страна", "Регион", "Широта", "Долгота", "Дата публикации", "Описание"];
    const rows = filteredIncidents.map(inc => [
      inc.id,
      `"${(inc.title || "").replace(/"/g, '""')}"`,
      inc.category,
      inc.threatLevel.toUpperCase(),
      inc.threatScore,
      `"${inc.country}"`,
      `"${inc.region}"`,
      inc.latitude,
      inc.longitude,
      `"${inc.publishedAt || new Date(inc.timestampMs).toISOString()}"`,
      `"${(inc.summary || "").replace(/"/g, '""')}"`
    ]);

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `OSINT_Threat_Report_${region}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [filteredIncidents, region]);

  const handleExportPDF = useCallback(() => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const nowStr = new Date().toLocaleString("ru-RU");
    const rowsHtml = filteredIncidents.map((inc, i) => `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 8px; font-weight: bold; font-family: monospace;">${i + 1}</td>
        <td style="padding: 8px;">
          <div style="font-weight: 600; color: #0f172a; font-size: 12px;">${inc.title}</div>
          <div style="font-size: 10px; color: #64748b; margin-top: 2px;">${inc.summary || "Описание отсутствует"}</div>
        </td>
        <td style="padding: 8px; font-size: 11px;">${inc.category}</td>
        <td style="padding: 8px;">
          <span style="display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: bold; background: ${
            inc.threatLevel === "critical" ? "#ffe4e6; color: #e11d48;" :
            inc.threatLevel === "high" ? "#fef3c7; color: #d97706;" :
            "#e0f2fe; color: #0284c7;"
          }">${inc.threatLevel.toUpperCase()} (${inc.threatScore})</span>
        </td>
        <td style="padding: 8px; font-size: 11px;">${inc.country} (${inc.region})</td>
        <td style="padding: 8px; font-family: monospace; font-size: 11px;">${inc.latitude.toFixed(3)}°, ${inc.longitude.toFixed(3)}°</td>
      </tr>
    `).join("");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>OSINT Analytical Threat Report - ${region}</title>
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
              <div class="title">АНАЛИТИЧЕСКИЙ ОТЧЕТ УГРОЗ OSINT</div>
              <div class="subtitle">Сводный отчет геопространственной разведки · Регион: ${region} · Статус карты: Активен</div>
            </div>
            <div class="no-print">
              <button onclick="window.print()" style="padding: 8px 16px; background: #0284c7; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: bold; font-size: 12px;">Печать / Сохранить PDF</button>
            </div>
          </div>

          <div class="meta-box">
            <div class="meta-item">
              <strong>Всего угроз в отчете</strong>
              <span>${filteredIncidents.length}</span>
            </div>
            <div class="meta-item">
              <strong>Критический уровень</strong>
              <span style="color: #e11d48;">${criticalCount}</span>
            </div>
            <div class="meta-item">
              <strong>Высокий уровень</strong>
              <span style="color: #d97706;">${highCount}</span>
            </div>
            <div class="meta-item">
              <strong>Дата и время отчета</strong>
              <span style="font-size: 11px; color: #334155;">${nowStr}</span>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th style="width: 25px;">#</th>
                <th>Наименование инцидента & Сводка</th>
                <th style="width: 100px;">Категория</th>
                <th style="width: 110px;">Уровень риска</th>
                <th style="width: 110px;">Локация</th>
                <th style="width: 120px;">Координаты</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>

          <div class="footer">
            <span>Сгенерировано платформой Ситуационного Анализа и Георазведки OSINT</span>
            <span>Конфиденциальный отчёт разведданных</span>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  }, [filteredIncidents, region, criticalCount, highCount]);

  // Histogram of incidents per day for timeline visualization
  const histogramBuckets = useMemo(() => {
    const buckets: { dayLabel: string; count: number; active: boolean; dayAge: number }[] = [];
    for (let i = 30; i >= 1; i--) {
      const dayStart = NOW - i * DAY;
      const dayEnd = NOW - (i - 1) * DAY;
      const count = allIncidents.filter(inc => inc.timestampMs >= dayStart && inc.timestampMs < dayEnd).length;
      
      const date = new Date(dayStart);
      const dayLabel = `${date.getDate()} ${date.toLocaleString("ru", { month: "short" })}`;

      buckets.push({
        dayLabel,
        count,
        active: i <= maxAgeDays,
        dayAge: i,
      });
    }
    return buckets;
  }, [allIncidents, maxAgeDays]);

  const maxBucketCount = useMemo(() => {
    return Math.max(1, ...histogramBuckets.map(b => b.count));
  }, [histogramBuckets]);

  // Handle Resize
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const { clientWidth, clientHeight } = containerRef.current;
        setDimensions({
          width: clientWidth || 900,
          height: clientHeight || 580,
        });
      }
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  // Radar Sweeper Animation Loop
  useEffect(() => {
    if (!sweepActive) return;

    let animId: number;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      setSweepAngle(prev => {
        const next = (prev + dt * 60 * sweepSpeed) % 360;
        return next;
      });

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [sweepActive, sweepSpeed]);

  // Projection setup
  const projection = useMemo(() => {
    const { width, height } = dimensions;
    const radius = Math.min(width, height) * 0.40;

    if (projectionMode === "orthographic") {
      return d3.geoOrthographic()
        .scale(radius)
        .translate([width / 2, height / 2 - 20])
        .rotate(rotation)
        .clipAngle(90);
    } else if (projectionMode === "mercator") {
      return d3.geoMercator()
        .scale(radius * 0.7)
        .translate([width / 2, height / 1.9]);
    } else {
      return d3.geoEquirectangular()
        .scale(radius * 0.8)
        .translate([width / 2, height / 2 - 20]);
    }
  }, [dimensions, projectionMode, rotation]);

  const geoPath = useMemo(() => d3.geoPath().projection(projection), [projection]);

  // GeoJSON Land features
  const countriesFeatures = useMemo(() => {
    return (topojson.feature(worldAtlas as any, worldAtlas.objects.countries as any) as any).features;
  }, []);

  // Graticule grid
  const graticulePath = useMemo(() => {
    const graticule = d3.geoGraticule().step([15, 15]);
    return geoPath(graticule() as any);
  }, [geoPath]);

  // Calculate incident projected coordinates + detection flare
  const projectedIncidents = useMemo(() => {
    const { width, height } = dimensions;
    const center: [number, number] = [width / 2, height / 2 - 20];

    return filteredIncidents.map(item => {
      const coords = projection([item.longitude, item.latitude]);
      const isVisible = coords !== null && !isNaN(coords[0]) && !isNaN(coords[1]);

      let angleFromCenter = 0;
      if (isVisible && coords) {
        const dx = coords[0] - center[0];
        const dy = coords[1] - center[1];
        let rad = Math.atan2(dy, dx);
        let deg = (rad * 180) / Math.PI + 90;
        if (deg < 0) deg += 360;
        angleFromCenter = deg;
      }

      const diff = Math.abs(sweepAngle - angleFromCenter);
      const isSwept = isVisible && sweepActive && (diff < 8 || diff > 352);

      return {
        ...item,
        x: coords ? coords[0] : -999,
        y: coords ? coords[1] : -999,
        isVisible,
        isSwept,
        angleFromCenter,
      };
    }).filter(i => i.isVisible);
  }, [filteredIncidents, projection, dimensions, sweepAngle, sweepActive]);

  // Sound trigger on swept critical items
  useEffect(() => {
    if (!sweepActive || !soundEnabled) return;
    const sweptCritical = projectedIncidents.find(i => i.isSwept && i.threatLevel === "critical");
    if (sweptCritical) {
      if (!activeFlares.has(sweptCritical.id)) {
        setActiveFlares(prev => new Set(prev).add(sweptCritical.id));
        playSonarPing(920, 0.2);
        setTimeout(() => {
          setActiveFlares(prev => {
            const next = new Set(prev);
            next.delete(sweptCritical.id);
            return next;
          });
        }, 1200);
      }
    }
  }, [projectedIncidents, sweepActive, soundEnabled, playSonarPing, activeFlares]);

  // Incident Density Clusters
  const densityClusters = useMemo(() => {
    const clusters: { x: number; y: number; count: number; radius: number; color: string }[] = [];
    
    projectedIncidents.forEach(item => {
      const existing = clusters.find(c => Math.hypot(c.x - item.x, c.y - item.y) < 45);
      if (existing) {
        existing.count += 1;
        existing.radius = Math.min(65, existing.radius + 8);
      } else {
        clusters.push({
          x: item.x,
          y: item.y,
          count: 1,
          radius: 24,
          color: item.threatLevel === "critical" ? "#ff0055" : item.threatLevel === "high" ? "#ffaa00" : "#00e5ff",
        });
      }
    });

    return clusters;
  }, [projectedIncidents]);

  // Drag controls for Orthographic Sphere
  const handleMouseDown = (e: React.MouseEvent) => {
    if (projectionMode !== "orthographic") return;
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      rot: [...rotation] as [number, number],
    };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || projectionMode !== "orthographic") return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    const sensitivity = 0.35;
    
    setRotation([
      dragStartRef.current.rot[0] + dx * sensitivity,
      Math.max(-85, Math.min(85, dragStartRef.current.rot[1] - dy * sensitivity)),
    ]);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const getSeverityColor = (level: string) => {
    switch (level) {
      case "critical": return "#ff0055";
      case "high":     return "#ffaa00";
      case "medium":   return "#00e5ff";
      case "low":      return "#00ff88";
      default:         return "#00e5ff";
    }
  };

  return (
    <div
      className={`relative w-full h-full bg-[#040810] text-gray-200 font-mono select-none overflow-hidden flex flex-col border border-cyan-950/60 rounded-lg shadow-2xl ${className}`}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* ─── HUD TOP BAR ─────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 flex items-center justify-between px-4 py-2 bg-[#08101e]/90 border-b border-cyan-900/40 backdrop-blur-md z-30">
        <div className="flex items-center gap-3">
          <div className="p-1.5 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-400 animate-pulse">
            <Radio className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-cyan-300 tracking-wider uppercase">
                ГЛОБАЛЬНЫЙ УГРОЗОРАДАР OSINT
              </span>
              <span className="px-1.5 py-0.2 text-[9px] rounded font-bold bg-red-950/80 border border-red-500/40 text-red-400">
                SQLITE HISTORICAL
              </span>
            </div>
            <p className="text-[10px] text-gray-400">
              Мониторинг плотности инцидентов и временной таймлайн
            </p>
          </div>
        </div>

        {/* Quick Stats Ticker */}
        <div className="hidden lg:flex items-center gap-4 text-[10px]">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-900/80 border border-slate-800">
            <span className="text-gray-400">ВЫБРАНО ОБЪЕКТОВ:</span>
            <span className="font-bold text-cyan-400">{filteredIncidents.length}</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-red-950/40 border border-red-900/50">
            <Flame className="w-3 h-3 text-red-500 animate-bounce" />
            <span className="text-red-300 font-bold">КРИТИЧЕСКИЕ:</span>
            <span className="font-bold text-red-400">{criticalCount}</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-950/40 border border-amber-900/50">
            <AlertTriangle className="w-3 h-3 text-amber-500" />
            <span className="text-amber-300 font-bold">ВЫСОКИЕ:</span>
            <span className="font-bold text-amber-400">{highCount}</span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-1.5 rounded border transition-colors ${
              soundEnabled
                ? "bg-cyan-950 border-cyan-500 text-cyan-300"
                : "bg-slate-900 border-slate-800 text-gray-500 hover:text-gray-300"
            }`}
            title={soundEnabled ? "Звук сонара включен" : "Включить звук сонара"}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setSweepActive(!sweepActive)}
            className={`px-2 py-1 rounded border text-[10px] font-bold flex items-center gap-1 transition-colors ${
              sweepActive
                ? "bg-emerald-950/80 border-emerald-500/50 text-emerald-300"
                : "bg-slate-900 border-slate-800 text-gray-400 hover:text-white"
            }`}
          >
            {sweepActive ? <Pause className="w-3 h-3 text-emerald-400" /> : <Play className="w-3 h-3" />}
            <span>{sweepActive ? "СКАНИРОВАНИЕ" : "ПАУЗА"}</span>
          </button>

          <div className="w-[1px] h-4 bg-cyan-900/40 mx-0.5" />

          {/* Export Buttons */}
          <button
            onClick={handleExportCSV}
            className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-400 hover:text-cyan-200 text-[10px] font-bold flex items-center gap-1.5 transition-colors"
            title="Экспорт списка угроз в формат CSV (Excel)"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>CSV</span>
          </button>

          <button
            onClick={handleExportPDF}
            className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-400 hover:text-cyan-200 text-[10px] font-bold flex items-center gap-1.5 transition-colors"
            title="Экспорт аналитического отчета в PDF / Печать"
          >
            <FileText className="w-3.5 h-3.5 text-sky-400" />
            <span>PDF ОТЧЕТ</span>
          </button>

          {isModal && onClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-800 text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* ─── MAIN CONTENT AREA: RADAR DISPLAY & SIDEBAR ────────────────── */}
      <div className="flex-1 relative flex overflow-hidden">
        {/* Left Floating Controls Panel */}
        <div className="absolute top-3 left-3 z-20 flex flex-col gap-2 bg-[#08101ed0] p-3 rounded-lg border border-cyan-900/50 backdrop-blur-md w-60 shadow-xl text-xs">
          <div className="flex items-center justify-between border-b border-cyan-900/40 pb-2">
            <span className="font-bold text-cyan-300 flex items-center gap-1.5 text-[11px]">
              <Sliders className="w-3.5 h-3.5 text-cyan-400" /> РЕЖИМ РАДАРА
            </span>
            <button
              onClick={() => {
                setRotation([-25, -15]);
                setSweepAngle(0);
              }}
              className="text-gray-400 hover:text-cyan-300 p-0.5"
              title="Сбросить проекцию"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>

          {/* Projection Selector */}
          <div className="space-y-1">
            <span className="text-[10px] text-gray-400 uppercase">Проекция карты:</span>
            <div className="grid grid-cols-3 gap-1">
              {[
                { id: "orthographic", label: "СФЕРА 3D" },
                { id: "mercator", label: "МЕРКАТОР" },
                { id: "equirectangular", label: "ПЛОСКАЯ" },
              ].map(p => (
                <button
                  key={p.id}
                  onClick={() => setProjectionMode(p.id as RadarProjectionMode)}
                  className={`px-1.5 py-1 text-[9px] font-bold rounded border transition-colors ${
                    projectionMode === p.id
                      ? "bg-cyan-950 border-cyan-500 text-cyan-300"
                      : "bg-slate-900/80 border-slate-800 text-gray-400 hover:text-white"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Category Filter */}
          <div className="space-y-1 pt-1">
            <span className="text-[10px] text-gray-400 uppercase">Категория угроз:</span>
            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[10px] text-cyan-300 focus:outline-none focus:border-cyan-500"
            >
              <option value="All">Все категории</option>
              <option value="Conflict">Конфликты & Бои</option>
              <option value="Security">Безопасность</option>
              <option value="Energy">Энергетика</option>
              <option value="Cyber">Киберугрозы</option>
              <option value="Facilities">Инфраструктура</option>
              <option value="Diplomacy">Дипломатия</option>
            </select>
          </div>

          {/* Minimum Threat Threshold Slider */}
          <div className="space-y-1 pt-1">
            <div className="flex justify-between items-center text-[10px]">
              <span className="text-gray-400 uppercase">Порог угрозы:</span>
              <span className="text-cyan-400 font-bold">{minScore}+</span>
            </div>
            <input
              type="range"
              min="0"
              max="90"
              step="10"
              value={minScore}
              onChange={e => setMinScore(Number(e.target.value))}
              className="w-full accent-cyan-500 cursor-pointer h-1.5 bg-slate-800 rounded"
            />
          </div>

          {/* Toggle Heat Clusters */}
          <div className="pt-1 flex items-center justify-between text-[10px]">
            <span className="text-gray-400">Плотность зон (Heat):</span>
            <button
              onClick={() => setShowDensityGrid(!showDensityGrid)}
              className={`px-2 py-0.5 text-[9px] rounded border font-bold ${
                showDensityGrid
                  ? "bg-cyan-950 border-cyan-500 text-cyan-300"
                  : "bg-slate-900 border-slate-800 text-gray-500"
              }`}
            >
              {showDensityGrid ? "ВКЛ" : "ВЫКЛ"}
            </button>
          </div>
        </div>

        {/* ─── RADAR CANVAS / SVG VIEWPORT ──────────────────────────────── */}
        <div
          ref={containerRef}
          className="flex-1 relative cursor-grab active:cursor-grabbing overflow-hidden flex flex-col justify-between"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
        >
          <svg
            ref={svgRef}
            width={dimensions.width}
            height={dimensions.height}
            className="w-full h-full pointer-events-auto absolute inset-0"
          >
            <defs>
              {/* Radar Sweeper Sector Gradient */}
              <radialGradient id="radarSweepGradient" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#00e5ff" stopOpacity="0.4" />
                <stop offset="60%" stopColor="#00e5ff" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#00e5ff" stopOpacity="0" />
              </radialGradient>

              {/* Pulsing Critical Glow */}
              <filter id="criticalGlow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              {/* High Glow */}
              <filter id="highGlow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Background Grid Pattern */}
            <g opacity="0.15">
              <line x1="0" y1={dimensions.height / 2 - 20} x2={dimensions.width} y2={dimensions.height / 2 - 20} stroke="#00e5ff" strokeWidth="1" strokeDasharray="4 4" />
              <line x1={dimensions.width / 2} y1="0" x2={dimensions.width / 2} y2={dimensions.height} stroke="#00e5ff" strokeWidth="1" strokeDasharray="4 4" />
            </g>

            {/* Globe Background Sphere (for Orthographic) */}
            {projectionMode === "orthographic" && (
              <circle
                cx={dimensions.width / 2}
                cy={dimensions.height / 2 - 20}
                r={Math.min(dimensions.width, dimensions.height) * 0.40}
                fill="#060e1c"
                stroke="#00e5ff"
                strokeWidth="1.5"
                strokeOpacity="0.4"
              />
            )}

            {/* Landmass Outlines (Countries) */}
            <g className="countries-layer">
              {countriesFeatures.map((feat: any, idx: number) => {
                const pathStr = geoPath(feat);
                if (!pathStr) return null;
                return (
                  <path
                    key={idx}
                    d={pathStr}
                    fill="#0d1b2a"
                    stroke="#00e5ff"
                    strokeWidth="0.5"
                    strokeOpacity="0.3"
                    className="hover:fill-cyan-900/40 hover:stroke-cyan-400 transition-colors cursor-pointer"
                  />
                );
              })}
            </g>

            {/* Graticule Grid */}
            {graticulePath && (
              <path
                d={graticulePath}
                fill="none"
                stroke="#00e5ff"
                strokeWidth="0.4"
                strokeOpacity="0.15"
                strokeDasharray="2 3"
              />
            )}

            {/* Density Clusters / Hotspot Contours */}
            {showDensityGrid && densityClusters.map((cluster, i) => (
              <g key={`density-${i}`} transform={`translate(${cluster.x}, ${cluster.y})`}>
                <circle
                  r={cluster.radius * 1.4}
                  fill={cluster.color}
                  fillOpacity="0.06"
                  stroke={cluster.color}
                  strokeWidth="0.5"
                  strokeDasharray="3 3"
                />
                <circle
                  r={cluster.radius * 0.8}
                  fill={cluster.color}
                  fillOpacity="0.12"
                />
              </g>
            ))}

            {/* Tactical Radar Concentric Circles & Crosshairs */}
            <g transform={`translate(${dimensions.width / 2}, ${dimensions.height / 2 - 20})`} opacity="0.4">
              {[0.15, 0.28, 0.40].map((factor, idx) => {
                const r = Math.min(dimensions.width, dimensions.height) * factor;
                return (
                  <g key={`ring-${idx}`}>
                    <circle
                      r={r}
                      fill="none"
                      stroke="#00e5ff"
                      strokeWidth="0.75"
                      strokeDasharray="4 6"
                    />
                    <text
                      x={r + 4}
                      y="-4"
                      fill="#00e5ff"
                      fontSize="8"
                      opacity="0.6"
                      fontFamily="monospace"
                    >
                      {idx === 0 ? "1500KM" : idx === 1 ? "3000KM" : "5000KM"}
                    </text>
                  </g>
                );
              })}

              {/* Cardinal Bearings */}
              <text x="0" y={-Math.min(dimensions.width, dimensions.height) * 0.40 - 8} fill="#00e5ff" fontSize="10" fontWeight="bold" textAnchor="middle">000° N</text>
              <text x={Math.min(dimensions.width, dimensions.height) * 0.40 + 12} y="3" fill="#00e5ff" fontSize="10" fontWeight="bold" textAnchor="start">090° E</text>
              <text x="0" y={Math.min(dimensions.width, dimensions.height) * 0.40 + 16} fill="#00e5ff" fontSize="10" fontWeight="bold" textAnchor="middle">180° S</text>
              <text x={-Math.min(dimensions.width, dimensions.height) * 0.40 - 12} y="3" fill="#00e5ff" fontSize="10" fontWeight="bold" textAnchor="end">270° W</text>
            </g>

            {/* Rotating Radar Sweep Beam Line & Sector Arc */}
            {sweepActive && (
              <g transform={`translate(${dimensions.width / 2}, ${dimensions.height / 2 - 20})`}>
                {/* Rotating Beam Line */}
                <line
                  x1="0"
                  y1="0"
                  x2={Math.sin((sweepAngle * Math.PI) / 180) * Math.min(dimensions.width, dimensions.height) * 0.42}
                  y2={-Math.cos((sweepAngle * Math.PI) / 180) * Math.min(dimensions.width, dimensions.height) * 0.42}
                  stroke="#00e5ff"
                  strokeWidth="2"
                  strokeOpacity="0.85"
                />

                {/* Sweep Sector Arc Shader */}
                <path
                  d={(() => {
                    const r = Math.min(dimensions.width, dimensions.height) * 0.40;
                    const startAngle = ((sweepAngle - 40) * Math.PI) / 180;
                    const endAngle = (sweepAngle * Math.PI) / 180;

                    const x1 = Math.sin(startAngle) * r;
                    const y1 = -Math.cos(startAngle) * r;
                    const x2 = Math.sin(endAngle) * r;
                    const y2 = -Math.cos(endAngle) * r;

                    return `M 0 0 L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`;
                  })()}
                  fill="#00e5ff"
                  fillOpacity="0.08"
                />
              </g>
            )}

            {/* OSINT Incident Markers & Pulsing Wave Rings */}
            <g className="incidents-layer">
              {projectedIncidents.map(inc => {
                const color = getSeverityColor(inc.threatLevel);
                const isSelected = selectedIncident?.id === inc.id;

                return (
                  <g
                    key={inc.id}
                    transform={`translate(${inc.x}, ${inc.y})`}
                    className="cursor-pointer group"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedIncident(inc);
                      if (onSelectIncident) onSelectIncident(inc);
                      playSonarPing(1200, 0.1);
                    }}
                    onMouseEnter={() => {
                      setHoveredIncident(inc);
                      setHoveredCoords({ x: inc.x, y: inc.y });
                    }}
                    onMouseLeave={() => {
                      setHoveredIncident(null);
                      setHoveredCoords(null);
                    }}
                  >
                    {/* Pulsing SMIL Animated Ping Rings for High/Critical Severity */}
                    {inc.threatLevel === "critical" && (
                      <>
                        <circle r="18" fill="none" stroke={color} strokeWidth="1.5" opacity="0.6">
                          <animate attributeName="r" values="6;22" dur="1.8s" repeatCount="indefinite" />
                          <animate attributeName="opacity" values="0.8;0" dur="1.8s" repeatCount="indefinite" />
                        </circle>
                        <circle r="28" fill="none" stroke={color} strokeWidth="1" opacity="0.4">
                          <animate attributeName="r" values="6;32" dur="2.4s" repeatCount="indefinite" />
                          <animate attributeName="opacity" values="0.6;0" dur="2.4s" repeatCount="indefinite" />
                        </circle>
                      </>
                    )}

                    {inc.threatLevel === "high" && (
                      <circle r="14" fill="none" stroke={color} strokeWidth="1.2" opacity="0.5">
                        <animate attributeName="r" values="4;18" dur="2s" repeatCount="indefinite" />
                        <animate attributeName="opacity" values="0.7;0" dur="2s" repeatCount="indefinite" />
                      </circle>
                    )}

                    {/* Swept Detection Highlight Flare */}
                    {inc.isSwept && (
                      <circle r="20" fill={color} fillOpacity="0.3" stroke={color} strokeWidth="2" />
                    )}

                    {/* Main Core Dot */}
                    <circle
                      r={isSelected ? 8 : inc.threatLevel === "critical" ? 6 : 4.5}
                      fill={color}
                      stroke="#040810"
                      strokeWidth="1.5"
                      filter={inc.threatLevel === "critical" ? "url(#criticalGlow)" : "url(#highGlow)"}
                    />

                    {/* Selection Reticle */}
                    {isSelected && (
                      <g opacity="0.9">
                        <circle r="12" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="2 2" />
                        <line x1="-16" y1="0" x2="-8" y2="0" stroke="#ffffff" strokeWidth="1" />
                        <line x1="8" y1="0" x2="16" y2="0" stroke="#ffffff" strokeWidth="1" />
                        <line x1="0" y1="-16" x2="0" y2="-8" stroke="#ffffff" strokeWidth="1" />
                        <line x1="0" y1="8" x2="0" y2="16" stroke="#ffffff" strokeWidth="1" />
                      </g>
                    )}

                    {/* Label Tag */}
                    {(inc.threatLevel === "critical" || isSelected || inc.isSwept) && (
                      <text
                        x="10"
                        y="3"
                        fill={color}
                        fontSize="9"
                        fontWeight="bold"
                        fontFamily="monospace"
                        className="pointer-events-none drop-shadow-md"
                      >
                        {inc.country} ({inc.threatScore})
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>

          {/* Hover Tooltip Overlay */}
          {hoveredIncident && hoveredCoords && (
            <div
              className="absolute z-50 bg-[#08101e]/95 border border-cyan-500/60 rounded-lg p-2.5 shadow-2xl pointer-events-none backdrop-blur-md max-w-sm"
              style={{
                left: Math.min(dimensions.width - 310, Math.max(10, hoveredCoords.x + 15)),
                top: Math.max(10, Math.min(dimensions.height - 300, hoveredCoords.y - 60)),
              }}
            >
              <MapTooltipContent item={hoveredIncident} />
            </div>
          )}

          {/* ─── BOTTOM OVERLAY: INTERACTIVE TIMELINE SCRUBBER ──────────── */}
          <div className="z-30 m-3 p-3 bg-[#08101ee0] border border-cyan-900/60 rounded-lg backdrop-blur-md flex flex-col gap-2 text-xs shadow-2xl">
            <div className="flex items-center justify-between border-b border-cyan-900/40 pb-2">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-cyan-400 animate-pulse" />
                <span className="font-bold text-cyan-300 text-[11px] uppercase tracking-wider">
                  ИСТОРИЧЕСКИЙ ТАЙМЛАЙН УГРОЗ (SQLITE DB)
                </span>
                <span className="text-[10px] text-gray-400 font-mono">
                  За период: <strong className="text-cyan-400">{maxAgeDays === 365 ? "Все время" : `${maxAgeDays} дн.`}</strong> ({filteredIncidents.length} событий)
                </span>
              </div>

              {/* Timeline Preset Buttons */}
              <div className="flex items-center gap-1">
                {[
                  { id: "24h", label: "24 ЧАСА" },
                  { id: "7d", label: "7 ДНЕЙ" },
                  { id: "30d", label: "30 ДНЕЙ" },
                  { id: "all", label: "ВСЕ ВРЕМЯ" },
                ].map(p => (
                  <button
                    key={p.id}
                    onClick={() => handlePresetChange(p.id as TimePreset)}
                    className={`px-2 py-0.5 text-[9.5px] font-bold rounded border transition-colors ${
                      timePreset === p.id
                        ? "bg-cyan-950 border-cyan-500 text-cyan-300 shadow"
                        : "bg-slate-900 border-slate-800 text-gray-400 hover:text-white"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}

                <button
                  onClick={() => {
                    setTimelinePlaying(!timelinePlaying);
                    if (!timelinePlaying && maxAgeDays === 30) {
                      setMaxAgeDays(1);
                    }
                  }}
                  className={`ml-2 px-2.5 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 border transition-all ${
                    timelinePlaying
                      ? "bg-amber-950/80 border-amber-500 text-amber-300 animate-pulse"
                      : "bg-cyan-950/80 border-cyan-500/60 text-cyan-300 hover:bg-cyan-900"
                  }`}
                >
                  {timelinePlaying ? <Pause className="w-3 h-3 text-amber-400" /> : <PlayCircle className="w-3 h-3" />}
                  <span>{timelinePlaying ? "ПАУЗА ХРОНОЛОГИИ" : "ВОСПРОИЗВЕДЕНИЕ ХРОНОЛОГИИ"}</span>
                </button>
              </div>
            </div>

            {/* Timeline Histogram & Slider Bar */}
            <div className="space-y-1">
              <div className="h-9 w-full flex items-end gap-1 px-1 bg-slate-950/60 rounded border border-slate-900/80 pt-1">
                {histogramBuckets.map((bucket, idx) => {
                  const heightPct = Math.max(10, (bucket.count / maxBucketCount) * 100);
                  return (
                    <div
                      key={idx}
                      className="flex-1 h-full flex flex-col justify-end group relative cursor-pointer"
                      onClick={() => {
                        setMaxAgeDays(bucket.dayAge);
                        setTimePreset("custom");
                      }}
                    >
                      <div
                        className={`w-full rounded-t transition-all duration-300 ${
                          bucket.active
                            ? "bg-gradient-to-t from-cyan-600 to-cyan-400 opacity-90 group-hover:bg-cyan-300"
                            : "bg-slate-800 opacity-40 hover:bg-slate-700"
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                      {/* Tooltip on bucket hover */}
                      <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 hidden group-hover:flex flex-col items-center z-50 pointer-events-none">
                        <div className="bg-slate-900 border border-cyan-500/60 text-cyan-300 text-[9px] px-2 py-0.5 rounded whitespace-nowrap shadow-lg font-mono">
                          {bucket.dayLabel}: {bucket.count} инцидентов
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Slider Controller */}
              <div className="flex items-center gap-3 pt-1">
                <span className="text-[9.5px] text-gray-400 font-mono whitespace-nowrap">
                  Глубина истории:
                </span>
                <input
                  type="range"
                  min="1"
                  max="30"
                  value={maxAgeDays > 30 ? 30 : maxAgeDays}
                  onChange={e => {
                    setMaxAgeDays(Number(e.target.value));
                    setTimePreset("custom");
                  }}
                  className="w-full accent-cyan-500 cursor-pointer h-1.5 bg-slate-800 rounded"
                />
                <span className="text-[10px] font-bold text-cyan-400 font-mono w-16 text-right">
                  {maxAgeDays === 1 ? "24 часа" : `${maxAgeDays} дней`}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ─── RIGHT SIDEBAR: LIVE OSINT INCIDENTS LIST ─────────────────── */}
        <div className="w-80 flex-shrink-0 bg-[#060c17]/95 border-l border-cyan-900/40 flex flex-col z-20 overflow-hidden">
          {/* Search Header */}
          <div className="p-3 border-b border-cyan-900/40 space-y-2 bg-[#08101e]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                <Crosshair className="w-3.5 h-3.5 text-cyan-400" /> РЕЕСТР ИНЦИДЕНТОВ
              </span>
              <span className="text-[10px] text-gray-400 font-mono">
                {filteredIncidents.length} объектов
              </span>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2" />
              <input
                type="text"
                placeholder="Поиск по стране или заголовку..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full bg-slate-900/90 border border-slate-800 rounded pl-8 pr-3 py-1 text-xs text-gray-200 focus:outline-none focus:border-cyan-500 placeholder-gray-500"
              />
            </div>
          </div>

          {/* Incident List */}
          <div className="flex-1 overflow-y-auto p-2 space-y-2 scrollbar-thin scrollbar-thumb-cyan-900">
            {filteredIncidents.length === 0 ? (
              <div className="p-6 text-center text-gray-500 text-xs">
                Инциденты за выбранный период не найдены
              </div>
            ) : (
              filteredIncidents.map(inc => {
                const color = getSeverityColor(inc.threatLevel);
                const isSelected = selectedIncident?.id === inc.id;

                return (
                  <div
                    key={inc.id}
                    onClick={() => {
                      setSelectedIncident(inc);
                      if (projectionMode === "orthographic") {
                        setRotation([-inc.longitude, -inc.latitude]);
                      }
                      if (onSelectIncident) onSelectIncident(inc);
                      playSonarPing(1100, 0.1);
                    }}
                    className={`p-2.5 rounded border transition-all cursor-pointer ${
                      isSelected
                        ? "bg-cyan-950/60 border-cyan-500 shadow-lg"
                        : "bg-slate-900/50 border-slate-800/80 hover:border-cyan-700/60 hover:bg-slate-900/90"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="flex items-center gap-1.5 font-bold text-xs text-gray-200 leading-snug line-clamp-1">
                        <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
                        <span className="hover:text-cyan-300 transition-colors">{inc.title}</span>
                      </div>
                      <span
                        className="px-1.5 py-0.2 text-[9px] font-bold rounded flex-shrink-0"
                        style={{
                          backgroundColor: `${color}15`,
                          color,
                          border: `1px solid ${color}40`,
                        }}
                      >
                        {inc.threatScore}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-gray-400 font-mono mt-1">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-cyan-400" /> {inc.country}
                      </span>
                      <span className="text-gray-500">{inc.publishedAt || "Недавно"}</span>
                    </div>

                    {isSelected && inc.summary && (
                      <div className="mt-2 pt-2 border-t border-cyan-900/40 text-[10.5px] text-gray-300 leading-relaxed">
                        <p>{inc.summary}</p>
                        <div className="mt-2 flex items-center justify-between text-[9.5px] text-cyan-400">
                          <span>
                            {inc.latitude.toFixed(2)}°, {inc.longitude.toFixed(2)}°
                          </span>
                          {inc.isBreaking && (
                            <span className="text-red-400 font-bold flex items-center gap-1">
                              <Zap className="w-3 h-3 animate-pulse" /> СРОЧНО
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Sidebar Footer */}
          <div className="p-2.5 bg-[#08101e] border-t border-cyan-900/40 flex items-center justify-between text-[10px] text-gray-400">
            <span className="flex items-center gap-1 text-cyan-400 font-bold">
              <Calendar className="w-3 h-3" /> HISTORICAL FILTER ACTIVE
            </span>
            <span className="font-bold text-gray-300">D3-GEO ENGINE</span>
          </div>
        </div>
      </div>
    </div>
  );
}
