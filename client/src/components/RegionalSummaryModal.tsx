import React, { useEffect } from "react";
import {
  X, Sparkles, FileText, Printer, Copy, Check, RefreshCw, AlertTriangle,
  ShieldAlert, Radio, Database, Globe, TrendingUp, Layers, CheckCircle2, ChevronRight
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface RegionalSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  region?: string;
  country?: string;
}

export default function RegionalSummaryModal({
  isOpen,
  onClose,
  region = "Global",
  country
}: RegionalSummaryModalProps) {
  const [copied, setCopied] = React.useState(false);

  const generateMutation = trpc.intel.generateRegionalSummary.useMutation();

  const handleFetchSummary = () => {
    generateMutation.mutate({
      region: region !== "Global" ? region : undefined,
      country: country || undefined,
      hours: 168,
    });
  };

  useEffect(() => {
    if (isOpen) {
      handleFetchSummary();
    }
  }, [isOpen, region, country]);

  if (!isOpen) return null;

  const data = generateMutation.data;
  const isLoading = generateMutation.isPending;

  const handleCopyText = () => {
    if (!data) return;
    const text = `
==================================================
ОПЕРАТИВНО-АНАЛИТИЧЕСКАЯ СВОДКА OSINT / C4ISR
Регион: ${data.regionName}
ID Отчета: ${data.reportId}
Дата формирования: ${new Date(data.generatedAt).toLocaleString("ru-RU")}
Период: ${data.timeframe}
Индекс угрозы: ${data.threatScore}/100 (${data.threatLevelLabel})
==================================================

КРАТКОЕ РЕЗЮМЕ:
${data.executiveSummary}

КЛЮЧЕВЫЕ СОБЫТИЯ И ИНЦИДЕНТЫ:
${(data.keyEvents || []).map((e: any, i: number) => `${i + 1}. [${e.category.toUpperCase()}] ${e.title}\n   Воздействие: ${e.impact}`).join("\n")}

ОЦЕНКА ИНФРАСТРУКТУРЫ:
${data.facilitiesStatusSummary}

ОПЕРАТИВНЫЙ ПРОГНОЗ (24-72 ч):
${data.strategicForecast}

РЕКОМЕНДАЦИИ И МЕРЫ РЕАГИРОВАНИЯ:
${(data.actionableRecommendations || []).map((r: string, i: number) => `• ${r}`).join("\n")}
    `.trim();

    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Текст сводки скопирован в буфер обмена");
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    if (!data) return;
    const printWin = window.open("", "_blank");
    if (!printWin) return;

    printWin.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Сводка по региону - ${data.regionName}</title>
          <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; margin: 30px; color: #0f172a; line-height: 1.5; }
            .header { border-bottom: 3px solid #0284c7; padding-bottom: 15px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
            .title { font-size: 22px; font-weight: bold; text-transform: uppercase; color: #0f172a; }
            .subtitle { font-size: 13px; color: #64748b; margin-top: 4px; }
            .badge { display: inline-block; padding: 4px 10px; border-radius: 4px; font-weight: bold; font-size: 12px; text-transform: uppercase; }
            .badge-critical { background: #ffe4e6; color: #e11d48; }
            .badge-high { background: #fef3c7; color: #d97706; }
            .badge-medium { background: #e0f2fe; color: #0284c7; }
            .section { margin-bottom: 20px; padding: 15px; background: #f8fafc; border-left: 4px solid #0284c7; border-radius: 4px; }
            .section-title { font-size: 14px; font-weight: bold; text-transform: uppercase; color: #1e293b; margin-bottom: 8px; }
            .event-card { background: #fff; border: 1px solid #e2e8f0; padding: 10px; margin-bottom: 8px; border-radius: 4px; }
            ul { margin: 0; padding-left: 20px; }
            li { margin-bottom: 6px; }
            @media print { .no-print { display: none; } }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="title">${data.reportTitle}</div>
              <div class="subtitle">Идентификатор: ${data.reportId} | Дата: ${new Date(data.generatedAt).toLocaleString("ru-RU")}</div>
            </div>
            <div class="no-print">
              <button onclick="window.print()" style="padding: 8px 16px; background: #0284c7; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Печать / Сохранить в PDF</button>
            </div>
          </div>

          <div style="display: flex; gap: 20px; margin-bottom: 20px;">
            <div style="flex: 1; background: #f1f5f9; padding: 12px; border-radius: 4px;">
              <div style="font-size: 11px; color: #64748b; text-transform: uppercase;">Индекс Угрозы</div>
              <div style="font-size: 24px; font-weight: bold; color: #0f172a;">${data.threatScore} / 100 <span class="badge badge-${data.threatScore >= 75 ? 'critical' : data.threatScore >= 50 ? 'high' : 'medium'}">${data.threatLevelLabel}</span></div>
            </div>
            <div style="flex: 2; background: #f1f5f9; padding: 12px; border-radius: 4px; font-size: 12px;">
              <div><strong>Проанализировано SQLite данных:</strong> ${data.dataPointsAnalyzed?.articlesCount || 0} новостей / ${data.dataPointsAnalyzed?.facilitiesCount || 0} объектов / ${data.dataPointsAnalyzed?.alertsCount || 0} алертов</div>
              <div><strong>Период:</strong> ${data.timeframe}</div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Аналитическое Резюме Обстановки</div>
            <div>${data.executiveSummary}</div>
          </div>

          <div class="section">
            <div class="section-title">Ключевые События и Инциденты</div>
            ${(data.keyEvents || []).map((e: any) => `
              <div class="event-card">
                <strong>[${e.category}] ${e.title}</strong>
                <div style="font-size: 12px; color: #475569; margin-top: 4px;">${e.impact}</div>
              </div>
            `).join("")}
          </div>

          <div class="section">
            <div class="section-title">Состояние Ключевой Инфраструктуры</div>
            <div>${data.facilitiesStatusSummary}</div>
          </div>

          <div class="section">
            <div class="section-title">Оперативный Прогноз (24-72 ч)</div>
            <div>${data.strategicForecast}</div>
          </div>

          <div class="section">
            <div class="section-title">Рекомендации и Меры Реагирования</div>
            <ul>
              ${(data.actionableRecommendations || []).map((r: string) => `<li>${r}</li>`).join("")}
            </ul>
          </div>
        </body>
      </html>
    `);
    printWin.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-slate-950 border border-cyan-500/40 rounded-xl shadow-2xl overflow-hidden flex flex-col font-sans text-slate-100">
        
        {/* Header */}
        <div className="p-4 border-b border-cyan-900/60 bg-slate-900/90 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-cyan-950/80 border border-cyan-500/50 text-cyan-400">
              <Sparkles size={18} className="animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold tracking-wider text-cyan-300 uppercase font-orbitron">
                  Сводка по региону: {country || region}
                </h3>
                <span className="px-2 py-0.5 text-[9px] font-mono font-bold rounded bg-cyan-900/60 text-cyan-300 border border-cyan-700/50">
                  SQLite AI SITREP
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Автоматическая генерация ситуационного отчета на основе данных разведки
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleFetchSummary}
              disabled={isLoading}
              className="p-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors disabled:opacity-50"
              title="Обновить сводку"
            >
              <RefreshCw size={15} className={isLoading ? "animate-spin text-cyan-400" : ""} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded bg-slate-800 hover:bg-red-900/60 text-slate-400 hover:text-white transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-5 scrollbar-thin scrollbar-thumb-cyan-900">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-4">
              <div className="relative flex items-center justify-center">
                <div className="w-16 h-16 rounded-full border-2 border-cyan-500/20 border-t-cyan-400 animate-spin" />
                <Sparkles size={24} className="absolute text-cyan-400 animate-pulse" />
              </div>
              <div className="text-center space-y-1">
                <p className="text-xs font-bold font-orbitron text-cyan-400 tracking-widest uppercase">
                  Анализ данных SQLite и синхронизация ИИ...
                </p>
                <p className="text-[11px] text-slate-500">
                  Извлечение статей, объектов и алертов для региона {country || region}
                </p>
              </div>
            </div>
          ) : data ? (
            <>
              {/* Meta Stats Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Threat Score Card */}
                <div className="p-3.5 rounded-lg bg-slate-900/80 border border-cyan-900/50 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
                      Уровень угрозы
                    </span>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-2xl font-black font-orbitron text-cyan-400">
                        {data.threatScore}
                      </span>
                      <span className="text-xs text-slate-500">/ 100</span>
                    </div>
                  </div>
                  <span className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${
                    data.threatScore >= 75
                      ? "bg-red-950 text-red-400 border border-red-800"
                      : data.threatScore >= 50
                      ? "bg-amber-950 text-amber-400 border border-amber-800"
                      : "bg-cyan-950 text-cyan-300 border border-cyan-800"
                  }`}>
                    {data.threatLevelLabel}
                  </span>
                </div>

                {/* Analyzed Data Stats */}
                <div className="p-3.5 rounded-lg bg-slate-900/80 border border-cyan-900/50 flex flex-col justify-center">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1">
                    Данные SQLite в анализе
                  </span>
                  <div className="flex items-center gap-3 text-[11px] font-mono text-slate-300">
                    <span className="flex items-center gap-1">
                      <FileText size={12} className="text-cyan-400" />
                      <strong>{data.dataPointsAnalyzed?.articlesCount || 0}</strong> новостей
                    </span>
                    <span className="flex items-center gap-1">
                      <Database size={12} className="text-emerald-400" />
                      <strong>{data.dataPointsAnalyzed?.facilitiesCount || 0}</strong> объектов
                    </span>
                  </div>
                </div>

                {/* ID & Date */}
                <div className="p-3.5 rounded-lg bg-slate-900/80 border border-cyan-900/50 flex flex-col justify-center">
                  <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1">
                    Идентификатор отчета
                  </span>
                  <span className="text-xs font-mono font-bold text-cyan-300 truncate">
                    {data.reportId}
                  </span>
                  <span className="text-[10px] text-slate-500 mt-0.5">
                    {new Date(data.generatedAt).toLocaleString("ru-RU")}
                  </span>
                </div>
              </div>

              {/* Executive Summary */}
              <div className="p-4 rounded-lg bg-slate-900/60 border border-cyan-800/40 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold font-orbitron text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Radio size={13} className="text-cyan-400" />
                    Аналитическое резюме обстановки
                  </h4>
                  <span className="text-[10px] text-slate-500 font-mono">{data.timeframe}</span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  {data.executiveSummary}
                </p>
              </div>

              {/* Key Events & Incidents */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold font-orbitron text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <AlertTriangle size={13} className="text-amber-400" />
                  Ключевые события и инциденты ({data.keyEvents?.length || 0})
                </h4>
                <div className="grid grid-cols-1 gap-2">
                  {(data.keyEvents || []).map((evt: any, idx: number) => (
                    <div
                      key={idx}
                      className="p-3 rounded bg-slate-900/90 border border-slate-800 hover:border-cyan-800/60 transition-colors flex flex-col gap-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                          <ChevronRight size={13} className="text-cyan-400" />
                          {evt.title}
                        </span>
                        <span className={`px-2 py-0.5 text-[9px] font-mono rounded font-bold uppercase ${
                          evt.severity === "critical" ? "bg-red-950 text-red-400 border border-red-800" :
                          evt.severity === "high" ? "bg-amber-950 text-amber-400 border border-amber-800" :
                          "bg-slate-800 text-slate-300"
                        }`}>
                          {evt.category}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 pl-4">
                        {evt.impact}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Facilities & Infrastructure Status */}
              <div className="p-3.5 rounded bg-slate-900/40 border border-slate-800 space-y-1.5">
                <h4 className="text-xs font-bold font-orbitron text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldAlert size={13} />
                  Статус ключевой инфраструктуры
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {data.facilitiesStatusSummary}
                </p>
              </div>

              {/* Forecast */}
              <div className="p-3.5 rounded bg-slate-900/40 border border-slate-800 space-y-1.5">
                <h4 className="text-xs font-bold font-orbitron text-sky-400 uppercase tracking-wider flex items-center gap-1.5">
                  <TrendingUp size={13} />
                  Оперативный прогноз (24–72 часа)
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {data.strategicForecast}
                </p>
              </div>

              {/* Recommendations */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold font-orbitron text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 size={13} />
                  Рекомендации и меры реагирования
                </h4>
                <div className="space-y-1.5">
                  {(data.actionableRecommendations || []).map((rec: string, idx: number) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-slate-300 bg-slate-900/60 p-2.5 rounded border border-slate-800/80">
                      <span className="text-cyan-400 font-bold font-mono text-[10px] pt-0.5">0{idx + 1}.</span>
                      <span>{rec}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-12 text-slate-500 text-xs">
              Не удалось загрузить данные сводки. Попробуйте обновить.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-cyan-900/60 bg-slate-900/90 flex items-center justify-between shrink-0">
          <div className="text-[10px] text-slate-500 font-mono">
            Обозреватель разведданных Redroom OSINT v1.0
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyText}
              disabled={!data || isLoading}
              className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
              <span>{copied ? "Скопировано" : "Копировать"}</span>
            </button>

            <button
              onClick={handlePrint}
              disabled={!data || isLoading}
              className="px-3 py-1.5 rounded bg-cyan-900 hover:bg-cyan-800 text-cyan-200 border border-cyan-700 text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <Printer size={14} />
              <span>Печать / PDF</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
