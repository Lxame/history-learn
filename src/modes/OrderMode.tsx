import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import type { Ruler, StudyModeProps } from '../types/app';
import { formatRulerName, pickOrderBatch, type OrderBatch } from '../utils/gameLogic';

type SpreadType = 'spread' | 'adjacent';

export function OrderMode({
  rulers,
  allRulers,
  mistakeIds,
  onRecordResult,
}: StudyModeProps) {
  const effectivePool = useMemo(
    () => (rulers.length >= 3 ? rulers : allRulers),
    [allRulers, rulers],
  );
  const [batchSize, setBatchSize] = useState(4);
  const [spreadType, setSpreadType] = useState<SpreadType>('spread');
  const [batch, setBatch] = useState<OrderBatch>(() =>
    pickOrderBatch(effectivePool, 4, 'spread', mistakeIds),
  );
  const [placed, setPlaced] = useState<Ruler[]>([]);
  const [checked, setChecked] = useState(false);
  const [roundsPlayed, setRoundsPlayed] = useState(0);
  const [perfectRounds, setPerfectRounds] = useState(0);

  const startNewRound = useCallback(
    (nextSize: number, nextSpread: SpreadType) => {
      const next = pickOrderBatch(effectivePool, nextSize, nextSpread, mistakeIds);
      setBatch(next);
      setPlaced([]);
      setChecked(false);
    },
    [effectivePool, mistakeIds],
  );

  const poolKey = useMemo(() => effectivePool.map((r) => r.id).join(','), [effectivePool]);
  useEffect(() => {
    startNewRound(batchSize, spreadType);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poolKey]);

  const placedIds = useMemo(() => new Set(placed.map((r) => r.id)), [placed]);
  const remaining = useMemo(
    () => batch.shuffled.filter((r) => !placedIds.has(r.id)),
    [batch.shuffled, placedIds],
  );

  const handlePickFromPool = (ruler: Ruler) => {
    if (checked) return;
    setPlaced((prev) => [...prev, ruler]);
  };

  const handleRemovePlaced = (rulerId: string) => {
    if (checked) return;
    setPlaced((prev) => prev.filter((r) => r.id !== rulerId));
  };

  const handleMove = (idx: number, delta: -1 | 1) => {
    if (checked) return;
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= placed.length) return;
    setPlaced((prev) => {
      const copy = [...prev];
      [copy[idx], copy[targetIdx]] = [copy[targetIdx], copy[idx]];
      return copy;
    });
  };

  const handleCheck = () => {
    if (placed.length !== batch.ordered.length || checked) return;
    let allRight = true;
    placed.forEach((ruler, idx) => {
      const isRight = ruler.id === batch.ordered[idx].id;
      if (!isRight) allRight = false;
      onRecordResult(ruler.id, isRight);
    });
    setChecked(true);
    setRoundsPlayed((r) => r + 1);
    if (allRight) setPerfectRounds((p) => p + 1);
  };

  const exactMatches = checked
    ? placed.filter((r, i) => r.id === batch.ordered[i]?.id).length
    : 0;
  const isPerfect = checked && exactMatches === batch.ordered.length;

  useEffect(() => {
    if (!checked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        startNewRound(batchSize, spreadType);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [batchSize, checked, spreadType, startNewRound]);

  const availableSizes = [4, 5, 6].filter((n) => n <= effectivePool.length);

  return (
    <div className="space-y-4">
      {rulers.length < 3 && (
        <div className="rounded-xl border border-amber-300/60 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
          В текущем фильтре меньше 3 правителей, поэтому раунд дополнен из общего списка.
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-white p-2.5 dark:border-stone-800 dark:bg-[#1f1c19]">
        <div className="flex items-center gap-1 rounded-xl bg-stone-100 p-1 dark:bg-stone-800/80">
          {(availableSizes.length > 0 ? availableSizes : [effectivePool.length]).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => {
                setBatchSize(n);
                startNewRound(n, spreadType);
              }}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                batchSize === n
                  ? 'bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-stone-100'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              {n} шт
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-stone-100 p-1 dark:bg-stone-800/80">
          <button
            type="button"
            onClick={() => {
              setSpreadType('spread');
              startNewRound(batchSize, 'spread');
            }}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              spreadType === 'spread'
                ? 'bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-stone-100'
                : 'text-stone-600 dark:text-stone-400'
            }`}
          >
            Вразброс
          </button>
          <button
            type="button"
            onClick={() => {
              setSpreadType('adjacent');
              startNewRound(batchSize, 'adjacent');
            }}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              spreadType === 'adjacent'
                ? 'bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-stone-100'
                : 'text-stone-600 dark:text-stone-400'
            }`}
          >
            Соседи
          </button>
        </div>

        <div className="text-xs text-stone-500 dark:text-stone-400">
          Идеально:{' '}
          <strong className="text-stone-900 dark:text-stone-100">
            {perfectRounds}/{roundsPlayed}
          </strong>
        </div>
      </div>

      {/* Slots Zone */}
      <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-[#1f1c19]">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-stone-800 dark:text-stone-200">
            От самого раннего к позднему
          </h3>
          {!checked && placed.length > 0 && (
            <button
              type="button"
              onClick={() => setPlaced([])}
              className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Очистить
            </button>
          )}
        </div>

        <div className="space-y-2">
          {batch.ordered.map((expectedRuler, slotIdx) => {
            const placedRuler = placed[slotIdx];
            const isCorrectSlot = checked && placedRuler?.id === expectedRuler.id;
            const correctPos = placedRuler
              ? batch.ordered.findIndex((r) => r.id === placedRuler.id) + 1
              : null;

            return (
              <div
                key={slotIdx}
                className={`flex min-h-[54px] items-center gap-2.5 rounded-xl border px-3 py-2 transition ${
                  !placedRuler
                    ? 'border-dashed border-stone-300 bg-stone-50/70 dark:border-stone-700 dark:bg-stone-900/40'
                    : !checked
                      ? 'border-amber-800/30 bg-amber-50/40 dark:border-amber-500/30 dark:bg-amber-950/20'
                      : isCorrectSlot
                        ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/35'
                        : 'border-rose-300 bg-rose-50 dark:border-rose-800 dark:bg-rose-950/35'
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    !placedRuler
                      ? 'bg-stone-200 text-stone-500 dark:bg-stone-800 dark:text-stone-400'
                      : !checked
                        ? 'bg-amber-900 text-white dark:bg-amber-600'
                        : isCorrectSlot
                          ? 'bg-emerald-600 text-white'
                          : 'bg-rose-600 text-white'
                  }`}
                >
                  {slotIdx + 1}
                </span>

                {placedRuler ? (
                  <>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold leading-snug">
                        {formatRulerName(placedRuler)}
                      </div>
                      {checked && (
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-medium text-stone-600 dark:text-stone-300">
                            {placedRuler.years}
                          </span>
                          {!isCorrectSlot && correctPos && (
                            <span className="rounded bg-rose-200/70 px-1.5 py-0.5 text-[11px] font-medium text-rose-900 dark:bg-rose-900/60 dark:text-rose-200">
                              Должен быть #{correctPos}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {!checked ? (
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMove(slotIdx, -1)}
                          disabled={slotIdx === 0}
                          aria-label="Поднять выше"
                          className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-200/70 disabled:opacity-30 dark:text-stone-400 dark:hover:bg-stone-800"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMove(slotIdx, 1)}
                          disabled={slotIdx === placed.length - 1}
                          aria-label="Опустить ниже"
                          className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-200/70 disabled:opacity-30 dark:text-stone-400 dark:hover:bg-stone-800"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemovePlaced(placedRuler.id)}
                          aria-label="Убрать из слота"
                          className="rounded-lg p-1.5 text-stone-500 hover:bg-rose-100 hover:text-rose-700 dark:text-stone-400 dark:hover:bg-rose-950/60"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : isCorrectSlot ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <XCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                    )}
                  </>
                ) : (
                  <span className="text-xs text-stone-400 dark:text-stone-500">
                    Нажмите на правителя ниже, чтобы поставить сюда
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Unplaced Pool */}
      {!checked && remaining.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
            Нажимайте по порядку от раннего к позднему:
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {remaining.map((ruler) => (
              <button
                key={ruler.id}
                type="button"
                onClick={() => handlePickFromPool(ruler)}
                className="flex min-h-[52px] items-center justify-between rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-left text-sm font-medium shadow-xs transition hover:border-amber-700/50 hover:bg-amber-50/40 active:scale-[0.99] dark:border-stone-800 dark:bg-[#1f1c19] dark:hover:border-amber-500/40 dark:hover:bg-amber-950/25"
              >
                <span>{formatRulerName(ruler)}</span>
                <span className="ml-2 text-xs text-stone-400">+</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Result Comparison when not perfect */}
      {checked && !isPerfect && (
        <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 dark:border-stone-800 dark:bg-stone-900/70">
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
            Правильная хронология
          </h4>
          <ol className="space-y-1.5 text-sm">
            {batch.ordered.map((r, i) => (
              <li key={r.id} className="flex items-baseline justify-between gap-2">
                <span>
                  <strong className="mr-1.5 text-amber-900 dark:text-amber-400">{i + 1}.</strong>
                  {formatRulerName(r)}
                </span>
                <span className="shrink-0 text-xs font-medium text-stone-500 dark:text-stone-400">
                  {r.years}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Bottom CTA */}
      {!checked ? (
        <button
          type="button"
          onClick={handleCheck}
          disabled={placed.length !== batch.ordered.length}
          className="w-full min-h-[52px] rounded-2xl bg-amber-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-950 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-amber-600 dark:hover:bg-amber-500"
        >
          Проверить порядок ({placed.length}/{batch.ordered.length})
        </button>
      ) : (
        <div className="space-y-2.5">
          <div
            className={`rounded-xl px-4 py-2.5 text-center text-sm font-semibold ${
              isPerfect
                ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300'
                : 'bg-amber-100 text-amber-950 dark:bg-amber-950/50 dark:text-amber-200'
            }`}
          >
            {isPerfect
              ? 'Безупречно! Все правители на своих местах.'
              : `Совпало позиций: ${exactMatches} из ${batch.ordered.length}`}
          </div>
          <button
            type="button"
            onClick={() => startNewRound(batchSize, spreadType)}
            className="inline-flex w-full min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-amber-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-950 dark:bg-amber-600 dark:hover:bg-amber-500"
          >
            Следующий раунд
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
