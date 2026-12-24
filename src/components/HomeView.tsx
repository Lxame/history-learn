import { ChevronRight, Sparkles } from 'lucide-react';
import { STUDY_MODES } from '../modes/registry';
import type { EraId } from '../types/app';
import { EraFilter } from './EraFilter';

interface HomeViewProps {
  selectedEras: EraId[];
  onlyMistakes: boolean;
  mistakeCount: number;
  activeRulerCount: number;
  summary: {
    total: number;
    mastered: number;
    learning: number;
    needsReview: number;
    accuracy: number;
    totalAnswers: number;
  };
  onToggleEra: (eraId: EraId) => void;
  onSelectAllEras: () => void;
  onToggleOnlyMistakes: (value: boolean) => void;
  onStartMode: (modeId: string) => void;
}

export function HomeView({
  selectedEras,
  onlyMistakes,
  mistakeCount,
  activeRulerCount,
  summary,
  onToggleEra,
  onSelectAllEras,
  onToggleOnlyMistakes,
  onStartMode,
}: HomeViewProps) {
  const masteredPct = Math.round((summary.mastered / summary.total) * 100);
  const learningPct = Math.round((summary.learning / summary.total) * 100);
  const reviewPct = Math.round((summary.needsReview / summary.total) * 100);

  return (
    <div className="space-y-5">
      {/* Compact Mastery Banner */}
      <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-stone-800 dark:bg-[#1f1c19]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
              Общий прогресс (Иван III → В. В. Путин)
            </div>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="font-serif-heading text-2xl font-bold">
                {summary.mastered} / {summary.total}
              </span>
              <span className="text-xs text-stone-500 dark:text-stone-400">выучено</span>
            </div>
          </div>

          {summary.totalAnswers > 0 ? (
            <div className="rounded-xl bg-amber-50 px-3 py-1.5 text-right dark:bg-amber-950/40">
              <div className="text-base font-bold text-amber-900 dark:text-amber-300">
                {summary.accuracy}%
              </div>
              <div className="text-[11px] text-stone-500 dark:text-stone-400">точность</div>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              43 правителя
            </span>
          )}
        </div>

        <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
          {masteredPct > 0 && (
            <div
              className="bg-emerald-600 transition-all duration-300"
              style={{ width: `${masteredPct}%` }}
            />
          )}
          {learningPct > 0 && (
            <div
              className="bg-amber-500 transition-all duration-300"
              style={{ width: `${learningPct}%` }}
            />
          )}
          {reviewPct > 0 && (
            <div
              className="bg-rose-500 transition-all duration-300"
              style={{ width: `${reviewPct}%` }}
            />
          )}
        </div>
      </section>

      {/* Era & Mistake Filter */}
      <EraFilter
        selectedEras={selectedEras}
        onlyMistakes={onlyMistakes}
        mistakeCount={mistakeCount}
        activeRulerCount={activeRulerCount}
        onToggleEra={onToggleEra}
        onSelectAllEras={onSelectAllEras}
        onToggleOnlyMistakes={onToggleOnlyMistakes}
      />

      {/* Study Modes Grid */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-bold">Режимы тренировки</h2>
          <span className="text-xs text-stone-500 dark:text-stone-400">
            Выберите формат
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {STUDY_MODES.map((mode) => {
            const Icon = mode.icon;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onStartMode(mode.id)}
                className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-xs transition hover:border-amber-800/45 hover:shadow-md active:scale-[0.99] dark:border-stone-800 dark:bg-[#1f1c19] dark:hover:border-amber-500/40"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${mode.accentClass}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                      {mode.badge}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-bold group-hover:text-amber-900 dark:group-hover:text-amber-400">
                    {mode.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                    {mode.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center text-xs font-semibold text-amber-900 dark:text-amber-400">
                  Начать тренировку
                  <ChevronRight className="ml-0.5 h-4 w-4 transition group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
