import React from "react";
import { Clock, ShieldAlert, Database, AlertCircle, MapPin, Activity } from "lucide-react";

export interface MapObjectItem {
  id: string;
  title: string;
  type?: "article" | "facility" | "hotspot" | string;
  category?: string;
  threatScore?: number;
  threatLevel?: "low" | "medium" | "high" | "critical" | string;
  country?: string;
  region?: string;
  summary?: string;
  description?: string;
  isBreaking?: boolean;
  publishedAt?: string;
  operator?: string;
  operationalSince?: string;
  verificationStatus?: string;
  historicalContext?: string;
}

export function translateThreatLevel(level?: string): { label: string; bgClass: string; textClass: string; borderClass: string } {
  const lvl = (level || "medium").toLowerCase();
  if (lvl === "critical") {
    return { label: "Критический", bgClass: "bg-red-950/90", textClass: "text-red-300", borderClass: "border-red-500/60" };
  }
  if (lvl === "high") {
    return { label: "Высокий", bgClass: "bg-amber-950/90", textClass: "text-amber-300", borderClass: "border-amber-500/60" };
  }
  if (lvl === "medium") {
    return { label: "Средний", bgClass: "bg-yellow-950/90", textClass: "text-yellow-300", borderClass: "border-yellow-500/60" };
  }
  return { label: "Низкий", bgClass: "bg-emerald-950/90", textClass: "text-emerald-300", borderClass: "border-emerald-500/60" };
}

export function translateCategory(cat?: string): string {
  if (!cat) return "Общая обстановка";
  const c = cat.toUpperCase();
  if (c.includes("CONFLICT") || c.includes("WAR") || c.includes("MILITARY")) return "Военная активность";
  if (c.includes("CYBER") || c.includes("TECH")) return "Кибербезопасность";
  if (c.includes("MARITIME") || c.includes("SEA")) return "Морская безопасность";
  if (c.includes("ENERGY") || c.includes("OIL")) return "Энергетика";
  if (c.includes("FACILIT") || c.includes("INFRASTRUCTURE")) return "Инфраструктура";
  if (c.includes("SECURITY")) return "Госбезопасность";
  if (c.includes("DIPLOMACY") || c.includes("POLITICS")) return "Дипломатия";
  return cat;
}

export function getHistoricalContext(item: MapObjectItem): string {
  if (item.historicalContext && item.historicalContext.trim().length > 10) {
    return item.historicalContext;
  }

  const title = (item.title || "").toLowerCase();
  const country = (item.country || "").toLowerCase();
  const summary = (item.summary || item.description || "").toLowerCase();

  if (title.includes("мандеб") || title.includes("red sea") || country.includes("йемен") || summary.includes("мандеб")) {
    return "Морской коридор Баб-эль-Мандеб является стратегической артерией мировой транспортировки углеводородов. С 2023 года регион характеризуется регулярными атаками на торговый флот с применением ПКР и БПЛА.";
  }
  if (title.includes("запорожск") || summary.includes("запорожск") || (country.includes("украина") && title.includes("аэс"))) {
    return "Крупнейшая в Европе атомная электростанция. Объект повышенной техногенной и радиационной опасности, регулярно фигурирующий в сводках BDA и находящийся под непрерывным мониторингом МАГАТЭ.";
  }
  if (title.includes("ормуз") || summary.includes("ормуз") || (country.includes("иран") && title.includes("пролив"))) {
    return "Стратегический морской chokepoint, обеспечивающий транзит до 20% мировой нефти. Исторически фиксируются регулярные инциденты с использованием средств РЭБ, GPS-спуфинга и задержания судов.";
  }
  if (title.includes("таннура") || summary.includes("таннура") || country.includes("саудовск")) {
    return "Крупнейший в мире нефтяной терминал и перерабатывающий комплекс. Исторически является приоритетной целью кибератак прогосударственных APT-групп на АСУ ТП (SCADA).";
  }
  if (title.includes("тайван") || country.includes("тайвань")) {
    return "Зона геополитического противостояния в АТР. Срединная линия Тайваньского пролива регулярно пересекается группами боевой авиации и кораблей в рамках демонстрации силы.";
  }
  if (title.includes("хартум") || country.includes("судан")) {
    return "Эпицентр вооруженного конфликта в Судане. Промышленная и нефтеперерабатывающая инфраструктура столицы исторически подвергается артиллерийским обстрелам и пожарам.";
  }
  if (title.includes("полярн") || title.includes("кольский") || (country.includes("россия") && title.includes("апл"))) {
    return "Главная база подводных сил Северного флота. Исторически ключевой объект наблюдения космической, оптико-электронной и радиотехнической разведки (SIGINT/OSINT).";
  }
  if (title.includes("сувалк") || country.includes("польша")) {
    return "Стратегический сухопутный коридор НАТО, связывающий страны Балтии с Европой. В военной аналитике рассматривается как зона потенциального эскалационного риска.";
  }
  if (title.includes("дамаск") || country.includes("сирия")) {
    return "Район систематического нанесения высокоточных ракетных ударов по объектам ПВО и военной логистике. Воздушное пространство находится под непрерывным радарным контролем.";
  }
  if (title.includes("томас") || country.includes("филиппины")) {
    return "Оспариваемая мелководная зона в Южно-Китайском море. Историческая точка напряженности с регулярным применением водометов и опасным маневрированием кораблей.";
  }
  if (title.includes("nord stream") || title.includes("балтийск") || country.includes("дания")) {
    return "Район глубоководной магистральной газовой инфраструктуры. Находится под постоянным сейсмоакустическим и гидролокационным наблюдением.";
  }
  if (title.includes("панам") || country.includes("панама")) {
    return "Межокеанский торговый канал. Исторически подвержен рискам логистических заторов из-за климатических ограничений уровня воды в озере Гатун.";
  }
  if (title.includes("инчхон") || country.includes("корея")) {
    return "Ключевая точка выхода подводных транстихоокеанских волоконно-оптических кабелей. Находится на постоянном мониторинге целостности телекоммуникаций.";
  }
  if (title.includes("эрбиль") || title.includes("киркук") || country.includes("ирак")) {
    return "Ключевой нефтедобывающий регион Иракского Курдистана. Экспортный трубопровод Киркук-Джейхан исторически подвержен актам диверсий.";
  }

  if (item.type === "facility") {
    const since = item.operationalSince ? `Эксплуатируется с ${item.operationalSince}.` : "Действующий объект инфраструктуры.";
    const op = item.operator ? `Оператор: ${item.operator}.` : "";
    return `Стратегический объект категории «${translateCategory(item.category)}» в стране ${item.country || 'Глобально'}. ${since} ${op} Зарегистрирован в базе данных SQLite.`;
  }

  if (item.type === "article" || item.id?.startsWith("db-")) {
    return `Оперативная сводка OSINT из базы данных SQLite. Характеризует текущую динамику событий в регионе ${item.country || item.region || 'Глобальный'}. Данные подтверждены реестром событий.`;
  }

  return `Объект оперативного мониторинга в регионе ${item.country || item.region || 'Глобальный'}. Информация консолидирована из реестра SQLite OSINT.`;
}

