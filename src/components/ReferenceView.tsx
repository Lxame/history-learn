import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ExternalLink,
  Eye,
  EyeOff,
  Info,
  Search,
  X,
} from 'lucide-react';
import { ERAS, RULERS, SOURCE_URL } from '../data/rulers';
import type { EraId, ProgressMap, Ruler } from '../types/app';
import { formatRulerName, getMasteryStatus } from '../utils/gameLogic';

interface ReferenceViewProps {
  progress: ProgressMap;
}

const STATUS_DOT: Record<string, { color: string; title: string }> = {
  mastered: { color: 'bg-emerald-500', title: 'Выучен' },
  learning: { color: 'bg-amber-500', title: 'Изучается' },
  needs_review: { color: 'bg-rose-500', title: 'Нужно повторить' },
  unseen: { color: 'bg-stone-300 dark:bg-stone-700', title: 'Ещё не изучался' },
};

export function ReferenceView({ progress }: ReferenceViewProps) {
  const [query, setQuery] = useState('');
  const [eraFilter, setEraFilter] = useState<EraId | 'all'>('all');
  const [hideDates, setHideDates] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(() => new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return RULERS.filter((r) => {
      if (eraFilter !== 'all' && r.eraId !== eraFilter) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.years.toLowerCase().includes(q) ||
        r.role.toLowerCase().includes(q) ||
        r.tableSection.toLowerCase().includes(q)
      );
    });
  }, [eraFilter, query]);

  const sections = useMemo(() => {
    const map = new Map<string, Ruler[]>();
    for (const ruler of filtered) {
      const list = map.get(ruler.tableSection) ?? [];
      list.push(ruler);
      map.set(ruler.tableSection, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const toggleRow = (rulerId: string) => {
    if (hideDates && !revealedIds.has(rulerId)) {
      setRevealedIds((prev) => new Set(prev).add(rulerId));
      return;
    }
    setExpandedId((prev) => (prev === rulerId ? null : rulerId));
  };

  return (
    <div className="space-y-4">
      {/* Search + Hide Dates Controls */}
      <div className="space-y-2.5 rounded-2xl border border-stone-200 bg-white p-3.5 shadow-xs dark:border-stone-800 dark:bg-[#1f1c19]">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              inputMode="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск по имени, году или титулу..."
              className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pr-8 pl-9 text-sm outline-none transition focus:border-amber-800 focus:bg-white dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:focus:border-amber-500 dark:focus:bg-stone-950"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Очистить поиск"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-stone-400 hover:text-stone-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setHideDates((v) => !v);
              setRevealedIds(new Set());
            }}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              hideDates
                ? 'border-amber-800 bg-amber-900 text-white dark:border-amber-500 dark:bg-amber-600'
                : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700'
            }`}
          >
            {hideDates ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            <span>{hideDates ? 'Показать даты' : 'Скрыть даты'}</span>
          </button>
        </div>

        {/* Era Chips */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setEraFilter('all')}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
              eraFilter === 'all'
                ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700'
            }`}
          >
            Все ({RULERS.length})
          </button>
          {ERAS.map((era) => (
            <button
              key={era.id}
              type="button"
              onClick={() => setEraFilter(era.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                eraFilter === era.id
                  ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700'
              }`}
            >
              {era.shortTitle}
            </button>
          ))}
        </div>

        {hideDates && (
          <p className="text-xs text-amber-900 dark:text-amber-300">
            Режим самопроверки: нажмите на любого правителя, чтобы открыть его годы правления.
          </p>
        )}
      </div>

      {/* Grouped Chronological List */}
      {sections.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500 dark:border-stone-800 dark:bg-[#1f1c19]">
          Ничего не найдено по запросу «{query}».
        </div>
      ) : (
        <div className="space-y-4">
          {sections.map(([sectionTitle, items]) => (
            <section
              key={sectionTitle}
              className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-[#1f1c19]"
            >
              <header className="border-b border-stone-100 bg-stone-50/80 px-4 py-2.5 dark:border-stone-800 dark:bg-stone-900/60">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600 dark:text-stone-400">
                  {sectionTitle}
                </h3>
              </header>

              <ul className="divide-y divide-stone-100 dark:divide-stone-800/80">
                {items.map((ruler) => {
                  const status = getMasteryStatus(progress[ruler.id]);
                  const dot = STATUS_DOT[status];
                  const isDateHidden = hideDates && !revealedIds.has(ruler.id);
                  const isExpanded = expandedId === ruler.id;

                  return (
                    <li key={ruler.id}>
                      <button
                        type="button"
                        onClick={() => toggleRow(ruler.id)}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-stone-50/80 dark:hover:bg-stone-800/40"
                      >
                        <div className="flex w-8 shrink-0 flex-col items-center gap-1">
                          <span className="text-xs font-bold text-stone-400">
                            {ruler.order}
                          </span>
                          <span
                            title={dot.title}
                            className={`h-2 w-2 rounded-full ${dot.color}`}
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold leading-snug">
                            {formatRulerName(ruler)}
                          </div>
                          <div className="mt-0.5 truncate text-xs text-stone-500 dark:text-stone-400">
                            {ruler.role}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <span
                            className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                              isDateHidden
                                ? 'bg-amber-100/80 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300'
                                : 'bg-stone-100 text-stone-800 dark:bg-stone-800 dark:text-stone-200'
                            }`}
                          >
                            {isDateHidden ? 'Показать' : ruler.years}
                          </span>
                          <ChevronDown
                            className={`h-4 w-4 text-stone-400 transition-transform ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                          />
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="border-t border-stone-100 bg-stone-50/60 px-4 py-3 text-xs leading-relaxed text-stone-600 dark:border-stone-800 dark:bg-stone-900/40 dark:text-stone-300">
                          <p>{ruler.details}</p>
                          {ruler.sourceNote && (
                            <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                              <span>{ruler.sourceNote}</span>
                            </p>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}

      {/* Source Footnote */}
      <div className="flex items-center justify-center gap-1.5 py-2 text-xs text-stone-500 dark:text-stone-400">
        <span>Источник хронологии:</span>
        <a
          href={SOURCE_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-medium text-amber-900 underline-offset-2 hover:underline dark:text-amber-400"
        >
          infotables.ru
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}
