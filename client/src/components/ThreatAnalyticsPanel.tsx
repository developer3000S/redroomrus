import React, { useState, useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  AreaChart, Area, PieChart, Pie, Cell, LineChart, Line, ComposedChart
} from "recharts";
import {
  Clock, ShieldAlert, BarChart2, Filter, RefreshCw, Calendar, Sparkles,
  Database, AlertTriangle, Layers, Download, Check, Globe, Activity, TrendingUp, ChevronRight,
  TrendingDown, Minus, Target, Cpu, LineChart as LineChartIcon, ShieldCheck
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface ThreatAnalyticsPanelProps {
  initialRegion?: string;
  className?: string;
  onClose?: () => void;
}

const TIMEFRAME_PRESETS = [
  { label: "24 ЧАСА", hours: 24 },
  { label: "3 ДНЯ", hours: 72 },
  { label: "7 ДНЕЙ", hours: 168 },
  { label: "15 ДНЕЙ", hours: 360 },
  { label: "30 ДНЕЙ", hours: 720 },
];

const REGIONS_LIST = [
  { value: "Global", label: "Глобальный регион (Весь мир)" },
  { value: "MENA", label: "Ближний Восток и Сев. Африка (MENA)" },
  { value: "Europe", label: "Европа" },
  { value: "East Asia", label: "Восточная Азия" },
  { value: "Asia-Pacific", label: "Азиатско-Тихоокеанский регион" },
  { value: "North America", label: "Северная Америка" },
  { value: "Sub-Saharan Africa", label: "Африка к югу от Сахары" },
  { value: "Latin America", label: "Латинская Америка" },
];

const MONO_FONT = "'Share Tech Mono', monospace";
const MONO = MONO_FONT;

interface RegressionPoint {
  dateLabel: string;
  actual: number | null;
  fitted: number | null;
  forecast: number | null;
  upper95: number | null;
  lower95: number | null;
  isForecast: boolean;
}

function computeLinearRegressionForecast(
  timelineSeries: any[],
  metricKey: "weighted" | "critical" | "total",
  forecastSteps: number = 6
) {
  if (!timelineSeries || timelineSeries.length < 2) {
    return {
      chartData: [],
      m: 0,
      b: 0,
      r2: 0,
      se: 0,
      lastActual: 0,
      projectedValue: 0,
      trendType: "NEUTRAL" as const,
    };
  }

  const n = timelineSeries.length;
  const points = timelineSeries.map((item, i) => {
    let y = 0;
    if (metricKey === "weighted") {
      y = Math.min(100, Math.round(item.critical * 25 + item.high * 15 + item.medium * 8 + item.low * 2));
    } else if (metricKey === "critical") {
      y = item.critical || 0;
    } else {
      y = item.total || 0;
    }
    return { x: i, y, label: item.dateLabel };
  });

  const sumX = points.reduce((acc, p) => acc + p.x, 0);
  const sumY = points.reduce((acc, p) => acc + p.y, 0);
  const meanX = sumX / n;
  const meanY = sumY / n;

  let num = 0;
  let den = 0;
  let ssTot = 0;

  for (const p of points) {
    num += (p.x - meanX) * (p.y - meanY);
    den += Math.pow(p.x - meanX, 2);
    ssTot += Math.pow(p.y - meanY, 2);
  }

  const m = den !== 0 ? num / den : 0;
  const b = meanY - m * meanX;

  let ssRes = 0;
  for (const p of points) {
    const yHat = m * p.x + b;
    ssRes += Math.pow(p.y - yHat, 2);
  }

  const se = n > 2 ? Math.sqrt(ssRes / (n - 2)) : 0;
  const r2 = ssTot !== 0 ? Math.max(0, Math.min(1, 1 - ssRes / ssTot)) : 1;

  const chartData: RegressionPoint[] = [];

  for (let i = 0; i < n; i++) {
    const p = points[i];
    const fittedVal = Math.max(0, Math.round((m * i + b) * 10) / 10);
    const isBoundary = i === n - 1;

    chartData.push({
      dateLabel: p.label,
      actual: p.y,
      fitted: fittedVal,
      forecast: isBoundary ? fittedVal : null,
      upper95: null,
      lower95: null,
      isForecast: false,
    });
  }

  for (let step = 1; step <= forecastSteps; step++) {
    const x = n - 1 + step;
    const rawVal = m * x + b;
    const forecastVal = Math.max(0, Math.round(rawVal * 10) / 10);

    const distanceTerm = den !== 0 ? Math.pow(x - meanX, 2) / den : 0;
    const intervalMargin = 1.96 * se * Math.sqrt(1 + 1 / n + distanceTerm);

    const upper = Math.max(0, Math.round((rawVal + intervalMargin) * 10) / 10);
    const lower = Math.max(0, Math.round(Math.max(0, rawVal - intervalMargin) * 10) / 10);

    chartData.push({
      dateLabel: `Т+${step}`,
      actual: null,
      fitted: null,
      forecast: forecastVal,
      upper95: metricKey === "weighted" ? Math.min(100, upper) : upper,
      lower95: lower,
      isForecast: true,
    });
  }

  const projectedValue = chartData[chartData.length - 1]?.forecast ?? 0;
  let trendType: "UP" | "DOWN" | "NEUTRAL" = "NEUTRAL";
  if (m > 0.3) trendType = "UP";
  else if (m < -0.3) trendType = "DOWN";

  return {
    chartData,
    m: Math.round(m * 100) / 100,
    b: Math.round(b * 10) / 10,
    r2: Math.round(r2 * 1000) / 10,
    se: Math.round(se * 10) / 10,
    lastActual: points[n - 1]?.y ?? 0,
    projectedValue,
    trendType,
  };
}

// Custom Tooltip component for Recharts
const CustomChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-950/95 border border-cyan-500/50 p-2.5 rounded shadow-xl backdrop-blur-md text-[11px] font-mono z-50">
      <div className="text-cyan-400 font-bold mb-1.5 pb-1 border-b border-slate-800 flex items-center justify-between gap-4">
        <span>{label}</span>
      </div>
      <div className="space-y-1">
        {payload.map((item: any, idx: number) => (
          <div key={idx} className="flex items-center justify-between gap-3 text-slate-300">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
              <span className="text-slate-400">{item.name}:</span>
            </span>
            <span className="font-bold text-slate-100">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// Custom Tooltip component for Forecast Chart
const CustomForecastTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  const isForecastPoint = payload[0]?.payload?.isForecast;
  return (
    <div className="bg-slate-950/95 border border-cyan-500/60 p-3 rounded-lg shadow-2xl backdrop-blur-md text-[11px] font-mono z-50 max-w-xs">
      <div className="text-cyan-400 font-bold mb-1.5 pb-1 border-b border-slate-800 flex items-center justify-between gap-4">
        <span>{label}</span>
        {isForecastPoint ? (
          <span className="px-1.5 py-0.5 rounded text-[9px] bg-cyan-950 text-cyan-300 border border-cyan-700">
            ПРОГНОЗ МНК
          </span>
        ) : (
          <span className="px-1.5 py-0.5 rounded text-[9px] bg-slate-900 text-slate-400 border border-slate-800">
            ФАКТ SQLITE
          </span>
        )}
      </div>
      <div className="space-y-1">
        {payload.map((item: any, idx: number) => {
          if (item.value === null || item.value === undefined) return null;
          return (
            <div key={idx} className="flex items-center justify-between gap-3 text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-slate-400">{item.name}:</span>
              </span>
              <span className="font-bold text-slate-100">{item.value}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default function ThreatAnalyticsPanel({
  initialRegion = "Global",
  className = "",
  onClose
}: ThreatAnalyticsPanelProps) {
  const [selectedRegion, setSelectedRegion] = useState<string>(initialRegion);
  const [timeframeHours, setTimeframeHours] = useState<number>(168); // default 7 days
  const [chartMode, setChartMode] = useState<"stacked" | "trend" | "category">("stacked");

  // State for Linear Regression Forecasting Module
  const [forecastMetric, setForecastMetric] = useState<"weighted" | "critical" | "total">("weighted");
  const [forecastSteps, setForecastSteps] = useState<number>(6);
  const [showConfidenceInterval, setShowConfidenceInterval] = useState<boolean>(true);

  // Fetch threat statistics from SQLite via tRPC
  const { data, isLoading, refetch, isRefetching } = trpc.intel.threatSummaryStats.useQuery(
    {
      region: selectedRegion !== "Global" ? selectedRegion : undefined,
      hours: timeframeHours,
    },
    {
      refetchInterval: 60000, // refresh every minute
    }
  );

  // Linear Regression Calculation from SQLite timeline data
  const forecastResult = useMemo(() => {
    if (!data?.timelineSeries) return null;
    return computeLinearRegressionForecast(data.timelineSeries, forecastMetric, forecastSteps);
  }, [data?.timelineSeries, forecastMetric, forecastSteps]);

  const handleExportCSV = () => {
    if (!data) return;
    const rows = [
      ["Категория", "Количество событий", "Срочные (Breaking)", "Критический приоритет", "Средняя важность (0-10)", "Индекс риска (0-100)"],
      ...data.byType.map((t) => [
        `"${t.category}"`,
        t.count,
        t.breakingCount,
        t.criticalCount,
        t.avgImportance,
        t.riskIndex
      ])
    ];

    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + rows.map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `sqlite_threat_stats_${selectedRegion}_${timeframeHours}h.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Данные статистики экспортированы в CSV");
  };

  return (
    <div className={`bg-slate-950/95 border border-cyan-500/30 rounded-xl overflow-hidden shadow-2xl flex flex-col text-slate-100 ${className}`}>
      
      {/* ─── Top Control Header ────────────────────────────────────────── */}
      <div className="p-4 bg-slate-900/90 border-b border-cyan-900/50 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-400">
            <BarChart2 size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold font-orbitron text-cyan-300 uppercase tracking-wider">
                Аналитика угроз SQLite (C4ISR / OSINT)
              </h3>
              <span className="px-2 py-0.5 text-[9px] font-mono font-bold rounded bg-cyan-900/60 text-cyan-300 border border-cyan-700/50">
                SQLite Live Stats
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Сводная статистика угроз по типам и регионам за выбранный таймлайн
            </p>
          </div>
        </div>

        {/* Filters & Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Region Selector */}
          <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs">
            <Globe size={13} className="text-cyan-400" />
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="bg-transparent text-slate-200 text-xs font-mono focus:outline-none cursor-pointer pr-1"
            >
              {REGIONS_LIST.map((r) => (
                <option key={r.value} value={r.value} className="bg-slate-900 text-slate-200">
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          {/* Timeframe Presets */}
          <div className="flex items-center bg-slate-950 border border-slate-800 rounded p-0.5 text-[10px] font-mono">
            {TIMEFRAME_PRESETS.map((p) => (
              <button
                key={p.hours}
                onClick={() => setTimeframeHours(p.hours)}
                className={`px-2 py-1 rounded transition-all font-bold ${
                  timeframeHours === p.hours
                    ? "bg-cyan-900/80 text-cyan-200 border border-cyan-500/50 shadow-sm"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-900"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => refetch()}
            disabled={isRefetching}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
            title="Обновить статистику"
          >
            <RefreshCw size={14} className={isRefetching ? "animate-spin text-cyan-400" : ""} />
          </button>

          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded bg-slate-800 hover:bg-red-900/60 text-slate-400 hover:text-white transition-colors"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* ─── Timeline Range Slider Bar ──────────────────────────────────── */}
      <div className="px-4 py-2.5 bg-slate-900/50 border-b border-cyan-900/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono text-slate-300">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Clock size={14} className="text-cyan-400 shrink-0" />
          <span className="text-slate-400 font-semibold uppercase text-[10px]">
            Период Таймлайна:
          </span>
          <span className="text-cyan-300 font-bold">
            {timeframeHours < 24
              ? `${timeframeHours} ч.`
              : `${Math.round(timeframeHours / 24)} дн. (${timeframeHours} ч.)`}
          </span>
        </div>

        {/* Interactive Slider */}
        <div className="flex items-center gap-3 w-full sm:max-w-xs shrink-0">
          <span className="text-[10px] text-slate-500">24ч</span>
          <input
            type="range"
            min={12}
            max={720}
            step={12}
            value={timeframeHours}
            onChange={(e) => setTimeframeHours(Number(e.target.value))}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
          <span className="text-[10px] text-slate-500">30дн</span>
        </div>
      </div>

      {/* ─── Main Content Area ──────────────────────────────────────────── */}
      <div className="p-4 space-y-5 overflow-y-auto max-h-[calc(85vh-120px)] scrollbar-thin scrollbar-thumb-cyan-900">
        
        {/* KPI Cards Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
          {/* Total Articles/Events */}
          <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 flex flex-col justify-between">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
              Сводки в SQLite
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black font-orbitron text-cyan-400">
                {isLoading ? "..." : data?.totalArticles ?? 0}
              </span>
              <span className="text-[10px] text-slate-500">зап.</span>
            </div>
          </div>

          {/* Critical Threats */}
          <div className="p-3 rounded-lg bg-slate-900/80 border border-red-900/40 flex flex-col justify-between">
            <span className="text-[10px] font-mono text-red-400 uppercase tracking-wider block flex items-center gap-1">
              <AlertTriangle size={11} /> Критические угрозы
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black font-orbitron text-red-400">
                {isLoading ? "..." : data?.totalCritical ?? 0}
              </span>
              <span className="text-[10px] text-slate-500">
                {data?.totalArticles ? `${Math.round(((data.totalCritical) / Math.max(1, data.totalArticles)) * 100)}%` : "0%"}
              </span>
            </div>
          </div>

          {/* Tracked Facilities */}
          <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 flex flex-col justify-between">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
              Объекты под защитой
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black font-orbitron text-emerald-400">
                {isLoading ? "..." : data?.totalFacilities ?? 0}
              </span>
              <span className="text-[10px] text-slate-500">инфраструктура</span>
            </div>
          </div>

          {/* Active Alerts */}
          <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 flex flex-col justify-between">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
              Алерты C4ISR
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black font-orbitron text-amber-400">
                {isLoading ? "..." : data?.totalAlerts ?? 0}
              </span>
              <span className="text-[10px] text-slate-500">уведомлений</span>
            </div>
          </div>

          {/* Average Threat Index */}
          <div className="col-span-2 sm:col-span-4 lg:col-span-1 p-3 rounded-lg bg-slate-900/80 border border-cyan-900/50 flex flex-col justify-between">
            <span className="text-[10px] font-mono text-cyan-300 uppercase tracking-wider block">
              Средний Индекс Риска
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-black font-orbitron text-cyan-300">
                {isLoading ? "..." : `${data?.avgThreatIndex ?? 0}`}
              </span>
              <span className="text-[10px] font-bold text-cyan-400">/ 100</span>
            </div>
          </div>
        </div>

        {/* ─── Recharts Section 1: Timeline Trend & Distribution ────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          
          {/* Main Chart: Timeline Trend Chart */}
          <div className="lg:col-span-2 p-4 rounded-lg bg-slate-900/80 border border-slate-800 flex flex-col space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold font-orbitron text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Activity size={14} /> Динамика угроз по интервалам таймлайна
                </h4>
                <p className="text-[10px] text-slate-400">
                  Распределение приоритетов во времени за {timeframeHours} часов
                </p>
              </div>

              {/* Chart Mode Toggle */}
              <div className="flex items-center bg-slate-950 border border-slate-800 rounded p-0.5 text-[9px] font-mono">
                <button
                  onClick={() => setChartMode("stacked")}
                  className={`px-2 py-0.5 rounded transition-all ${
                    chartMode === "stacked" ? "bg-cyan-900/70 text-cyan-200 font-bold" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  ОБЛАСТЬ
                </button>
                <button
                  onClick={() => setChartMode("trend")}
                  className={`px-2 py-0.5 rounded transition-all ${
                    chartMode === "trend" ? "bg-cyan-900/70 text-cyan-200 font-bold" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  СТОЛБЦЫ
                </button>
              </div>
            </div>

            {/* Recharts Area/Bar Chart */}
            <div className="w-full h-60">
              {isLoading ? (
                <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs">
                  Загрузка диаграммы SQLite...
                </div>
              ) : data?.timelineSeries && data.timelineSeries.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  {chartMode === "stacked" ? (
                    <AreaChart data={data.timelineSeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="gradCrit" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8}/>
                          <stop offset="95%" stopColor="#ef4444" stopOpacity={0.1}/>
                        </linearGradient>
                        <linearGradient id="gradHigh" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.8}/>
                          <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.1}/>
                        </linearGradient>
                        <linearGradient id="gradMed" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.8}/>
                          <stop offset="95%" stopColor="#22d3ee" stopOpacity={0.1}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="dateLabel" stroke="#64748b" tick={{ fontSize: 9, fontFamily: MONO }} />
                      <YAxis stroke="#64748b" tick={{ fontSize: 9, fontFamily: MONO }} />
                      <Tooltip content={<CustomChartTooltip />} />
                      <Legend wrapperStyle={{ fontSize: "10px", fontFamily: MONO, paddingTop: "8px" }} />
                      <Area type="monotone" dataKey="critical" name="Критический" stackId="1" stroke="#ef4444" fill="url(#gradCrit)" />
                      <Area type="monotone" dataKey="high" name="Высокий" stackId="1" stroke="#f59e0b" fill="url(#gradHigh)" />
                      <Area type="monotone" dataKey="medium" name="Умеренный" stackId="1" stroke="#22d3ee" fill="url(#gradMed)" />
                    </AreaChart>
                  ) : (
                    <BarChart data={data.timelineSeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="dateLabel" stroke="#64748b" tick={{ fontSize: 9, fontFamily: MONO }} />
                      <YAxis stroke="#64748b" tick={{ fontSize: 9, fontFamily: MONO }} />
                      <Tooltip content={<CustomChartTooltip />} />
                      <Legend wrapperStyle={{ fontSize: "10px", fontFamily: MONO, paddingTop: "8px" }} />
                      <Bar dataKey="critical" name="Критический" fill="#ef4444" radius={[2, 2, 0, 0]} />
                      <Bar dataKey="high" name="Высокий" fill="#f59e0b" radius={[2, 2, 0, 0]} />
                      <Bar dataKey="medium" name="Умеренный" fill="#22d3ee" radius={[2, 2, 0, 0]} />
                      <Bar dataKey="low" name="Низкий" fill="#22c55e" radius={[2, 2, 0, 0]} />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs font-mono">
                  Нет данных в таймлайне за этот период
                </div>
              )}
            </div>
          </div>

          {/* Pie Chart: Severity Distribution */}
          <div className="p-4 rounded-lg bg-slate-900/80 border border-slate-800 flex flex-col justify-between space-y-3">
            <div>
              <h4 className="text-xs font-bold font-orbitron text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldAlert size={14} /> Структура угроз по уровню
              </h4>
              <p className="text-[10px] text-slate-400">
                Соотношение категорий опасности
              </p>
            </div>

            <div className="w-full h-44 flex items-center justify-center">
              {isLoading ? (
                <div className="text-slate-500 text-xs">Загрузка...</div>
              ) : data?.bySeverity && data.bySeverity.some(s => s.count > 0) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.bySeverity}
                      cx="50%"
                      cy="50%"
                      innerRadius={35}
                      outerRadius={65}
                      paddingAngle={3}
                      dataKey="count"
                      nameKey="label"
                    >
                      {data.bySeverity.map((entry, idx) => (
                        <Cell key={`cell-${idx}`} fill={entry.color} stroke="#0f172a" strokeWidth={2} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-slate-500 text-xs font-mono">Записи отсутствуют</div>
              )}
            </div>

            {/* Severity Legend List */}
            <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono">
              {data?.bySeverity.map((s) => (
                <div key={s.severity} className="flex items-center justify-between p-1.5 bg-slate-950/60 rounded border border-slate-800">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
                    <span className="text-slate-300">{s.label}</span>
                  </span>
                  <span className="font-bold text-slate-100">{s.count}</span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* ─── Recharts Section 1.5: Linear Regression Forecast Module ────────── */}
        <div className="p-4 rounded-lg bg-slate-900/90 border border-cyan-500/40 space-y-4 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cyan-900/40 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded bg-cyan-950 border border-cyan-500/50 text-cyan-400">
                <LineChartIcon size={16} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold font-orbitron text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
                    ПРОГНОЗ ДИНАМИКИ УГРОЗ (Линейная регрессия МНК)
                  </h4>
                  <span className="px-2 py-0.5 text-[9px] font-mono font-bold rounded bg-cyan-950 text-cyan-300 border border-cyan-700">
                    МНК (OLS) Model
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">
                  Математический расчет линейной тренд-линии и прогнозирование на будущие интервалы
                </p>
              </div>
            </div>

            {/* Controls */}
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              {/* Metric Selector */}
              <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded px-2 py-1">
                <span className="text-[10px] text-slate-500">Метрика:</span>
                <select
                  value={forecastMetric}
                  onChange={(e: any) => setForecastMetric(e.target.value)}
                  className="bg-transparent text-cyan-300 text-xs font-mono focus:outline-none cursor-pointer pr-1"
                >
                  <option value="weighted" className="bg-slate-900 text-slate-200">Индекс риска (Weighted Risk 0-100)</option>
                  <option value="critical" className="bg-slate-900 text-slate-200">Критический уровень (Critical Count)</option>
                  <option value="total" className="bg-slate-900 text-slate-200">Общий объем инцидентов (Total Volume)</option>
                </select>
              </div>

              {/* Steps Selector */}
              <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded px-2 py-1">
                <span className="text-[10px] text-slate-500">Горизонт:</span>
                <select
                  value={forecastSteps}
                  onChange={(e: any) => setForecastSteps(Number(e.target.value))}
                  className="bg-transparent text-cyan-300 text-xs font-mono focus:outline-none cursor-pointer pr-1"
                >
                  <option value={3} className="bg-slate-900 text-slate-200">+3 интервала (+25%)</option>
                  <option value={6} className="bg-slate-900 text-slate-200">+6 интервалов (+50%)</option>
                  <option value={12} className="bg-slate-900 text-slate-200">+12 интервалов (+100%)</option>
                </select>
              </div>

              {/* Confidence Interval Toggle */}
              <button
                onClick={() => setShowConfidenceInterval(!showConfidenceInterval)}
                className={`px-2 py-1 rounded text-[10px] border transition-all ${
                  showConfidenceInterval
                    ? "bg-cyan-950 border-cyan-600 text-cyan-300 font-bold"
                    : "bg-slate-950 border-slate-800 text-slate-500 hover:text-slate-300"
                }`}
              >
                95% Доверительный интервал
              </button>
            </div>
          </div>

          {/* Mathematical KPI Cards Bar */}
          {forecastResult && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
              <div className="p-2.5 rounded bg-slate-950/70 border border-slate-800">
                <span className="text-[9px] text-slate-400 uppercase tracking-wider block">
                  Наклон регрессии (Slope m)
                </span>
                <div className="flex items-center gap-1.5 mt-1">
                  {forecastResult.m > 0 ? (
                    <TrendingUp size={16} className="text-red-400" />
                  ) : forecastResult.m < 0 ? (
                    <TrendingDown size={16} className="text-emerald-400" />
                  ) : (
                    <Minus size={16} className="text-amber-400" />
                  )}
                  <span className={`text-base font-bold ${forecastResult.m > 0 ? "text-red-400" : forecastResult.m < 0 ? "text-emerald-400" : "text-amber-400"}`}>
                    {forecastResult.m > 0 ? `+${forecastResult.m}` : forecastResult.m} <span className="text-[10px] font-normal text-slate-500">/ шаг</span>
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded bg-slate-950/70 border border-slate-800">
                <span className="text-[9px] text-slate-400 uppercase tracking-wider block">
                  Точность модели (R² Fit)
                </span>
                <div className="text-base font-bold text-cyan-300 mt-1">
                  {forecastResult.r2}%
                  <span className="text-[10px] text-slate-500 font-normal ml-1">
                    ({forecastResult.r2 >= 70 ? "высокая" : forecastResult.r2 >= 40 ? "средняя" : "умеренная"})
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded bg-slate-950/70 border border-slate-800">
                <span className="text-[9px] text-slate-400 uppercase tracking-wider block">
                  Прогноз T+{forecastSteps}
                </span>
                <div className="text-base font-bold text-amber-400 mt-1 flex items-baseline gap-1">
                  {forecastResult.projectedValue}
                  <span className="text-[10px] text-slate-500 font-normal">
                    (факт: {forecastResult.lastActual})
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded bg-slate-950/70 border border-slate-800">
                <span className="text-[9px] text-slate-400 uppercase tracking-wider block">
                  Вердикт тренда
                </span>
                <div className="mt-1">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    forecastResult.trendType === "UP"
                      ? "bg-red-950 text-red-400 border border-red-800 animate-pulse"
                      : forecastResult.trendType === "DOWN"
                      ? "bg-emerald-950 text-emerald-400 border border-emerald-800"
                      : "bg-slate-900 text-amber-400 border border-amber-800"
                  }`}>
                    {forecastResult.trendType === "UP" ? "▲ ЭСКАЛАЦИЯ УГРОЗ" : forecastResult.trendType === "DOWN" ? "▼ ДЕЭСКАЛАЦИЯ" : "● СТАБИЛЬНЫЙ УРОВЕНЬ"}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Recharts Composed Chart */}
          <div className="w-full h-72 pt-1">
            {isLoading ? (
              <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs font-mono">
                Расчет регрессии по SQLite...
              </div>
            ) : forecastResult && forecastResult.chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={forecastResult.chartData} margin={{ top: 10, right: 15, left: -15, bottom: 0 }}>
                  <defs>
                    <linearGradient id="confidenceGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.25}/>
                      <stop offset="100%" stopColor="#38bdf8" stopOpacity={0.02}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="dateLabel" stroke="#64748b" tick={{ fontSize: 9, fontFamily: MONO_FONT }} />
                  <YAxis stroke="#64748b" tick={{ fontSize: 9, fontFamily: MONO_FONT }} />
                  <Tooltip content={<CustomForecastTooltip />} />
                  <Legend wrapperStyle={{ fontSize: "10px", fontFamily: MONO_FONT, paddingTop: "8px" }} />
                  
                  {showConfidenceInterval && (
                    <Area
                      type="monotone"
                      dataKey="upper95"
                      stroke="none"
                      fill="url(#confidenceGrad)"
                      name="Доверительный интервал 95%"
                    />
                  )}
                  
                  <Line
                    type="monotone"
                    dataKey="actual"
                    name="Фактический показатель (SQLite)"
                    stroke="#ef4444"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: "#ef4444", stroke: "#7f1d1d" }}
                    activeDot={{ r: 6 }}
                    connectNulls
                  />
                  <Line
                    type="monotone"
                    dataKey="fitted"
                    name="Тренд МНК (Историческая fit-линия)"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    strokeDasharray="3 3"
                    dot={false}
                    connectNulls
                  />
                  <Line
                    type="monotone"
                    dataKey="forecast"
                    name="Прогноз линейной регрессии"
                    stroke="#38bdf8"
                    strokeWidth={3}
                    strokeDasharray="5 5"
                    dot={{ r: 5, fill: "#38bdf8", stroke: "#0284c7" }}
                    activeDot={{ r: 7 }}
                    connectNulls
                  />
                </ComposedChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs font-mono">
                Недостаточно данных SQLite для построения модели регрессии
              </div>
            )}
          </div>
        </div>

        {/* ─── Recharts Section 2: Threats By Category & By Region ────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          
          {/* Threats by Category/Type */}
          <div className="p-4 rounded-lg bg-slate-900/80 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold font-orbitron text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers size={14} /> Статистика по категориям и типам
                </h4>
                <p className="text-[10px] text-slate-400">
                  Количество сводок из SQLite в разрезе тематик
                </p>
              </div>
            </div>

            <div className="w-full h-56">
              {isLoading ? (
                <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs">
                  Загрузка...
                </div>
              ) : data?.byType && data.byType.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={data.byType.slice(0, 7)}
                    margin={{ top: 5, right: 10, left: 40, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis type="number" stroke="#64748b" tick={{ fontSize: 9, fontFamily: MONO }} />
                    <YAxis
                      dataKey="category"
                      type="category"
                      stroke="#64748b"
                      tick={{ fontSize: 9, fontFamily: MONO }}
                      width={90}
                    />
                    <Tooltip content={<CustomChartTooltip />} />
                    <Bar dataKey="count" name="События" fill="#0284c7" radius={[0, 3, 3, 0]} />
                    <Bar dataKey="criticalCount" name="Критический риск" fill="#ef4444" radius={[0, 3, 3, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs font-mono">
                  Нет категорий
                </div>
              )}
            </div>
          </div>

          {/* Threats by Region */}
          <div className="p-4 rounded-lg bg-slate-900/80 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold font-orbitron text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Globe size={14} /> Распределение по регионам мира
                </h4>
                <p className="text-[10px] text-slate-400">
                  Сводная статистика угроз по географическим секторам
                </p>
              </div>
            </div>

            <div className="w-full h-56">
              {isLoading ? (
                <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs">
                  Загрузка...
                </div>
              ) : data?.byRegion && data.byRegion.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.byRegion} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="region" stroke="#64748b" tick={{ fontSize: 9, fontFamily: MONO }} />
                    <YAxis stroke="#64748b" tick={{ fontSize: 9, fontFamily: MONO }} />
                    <Tooltip content={<CustomChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: "10px", fontFamily: MONO, paddingTop: "8px" }} />
                    <Bar dataKey="totalEvents" name="Всего событий" fill="#22d3ee" radius={[2, 2, 0, 0]} />
                    <Bar dataKey="criticalEvents" name="Критические" fill="#ef4444" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs font-mono">
                  Нет данных по регионам
                </div>
              )}
            </div>
          </div>

        </div>

        {/* ─── SQLite Detailed Breakdown Table ───────────────────────────── */}
        <div className="p-4 rounded-lg bg-slate-900/80 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold font-orbitron text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Database size={14} className="text-cyan-400" />
                Детальная таблица тематической статистики из SQLite
              </h4>
              <p className="text-[10px] text-slate-400">
                Полная детализация по типам, срочности и рассчитанным индексам
              </p>
            </div>

            <button
              onClick={handleExportCSV}
              disabled={!data || data.byType.length === 0}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-bold font-mono flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <Download size={13} />
              <span>Экспорт CSV</span>
            </button>
          </div>

          <div className="overflow-x-auto rounded border border-slate-800">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-950 text-slate-400 text-[10px] uppercase border-b border-slate-800">
                <tr>
                  <th className="p-2.5">Категория / Тип</th>
                  <th className="p-2.5 text-right">Событий</th>
                  <th className="p-2.5 text-right">Срочно (Breaking)</th>
                  <th className="p-2.5 text-right">Критический риск</th>
                  <th className="p-2.5 text-right">Ср. Важность</th>
                  <th className="p-2.5 text-right">Индекс Риска</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 bg-slate-900/40">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="p-4 text-center text-slate-500">
                      Загрузка таблицы...
                    </td>
                  </tr>
                ) : data?.byType && data.byType.length > 0 ? (
                  data.byType.map((item, i) => (
                    <tr key={i} className="hover:bg-cyan-950/30 transition-colors">
                      <td className="p-2.5 font-bold text-slate-200 flex items-center gap-2">
                        <ChevronRight size={13} className="text-cyan-400" />
                        {item.category}
                      </td>
                      <td className="p-2.5 text-right font-bold text-cyan-300">{item.count}</td>
                      <td className="p-2.5 text-right text-amber-400">{item.breakingCount}</td>
                      <td className="p-2.5 text-right text-red-400">{item.criticalCount}</td>
                      <td className="p-2.5 text-right text-slate-300">{item.avgImportance} / 10</td>
                      <td className="p-2.5 text-right">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          item.riskIndex >= 70 ? "bg-red-950 text-red-400 border border-red-800" :
                          item.riskIndex >= 40 ? "bg-amber-950 text-amber-400 border border-amber-800" :
                          "bg-cyan-950 text-cyan-300 border border-cyan-800"
                        }`}>
                          {item.riskIndex}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="p-4 text-center text-slate-500">
                      Записи отсутствуют за выбранный промежуток времени
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

    </div>
  );
}