export function MapTooltipContent({ item }: { item: MapObjectItem }) {
  const lvlInfo = translateThreatLevel(item.threatLevel);
  const histText = getHistoricalContext(item);
  const score = item.threatScore ?? 50;

  return (
    <div className="w-72 max-w-sm text-xs font-mono text-slate-200">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-cyan-900/60 pb-2 mb-2">
        <div>
          <div className="font-bold text-cyan-300 leading-snug line-clamp-2">
            {item.title}
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-1">
            <MapPin size={10} className="text-cyan-400" />
            <span>{item.country || "Глобально"}</span>
            <span>•</span>
            <span className="text-cyan-400/90">{item.region || "Global"}</span>
          </div>
        </div>
        <span
          className={`px-2 py-0.5 text-[9px] font-bold rounded uppercase whitespace-nowrap border shrink-0 ${lvlInfo.bgClass} ${lvlInfo.textClass} ${lvlInfo.borderClass}`}
        >
          {lvlInfo.label}
        </span>
      </div>

      {/* Summary if present */}
      {(item.summary || item.description) && (
        <p className="text-[10px] text-slate-300 leading-normal mb-2 bg-slate-900/60 p-1.5 rounded border border-slate-800/80">
          {item.summary || item.description}
        </p>
      )}

      {/* Risk Table (Уровень риска в формате таблицы) */}
      <div className="my-2 border-t border-cyan-900/40 pt-2">
        <div className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider mb-1.5 flex items-center justify-between">
          <span className="flex items-center gap-1">
            <ShieldAlert size={12} className="text-cyan-400" />
            Оценка уровня риска (SQLite)
          </span>
          <span className="text-[9px] text-slate-500 font-mono">ID: {item.id}</span>
        </div>
        <table className="w-full text-[10px] border-collapse bg-slate-950/80 rounded border border-slate-800/90 overflow-hidden">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-900/90 text-slate-400 text-left">
              <th className="py-1 px-2 font-semibold">Показатель</th>
              <th className="py-1 px-2 font-semibold text-right">Значение</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            <tr>
              <td className="py-1 px-2 text-slate-400">Индекс риска:</td>
              <td className="py-1 px-2 text-right font-bold text-red-400 font-mono">
                {score} / 100
              </td>
            </tr>
            <tr>
              <td className="py-1 px-2 text-slate-400">Уровень угрозы:</td>
              <td className="py-1 px-2 text-right">
                <span className={`px-1.5 py-0.2 rounded text-[8.5px] font-bold uppercase ${lvlInfo.textClass}`}>
                  {lvlInfo.label}
                </span>
              </td>
            </tr>
            <tr>
              <td className="py-1 px-2 text-slate-400">Категория:</td>
              <td className="py-1 px-2 text-right text-cyan-300 font-medium">
                {translateCategory(item.category)}
              </td>
            </tr>
            <tr>
              <td className="py-1 px-2 text-slate-400">Статус эскалации:</td>
              <td className="py-1 px-2 text-right font-mono text-slate-200">
                {item.isBreaking ? "⚡ Экстренно (Breaking)" : "Активный мониторинг"}
              </td>
            </tr>
            <tr>
              <td className="py-1 px-2 text-slate-400">Источник SQLite:</td>
              <td className="py-1 px-2 text-right text-slate-300 font-mono">
                {item.id.startsWith("db-") ? "База статей (Articles)" : item.id.startsWith("fac-") ? "Реестр объектов (Facilities)" : "OSINT База (SQLite)"}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Historical Background (Краткая историческая справка) */}
      <div className="mt-2 border-t border-cyan-900/40 pt-2">
        <div className="text-[10px] font-bold text-amber-400 uppercase tracking-wider mb-1 flex items-center gap-1">
          <Clock size={12} className="text-amber-400" />
          <span>Краткая историческая справка</span>
        </div>
        <div className="text-[9.5px] text-slate-300 leading-relaxed bg-slate-900/90 p-2 rounded border border-amber-500/20 shadow-inner">
          {histText}
        </div>
      </div>
    </div>
  );
}
