import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  RotateCcw,
  Shuffle,
  ListOrdered,
  X,
  ArrowLeftRight,
} from 'lucide-react';
import { ERA_BY_ID } from '../data/rulers';
import type { Ruler, StudyModeProps } from '../types/app';
import { formatRulerName, shuffle } from '../utils/gameLogic';

type OrderType = 'chronological' | 'random';
type FrontSide = 'name' | 'years';

export function FlashcardsMode({ rulers, onRecordResult, onExit }: StudyModeProps) {
  const [orderType, setOrderType] = useState<OrderType>('chronological');
  const [frontSide, setFrontSide] = useState<FrontSide>('name');
  const [showEraHint, setShowEraHint] = useState(true);
  const [deck, setDeck] = useState<Ruler[]>(() =>
    [...rulers].sort((a, b) => a.order - b.order),
  );
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownIds, setKnownIds] = useState<string[]>([]);
  const [missedIds, setMissedIds] = useState<string[]>([]);
  const [sessionDone, setSessionDone] = useState(false);

  const rebuildDeck = useCallback(
    (source: readonly Ruler[], nextOrder: OrderType) => {
      const sorted = [...source].sort((a, b) => a.order - b.order);
      setDeck(nextOrder === 'random' ? shuffle(sorted) : sorted);
      setIndex(0);
      setFlipped(false);
      setKnownIds([]);
      setMissedIds([]);
      setSessionDone(false);
    },
    [],
  );

  // Reset if incoming ruler pool changes
  const rulersKey = useMemo(() => rulers.map((r) => r.id).join(','), [rulers]);
  useEffect(() => {
    rebuildDeck(rulers, orderType);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rulersKey]);

  const current = deck[index];

  const handleOrderChange = (nextOrder: OrderType) => {
    setOrderType(nextOrder);
    rebuildDeck(rulers, nextOrder);
  };

  const advance = useCallback(() => {
    setFlipped(false);
    if (index + 1 >= deck.length) {
      setSessionDone(true);
    } else {
      setIndex((i) => i + 1);
    }
  }, [deck.length, index]);

  const handleAssess = useCallback(
    (knew: boolean) => {
      if (!current) return;
      onRecordResult(current.id, knew);
      if (knew) {
        setKnownIds((prev) => (prev.includes(current.id) ? prev : [...prev, current.id]));
      } else {
        setMissedIds((prev) => (prev.includes(current.id) ? prev : [...prev, current.id]));
      }
      advance();
    },
    [advance, current, onRecordResult],
  );

  const handlePrev = useCallback(() => {
    if (index > 0) {
      setFlipped(false);
      setIndex((i) => i - 1);
    }
  }, [index]);

  const handleSkip = useCallback(() => {
    advance();
  }, [advance]);

  // Keyboard shortcuts for laptop study
  useEffect(() => {
    if (sessionDone) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (
        e.target instanceof HTMLButtonElement &&
        (e.code === 'Space' || e.key === 'Enter')
      ) {
        return;
      }
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && (e.key === '1' || e.key === 'ArrowLeft')) {
        e.preventDefault();
        handleAssess(false);
      } else if (flipped && (e.key === '2' || e.key === 'ArrowRight')) {
        e.preventDefault();
        handleAssess(true);
      } else if (!flipped && e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (!flipped && e.key === 'ArrowRight') {
        e.preventDefault();
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flipped, handleAssess, handlePrev, handleSkip, sessionDone]);

  const retryMissed = () => {
    const missedSet = new Set(missedIds);
    const subset = rulers.filter((r) => missedSet.has(r.id));
    if (subset.length > 0) {
      rebuildDeck(subset, orderType);
    }
  };

  if (deck.length === 0) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center dark:border-stone-800 dark:bg-stone-900">
        <p className="text-stone-600 dark:text-stone-400">Нет правителей для выбранного фильтра.</p>
        <button
          type="button"
          onClick={onExit}
          className="mt-4 rounded-xl bg-amber-900 px-4 py-2.5 text-sm font-medium text-white dark:bg-amber-600"
        >
          Вернуться к выбору
        </button>
      </div>
    );
  }

  if (sessionDone) {
    const assessed = knownIds.length + missedIds.length;
    const pct = assessed > 0 ? Math.round((knownIds.length / assessed) * 100) : 100;

    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center shadow-sm dark:border-stone-800 dark:bg-[#1f1c19]">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
          <Check className="h-7 w-7" />
        </div>
        <h2 className="text-2xl font-bold">Колода пройдена!</h2>
        <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
          Просмотрено карточек: {deck.length}
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-950/30">
            <div className="text-xl font-bold text-emerald-700 dark:text-emerald-400">
              {knownIds.length}
            </div>
            <div className="text-xs text-stone-600 dark:text-stone-400">Помню</div>
          </div>
          <div className="rounded-xl bg-rose-50 p-3 dark:bg-rose-950/30">
            <div className="text-xl font-bold text-rose-700 dark:text-rose-400">
              {missedIds.length}
            </div>
            <div className="text-xs text-stone-600 dark:text-stone-400">Повторить</div>
          </div>
          <div className="rounded-xl bg-stone-100 p-3 dark:bg-stone-800">
            <div className="text-xl font-bold">{pct}%</div>
            <div className="text-xs text-stone-600 dark:text-stone-400">Точность</div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          {missedIds.length > 0 && (
            <button
              type="button"
              onClick={retryMissed}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-800"
            >
              <RotateCcw className="h-4 w-4" />
              Повторить сложные ({missedIds.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => rebuildDeck(rulers, orderType)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-amber-950 dark:bg-amber-600 dark:hover:bg-amber-500"
          >
            <RotateCcw className="h-4 w-4" />
            Начать заново
          </button>
          <button
            type="button"
            onClick={onExit}
            className="rounded-xl border border-stone-300 px-5 py-3 text-sm font-medium text-stone-700 transition hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
          >
            К режимам
          </button>
        </div>
      </div>
    );
  }

  const era = ERA_BY_ID[current.eraId];
  const progressPct = Math.round(((index + 1) / deck.length) * 100);

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-white p-2.5 dark:border-stone-800 dark:bg-[#1f1c19]">
        <div className="flex rounded-xl bg-stone-100 p-1 dark:bg-stone-800/80">
          <button
            type="button"
            onClick={() => handleOrderChange('chronological')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              orderType === 'chronological'
                ? 'bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-stone-100'
                : 'text-stone-600 dark:text-stone-400'
            }`}
          >
            <ListOrdered className="h-3.5 w-3.5" />
            Хронология
          </button>
          <button
            type="button"
            onClick={() => handleOrderChange('random')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              orderType === 'random'
                ? 'bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-stone-100'
                : 'text-stone-600 dark:text-stone-400'
            }`}
          >
            <Shuffle className="h-3.5 w-3.5" />
            Случайно
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setFrontSide((s) => (s === 'name' ? 'years' : 'name'));
              setFlipped(false);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
            title="Поменять стороны карточки"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            {frontSide === 'name' ? 'Имя → Годы' : 'Годы → Имя'}
          </button>
          <button
            type="button"
            onClick={() => setShowEraHint((v) => !v)}
            className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
            title={showEraHint ? 'Скрыть подсказку эпохи' : 'Показать подсказку эпохи'}
          >
            {showEraHint ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">Эпоха</span>
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-stone-600 dark:text-stone-400">
          <span>
            Карточка <strong className="text-stone-900 dark:text-stone-100">{index + 1}</strong> из{' '}
            {deck.length}
          </span>
          <div className="flex items-center gap-3">
            <span className="text-emerald-700 dark:text-emerald-400">Помню: {knownIds.length}</span>
            {missedIds.length > 0 && (
              <span className="text-rose-700 dark:text-rose-400">
                Повторить: {missedIds.length}
              </span>
            )}
          </div>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
          <div
            className="h-full rounded-full bg-amber-800 transition-all duration-300 dark:bg-amber-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* 3D Flip Card */}
      <div
        key={`${current.id}-${index}-${frontSide}`}
        role="button"
        tabIndex={0}
        onClick={() => setFlipped((f) => !f)}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            setFlipped((f) => !f);
          }
        }}
        aria-label="Перевернуть карточку"
        className="perspective-1000 animate-card-enter cursor-pointer select-none outline-none"
      >
        <div
          className={`transform-style-3d relative min-h-[290px] w-full transition-transform duration-500 sm:min-h-[320px] ${
            flipped ? 'rotate-y-180' : ''
          }`}
        >
          {/* Front Face */}
          <div className="backface-hidden card-face-front absolute inset-0 flex flex-col justify-between rounded-3xl border border-stone-200/90 bg-white p-6 shadow-md dark:border-stone-800 dark:bg-[#1f1c19]">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900 dark:bg-amber-950/50 dark:text-amber-300">
                {showEraHint ? era.shortTitle : 'Лицевая сторона'}
              </span>
              <span className="text-xs font-medium text-stone-400">
                {frontSide === 'name' ? 'Имя правителя' : 'Годы правления'}
              </span>
            </div>

            <div className="my-auto py-4 text-center">
              {frontSide === 'name' ? (
                <>
                  <h2 className="text-2xl font-bold leading-snug sm:text-3xl">
                    {current.name}
                  </h2>
                  {current.periodLabel && (
                    <p className="mt-2 inline-block rounded-full bg-stone-100 px-3 py-0.5 text-xs font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                      {current.periodLabel}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <div className="font-serif-heading text-3xl font-bold tracking-tight text-amber-900 sm:text-4xl dark:text-amber-400">
                    {current.years}
                  </div>
                  <p className="mt-3 text-sm text-stone-500 dark:text-stone-400">
                    {current.role}
                  </p>
                </>
              )}
            </div>

            <div className="text-center text-xs text-stone-400 dark:text-stone-500">
              Нажмите на карточку, чтобы перевернуть{' '}
              <span className="hidden sm:inline">(Пробел)</span>
            </div>
          </div>

          {/* Back Face */}
          <div className="backface-hidden card-face-back absolute inset-0 flex flex-col justify-between rounded-3xl border-2 border-amber-800/30 bg-amber-50/40 p-6 shadow-md dark:border-amber-500/30 dark:bg-[#25201b]">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-amber-900/10 px-3 py-1 text-xs font-medium text-amber-950 dark:bg-amber-500/15 dark:text-amber-300">
                №{current.order} в хронологии
              </span>
              <span className="text-xs text-stone-500 dark:text-stone-400">
                {current.tableSection}
              </span>
            </div>

            <div className="my-auto space-y-3 py-3 text-center">
              {frontSide === 'name' ? (
                <>
                  <div className="font-serif-heading text-3xl font-bold tracking-tight text-amber-900 sm:text-4xl dark:text-amber-400">
                    {current.years}
                  </div>
                  <div className="text-sm font-medium text-stone-700 dark:text-stone-200">
                    {current.role}
                  </div>
                </>
              ) : (
                <>
                  <h2 className="text-2xl font-bold leading-snug sm:text-3xl">
                    {formatRulerName(current)}
                  </h2>
                  <div className="text-sm font-medium text-amber-900 dark:text-amber-400">
                    {current.years}
                  </div>
                </>
              )}
              <p className="mx-auto max-w-md text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                {current.details}
              </p>
            </div>

            <div className="text-center text-xs text-stone-400 dark:text-stone-500">
              Оцените себя ниже — сложные попадут в «Работу над ошибками»
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      {!flipped ? (
        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={handlePrev}
            disabled={index === 0}
            className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border border-stone-200 bg-white px-3 text-sm font-medium text-stone-700 transition hover:bg-stone-50 disabled:opacity-40 dark:border-stone-800 dark:bg-[#1f1c19] dark:text-stone-300 dark:hover:bg-stone-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Назад
          </button>
          <button
            type="button"
            onClick={() => setFlipped(true)}
            className="inline-flex min-h-[48px] items-center justify-center rounded-2xl bg-amber-900 px-3 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-950 dark:bg-amber-600 dark:hover:bg-amber-500"
          >
            Ответ
          </button>
          <button
            type="button"
            onClick={handleSkip}
            className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border border-stone-200 bg-white px-3 text-sm font-medium text-stone-700 transition hover:bg-stone-50 dark:border-stone-800 dark:bg-[#1f1c19] dark:text-stone-300 dark:hover:bg-stone-800"
          >
            Дальше
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleAssess(false)}
            className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 text-sm font-semibold text-rose-800 transition hover:bg-rose-100 active:scale-[0.99] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
          >
            <X className="h-5 w-5" />
            Не помню
            <span className="hidden text-xs opacity-60 sm:inline">(1)</span>
          </button>
          <button
            type="button"
            onClick={() => handleAssess(true)}
            className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99] dark:border-emerald-800 dark:bg-emerald-600"
          >
            <Check className="h-5 w-5" />
            Помню
            <span className="hidden text-xs opacity-75 sm:inline">(2)</span>
          </button>
        </div>
      )}
    </div>
  );
}
