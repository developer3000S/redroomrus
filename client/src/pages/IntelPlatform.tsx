import { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "@/contexts/ThemeContext";
import LiveTab from "./tabs/LiveTab";
import CompareTab from "./tabs/CompareTab";
import DataTab from "./tabs/DataTab";
import FeedTab from "./tabs/FeedTab";
import ExploreTab from "./tabs/ExploreTab";
import LiveTicker from "@/components/LiveTicker";
import NotificationPanel from "@/components/NotificationPanel";
import GlobeRegionSelector from "@/components/GlobeRegionSelector";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  Globe, BarChart3, Database, Rss, Network,
  Bell, Sun, Moon, Zap, Shield, ChevronDown,
  RefreshCw, AlertTriangle, Radio, CheckCircle2,
  Maximize2, Minimize2, Activity, Clock, Flame, Sparkles, BarChart2
} from "lucide-react";
import SourcesTab from "./tabs/SourcesTab";
import VerifyTab from "./tabs/VerifyTab";
import { UpgradeButton } from "@/components/UpgradeButton";
import FacilitiesTab from "./tabs/FacilitiesTab";
import ThreatLevelHeatMap from "@/components/ThreatLevelHeatMap";
import GlobalThreatRadar from "@/components/GlobalThreatRadar";
import RegionalSummaryModal from "@/components/RegionalSummaryModal";
import ThreatAnalyticsPanel from "@/components/ThreatAnalyticsPanel";
import { usePageVisible } from "@/hooks/usePageVisible";
import { useLocation } from "wouter";
import DisclaimerModal from "@/components/DisclaimerModal";
import SessionIndicator from "@/components/SessionIndicator";
import {
  loadPrefs, savePrefs, type HeaderItem, type BuiltinItem, type CustomToggle,
  HEADER_PREFS_KEY,
} from "@/lib/headerPrefs";

type Tab = "live" | "heatmap" | "compare" | "data" | "feed" | "explore" | "sources" | "verify" | "facilities";

const TABS: { id: Tab; label: string; icon: React.ReactNode; description: string }[] = [
  { id: "live", label: "КАРТА", icon: <Globe size={12} />, description: "Разведка по карте в реальном времени" },
  { id: "heatmap", label: "УГРОЗЫ", icon: <Flame size={12} className="text-red-400" />, description: "D3 Интерактивная тепловая карта угроз" },
  { id: "compare", label: "СРАВНЕНИЕ", icon: <BarChart3 size={12} />, description: "Региональный анализ" },
  { id: "data", label: "ДАННЫЕ", icon: <Database size={12} />, description: "Обозреватель данных" },
  { id: "feed", label: "ЛЕНТА", icon: <Rss size={12} />, description: "Новостная лента" },
  { id: "explore", label: "ГРАФ", icon: <Network size={12} />, description: "Сетевой граф" },
  { id: "sources", label: "ИСТОЧНИКИ", icon: <Radio size={12} />, description: "Управление источниками" },
  { id: "verify", label: "АНАЛИЗ", icon: <CheckCircle2 size={12} />, description: "Проверка подлинности данных" },
  { id: "facilities", label: "ОБЪЕКТЫ", icon: <Shield size={12} />, description: "Реестр разведывательных объектов" },
];

// REGIONS are loaded from the database — fallback used until DB responds
const FALLBACK_REGIONS = ["MENA","Global","Europe","East Asia","Asia-Pacific","South Asia","Central Asia","Sub-Saharan Africa","North Africa","Americas","Latin America"];

const REGION_DISPLAY_MAP: Record<string, string> = {
  "MENA": "Ближний Восток (MENA)",
  "Global": "Весь мир (Глобальный)",
  "Europe": "Европа",
  "East Asia": "Восточная Азия",
  "Asia-Pacific": "Азиатско-Тихоокеанский",
  "South Asia": "Южная Азия",
  "Central Asia": "Центральная Азия",
  "Sub-Saharan Africa": "Африка к югу от Сахары",
  "North Africa": "Северная Африка",
  "Americas": "Америка",
  "Latin America": "Латинская Америка",
};

const ONBOARDING_KEY = "geoint_region_selected";

// ── Legacy re-exports (AdminCMS imports these names) ──────────────────────────
export type HeaderItemId = string;
export type HeaderItemConfig = BuiltinItem;
export const HEADER_ITEMS_DEFAULT: BuiltinItem[] = [];
export { HEADER_PREFS_KEY };
export function loadHeaderPrefs(): HeaderItem[] { return loadPrefs("intel"); }
export function saveHeaderPrefs(items: HeaderItem[]): void { savePrefs("intel", items); }

