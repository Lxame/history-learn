import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Flame, Plus, XCircle } from 'lucide-react';
import { ERA_BY_ID } from '../data/rulers';
import type { StudyModeProps } from '../types/app';
import {
  buildTimelineQuestion,
  formatRulerName,
  type TimelineQuestion,
} from '../utils/gameLogic';

export function TimelineInsertMode({
  rulers,
  allRulers,
  mistakeIds,
  onRecordResult,
}: StudyModeProps) {
  const [anchorCount, setAnchorCount] = useState(3);
  const usedIdsRef = useRef<Set<string>>(new Set());
  const [question, setQuestion] = useState<TimelineQuestion | null>(() =>
    buildTimelineQuestion(rulers, allRulers, 3, new Set(), mistakeIds),
  );
  const [pickedSlot, setPickedSlot] = useState<number | null>(null);
  const [stats, setStats] = useState({ correct: 0, total: 0, streak: 0 });

  const nextQuestion = useCallback(
    (nextAnchors: number) => {
      if (usedIdsRef.current.size >= Math.max(rulers.length, 1)) {
        usedIdsRef.current.clear();
      }
      const q = buildTimelineQuestion(
        rulers,
        allRulers,
        nextAnchors,
        usedIdsRef.current,
        mistakeIds,
      );
      if (q) {
        usedIdsRef.current.add(q.target.id);
      }
      setQuestion(q);
      setPickedSlot(null);
    },
    [allRulers, mistakeIds, rulers],
  );

  const rulersKey = useMemo(() => rulers.map((r) => r.id).join(','), [rulers]);
  useEffect(() => {
    usedIdsRef.current.clear();
    nextQuestion(anchorCount);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rulersKey]);

  const handlePickSlot = (slotIdx: number) => {
    if (!question || pickedSlot !== null) return;
    setPickedSlot(slotIdx);
    const isCorrect = slotIdx === question.correctSlotIndex;
    onRecordResult(question.target.id, isCorrect);
    setStats((prev) => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1,
      streak: isCorrect ? prev.streak + 1 : 0,
    }));
  };

  useEffect(() => {
    if (pickedSlot === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        nextQuestion(anchorCount);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [anchorCount, nextQuestion, pickedSlot]);

  if (!question) {
    return null;
  }

  const answered = pickedSlot !== null;
  const isCorrect = answered && pickedSlot === question.correctSlotIndex;
  const targetEra = ERA_BY_ID[question.target.eraId];

  const getSlotLabel = (slotIdx: number) => {
    if (slotIdx === 0) return `Раньше (${question.anchors[0].startYear})`;
    if (slotIdx === question.anchors.length) {
      const last = question.anchors[question.anchors.length - 1];
      return `Позже (${last.startYear})`;
    }
    return `Между ${question.anchors[slotIdx - 1].startYear} и ${question.anchors[slotIdx].startYear}`;
  };

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-white p-2.5 dark:border-stone-800 dark:bg-[#1f1c19]">
        <div className="flex items-center gap-1 rounded-xl bg-stone-100 p-1 dark:bg-stone-800/80">
          {[3, 4].map((count) => (
            <button
              key={count}
              type="button"
              onClick={() => {
                setAnchorCount(count);
                nextQuestion(count);
              }}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                anchorCount === count
                  ? 'bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-stone-100'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              {count} опоры
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs text-stone-500 dark:text-stone-400">
          <span>
            Верно:{' '}
            <strong className="text-stone-900 dark:text-stone-100">
              {stats.correct}/{stats.total}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-amber-800 dark:text-amber-400">
            <Flame className="h-3.5 w-3.5" />
            {stats.streak}
          </span>
        </div>
      </div>

      {/* Target Card */}
      <div className="rounded-2xl border-2 border-amber-800/30 bg-white p-4 text-center shadow-sm dark:border-amber-500/30 dark:bg-[#1f1c19]">
        <div className="flex items-center justify-center gap-2">
          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-900 dark:bg-amber-950/50 dark:text-amber-300">
            {targetEra.shortTitle}
          </span>
        </div>
        <p className="mt-2 text-xs font-medium text-stone-500 dark:text-stone-400">
          В какой промежуток времени правил(а):
        </p>
        <h2 className="mt-1 text-xl font-bold sm:text-2xl">
          {formatRulerName(question.target)}
        </h2>
        {answered && (
          <p className="mt-1.5 text-sm font-semibold text-amber-900 dark:text-amber-400">
            {question.target.years} · №{question.target.order}
          </p>
        )}
      </div>

      {/* Vertical Timeline */}
      <div className="relative pl-5">
        <div className="absolute top-4 bottom-4 left-2 w-0.5 bg-stone-200 dark:bg-stone-800" />

        <div className="space-y-2">
          {Array.from({ length: question.anchors.length + 1 }).map((_, slotIdx) => {
            const anchorAfter = question.anchors[slotIdx];
            const isCorrectSlot = slotIdx === question.correctSlotIndex;
            const isPickedSlot = slotIdx === pickedSlot;

            return (
              <div key={slotIdx} className="space-y-2">
                {/* Slot Button / Result Banner */}
                <div className="relative">
                  <span
                    className={`absolute top-1/2 -left-[17px] h-2.5 w-2.5 -translate-y-1/2 rounded-full border-2 ${
                      !answered
                        ? 'border-amber-700 bg-white dark:border-amber-500 dark:bg-stone-900'
                        : isCorrectSlot
                          ? 'border-emerald-600 bg-emerald-500'
                          : isPickedSlot
                            ? 'border-rose-600 bg-rose-500'
                            : 'border-stone-300 bg-stone-200 dark:border-stone-700 dark:bg-stone-800'
                    }`}
                  />

                  {!answered ? (
                    <button
                      type="button"
                      onClick={() => handlePickSlot(slotIdx)}
                      className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-dashed border-amber-700/45 bg-amber-50/40 px-3.5 py-2 text-left text-xs font-semibold text-amber-950 transition hover:border-amber-800 hover:bg-amber-100/60 active:scale-[0.99] dark:border-amber-500/40 dark:bg-amber-950/20 dark:text-amber-200 dark:hover:bg-amber-950/40"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Plus className="h-4 w-4" />
                        Вставить сюда
                      </span>
                      <span className="font-normal text-stone-500 dark:text-stone-400">
                        {getSlotLabel(slotIdx)}
                      </span>
                    </button>
                  ) : isCorrectSlot ? (
                    <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-emerald-400 bg-emerald-50 px-3.5 py-2.5 dark:border-emerald-700 dark:bg-emerald-950/45">
                      <div>
                        <div className="text-sm font-bold text-emerald-950 dark:text-emerald-100">
                          {formatRulerName(question.target)}
                        </div>
                        <div className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
                          {question.target.years} · {isCorrect ? 'Верно!' : 'Правильное место'}
                        </div>
                      </div>
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    </div>
                  ) : isPickedSlot ? (
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
                      <span>Ваш выбор ({getSlotLabel(slotIdx)})</span>
                      <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                    </div>
                  ) : null}
                </div>

                {/* Anchor Ruler Card */}
                {anchorAfter && (
                  <div className="relative rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 dark:border-stone-800 dark:bg-[#1f1c19]">
                    <span className="absolute top-1/2 -left-[16px] h-2 w-2 -translate-y-1/2 rounded-full bg-stone-400 dark:bg-stone-600" />
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold leading-snug">
                        {formatRulerName(anchorAfter)}
                      </span>
                      <span className="shrink-0 rounded-md bg-stone-100 px-2 py-0.5 text-xs font-semibold text-stone-700 dark:bg-stone-800 dark:text-stone-300">
                        {anchorAfter.years}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Next CTA */}
      {answered && (
        <button
          type="button"
          onClick={() => nextQuestion(anchorCount)}
          className="inline-flex w-full min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-amber-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-950 dark:bg-amber-600 dark:hover:bg-amber-500"
        >
          Следующий правитель
          <ArrowRight className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
