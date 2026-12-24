import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Flame,
  XCircle,
} from 'lucide-react';
import { ERA_BY_ID } from '../data/rulers';
import type { Ruler, StudyModeProps } from '../types/app';
import {
  buildNextRulerQuestion,
  formatRulerName,
  getNextRulerCandidates,
  shuffle,
  type NextRulerQuestion,
} from '../utils/gameLogic';

type Direction = 'next' | 'prev';
type Difficulty = 'easy' | 'hard';

export function NextRulerMode({
  rulers,
  allRulers,
  mistakeIds,
  onRecordResult,
}: StudyModeProps) {
  const [direction, setDirection] = useState<Direction>('next');
  const [difficulty, setDifficulty] = useState<Difficulty>('hard');
  const [showYearsHint, setShowYearsHint] = useState(false);

  const [queue, setQueue] = useState<Ruler[]>([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [question, setQuestion] = useState<NextRulerQuestion | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [stats, setStats] = useState({ correct: 0, total: 0, streak: 0 });

  const candidates = useMemo(
    () => getNextRulerCandidates(rulers, allRulers, direction),
    [allRulers, direction, rulers],
  );

  const buildFreshQueue = useCallback(
    (source: readonly Ruler[]) => {
      const mistakes = shuffle(source.filter((r) => mistakeIds.has(r.id)));
      const rest = shuffle(source.filter((r) => !mistakeIds.has(r.id)));
      return [...mistakes, ...rest];
    },
    [mistakeIds],
  );

  const loadQuestionAt = useCallback(
    (
      nextQueue: Ruler[],
      nextIdx: number,
      dir: Direction,
      diff: Difficulty,
    ) => {
      if (nextQueue.length === 0) {
        setQuestion(null);
        setSelectedId(null);
        return;
      }
      const prompt = nextQueue[nextIdx % nextQueue.length];
      const q = buildNextRulerQuestion(prompt, allRulers, rulers, dir, diff);
      setQuestion(q);
      setSelectedId(null);
    },
    [allRulers, rulers],
  );

  const candidatesKey = useMemo(
    () => `${direction}:${difficulty}:${candidates.map((c) => c.id).join(',')}`,
    [candidates, difficulty, direction],
  );

  useEffect(() => {
    const fresh = buildFreshQueue(candidates);
    setQueue(fresh);
    setQueueIndex(0);
    loadQuestionAt(fresh, 0, direction, difficulty);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidatesKey]);

  const handleSelect = useCallback(
    (optionId: string) => {
      if (!question || selectedId !== null) return;
      setSelectedId(optionId);
      const isCorrect = optionId === question.correct.id;
      onRecordResult(question.prompt.id, isCorrect);
      setStats((prev) => ({
        correct: prev.correct + (isCorrect ? 1 : 0),
        total: prev.total + 1,
        streak: isCorrect ? prev.streak + 1 : 0,
      }));
    },
    [onRecordResult, question, selectedId],
  );

  const handleNext = useCallback(() => {
    if (candidates.length === 0) return;
    const nextIdx = queueIndex + 1;
    if (nextIdx >= queue.length) {
      const fresh = buildFreshQueue(candidates);
      setQueue(fresh);
      setQueueIndex(0);
      loadQuestionAt(fresh, 0, direction, difficulty);
    } else {
      setQueueIndex(nextIdx);
      loadQuestionAt(queue, nextIdx, direction, difficulty);
    }
  }, [buildFreshQueue, candidates, difficulty, direction, loadQuestionAt, queue, queueIndex]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (selectedId === null && question) {
        const num = Number(e.key);
        if (num >= 1 && num <= question.options.length) {
          e.preventDefault();
          handleSelect(question.options[num - 1].id);
        }
      } else if (selectedId !== null && (e.key === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handleSelect, question, selectedId]);

  if (!question) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center dark:border-stone-800 dark:bg-[#1f1c19]">
        <p className="text-sm text-stone-600 dark:text-stone-400">
          {direction === 'next'
            ? 'Для выбранного правителя нет следующего в таблице.'
            : 'Для выбранного правителя нет предыдущего в таблице.'}
        </p>
        <button
          type="button"
          onClick={() => setDirection((d) => (d === 'next' ? 'prev' : 'next'))}
          className="mt-4 rounded-xl bg-amber-900 px-4 py-2.5 text-sm font-semibold text-white dark:bg-amber-600"
        >
          Переключить на «{direction === 'next' ? 'Кто был до?' : 'Кто следующий?'}»
        </button>
      </div>
    );
  }

  const answered = selectedId !== null;
  const promptEra = ERA_BY_ID[question.prompt.eraId];

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-white p-2.5 dark:border-stone-800 dark:bg-[#1f1c19]">
        <div className="flex rounded-xl bg-stone-100 p-1 dark:bg-stone-800/80">
          <button
            type="button"
            onClick={() => setDirection('next')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              direction === 'next'
                ? 'bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-stone-100'
                : 'text-stone-600 dark:text-stone-400'
            }`}
          >
            Следующий
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDirection('prev')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              direction === 'prev'
                ? 'bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-stone-100'
                : 'text-stone-600 dark:text-stone-400'
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Предыдущий
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex rounded-xl bg-stone-100 p-1 dark:bg-stone-800/80">
            <button
              type="button"
              onClick={() => setDifficulty('easy')}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                difficulty === 'easy'
                  ? 'bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-stone-100'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              Легко
            </button>
            <button
              type="button"
              onClick={() => setDifficulty('hard')}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                difficulty === 'hard'
                  ? 'bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-stone-100'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              Соседи
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowYearsHint((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition ${
              showYearsHint
                ? 'border-amber-700/40 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-300'
                : 'border-stone-200 bg-stone-50 text-stone-600 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300'
            }`}
            title="Показывать годы в вопросе"
          >
            <Calendar className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Даты</span>
          </button>
        </div>
      </div>

      {/* Session Score Bar */}
      <div className="flex items-center justify-between px-1 text-xs text-stone-500 dark:text-stone-400">
        <span>
          Верно:{' '}
          <strong className="text-stone-900 dark:text-stone-100">
            {stats.correct}/{stats.total}
          </strong>
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-amber-800 dark:text-amber-400">
          <Flame className="h-3.5 w-3.5" />
          Серия: {stats.streak}
        </span>
      </div>

      {/* Prompt Card */}
      <div className="rounded-3xl border border-stone-200 bg-white p-6 text-center shadow-sm dark:border-stone-800 dark:bg-[#1f1c19]">
        <div className="mb-3 flex items-center justify-center gap-2">
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900 dark:bg-amber-950/50 dark:text-amber-300">
            {promptEra.shortTitle}
          </span>
        </div>

        <p className="text-xs font-medium uppercase tracking-wider text-stone-400 dark:text-stone-500">
          {direction === 'next' ? 'Кто правил сразу после?' : 'Кто правил непосредственно перед?'}
        </p>

        <h2 className="mt-2 text-2xl font-bold leading-snug sm:text-3xl">
          {formatRulerName(question.prompt)}
        </h2>

        {(showYearsHint || answered) && (
          <p className="mt-2 text-sm font-semibold text-amber-900 dark:text-amber-400">
            {question.prompt.years}
          </p>
        )}
      </div>

      {/* Answer Options */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {question.options.map((option, idx) => {
          const isCorrectOption = option.id === question.correct.id;
          const isSelected = option.id === selectedId;

          let cardClass =
            'border-stone-200 bg-white hover:border-amber-700/50 hover:bg-amber-50/40 dark:border-stone-800 dark:bg-[#1f1c19] dark:hover:border-amber-500/40 dark:hover:bg-amber-950/25';

          if (answered) {
            if (isCorrectOption) {
              cardClass =
                'border-emerald-400 bg-emerald-50 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/45 dark:text-emerald-100';
            } else if (isSelected) {
              cardClass =
                'border-rose-400 bg-rose-50 text-rose-950 dark:border-rose-700 dark:bg-rose-950/45 dark:text-rose-100';
            } else {
              cardClass =
                'border-stone-200 bg-stone-50/60 opacity-65 dark:border-stone-800 dark:bg-stone-900/50';
            }
          }

          return (
            <button
              key={option.id}
              type="button"
              disabled={answered}
              onClick={() => handleSelect(option.id)}
              className={`flex min-h-[64px] items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition active:scale-[0.99] ${cardClass}`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="hidden h-6 w-6 shrink-0 items-center justify-center rounded-md bg-stone-100 text-xs font-semibold text-stone-500 sm:flex dark:bg-stone-800 dark:text-stone-400">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-semibold leading-snug">
                    {formatRulerName(option)}
                  </div>
                  {answered && (
                    <div className="mt-0.5 text-xs text-stone-600 dark:text-stone-400">
                      {option.years} · №{option.order}
                    </div>
                  )}
                </div>
              </div>

              {answered && isCorrectOption && (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              )}
              {answered && isSelected && !isCorrectOption && (
                <XCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Next Button */}
      {answered && (
        <button
          type="button"
          onClick={handleNext}
          className="inline-flex w-full min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-amber-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-950 dark:bg-amber-600 dark:hover:bg-amber-500"
        >
          Следующий вопрос
          <ArrowRight className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
