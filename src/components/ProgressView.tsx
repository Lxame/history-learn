import { useState } from 'react';
import { AlertTriangle, Award, BookOpen, Play, RotateCcw } from 'lucide-react';
import { ERAS, RULERS } from '../data/rulers';
import type { ProgressMap } from '../types/app';
import { formatRulerName, getMasteryStatus } from '../utils/gameLogic';

interface ProgressViewProps {
  progress: ProgressMap;
  summary: {
    total: number;
    mastered: number;
    learning: number;
    needsReview: number;
    unseen: number;
    totalCorrect: number;
    totalWrong: number;
    totalAnswers: number;
    accuracy: number;
  };
  onPracticeMistakes: () => void;
  onResetProgress: () => void;
}

export function ProgressView({
  progress,
  summary,
  onPracticeMistakes,
  onResetProgress,
}: ProgressViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const mistakeRulers = RULERS.filter(
    (r) => getMasteryStatus(progress[r.id]) === 'needs_review',
  );

  return (
    <div className="space-y-5">
      {/* Top Stats */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-[#1f1c19]">
          <div className="text-xs text-stone-500 dark:text-stone-400">Выучено</div>
          <div className="mt-1 font-serif-heading text-2xl font-bold text-emerald-700 dark:text-emerald-400">
            {summary.mastered}
            <span className="text-sm font-normal text-stone-400">/{summary.total}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-[#1f1c19]">
          <div className="text-xs text-stone-500 dark:text-stone-400">Изучается</div>
          <div className="mt-1 font-serif-heading text-2xl font-bold text-amber-700 dark:text-amber-400">
            {summary.learning}
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-[#1f1c19]">
          <div className="text-xs text-stone-500 dark:text-stone-400">На повтор</div>
          <div className="mt-1 font-serif-heading text-2xl font-bold text-rose-700 dark:text-rose-400">
            {summary.needsReview}
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-[#1f1c19]">
          <div className="text-xs text-stone-500 dark:text-stone-400">Точность</div>
          <div className="mt-1 font-serif-heading text-2xl font-bold">
            {summary.totalAnswers > 0 ? `${summary.accuracy}%` : '—'}
          </div>
        </div>
      </section>

      {/* Era Breakdown */}
      <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-stone-800 dark:bg-[#1f1c19]">
        <div className="mb-3 flex items-center gap-2">
          <Award className="h-4 w-4 text-amber-800 dark:text-amber-400" />
          <h2 className="text-sm font-bold">Освоение по эпохам</h2>
        </div>

        <div className="space-y-3">
          {ERAS.map((era) => {
            const eraRulers = RULERS.filter((r) => r.eraId === era.id);
            const mastered = eraRulers.filter(
              (r) => getMasteryStatus(progress[r.id]) === 'mastered',
            ).length;
            const seen = eraRulers.filter(
              (r) => getMasteryStatus(progress[r.id]) !== 'unseen',
            ).length;
            const pct = Math.round((mastered / eraRulers.length) * 100);
            const seenPct = Math.round((seen / eraRulers.length) * 100);

            return (
              <div key={era.id} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold">{era.title}</span>
                  <span className="text-stone-500 dark:text-stone-400">
                    {mastered} / {eraRulers.length} выучено
                  </span>
                </div>
                <div className="relative h-2 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                  <div
                    className="absolute inset-y-0 left-0 bg-amber-300/70 dark:bg-amber-700/50"
                    style={{ width: `${seenPct}%` }}
                  />
                  <div
                    className="absolute inset-y-0 left-0 bg-emerald-600 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-[11px] text-stone-500 dark:text-stone-400">
          Правитель считается выученным после 3 правильных ответов подряд без ошибок.
        </p>
      </section>

      {/* Mistakes Section */}
      <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-stone-800 dark:bg-[#1f1c19]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
            <h2 className="text-sm font-bold">
              Работа над ошибками ({mistakeRulers.length})
            </h2>
          </div>

          {mistakeRulers.length > 0 && (
            <button
              type="button"
              onClick={onPracticeMistakes}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-800"
            >
              <Play className="h-3.5 w-3.5" />
              Тренировать сложные
            </button>
          )}
        </div>

        {mistakeRulers.length === 0 ? (
          <div className="mt-4 flex flex-col items-center rounded-xl bg-stone-50 p-5 text-center dark:bg-stone-900/50">
            <BookOpen className="h-6 w-6 text-stone-400" />
            <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
              Список ошибок пуст. Все правители, в которых вы ошибётесь в любом режиме,
              автоматически появятся здесь и исчезнут после 2 верных ответов подряд.
            </p>
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-stone-100 dark:divide-stone-800">
            {mistakeRulers.map((ruler) => {
              const rec = progress[ruler.id];
              return (
                <li
                  key={ruler.id}
                  className="flex items-center justify-between gap-2 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <div className="truncate font-semibold">
                      {formatRulerName(ruler)}
                    </div>
                    <div className="text-xs text-stone-500 dark:text-stone-400">
                      {ruler.years}
                    </div>
                  </div>
                  <div className="shrink-0 text-right text-xs">
                    <span className="rounded-md bg-rose-50 px-2 py-0.5 font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                      Ошибок: {rec?.wrong ?? 0}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Reset Progress */}
      {summary.totalAnswers > 0 && (
        <div className="flex justify-center pt-1">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium text-stone-500 transition hover:bg-stone-100 hover:text-rose-700 dark:text-stone-400 dark:hover:bg-stone-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Сбросить всю статистику
            </button>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 dark:border-rose-900 dark:bg-rose-950/35">
              <span className="text-xs font-medium text-rose-900 dark:text-rose-200">
                Точно сбросить весь прогресс?
              </span>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
              >
                Да, сбросить
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-stone-700 dark:bg-stone-800 dark:text-stone-200"
              >
                Отмена
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
