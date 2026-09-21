import React, { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import {
  X, Bell, AlertTriangle, Info, Zap, TrendingUp, Shield, CheckCheck,
  Trash2, Search, Filter, ShieldAlert, Radio, Flame, ExternalLink,
  ChevronDown, ChevronUp, RefreshCw, Clock, Sparkles, FileSpreadsheet, FileText
} from "lucide-react";
import { toast } from "sonner";
import { TestCriticalToastButton } from "./CriticalEventToastNotifier";

export interface Notification {
  id: number;
  type: string;
  title: string;
  message: string | null;
  severity: string | null;
  region: string | null;
  latitude?: number | null;
  longitude?: number | null;
  isRead: boolean | null;
  createdAt: Date | string;
}

export function getNotificationCoordinates(notif: Notification): { latitude: number; longitude: number } {
  if (typeof notif.latitude === "number" && typeof notif.longitude === "number" && !isNaN(notif.latitude) && !isNaN(notif.longitude)) {
    return { latitude: notif.latitude, longitude: notif.longitude };
  }
  const text = ((notif.title || "") + " " + (notif.message || "") + " " + (notif.region || "")).toLowerCase();

  if (text.includes("red sea") || text.includes("bab-el-mandeb") || text.includes("yemen")) return { latitude: 13.6, longitude: 42.7 };
  if (text.includes("ras tanura") || text.includes("aramco") || text.includes("saudi")) return { latitude: 26.64, longitude: 50.16 };
  if (text.includes("zaporizhzhia") || text.includes("ukraine") || text.includes("kyiv")) return { latitude: 47.51, longitude: 34.58 };
  if (text.includes("gaza") || text.includes("palestine")) return { latitude: 31.52, longitude: 34.44 };
  if (text.includes("taiwan")) return { latitude: 24.2, longitude: 119.5 };
  if (text.includes("al-udeid") || text.includes("qatar")) return { latitude: 25.12, longitude: 51.31 };
  if (text.includes("mediterranean")) return { latitude: 34.5, longitude: 33.0 };
  if (text.includes("abqaiq")) return { latitude: 25.93, longitude: 49.67 };
  if (text.includes("hormuz") || text.includes("iran")) return { latitude: 26.56, longitude: 56.25 };
  if (text.includes("sudan")) return { latitude: 15.6, longitude: 32.53 };
  if (text.includes("suwalki") || text.includes("poland")) return { latitude: 54.2, longitude: 23.3 };
  if (text.includes("south china sea") || text.includes("philippines")) return { latitude: 9.75, longitude: 115.86 };
  if (text.includes("syria") || text.includes("damascus")) return { latitude: 33.41, longitude: 36.51 };
  if (text.includes("iraq")) return { latitude: 36.19, longitude: 44.01 };

  if (notif.region === "MENA") return { latitude: 26.0, longitude: 44.0 };
  if (notif.region === "Europe") return { latitude: 50.0, longitude: 15.0 };
  if (notif.region === "East Asia") return { latitude: 35.0, longitude: 115.0 };
  return { latitude: 25.0, longitude: 45.0 };
}

interface NotificationPanelProps {
  notifications?: Notification[];
  onClose: () => void;
  onExploreAlert?: (alert: Notification) => void;
  onSelectNotificationCoordinates?: (
    notif: Notification,
    coords: { latitude: number; longitude: number }
  ) => void;
}

const SEVERITY_THEMES: Record<string, {
  color: string;
  bg: string;
  border: string;
  badgeBg: string;
  icon: React.ReactNode;
}> = {
  critical: {
    color: "text-red-400",
    bg: "bg-red-950/40",
    border: "border-red-500/50",
    badgeBg: "bg-red-900/60 text-red-200 border-red-500/60",
    icon: <Flame size={14} className="text-red-400 animate-pulse" />,
  },
  warning: {
    color: "text-amber-400",
    bg: "bg-amber-950/30",
    border: "border-amber-500/40",
    badgeBg: "bg-amber-900/50 text-amber-200 border-amber-500/50",
    icon: <Zap size={14} className="text-amber-400" />,
  },
  info: {
    color: "text-cyan-400",
    bg: "bg-cyan-950/20",
    border: "border-cyan-500/30",
    badgeBg: "bg-cyan-900/40 text-cyan-200 border-cyan-500/40",
    icon: <Radio size={14} className="text-cyan-400" />,
  },
};

const TYPE_CONFIG: Record<string, { label: string; color: string }> = {
  breaking: { label: "СРОЧНЫЕ ДАННЫЕ", color: "text-red-400" },
  facility_attack: { label: "АЛЕРТ ОБЪЕКТА", color: "text-amber-400" },
  critical_event: { label: "КРИТИЧЕСКОЕ СОБЫТИЕ", color: "text-red-300" },
  trending: { label: "РАСТУЩИЙ РИСК", color: "text-cyan-300" },
  system: { label: "СИСТЕМА SIGINT", color: "text-slate-400" },
};

export default function NotificationPanel({
  notifications: initialNotifs,
  onClose,
  onExploreAlert,
  onSelectNotificationCoordinates,
}: NotificationPanelProps) {
  // Queries & Mutations
  const { data: dbNotifs, refetch, isLoading } = trpc.notifications.list.useQuery(undefined, {
    refetchInterval: 12000,
  });

  const markReadMutation = trpc.notifications.markRead.useMutation();
  const markAllReadMutation = trpc.notifications.markAllRead.useMutation();
  const clearAllMutation = trpc.notifications.clearAll.useMutation();
  const createNotifMutation = trpc.notifications.create.useMutation();

  const utils = trpc.useUtils();

  // Combine query data or fallback
  const notifications = dbNotifs ?? initialNotifs ?? [];

  // Local state
  const [filterSeverity, setFilterSeverity] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [expandedId, setExpandedId] = useState<number | null>(null);

  // Compute counts
  const unreadList = useMemo(() => notifications.filter((n) => !n.isRead), [notifications]);
  const criticalList = useMemo(
    () => notifications.filter((n) => n.severity === "critical" && !n.isRead),
    [notifications]
  );

  // Filtered notifications
  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      // Filter severity
      if (filterSeverity === "UNREAD" && n.isRead) return false;
      if (filterSeverity === "CRITICAL" && n.severity !== "critical") return false;
      if (filterSeverity === "WARNING" && n.severity !== "warning") return false;
      if (filterSeverity === "INFO" && n.severity !== "info") return false;

      // Filter search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = n.title.toLowerCase().includes(q);
        const matchesMsg = n.message?.toLowerCase().includes(q);
        const matchesRegion = n.region?.toLowerCase().includes(q);
        if (!matchesTitle && !matchesMsg && !matchesRegion) return false;
      }

      return true;
    });
  }, [notifications, filterSeverity, searchQuery]);

  // Actions
  const handleMarkRead = async (id: number) => {
    try {
      await markReadMutation.mutateAsync({ id });
      utils.notifications.list.invalidate();
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllReadMutation.mutateAsync();
      utils.notifications.list.invalidate();
      toast.success("All threat alerts marked as read");
    } catch {
      toast.error("Failed to mark all as read");
    }
  };

  const handleClearAll = async () => {
    try {
      await clearAllMutation.mutateAsync();
      utils.notifications.list.invalidate();
      toast.success("Threat notification log cleared");
    } catch {
      toast.error("Failed to clear notification log");
    }
  };

  const handleSimulateAlert = async () => {
    const alertTypes = [
      {
        type: "breaking",
        severity: "critical",
        title: "CRITICAL MISSILE DETECTED: Eastern Mediterranean Patrol Zone",
        message: "Satellite telemetry confirmed active tactical trajectory over maritime flight corridor. Defense interceptors on launch standby.",
        region: "MENA",
      },
      {
        type: "facility_attack",
        severity: "critical",
        title: "Aramco Abqaiq Substation SCADA Probe Alert",
        message: "Zero-day payload probing primary industrial controller network. Automated defensive air-gap active.",
        region: "MENA",
      },
      {
        type: "critical_event",
        severity: "warning",
        title: "Bab-el-Mandeb Strait GPS Jamming Surge",
        message: "24 commercial vessels report AIS position drift and severe multi-band satellite signal attenuation.",
        region: "MENA",
      },
    ];

    const chosen = alertTypes[Math.floor(Math.random() * alertTypes.length)];

    try {
      await createNotifMutation.mutateAsync(chosen as any);
      utils.notifications.list.invalidate();
      toast.error(`NEW THREAT ALERT TRIGGERED`, {
        description: chosen.title,
        duration: 4000,
      });
    } catch {
      toast.error("Failed to inject simulation alert");
    }
  };

  // Export Notifications
  const handleExportCSV = () => {
    const headers = ["ID", "Заголовок", "Сообщение", "Важность", "Регион", "Широта", "Долгота", "Статус прочтения", "Дата и время"];
    const rows = filteredNotifications.map((n) => {
      const coords = getNotificationCoordinates(n);
      return [
        n.id,
        `"${(n.title || "").replace(/"/g, '""')}"`,
        `"${(n.message || "").replace(/"/g, '""')}"`,
        (n.severity || "info").toUpperCase(),
        `"${n.region || "Global"}"`,
        coords.latitude,
        coords.longitude,
        n.isRead ? "Прочитано" : "Новое",
        `"${new Date(n.createdAt).toLocaleString("ru-RU")}"`,
      ];
    });

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Threat_Notifications_Export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("CSV файл с уведомлениями экспортирован");
  };

  const handleExportPDF = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const nowStr = new Date().toLocaleString("ru-RU");
    const rowsHtml = filteredNotifications.map((n, i) => {
      const coords = getNotificationCoordinates(n);
      return `
        <tr style="border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 8px; font-weight: bold; font-family: monospace;">${i + 1}</td>
          <td style="padding: 8px;">
            <div style="font-weight: 600; color: #0f172a; font-size: 12px;">${n.title}</div>
            <div style="font-size: 10px; color: #64748b; margin-top: 2px;">${n.message || ""}</div>
          </td>
          <td style="padding: 8px;">
            <span style="display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: bold; background: ${
              n.severity === "critical" ? "#ffe4e6; color: #e11d48;" :
              n.severity === "warning" ? "#fef3c7; color: #d97706;" :
              "#e0f2fe; color: #0284c7;"
            }">${(n.severity || "INFO").toUpperCase()}</span>
          </td>
          <td style="padding: 8px; font-size: 11px;">${n.region || "Глобально"}</td>
          <td style="padding: 8px; font-family: monospace; font-size: 11px;">${coords.latitude.toFixed(3)}°, ${coords.longitude.toFixed(3)}°</td>
          <td style="padding: 8px; font-size: 10px; color: #64748b;">${new Date(n.createdAt).toLocaleString("ru-RU")}</td>
        </tr>
      `;
    }).join("");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>OSINT Threat Notifications Export</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 24px; color: #1e293b; background: #fff; }
            .header { border-bottom: 2px solid #0284c7; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
            .title { font-size: 20px; font-weight: bold; color: #0f172a; text-transform: uppercase; }
            .subtitle { font-size: 12px; color: #64748b; margin-top: 4px; }
            .meta-box { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; background: #f8fafc; padding: 12px 16px; border-radius: 6px; border: 1px solid #e2e8f0; margin-bottom: 20px; font-size: 12px; }
            .meta-item strong { display: block; color: #64748b; font-size: 10px; text-transform: uppercase; }
            .meta-item span { font-size: 15px; font-weight: bold; color: #0284c7; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 10px; }
            th { background: #0f172a; color: #fff; text-align: left; padding: 10px 8px; font-size: 10px; text-transform: uppercase; }
            @media print {
              body { margin: 0; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="title">ОТЧЕТ УВЕДОМЛЕНИЙ ОБ УГРОЗАХ И АЛЕРТАХ OSINT</div>
              <div class="subtitle">Сводный лог системных оповещений и гео-событий</div>
            </div>
            <div class="no-print">
              <button onclick="window.print()" style="padding: 8px 16px; background: #0284c7; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: bold; font-size: 12px;">Печать / PDF</button>
            </div>
          </div>

          <div class="meta-box">
            <div class="meta-item">
              <strong>Всего алерт-сообщений</strong>
              <span>${filteredNotifications.length}</span>
            </div>
            <div class="meta-item">
              <strong>Критический приоритет</strong>
              <span style="color: #e11d48;">${criticalList.length}</span>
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
                <th>Заголовок & Сообщение</th>
                <th style="width: 100px;">Важность</th>
                <th style="width: 100px;">Регион</th>
                <th style="width: 120px;">Гео-координаты</th>
                <th style="width: 130px;">Время фиксации</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Helper relative time
  const formatTimeAgo = (dateInput: Date | string) => {
    const date = new Date(dateInput);
    const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
    if (diffSec < 60) return `${diffSec} сек назад`;
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)} мин назад`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} ч назад`;
    return date.toLocaleDateString();
  };

  return (
    <div className="fixed top-14 right-0 w-96 h-[calc(100vh-3.5rem)] z-50 flex flex-col bg-[#080c15]/98 text-slate-100 border-l border-cyan-900/40 shadow-2xl backdrop-blur-md font-mono select-none">
      {/* ─── Panel Header ─────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-3.5 py-3 border-b border-cyan-900/40 bg-[#0c1220]/90">
        <div className="flex items-center gap-2">
          <div className="relative flex items-center justify-center w-6 h-6 rounded bg-red-950/80 border border-red-500/50">
            <ShieldAlert size={14} className="text-red-400 animate-pulse" />
            {criticalList.length > 0 && (
              <div className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-cyan-400 font-orbitron tracking-wider">
                УВЕДОМЛЕНИЯ И АЛЕРТЫ
              </span>
              {unreadList.length > 0 && (
                <span className="px-1.5 py-0.2 text-[9px] font-bold rounded-full bg-red-600 text-white animate-pulse">
                  {unreadList.length} НОВЫХ
                </span>
              )}
            </div>
            <div className="text-[9px] text-slate-400 flex items-center gap-2">
              <span>МОНИТОРЫ: <strong className="text-cyan-300">{notifications.length}</strong></span>
              <span>•</span>
              <span>КРИТИЧЕСКИХ: <strong className="text-red-400">{criticalList.length}</strong></span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => refetch()}
            className="p-1 text-slate-400 hover:text-cyan-300 rounded hover:bg-slate-800 transition-colors"
            title="Обновить поток уведомлений"
          >
            <RefreshCw size={13} className={isLoading ? "animate-spin text-cyan-400" : ""} />
          </button>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-red-400 rounded hover:bg-slate-800 transition-colors"
            title="Закрыть панель"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* ─── Search & Quick Action Toolbar ───────────────────────────────── */}
      <div className="p-2.5 bg-[#090e1a]/95 border-b border-cyan-900/30 space-y-2">
        {/* Search Bar */}
        <div className="relative flex items-center">
          <Search className="absolute left-2.5 w-3 h-3 text-slate-400" />
          <input
            type="text"
            placeholder="Поиск алертов по ключевым словам..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-7 py-1 text-[10px] bg-slate-900/80 border border-cyan-900/40 rounded text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2 text-slate-400 hover:text-slate-200"
            >
              <X size={10} />
            </button>
          )}
        </div>

        {/* Severity Filter Tabs */}
        <div className="flex items-center justify-between text-[9px]">
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
            {[
              { id: "ALL", label: "ВСЕ" },
              { id: "UNREAD", label: `НОВЫЕ (${unreadList.length})` },
              { id: "CRITICAL", label: "КРИТИЧЕСКИЕ", color: "text-red-400" },
              { id: "WARNING", label: "ПРЕДУПРЕЖДЕНИЯ", color: "text-amber-400" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterSeverity(tab.id)}
                className={`px-2 py-0.5 rounded border font-bold transition-all whitespace-nowrap ${
                  filterSeverity === tab.id
                    ? "bg-cyan-950 text-cyan-300 border-cyan-500/60"
                    : "bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200"
                }`}
              >
                <span className={tab.color}>{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Action Icons */}
          <div className="flex items-center gap-1 pl-1 shrink-0">
            <TestCriticalToastButton className="py-0.5 text-[8px] px-1.5" />
            <button
              onClick={handleExportCSV}
              className="p-1 text-slate-400 hover:text-emerald-400 rounded hover:bg-slate-800 transition-colors"
              title="Экспорт уведомлений в CSV"
            >
              <FileSpreadsheet size={13} />
            </button>
            <button
              onClick={handleExportPDF}
              className="p-1 text-slate-400 hover:text-sky-400 rounded hover:bg-slate-800 transition-colors"
              title="Экспорт отчета уведомлений в PDF"
            >
              <FileText size={13} />
            </button>
            <button
              onClick={handleMarkAllRead}
              className="p-1 text-slate-400 hover:text-cyan-300 rounded hover:bg-slate-800"
              title="Отметить все как прочитанные"
            >
              <CheckCheck size={13} />
            </button>
            <button
              onClick={handleClearAll}
              className="p-1 text-slate-400 hover:text-red-400 rounded hover:bg-slate-800"
              title="Очистить историю уведомлений"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* ─── Scrollable Notification List ───────────────────────────────── */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2 scrollbar-thin scrollbar-thumb-cyan-900/50">
        {filteredNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-center text-slate-500 text-xs p-4 space-y-2">
            <Bell size={28} className="opacity-30 text-cyan-400" />
            <p className="font-bold text-slate-400">НЕТ АКТИВНЫХ АЛЕРТОВ</p>
            <p className="text-[10px] text-slate-500 max-w-xs">
              В этой категории нет уведомлений или измените параметры поиска.
            </p>
          </div>
        ) : (
          filteredNotifications.map((notif) => {
            const severity = notif.severity ?? "info";
            const theme = SEVERITY_THEMES[severity] ?? SEVERITY_THEMES.info;
            const typeConfig = TYPE_CONFIG[notif.type] ?? TYPE_CONFIG.system;
            const isExpanded = expandedId === notif.id;
            const coords = getNotificationCoordinates(notif);

            return (
              <div
                key={notif.id}
                className={`group relative p-2.5 rounded border transition-all duration-200 cursor-pointer ${
                  theme.bg
                } ${theme.border} ${
                  !notif.isRead
                    ? "shadow-md shadow-red-950/20 ring-1 ring-cyan-500/20"
                    : "opacity-75 hover:opacity-100"
                }`}
                onClick={() => {
                  if (!notif.isRead) handleMarkRead(notif.id);
                  setExpandedId(isExpanded ? null : notif.id);
                  if (onSelectNotificationCoordinates) {
                    onSelectNotificationCoordinates(notif, coords);
                  }
                }}
              >
                {/* Unread Accent Indicator */}
                {!notif.isRead && (
                  <div className="absolute top-2.5 left-1 w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
                )}

                {/* Top Item Meta Header */}
                <div className="flex items-center justify-between gap-2 mb-1.5 pl-1.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {theme.icon}
                    <span className={`text-[9px] font-bold ${typeConfig.color}`}>
                      {typeConfig.label}
                    </span>
                    {notif.region && (
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-slate-900 border border-slate-700/80 text-slate-300">
                        {notif.region}
                      </span>
                    )}
                    <span className="text-[8px] font-mono px-1 py-0.2 rounded bg-cyan-950/80 border border-cyan-500/30 text-cyan-300">
                      📍 {coords.latitude.toFixed(1)}°, {coords.longitude.toFixed(1)}°
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] text-slate-400 flex items-center gap-1">
                      <Clock size={9} />
                      {formatTimeAgo(notif.createdAt)}
                    </span>
                    {isExpanded ? (
                      <ChevronUp size={12} className="text-slate-400" />
                    ) : (
                      <ChevronDown size={12} className="text-slate-400" />
                    )}
                  </div>
                </div>

                {/* Title */}
                <h4
                  className={`text-xs font-bold leading-snug pl-1.5 ${
                    !notif.isRead ? "text-slate-100 font-semibold" : "text-slate-300"
                  }`}
                >
                  {notif.title}
                </h4>

                {/* Message Body */}
                {notif.message && (
                  <p
                    className={`text-[10px] text-slate-300 mt-1 pl-1.5 leading-relaxed ${
                      isExpanded ? "block" : "line-clamp-2 text-slate-400"
                    }`}
                  >
                    {notif.message}
                  </p>
                )}

                {/* Expanded Action Toolbar */}
                {isExpanded && (
                  <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between pl-1.5 text-[9px] gap-1 flex-wrap">
                    <span className="text-slate-400">
                      ПРИОРИТЕТ: <strong className={theme.color}>{severity.toUpperCase()}</strong>
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onSelectNotificationCoordinates) {
                            onSelectNotificationCoordinates(notif, coords);
                          }
                          toast.info(`Цель центрирована на карте: ${coords.latitude.toFixed(2)}°, ${coords.longitude.toFixed(2)}°`);
                        }}
                        className="flex items-center gap-1 px-2 py-1 rounded bg-amber-950/80 text-amber-300 border border-amber-500/50 hover:bg-amber-900 font-bold transition-colors"
                      >
                        <span>ЦЕНТРИРОВАТЬ</span>
                        <Radio size={10} />
                      </button>

                      {onExploreAlert && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onExploreAlert(notif);
                          }}
                          className="flex items-center gap-1 px-2 py-1 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/50 hover:bg-cyan-900 font-bold transition-colors"
                        >
                          <span>ИССЛЕДОВАТЬ</span>
                          <ExternalLink size={10} />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* ─── Bottom Footer & Simulation Trigger ─────────────────────────── */}
      <div className="p-2.5 border-t border-cyan-900/40 bg-[#0c1220]/95 flex items-center justify-between text-[9px] text-slate-400">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          <span>SIGINT LIVE FEED ACTIVE</span>
        </div>

        <button
          onClick={handleSimulateAlert}
          className="flex items-center gap-1 px-2 py-1 rounded bg-red-950/80 text-red-300 border border-red-500/50 hover:bg-red-900 font-bold transition-all text-[9px]"
          title="Inject tactical simulated alert into live telemetry stream"
        >
          <Sparkles size={11} className="text-red-400" />
          <span>SIMULATE THREAT</span>
        </button>
      </div>
    </div>
  );
}
