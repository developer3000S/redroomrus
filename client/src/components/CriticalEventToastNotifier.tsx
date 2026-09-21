import React, { useEffect, useRef, useState, useCallback } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { ShieldAlert, MapPin, ExternalLink, X, Volume2, VolumeX, Radio, Sparkles, AlertTriangle } from "lucide-react";
import { Notification, getNotificationCoordinates } from "./NotificationPanel";

// Web Audio API Tacical Alert Chime
function playAlertSound() {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    if (ctx.state === "suspended") {
      ctx.resume();
    }

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = "sawtooth";
    osc2.type = "sine";

    osc1.frequency.setValueAtTime(880, ctx.currentTime); // A5
    osc1.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.12);

    osc2.frequency.setValueAtTime(440, ctx.currentTime);
    osc2.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.12);

    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(ctx.currentTime);
    osc2.start(ctx.currentTime);
    osc1.stop(ctx.currentTime + 0.25);
    osc2.stop(ctx.currentTime + 0.25);
  } catch (err) {
    // Audio Context blocked or unavailable
  }
}

export function showCriticalEventToast(
  notif: Partial<Notification> & { title: string },
  options?: { sound?: boolean }
) {
  const coords = getNotificationCoordinates(notif as Notification);
  const severity = (notif.severity || "critical").toLowerCase();
  const isCritical = severity === "critical" || severity === "high";

  if (options?.sound !== false) {
    playAlertSound();
  }

  toast.custom(
    (toastId) => (
      <div className="w-full max-w-md bg-slate-950/95 border-2 border-red-500/80 rounded-xl p-3.5 shadow-[0_0_30px_rgba(239,68,68,0.4)] backdrop-blur-md text-slate-100 font-mono relative overflow-hidden transition-all duration-300">
        {/* Animated Background Pulse Line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-600 via-amber-500 to-red-600 animate-pulse" />

        {/* Header Badge & Close */}
        <div className="flex items-center justify-between gap-2 mb-2 pb-1.5 border-b border-red-900/40">
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-950 text-red-300 border border-red-700/80 uppercase tracking-wider flex items-center gap-1">
              <ShieldAlert size={11} className="text-red-400" />
              {isCritical ? "КРИТИЧЕСКАЯ УГРОЗА" : "ВЫСОКИЙ РИСК"}
            </span>
            {notif.region && (
              <span className="text-[10px] text-slate-400 font-mono bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                {notif.region}
              </span>
            )}
          </div>

          <button
            onClick={() => toast.dismiss(toastId)}
            className="text-slate-400 hover:text-slate-100 transition-colors p-0.5 rounded hover:bg-slate-800"
            title="Закрыть"
          >
            <X size={14} />
          </button>
        </div>

        {/* Event Title */}
        <h4 className="text-xs font-bold text-slate-100 leading-snug mb-1 font-orbitron">
          {notif.title}
        </h4>

        {/* Event Message Summary */}
        {notif.message && (
          <p className="text-[11px] text-slate-300 line-clamp-2 leading-relaxed mb-2.5 font-sans">
            {notif.message}
          </p>
        )}

        {/* Location Coordinates & Action Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-[10px]">
          <div className="flex items-center gap-1 text-cyan-400">
            <MapPin size={11} />
            <span>
              {coords.latitude.toFixed(2)}° N, {coords.longitude.toFixed(2)}° E
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                window.dispatchEvent(
                  new CustomEvent("intel:navigate-coords", { detail: coords })
                );
                toast.dismiss(toastId);
              }}
              className="px-2 py-1 rounded bg-cyan-950 hover:bg-cyan-900 text-cyan-300 border border-cyan-700 font-bold transition-all flex items-center gap-1 hover:shadow-[0_0_10px_rgba(6,182,212,0.4)]"
            >
              <MapPin size={10} />
              На карте
            </button>

            <button
              onClick={() => {
                window.dispatchEvent(
                  new CustomEvent("intel:explore-article", { detail: notif.title })
                );
                toast.dismiss(toastId);
              }}
              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 font-medium transition-all flex items-center gap-1"
            >
              <ExternalLink size={10} />
              Исследовать
            </button>
          </div>
        </div>
      </div>
    ),
    {
      duration: 12000,
      position: "top-right",
    }
  );
}

export function CriticalEventToastNotifier() {
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    return localStorage.getItem("intel_toast_sound") !== "false";
  });
  const seenIdsRef = useRef<Set<number>>(new Set());
  const isInitialLoadRef = useRef<boolean>(true);

  // Fetch latest notifications periodically
  const { data: notifications } = trpc.notifications.list.useQuery(undefined, {
    refetchInterval: 12000,
  });

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    localStorage.setItem("intel_toast_sound", String(next));
    if (next) playAlertSound();
  };

  useEffect(() => {
    if (!notifications || notifications.length === 0) return;

    if (isInitialLoadRef.current) {
      // Mark initial notifications as seen so we don't spam popups on initial load
      notifications.forEach((n) => seenIdsRef.current.add(n.id));
      isInitialLoadRef.current = false;
      return;
    }

    // Check for any newly added critical/high severity notifications
    notifications.forEach((notif) => {
      if (!seenIdsRef.current.has(notif.id)) {
        seenIdsRef.current.add(notif.id);
        const severity = (notif.severity || "info").toLowerCase();
        if (severity === "critical" || severity === "high" || severity === "danger") {
          showCriticalEventToast(notif, { sound: soundEnabled });
        }
      }
    });
  }, [notifications, soundEnabled]);

  // Listen for window custom events to allow triggering toasts from anywhere in the app
  useEffect(() => {
    const handleCustomCriticalEvent = (e: CustomEvent) => {
      if (e.detail) {
        showCriticalEventToast(e.detail, { sound: soundEnabled });
      }
    };

    window.addEventListener("intel:trigger-critical-toast" as any, handleCustomCriticalEvent);
    return () => {
      window.removeEventListener("intel:trigger-critical-toast" as any, handleCustomCriticalEvent);
    };
  }, [soundEnabled]);

  return null; // Silent background notifier component
}

// Interactive Test Button trigger component to test critical toast popups
export function TestCriticalToastButton({ className = "" }: { className?: string }) {
  const triggerDemoToast = () => {
    const demoEvents = [
      {
        id: Date.now(),
        type: "incident",
        title: "КРИТИЧЕСКАЯ УГРОЗА: Перехват БПЛА над объектом Рас-Таннура",
        message: "Системы ПВО зафиксировали групповой налет дрон-камикадзе вблизи нефтяного терминала. Активирован режим повышенной боевой готовности.",
        severity: "critical",
        region: "MENA",
        latitude: 26.64,
        longitude: 50.16,
        isRead: false,
        createdAt: new Date(),
      },
      {
        id: Date.now() + 1,
        title: "СБОЙ СВЯЗИ: Потеря сигнала спутника над Запорожской АЭС",
        message: "Зафиксирована зона радиоэлектронного подавления GPS/GLONASS радиусом 85 км в районе Энергодара.",
        severity: "critical",
        region: "Europe",
        latitude: 47.51,
        longitude: 34.58,
        isRead: false,
        createdAt: new Date(),
      },
      {
        id: Date.now() + 2,
        title: "СИГНАЛ ТРЕВОГИ: Маневр боевой группы в Сувалкском коридоре",
        message: "Спутники Sentinel зафиксировали развертывание пусковых установок дивизиона Искандер-М в Калининградской области.",
        severity: "critical",
        region: "Europe",
        latitude: 54.20,
        longitude: 23.30,
        isRead: false,
        createdAt: new Date(),
      },
    ];

    const randomEvent = demoEvents[Math.floor(Math.random() * demoEvents.length)];
    showCriticalEventToast(randomEvent, { sound: true });
  };

  return (
    <button
      onClick={triggerDemoToast}
      className={`px-2.5 py-1 rounded text-xs font-mono font-bold bg-red-950/80 hover:bg-red-900 text-red-300 border border-red-700/80 transition-all flex items-center gap-1.5 shadow-[0_0_12px_rgba(239,68,68,0.3)] hover:shadow-[0_0_20px_rgba(239,68,68,0.6)] ${className}`}
      title="Симуляция поступления критического события для проверки Toaster"
    >
      <AlertTriangle size={12} className="text-red-400 animate-pulse" />
      <span>ТЕСТ УВЕДОМЛЕНИЯ</span>
    </button>
  );
}

export default CriticalEventToastNotifier;
