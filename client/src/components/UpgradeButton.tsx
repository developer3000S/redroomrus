import { useState } from "react";
import { Shield, Zap, Database, Lock, CheckCircle2, Server, Radio, Cpu, X } from "lucide-react";

type Portal = "intel" | "orbit" | "sigint" | "contribute";

interface UpgradeButtonProps {
  portal?: Portal;
  variant?: "compact" | "icon-only";
  className?: string;
}

const UNLOCKED_SYSTEMS = [
  { icon: <Database className="w-4 h-4 text-cyan-400" />, label: "Локальная БД SQLite", desc: "Автономное хранение данных без сторонних облачных зависимостей (file:sqlite.db)" },
  { icon: <Zap className="w-4 h-4 text-amber-400" />, label: "Неограниченные лимиты", desc: "Сняты все квоты и ограничения на запросы, парсинг и ИИ-анализ" },
  { icon: <Radio className="w-4 h-4 text-emerald-400" />, label: "SIGINT & C4ISR Модули", desc: "Прямой доступ к радиоразведке, космическому мониторингу и графам связей" },
  { icon: <Cpu className="w-4 h-4 text-purple-400" />, label: "ИИ Анализ Gemini", desc: "Полная интеграция с Gemini API для автоматической верификации новостей" },
  { icon: <Shield className="w-4 h-4 text-red-400" />, label: "Суверенный Супер-Админ", desc: "Полные права доступа к CMS, управлению источниками и реестру объектов" },
];

export function UpgradeButton({ variant = "compact", className = "" }: UpgradeButtonProps) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setModalOpen(true)}
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded border border-emerald-500/40 bg-emerald-950/40 hover:bg-emerald-900/50 text-emerald-300 font-mono text-[10px] font-bold tracking-wider transition-all shadow-sm shadow-emerald-950/50 ${className}`}
        title="Sovereign Deployment Upgrade Active — Unrestricted SQLite Instance"
      >
        <Zap className="w-3 h-3 text-emerald-400 animate-pulse" />
        {variant !== "icon-only" && (
          <span>СУВЕРЕННЫЙ РЕЖИМ (SQLite)</span>
        )}
      </button>

      {modalOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="relative w-full max-w-lg bg-[#080d14] border border-emerald-500/50 rounded-lg shadow-2xl shadow-emerald-950/80 overflow-hidden font-mono">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-emerald-900/50 bg-emerald-950/30">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded bg-emerald-900/40 border border-emerald-600/50">
                  <Shield className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-emerald-200 tracking-wider">
                    SOVEREIGN DEPLOYMENT UPGRADE
                  </h3>
                  <p className="text-[10px] text-emerald-400/80">
                    Статус: СУВЕРЕННАЯ АВТОНОМНАЯ СИСТЕМА АКТИВИРОВАНА
                  </p>
                </div>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-white p-1 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-emerald-950/20 border border-emerald-800/30 rounded flex items-center gap-3 text-emerald-300">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                <p className="leading-relaxed">
                  Система работает в полностью разблокированном режиме{" "}
                  <strong className="text-white font-bold">"Sovereign Upgrade"</strong>. Все модули, квоты и права доступа активированы с использованием базы данных <strong className="text-cyan-300">SQLite</strong>.
                </p>
              </div>

              <div className="space-y-2.5">
                <p className="text-[11px] text-gray-400 uppercase tracking-widest font-semibold">
                  Подключенные функциональные блоки:
                </p>

                <div className="grid gap-2">
                  {UNLOCKED_SYSTEMS.map((sys, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded bg-slate-900/60 border border-slate-800 flex items-start gap-3 hover:border-emerald-500/30 transition-colors"
                    >
                      <div className="mt-0.5">{sys.icon}</div>
                      <div>
                        <div className="font-bold text-slate-200 text-[11px] flex items-center gap-1.5">
                          {sys.label}
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-950 border border-emerald-500/40 text-emerald-400 font-normal">
                            UNLOCKED
                          </span>
                        </div>
                        <div className="text-[10px] text-gray-400 mt-0.5 leading-snug">
                          {sys.desc}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Technical details footer */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-[10px] text-gray-400">
                <span className="flex items-center gap-1">
                  <Server className="w-3 h-3 text-cyan-400" /> DB Engine: SQLite (file:sqlite.db)
                </span>
                <span className="flex items-center gap-1">
                  <Lock className="w-3 h-3 text-emerald-400" /> Mode: Unrestricted Sovereign
                </span>
              </div>
            </div>

            {/* Footer action */}
            <div className="px-5 py-3 bg-slate-950 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 bg-emerald-900/60 hover:bg-emerald-800 border border-emerald-600/50 rounded text-emerald-100 font-bold text-xs uppercase tracking-wider transition-all"
              >
                ПРОДОЛЖИТЬ РАБОТУ
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
