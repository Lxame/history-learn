import { AlertTriangle, Check, Layers } from 'lucide-react';
import { ERAS, RULERS } from '../data/rulers';
import type { EraId } from '../types/app';

interface EraFilterProps {
  selectedEras: EraId[];
  onlyMistakes: boolean;
  mistakeCount: number;
  activeRulerCount: number;
  onToggleEra: (eraId: EraId) => void;
  onSelectAllEras: () => void;
  onToggleOnlyMistakes: (value: boolean) => void;
}

const ERA_COUNTS: Record<EraId, number> = ERAS.reduce(
  (acc, era) => {
    acc[era.id] = RULERS.filter((r) => r.eraId === era.id).length;
    return acc;
  },
  {} as Record<EraId, number>,
);

export function EraFilter({
  selectedEras,
  onlyMistakes,
  mistakeCount,
  activeRulerCount,
  onToggleEra,
  onSelectAllEras,
  onToggleOnlyMistakes,
}: EraFilterProps) {
  const allSelected = selectedEras.length === ERAS.length;

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-stone-800 dark:bg-[#1f1c19]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-amber-800 dark:text-amber-400" />
          <h2 className="text-sm font-bold tracking-tight">Выбор эпох для тренировки</h2>
        </div>

        <div className="flex items-center gap-2">
          {!allSelected && (
            <button
              type="button"
              onClick={onSelectAllEras}
              className="text-xs font-medium text-amber-800 hover:underline dark:text-amber-400"
            >
              Выбрать все
            </button>
          )}
          <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-semibold text-stone-700 dark:bg-stone-800 dark:text-stone-300">
            {activeRulerCount} из {RULERS.length}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {ERAS.map((era) => {
          const active = selectedEras.includes(era.id);
          return (
            <button
              key={era.id}
              type="button"
              onClick={() => onToggleEra(era.id)}
              aria-pressed={active}
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                active
                  ? 'border-amber-800/45 bg-amber-50/70 text-stone-900 dark:border-amber-500/45 dark:bg-amber-950/30 dark:text-stone-100'
                  : 'border-stone-200 bg-stone-50/60 text-stone-500 hover:border-stone-300 dark:border-stone-800 dark:bg-stone-900/40 dark:text-stone-400'
              }`}
            >
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold sm:text-sm">
                  {era.shortTitle}
                </div>
                <div className="text-[11px] text-stone-500 dark:text-stone-400">
                  {era.period} · {ERA_COUNTS[era.id]} прав.
                </div>
              </div>
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                  active
                    ? 'border-amber-800 bg-amber-800 text-white dark:border-amber-500 dark:bg-amber-500 dark:text-stone-950'
                    : 'border-stone-300 dark:border-stone-700'
                }`}
              >
                {active && <Check className="h-3 w-3 stroke-[3]" />}
              </span>
            </button>
          );
        })}
      </div>

      {/* Mistake Review Toggle */}
      <div className="mt-3 border-t border-stone-100 pt-3 dark:border-stone-800">
        <button
          type="button"
          disabled={mistakeCount === 0}
          onClick={() => onToggleOnlyMistakes(!onlyMistakes)}
          className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition sm:text-sm ${
            mistakeCount === 0
              ? 'cursor-not-allowed border-stone-200 bg-stone-50 text-stone-400 dark:border-stone-800 dark:bg-stone-900/40 dark:text-stone-500'
              : onlyMistakes
                ? 'border-rose-400 bg-rose-50 text-rose-900 dark:border-rose-700 dark:bg-rose-950/45 dark:text-rose-200'
                : 'border-stone-200 bg-white text-stone-700 hover:border-rose-300 hover:bg-rose-50/40 dark:border-stone-800 dark:bg-stone-900/40 dark:text-stone-200 dark:hover:border-rose-800 dark:hover:bg-rose-950/30'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <AlertTriangle
              className={`h-4 w-4 ${
                mistakeCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-stone-400'
              }`}
            />
            <span>
              {mistakeCount > 0
                ? `Работа над ошибками (${mistakeCount})`
                : 'Работа над ошибками — пока нет сложных карточек'}
            </span>
          </span>
          {mistakeCount > 0 && (
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                onlyMistakes
                  ? 'bg-rose-600 text-white'
                  : 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300'
              }`}
            >
              {onlyMistakes ? 'Вкл' : 'Выкл'}
            </span>
          )}
        </button>
      </div>
    </section>
  );
}