export default function IntelPlatform() {
  const [activeTab, setActiveTab] = useState<Tab>("live");
  const [selectedRegion, setSelectedRegion] = useState("MENA");
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showRegionDropdown, setShowRegionDropdown] = useState(false);
  const [crawling, setCrawling] = useState(false);
  const [sourcesInitialSubTab, setSourcesInitialSubTab] = useState<string | undefined>(undefined);
  const [systemTime, setSystemTime] = useState(new Date());
  const [exploreQuery, setExploreQuery] = useState("");
  const [verifyArticleId, setVerifyArticleId] = useState<number | null>(null);
  const [liveCountryFilter, setLiveCountryFilter] = useState<string | undefined>(undefined);
  const [statusBarCollapsed, setStatusBarCollapsed] = useState(true);
  const [showThreatRadarModal, setShowThreatRadarModal] = useState(false);
  const [showAnalyticsModal, setShowAnalyticsModal] = useState(false);
  const [showRegionalSummaryModal, setShowRegionalSummaryModal] = useState(false);

  // ── Header prefs (DB-backed via tRPC, localStorage as fallback cache) ──────
  const { data: dbHeaderPrefs, isLoading: prefsLoading } = trpc.headerPrefs.getPrefs.useQuery(
    { page: "intel" as const },
    { refetchOnWindowFocus: true, staleTime: 5000 }
  );
  const headerPrefs: HeaderItem[] = useMemo(() => {
    if (dbHeaderPrefs && Array.isArray(dbHeaderPrefs) && dbHeaderPrefs.length > 0) {
      return dbHeaderPrefs as HeaderItem[];
    }
    // Only fall back to localStorage/defaults AFTER the query has resolved (not while loading)
    if (prefsLoading) return [];
    return loadPrefs("intel");
  }, [dbHeaderPrefs, prefsLoading]);

  const isItemVisible = useCallback(
    (id: string) => {
      const item = headerPrefs.find(p => p.id === id);
      return item ? item.visible : true;
    },
    [headerPrefs]
  );

  /** Get style overrides for a built-in item */
  const getOverrides = useCallback(
    (id: string): Partial<BuiltinItem> => {
      const item = headerPrefs.find(p => p.id === id);
      if (!item || item.isCustom) return {};
      return {
        labelOverride: item.labelOverride,
        textColor: item.textColor,
        bgColor: item.bgColor,
        hasBorder: item.hasBorder,
        borderColor: item.borderColor,
        borderRadius: item.borderRadius,
      };
    },
    [headerPrefs]
  );

  const orderedControlIds = useMemo(
    () => [...headerPrefs].sort((a, b) => a.order - b.order).map(p => p.id),
    [headerPrefs]
  );

  const customButtons = useMemo(
    () => headerPrefs.filter((p): p is CustomToggle => !!p.isCustom && p.visible)
      .sort((a, b) => a.order - b.order),
    [headerPrefs]
  );

  const handleRegionSelect = useCallback((region: string) => {
    setSelectedRegion(region);
    setShowOnboarding(false);
    try { localStorage.setItem(ONBOARDING_KEY, region); } catch {}
  }, []);

  const handleExploreArticle = useCallback((title: string) => {
    setExploreQuery(title);
    setActiveTab("explore");
  }, []);

  const handleVerifyArticle = useCallback((articleId: number) => {
    setVerifyArticleId(articleId);
    setActiveTab("verify");
  }, []);

  const handleDrillDownCountry = useCallback((country: string) => {
    setLiveCountryFilter(country);
    setActiveTab("live");
  }, []);

  const [focusedCoordinate, setFocusedCoordinate] = useState<{
    latitude: number;
    longitude: number;
    title?: string;
    severity?: string;
  } | null>(null);

  const handleSelectNotificationCoordinates = useCallback((
    notif: any,
    coords: { latitude: number; longitude: number }
  ) => {
    setFocusedCoordinate({
      latitude: coords.latitude,
      longitude: coords.longitude,
      title: notif.title,
      severity: notif.severity ?? "critical",
    });
    // Ensure map view is visible
    if (activeTab !== "live" && activeTab !== "heatmap") {
      setActiveTab("live");
    }
  }, [activeTab]);

  const { theme, toggleTheme } = useTheme();

  const [isFullscreen, setIsFullscreen] = useState(false);
  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, []);
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFsChange);

    const onNavigateCoords = (e: CustomEvent<{ latitude: number; longitude: number; title?: string }>) => {
      if (e.detail) {
        setFocusedCoordinate({
          latitude: e.detail.latitude,
          longitude: e.detail.longitude,
          title: e.detail.title,
          severity: "critical",
        });
        setActiveTab("live");
      }
    };

    const onExploreArticle = (e: CustomEvent<string>) => {
      if (e.detail) {
        handleExploreArticle(e.detail);
      }
    };

    window.addEventListener('intel:navigate-coords' as any, onNavigateCoords);
    window.addEventListener('intel:explore-article' as any, onExploreArticle);

    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('intel:navigate-coords' as any, onNavigateCoords);
      window.removeEventListener('intel:explore-article' as any, onExploreArticle);
    };
  }, [handleExploreArticle]);

  const { data: dbRegions } = trpc.ref.regions.useQuery();
  const REGIONS = dbRegions?.map(r => r.name) ?? FALLBACK_REGIONS;

  const { data: notifications } = trpc.notifications.list.useQuery(undefined, { refetchInterval: 30000 });
  const { data: stats } = trpc.articles.stats.useQuery({ region: selectedRegion }, { refetchInterval: 60000 });
  const { data: threatSummary } = trpc.intel.regionThreatSummary.useQuery({ region: selectedRegion }, { refetchInterval: 30000 });
  const threatPulseSpeed = threatSummary ? [5.0, 4.0, 3.2, 2.4, 1.8][threatSummary.threatcon - 1] : 3.2;
  const quickCrawl = trpc.crawler.quickCrawl.useMutation();
  const crawlAll = trpc.agencies.crawlAll.useMutation();
  const utils = trpc.useUtils();
  const { data: activeMissionsData } = trpc.missions.list.useQuery(undefined, { refetchInterval: 30000 });
  const activeMissionCount = activeMissionsData?.filter((m: { isActive: boolean | null }) => m.isActive === true).length ?? 0;

  const unreadCount = notifications?.filter(n => !n.isRead).length ?? 0;
  const criticalCount = notifications?.filter(n => !n.isRead && n.severity === 'critical').length ?? 0;

  const pageVisible = usePageVisible();

  useEffect(() => {
    if (!pageVisible) return;
    const timer = setInterval(() => setSystemTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, [pageVisible]);

  const handleCrawl = useCallback(async () => {
    if (crawling) return;
    setCrawling(true);
    setSourcesInitialSubTab("monitor");
    setActiveTab("sources");
    try {
      if (selectedRegion === 'Global') {
        const result = await crawlAll.mutateAsync({ region: 'Global' }) as { agenciesCrawled: number; jobIds: number[] };
        toast.success(`Global Intelligence Sweep`, {
          description: `${result.agenciesCrawled} agencies across all regions — watch the Fetching Monitor`,
          duration: 5000,
        });
      } else {
        await quickCrawl.mutateAsync({ region: selectedRegion, topics: [] });
        toast.success(`Intelligence Update`, {
          description: `Crawl jobs started for ${selectedRegion} — watch the Fetching Monitor`,
          duration: 4000,
        });
      }
      utils.articles.list.invalidate();
      utils.articles.stats.invalidate();
    } catch {
      toast.error("Crawl failed", { description: "Check network connectivity" });
    } finally {
      setCrawling(false);
    }
  }, [crawling, selectedRegion, quickCrawl, crawlAll, utils]);

  // ── Render a single header control item by id ────────────────────────────
  // Applies per-item style overrides (textColor, bgColor, hasBorder, borderColor, borderRadius, labelOverride)
  const renderControlItem = useCallback((id: string) => {
    const ov = getOverrides(id);

    // Helper to build inline style from overrides
    const ovStyle = (defaults: React.CSSProperties): React.CSSProperties => ({
      ...defaults,
      ...(ov.textColor ? { color: ov.textColor } : {}),
      ...(ov.bgColor ? { background: ov.bgColor } : {}),
      ...(ov.hasBorder === false ? { border: 'none' } : {}),
      ...(ov.hasBorder && ov.borderColor ? { borderColor: ov.borderColor } : {}),
      ...(ov.borderRadius !== undefined ? { borderRadius: ov.borderRadius ? '4px' : '0' } : {}),
    });

    switch (id) {
      case "datetime":
        return (
          <div key="datetime" className="hidden md:flex items-center gap-1.5 group/time relative">
            <Clock size={10} className="text-muted-foreground/50" />
            <span className="text-mono text-[9px] text-muted-foreground/50">
              {systemTime.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'UTC' })}
            </span>
            <span className="text-mono text-[8px] text-muted-foreground/30">UTC</span>
          </div>
        );
      case "threatcon":
        return threatSummary ? (
          <div key="threatcon" className="flex items-center gap-1.5 opacity-70">
            <span className="text-mono text-[9px] text-muted-foreground/60">{selectedRegion.toUpperCase()}</span>
            <span
              className="text-mono text-[9px] font-medium px-1 py-0"
              style={{ color: threatSummary.color, opacity: 0.8 }}
            >
              TC-{threatSummary.threatcon}
            </span>
          </div>
        ) : null;
      case "articles":
        return (
          <div key="articles" className="hidden md:flex items-center relative group/stats">
            <div className="flex items-center gap-1 cursor-default overflow-hidden relative">
              <Activity size={11} className="text-muted-foreground/50 animate-signal-pulse" />
              <span className="text-mono text-[9px] text-muted-foreground/50">{stats?.total ?? '—'}</span>
              {/* White flash sweep left-to-right */}
              <span className="absolute inset-0 pointer-events-none animate-signal-sweep" />
            </div>
            {/* Expand on hover */}
            <div className="absolute left-1/2 -translate-x-1/2 top-full mt-1 opacity-0 group-hover/stats:opacity-100 pointer-events-none group-hover/stats:pointer-events-auto transition-opacity duration-200 z-50">
              <div className="flex items-center gap-3 px-3 py-1.5 bg-card border border-border/80 shadow-lg text-mono text-[10px] whitespace-nowrap">
                <div className="flex gap-2">
                  <span className="text-muted-foreground">СТАТЬИ: <span className="text-primary">{stats?.total ?? '—'}</span></span>
                  <span className="text-muted-foreground">СРОЧНО: <span className="text-danger">{stats?.breaking ?? '—'}</span></span>
                  <span className="text-muted-foreground">СЕГОДНЯ: <span className="text-neon">{stats?.today ?? '—'}</span></span>
                </div>
              </div>
            </div>
          </div>
        );
      case "region":
        return (
          <div key="region" className="flex items-center gap-1.5">
            <div className="relative">
              <button
                onClick={() => setShowRegionDropdown(v => !v)}
                className="flex items-center gap-1 md:gap-1.5 px-2 md:px-3 py-1 border border-border text-mono text-[10px] text-muted-foreground hover:border-primary hover:text-primary transition-all"
                style={ov.textColor || ov.bgColor ? ovStyle({}) : undefined}
              >
                <Globe size={10} />
                {ov.labelOverride ?? REGION_DISPLAY_MAP[selectedRegion] ?? selectedRegion}
                <ChevronDown size={10} />
              </button>
              {showRegionDropdown && (
                <div className="absolute right-0 top-full mt-1 bg-card border border-border z-50 min-w-[160px]">
                  {REGIONS.map(r => (
                    <button
                      key={r}
                      onClick={() => { setSelectedRegion(r); setShowRegionDropdown(false); }}
                      className={`w-full text-left px-3 py-1.5 text-mono text-[10px] hover:bg-primary/10 hover:text-primary transition-all ${selectedRegion === r ? 'text-primary bg-primary/5 font-bold' : 'text-muted-foreground'}`}
                    >
                      {REGION_DISPLAY_MAP[r] ?? r}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={() => setShowRegionalSummaryModal(true)}
              className="flex items-center gap-1 px-2 py-1 border border-cyan-500/40 hover:border-cyan-400 bg-cyan-950/40 hover:bg-cyan-900/50 text-cyan-300 font-mono text-[10px] rounded transition-all shadow-sm"
              title="Сгенерировать сводку по выбранному региону с помощью ИИ и данных SQLite"
            >
              <Sparkles size={11} className="text-amber-400 animate-pulse" />
              <span className="hidden sm:inline">СВОДКА</span>
            </button>
          </div>
        );

      case "globe":
        return (
          <button
            key="globe"
            onClick={() => setShowOnboarding(true)}
            title={ov.labelOverride ?? "Открыть селектор регионов разведки"}
            className="relative flex items-center justify-center w-7 h-7 rounded-full border border-primary/40 hover:border-primary transition-all group"
            style={ov.textColor || ov.bgColor ? ovStyle({}) : undefined}
          >
            <Globe
              size={14}
              className="text-primary/70 group-hover:text-primary transition-colors"
              style={{ animation: 'spin 8s linear infinite' }}
            />
          </button>
        );

      case "crawl":
        return (
          <button
            key="crawl"
            onClick={handleCrawl}
            disabled={crawling}
            className="relative hidden sm:flex items-center gap-1.5 px-3 py-1 border border-border text-mono text-[10px] text-muted-foreground hover:border-primary hover:text-primary transition-all disabled:opacity-50"
            title={`Запустить сбор разведданных${activeMissionCount > 0 ? ` · ${activeMissionCount} активных задач` : ''}`}
            style={ov.textColor || ov.bgColor ? ovStyle({}) : undefined}
          >
            <RefreshCw size={10} className={crawling ? 'animate-spin' : ''} />
            {ov.labelOverride ?? (crawling ? 'СБОР...' : 'СБОР')}
            {activeMissionCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[14px] h-3.5 px-0.5 rounded-full bg-cyan-500 text-[8px] font-bold text-black flex items-center justify-center leading-none">
                {activeMissionCount > 99 ? '99+' : activeMissionCount}
              </span>
            )}
          </button>
        );

      case "notifs":
        return (
          <button
            key="notifs"
            onClick={() => setShowNotifications(v => !v)}
            className="relative flex items-center gap-1 px-2 py-1 border border-border text-muted-foreground hover:border-primary hover:text-primary transition-all"
            style={ov.textColor || ov.bgColor ? ovStyle({}) : undefined}
            title="Панель уведомлений и алертов"
          >
            {criticalCount > 0 ? (
              <AlertTriangle size={12} className="text-danger blink" />
            ) : (
              <Bell size={12} />
            )}
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-destructive text-[8px] flex items-center justify-center text-foreground font-bold">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
        );

      case "fullscreen":
        return (
          <button
            key="fullscreen"
            onClick={toggleFullscreen}
            className="hidden sm:flex items-center gap-1 px-2 py-1 border border-border text-muted-foreground hover:border-primary hover:text-primary transition-all"
            title={ov.labelOverride ?? (isFullscreen ? 'Выход из полноэкранного режима' : 'Полноэкранный режим')}
            style={ov.textColor || ov.bgColor ? ovStyle({}) : undefined}
          >
            {isFullscreen ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
          </button>
        );

      case "upgrade":
        return <UpgradeButton key="upgrade" portal="intel" variant="compact" />;

      case "docs":
        return (
          <a
            key="docs"
            href="/docs"
            className="flex items-center gap-1.5 px-2 py-0.5 rounded font-mono text-[10px] border transition-all"
            style={ovStyle({ background: 'rgba(34,197,94,0.08)', borderColor: 'rgba(34,197,94,0.35)', color: 'rgba(34,197,94,0.9)', textDecoration: 'none' })}
            title="Документация платформы"
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
            </svg>
            <span className="hidden sm:inline">{ov.labelOverride ?? 'ДОК'}</span>
          </a>
        );

      case "theme":
        return (
          <button
            key="theme"
            onClick={toggleTheme}
            className="flex items-center gap-1.5 px-2 py-0.5 rounded font-mono text-[10px] border transition-all"
            style={ovStyle({
              background: theme === 'light' ? 'rgba(245,158,11,0.12)' : 'rgba(99,102,241,0.12)',
              borderColor: theme === 'light' ? 'rgba(245,158,11,0.4)' : 'rgba(99,102,241,0.4)',
              color: theme === 'light' ? '#f59e0b' : '#818cf8',
            })}
            title="Переключить тему оформления"
          >
            {theme === 'dark' ? <Sun size={11} /> : <Moon size={11} />}
            <span className="hidden sm:inline">{ov.labelOverride ?? (theme === 'dark' ? 'СВЕТЛАЯ' : 'ТЕМНАЯ')}</span>
          </button>
        );

      default:
        // Custom toggle buttons
        return null;
    }
  }, [
    getOverrides, systemTime, threatSummary, threatPulseSpeed, stats,
    selectedRegion, showRegionDropdown, REGIONS,
    crawling, activeMissionCount, handleCrawl,
    criticalCount, unreadCount,
    isFullscreen, toggleFullscreen,
    theme, toggleTheme,
  ]);

  return (
    <div className="flex flex-col h-[100dvh] overflow-hidden bg-background text-foreground relative">
      <DisclaimerModal />
      <SessionIndicator />
      {showOnboarding && <GlobeRegionSelector onSelect={handleRegionSelect} />}
      <div className="grid-overlay" />
      <div className="scanline" />

      {/* ─── Header ─────────────────────────────────────────────────────── */}
      <header className="relative z-50 flex-shrink-0 border-b border-border bg-card/95 backdrop-blur-sm">
        {/* Top bar — 3-column: logo | center stats | controls */}
        <div className="grid grid-cols-[auto_1fr_auto] items-center px-2 md:px-4 py-1.5 border-b border-border/50">
          {/* Logo (left) */}
          <div className="flex items-center gap-3">
            <div className="relative w-7 h-7">
              <svg viewBox="0 0 28 28" fill="none" className="w-full h-full">
                <circle cx="14" cy="14" r="13" stroke="var(--neon)" strokeWidth="1" opacity="0.5" />
                <circle cx="14" cy="14" r="9" stroke="var(--neon)" strokeWidth="1" />
                <circle cx="14" cy="14" r="2.5" fill="#cc1111" style={{ filter: 'drop-shadow(0 0 4px #cc1111)', animation: `redDotPulse ${threatPulseSpeed}s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite` }} />
                <line x1="14" y1="1" x2="14" y2="5" stroke="var(--neon)" strokeWidth="1" />
                <line x1="14" y1="23" x2="14" y2="27" stroke="var(--neon)" strokeWidth="1" />
                <line x1="1" y1="14" x2="5" y2="14" stroke="var(--neon)" strokeWidth="1" />
                <line x1="23" y1="14" x2="27" y2="14" stroke="var(--neon)" strokeWidth="1" />
                <path d="M14 5 L19 14 L14 23 L9 14 Z" stroke="var(--neon)" strokeWidth="0.8" fill="none" opacity="0.6" />
              </svg>
              <div className="absolute inset-0 rounded-full pulse-neon opacity-30" />
            </div>
            <div>
              <div className="text-orbitron text-xs font-bold tracking-widest leading-none" style={{ color: 'var(--primary)' }}>
                <span style={{ color: '#cc1111', animation: `redWordGlow ${threatPulseSpeed}s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite` }}>RED</span><span style={{ color: 'var(--neon)' }}>ROOM</span>
              </div>
              <div className="text-mono text-[9px] text-muted-foreground tracking-wider leading-none mt-0.5">НОВОСТИ И ГЕОРАЗВЕДКА</div>
            </div>
          </div>

          {/* Center: items ordered by CMS prefs (articles, threatcon, datetime) */}
          <div className="flex items-center justify-center gap-3">
            {orderedControlIds
              .filter(id => ["articles", "threatcon", "datetime"].includes(id))
              .map(id => isItemVisible(id) ? renderControlItem(id) : null)}
          </div>

          {/* Controls (right) — order and visibility driven by headerPrefs (editable in AdminCMS › HEADERS) */}
          <div className="flex items-center justify-end gap-1 md:gap-2">
            {orderedControlIds.map(id => {
              // Skip center items — they are rendered in the center section
              if (id === "articles" || id === "threatcon" || id === "datetime") return null;
              if (!isItemVisible(id)) return null;
              // Custom toggle buttons
              const custom = headerPrefs.find(p => p.id === id);
              if (custom?.isCustom) {
                const ct = custom as CustomToggle;
                return (
                  <a
                    key={ct.id}
                    href={ct.link}
                    target={ct.isExternal ? '_blank' : '_self'}
                    rel={ct.isExternal ? 'noopener noreferrer' : undefined}
                    className="flex items-center gap-1 px-2 py-0.5 font-mono text-[10px] transition-all"
                    style={{
                      background: ct.bgColor || 'transparent',
                      border: ct.hasBorder ? `1px solid ${ct.borderColor || '#6366f1'}` : 'none',
                      borderRadius: ct.borderRadius ? '4px' : '0',
                      color: ct.textColor || '#e2e8f0',
                      textDecoration: 'none',
                    }}
                  >
                    {ct.label}{ct.isExternal ? ' ↗' : ''}
                  </a>
                );
              }
              return renderControlItem(id);
            })}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center px-2 md:px-4 gap-0 overflow-x-auto scrollbar-none" style={{ WebkitOverflowScrolling: 'touch' }}>
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`nav-tab flex items-center gap-1.5 ${activeTab === tab.id ? 'active' : ''}`}
            >
              {tab.icon}
              {tab.label}
              {tab.id === 'live' && <span className="ml-1 status-live text-[8px]" />}
            </button>
          ))}
          <a
            href="/orbit"
            target="_blank"
            rel="noopener noreferrer"
            className="nav-tab flex items-center gap-1.5 border-l border-border/30 ml-1 pl-2"
            style={{ color: 'var(--intel-blue)' }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3" />
              <path d="M12 2a10 10 0 0 1 0 20" />
              <path d="M12 2a10 10 0 0 0 0 20" />
              <path d="M2 12h20" />
            </svg>
            ORBIT
          </a>
          <a
            href="/sigint"
            target="_blank"
            rel="noopener noreferrer"
            className="nav-tab flex items-center gap-1.5 pl-2"
            style={{ color: 'var(--intel-amber)' }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M2 12h2m16 0h2M12 2v2m0 16v2" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="12" cy="12" r="8" strokeDasharray="4 4" />
            </svg>
            SIGINT
          </a>

          <button
            onClick={() => setShowThreatRadarModal(true)}
            className="nav-tab flex items-center gap-1.5 border-l border-border/30 ml-1 pl-2 font-bold text-cyan-400 hover:text-cyan-300 transition-all group"
            title="Открыть глобальный угрозорадар OSINT"
          >
            <Radio size={12} className="text-cyan-400 animate-pulse group-hover:scale-110 transition-transform" />
            <span>УГРОЗОРАДАР D3</span>
          </button>

          <button
            onClick={() => setShowAnalyticsModal(true)}
            className="nav-tab flex items-center gap-1.5 border-l border-border/30 ml-1 pl-2 font-bold text-amber-400 hover:text-amber-300 transition-all group"
            title="Панель с интерактивными графиками угроз из SQLite (Recharts)"
          >
            <BarChart2 size={12} className="text-amber-400 group-hover:scale-110 transition-transform" />
            <span>АНАЛИТИКА УГРОЗ</span>
          </button>

          <div className="ml-auto flex items-center gap-2 pr-2">
            {statusBarCollapsed && (
              <button
                onClick={() => setStatusBarCollapsed(false)}
                className="group flex items-center gap-1 px-2 py-1 rounded border border-transparent hover:border-white/10 hover:bg-white/5 transition-all duration-200 cursor-pointer"
                title="Expand intelligence status bar"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                {[
                  { label: 'SIG', color: '#22d3ee' },
                  { label: 'HUM', color: '#4ade80' },
                  { label: 'GEO', color: '#a78bfa' },
                  { label: 'OSI', color: '#fbbf24' },
                ].map(n => (
                  <span key={n.label} className="flex items-center gap-0.5">
                    <span
                      className="w-1.5 h-1.5 rounded-full inline-block transition-all duration-200 group-hover:w-2 group-hover:h-2"
                      style={{ background: n.color, boxShadow: `0 0 3px ${n.color}` }}
                    />
                    <span
                      className="text-[8px] font-bold overflow-hidden transition-all duration-200 max-w-0 opacity-0 group-hover:max-w-[20px] group-hover:opacity-100"
                      style={{ color: n.color }}
                    >{n.label}</span>
                  </span>
                ))}
                <span className="text-[8px] text-muted-foreground/50 ml-0.5 transition-all duration-200 group-hover:text-muted-foreground group-hover:translate-y-[-1px] inline-block">▲</span>
              </button>
            )}
            <Shield size={10} className="text-muted-foreground" />
            <span className="text-mono text-[9px] text-muted-foreground">ОТКРЫТАЯ РАЗВЕДКА</span>
          </div>
        </div>
      </header>

      {/* ─── Intelligence Status Bar ────────────────────────────────────── */}
      {!statusBarCollapsed && (
        <div className="flex-shrink-0 flex items-center gap-0 px-4 overflow-hidden"
          style={{ background: 'var(--card)', borderBottom: '1px solid var(--border)', height: 22, fontFamily: "'JetBrains Mono', monospace", fontSize: '9px' }}>
          {[
            { label: 'SIGINT', color: '#22d3ee' },
            { label: 'HUMINT', color: '#4ade80' },
            { label: 'GEOINT', color: '#a78bfa' },
            { label: 'OSINT', color: '#fbbf24' },
            { label: 'SATINT', color: '#60a5fa' },
            { label: 'MASINT', color: '#f97316' },
          ].map(node => (
            <div key={node.label} className="flex items-center gap-1 px-2.5 border-r" style={{ borderColor: 'oklch(from var(--foreground) l c h / 0.05)', height: '100%' }}>
              <div className="w-1 h-1 rounded-full" style={{ background: node.color, boxShadow: `0 0 3px ${node.color}` }} />
              <span style={{ color: node.color }}>{node.label}</span>
              <span style={{ color: 'oklch(from var(--foreground) l c h / 0.2)' }}>АКТИВНО</span>
            </div>
          ))}
          <div className="flex items-center gap-1 px-2.5 border-r" style={{ borderColor: 'oklch(from var(--foreground) l c h / 0.05)', height: '100%' }}>
            <span style={{ color: 'oklch(from var(--foreground) l c h / 0.3)' }}>ИСТ:</span>
            <span style={{ color: 'var(--primary)' }}>{stats?.sources ?? '—'}</span>
          </div>
          <div className="flex items-center gap-1 px-2.5 border-r" style={{ borderColor: 'oklch(from var(--foreground) l c h / 0.05)', height: '100%' }}>
            <span style={{ color: 'oklch(from var(--foreground) l c h / 0.3)' }}>СТАТЬИ:</span>
            <span style={{ color: 'var(--intel-green)' }}>{stats?.total ?? '—'}</span>
          </div>
          <div className="ml-auto flex items-center gap-4 pl-3">
            <span style={{ color: 'oklch(from var(--foreground) l c h / 0.2)' }}>ШИФР: <span style={{ color: 'var(--intel-green)' }}>AES-256-GCM</span></span>
            <span style={{ color: 'oklch(from var(--foreground) l c h / 0.2)' }}>TLS: <span style={{ color: 'var(--intel-green)' }}>1.3</span></span>
            <span style={{ color: 'oklch(from var(--foreground) l c h / 0.15)' }}>КЛАССИФИКАЦИЯ: <span style={{ color: 'var(--intel-red)', fontWeight: 'bold' }}>НЕ СЕКРЕТНО // ДСП</span></span>
            <span style={{ color: 'oklch(from var(--foreground) l c h / 0.12)' }}>{systemTime.toISOString().replace('T', ' ').substring(0, 19)} UTC</span>
            <button
              onClick={() => setStatusBarCollapsed(true)}
              className="ml-2 flex items-center justify-center w-4 h-4 rounded hover:bg-white/10 transition-colors cursor-pointer flex-shrink-0"
              title="Свернуть строку состояния"
              style={{ color: 'oklch(from var(--foreground) l c h / 0.25)' }}
            >
              <span style={{ fontSize: '7px', lineHeight: 1 }}>▼</span>
            </button>
          </div>
        </div>
      )}

      {/* ─── Main Content ────────────────────────────────────────────────── */}
      <main className="flex-1 overflow-hidden relative z-10 bg-background">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, scale: 0.995, y: 3 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.995, y: -3 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="w-full h-full"
          >
            {activeTab === "live" && <LiveTab region={selectedRegion} focusedLocation={focusedCoordinate} onExplore={handleExploreArticle} onVerify={handleVerifyArticle} initialCountryFilter={liveCountryFilter} onCountryFilterUsed={() => setLiveCountryFilter(undefined)} />}
            {activeTab === "heatmap" && <ThreatLevelHeatMap region={selectedRegion} focusedLocation={focusedCoordinate} onSelectCountry={handleDrillDownCountry} />}
            {activeTab === "compare" && <CompareTab region={selectedRegion} onDrillDownCountry={handleDrillDownCountry} />}
            {activeTab === "data" && <DataTab region={selectedRegion} />}
            {activeTab === "feed" && <FeedTab region={selectedRegion} onExplore={handleExploreArticle} onVerify={handleVerifyArticle} />}
            {activeTab === "explore" && <ExploreTab region={selectedRegion} initialQuery={exploreQuery} onQueryUsed={() => setExploreQuery("")} />}
            {activeTab === "sources" && <SourcesTab region={selectedRegion} initialSubTab={sourcesInitialSubTab} />}
            {activeTab === "verify" && <VerifyTab region={selectedRegion} initialArticleId={verifyArticleId} />}
            {activeTab === "facilities" && <FacilitiesTab region={selectedRegion} />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* ─── Live Ticker ─────────────────────────────────────────────────── */}
      <LiveTicker region={selectedRegion} />

      {/* ─── Notification Panel ──────────────────────────────────────────── */}
      <AnimatePresence>
        {showNotifications && (
          <motion.div
            initial={{ opacity: 0, x: 300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 300 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed top-12 right-2 z-50"
          >
            <NotificationPanel
              notifications={notifications ?? []}
              onClose={() => setShowNotifications(false)}
              onSelectNotificationCoordinates={handleSelectNotificationCoordinates}
              onExploreAlert={(alert) => {
                if (alert.title) {
                  handleExploreArticle(alert.title);
                  setShowNotifications(false);
                }
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {showRegionDropdown && (
        <div className="fixed inset-0 z-40" onClick={() => setShowRegionDropdown(false)} />
      )}

      {/* ─── Global Threat Radar Modal Overlay ───────────────────────────── */}
      <AnimatePresence>
        {showThreatRadarModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[9990] flex items-center justify-center bg-black/85 backdrop-blur-md p-2 md:p-6"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              className="w-full h-full max-w-7xl max-h-[90vh] bg-[#040810] border border-cyan-500/50 rounded-xl shadow-2xl overflow-hidden flex flex-col"
            >
              <GlobalThreatRadar
                region={selectedRegion}
                isModal={true}
                onClose={() => setShowThreatRadarModal(false)}
                onSelectIncident={(inc) => {
                  if (inc.title) {
                    // Option to explore
                  }
                }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Threat Analytics Recharts Modal Overlay ────────────────────── */}
      <AnimatePresence>
        {showAnalyticsModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[9990] flex items-center justify-center bg-black/85 backdrop-blur-md p-2 md:p-6"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              className="w-full h-full max-w-7xl max-h-[92vh] overflow-hidden flex flex-col"
            >
              <ThreatAnalyticsPanel
                initialRegion={selectedRegion}
                onClose={() => setShowAnalyticsModal(false)}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Regional Summary Modal Overlay ────────────────────────────── */}
      <RegionalSummaryModal
        isOpen={showRegionalSummaryModal}
        onClose={() => setShowRegionalSummaryModal(false)}
        region={selectedRegion}
      />
    </div>
  );
}
