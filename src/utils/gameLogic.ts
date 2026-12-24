import type { MasteryStatus, Ruler, RulerProgress } from '../types/app';

export type Rng = () => number;

export function formatRulerName(ruler: Ruler, includePeriodLabel = true): string {
  if (includePeriodLabel && ruler.periodLabel) {
    return `${ruler.name} (${ruler.periodLabel})`;
  }
  return ruler.name;
}

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function getMasteryStatus(record?: RulerProgress): MasteryStatus {
  if (!record || (record.correct === 0 && record.wrong === 0)) {
    return 'unseen';
  }
  if (record.needsReview) {
    return 'needs_review';
  }
  if (record.streak >= 3 && record.correct >= 3) {
    return 'mastered';
  }
  return 'learning';
}

export function applyAnswerToProgress(
  previous: RulerProgress | undefined,
  correct: boolean,
  now: number = Date.now(),
): RulerProgress {
  const prev = previous ?? {
    correct: 0,
    wrong: 0,
    streak: 0,
    needsReview: false,
    lastSeenAt: 0,
  };

  if (correct) {
    const nextStreak = prev.streak + 1;
    // Clear needsReview after two consecutive correct answers
    const stillNeedsReview = prev.needsReview ? nextStreak < 2 : false;
    return {
      correct: prev.correct + 1,
      wrong: prev.wrong,
      streak: nextStreak,
      needsReview: stillNeedsReview,
      lastSeenAt: now,
    };
  }

  return {
    correct: prev.correct,
    wrong: prev.wrong + 1,
    streak: 0,
    needsReview: true,
    lastSeenAt: now,
  };
}

export interface OrderBatch {
  ordered: Ruler[];
  shuffled: Ruler[];
}

export function pickOrderBatch(
  pool: readonly Ruler[],
  desiredCount: number,
  spreadMode: 'spread' | 'adjacent',
  mistakeIds?: Set<string>,
  rng: Rng = Math.random,
): OrderBatch {
  const sortedPool = [...pool].sort((a, b) => a.order - b.order);
  const count = Math.min(Math.max(desiredCount, 2), sortedPool.length);

  if (count === 0) {
    return { ordered: [], shuffled: [] };
  }

  let selected: Ruler[];

  if (spreadMode === 'adjacent' && sortedPool.length > count) {
    const maxStart = sortedPool.length - count;
    const candidateStarts: number[] = [];
    for (let s = 0; s <= maxStart; s++) {
      candidateStarts.push(s);
    }

    // Prefer windows containing at least one mistake ruler when available
    const mistakeStarts =
      mistakeIds && mistakeIds.size > 0
        ? candidateStarts.filter((s) =>
            sortedPool.slice(s, s + count).some((r) => mistakeIds.has(r.id)),
          )
        : [];

    const startsPool = mistakeStarts.length > 0 && rng() < 0.7 ? mistakeStarts : candidateStarts;
    const startIdx = startsPool[Math.floor(rng() * startsPool.length)];
    selected = sortedPool.slice(startIdx, startIdx + count);
  } else {
    const mistakes =
      mistakeIds && mistakeIds.size > 0
        ? shuffle(
            sortedPool.filter((r) => mistakeIds.has(r.id)),
            rng,
          )
        : [];
    const others = shuffle(
      sortedPool.filter((r) => !mistakeIds?.has(r.id)),
      rng,
    );

    const maxMistakes = Math.min(mistakes.length, Math.ceil(count / 2));
    const chosen = [...mistakes.slice(0, maxMistakes), ...others].slice(0, count);
    selected = chosen.sort((a, b) => a.order - b.order);
  }

  // Ensure shuffled order differs from the sorted answer when possible
  let shuffled = shuffle(selected, rng);
  if (selected.length >= 2) {
    let attempts = 0;
    while (
      attempts < 8 &&
      shuffled.every((item, index) => item.id === selected[index].id)
    ) {
      shuffled = shuffle(selected, rng);
      attempts++;
    }
    if (shuffled.every((item, index) => item.id === selected[index].id)) {
      shuffled = [shuffled[1], shuffled[0], ...shuffled.slice(2)];
    }
  }

  return { ordered: selected, shuffled };
}

export interface NextRulerQuestion {
  prompt: Ruler;
  correct: Ruler;
  options: Ruler[];
  direction: 'next' | 'prev';
}

export function getNextRulerCandidates(
  activePool: readonly Ruler[],
  allRulers: readonly Ruler[],
  direction: 'next' | 'prev',
): Ruler[] {
  const sortedAll = [...allRulers].sort((a, b) => a.order - b.order);
  const firstId = sortedAll[0]?.id;
  const lastId = sortedAll[sortedAll.length - 1]?.id;

  return activePool.filter((ruler) => {
    if (direction === 'next') return ruler.id !== lastId;
    return ruler.id !== firstId;
  });
}

export function buildNextRulerQuestion(
  prompt: Ruler,
  allRulers: readonly Ruler[],
  activePool: readonly Ruler[],
  direction: 'next' | 'prev',
  difficulty: 'easy' | 'hard',
  rng: Rng = Math.random,
): NextRulerQuestion | null {
  const sortedAll = [...allRulers].sort((a, b) => a.order - b.order);
  const promptIdx = sortedAll.findIndex((r) => r.id === prompt.id);
  if (promptIdx === -1) return null;

  const targetIdx = direction === 'next' ? promptIdx + 1 : promptIdx - 1;
  const correct = sortedAll[targetIdx];
  if (!correct) return null;

  const excludedIds = new Set([prompt.id, correct.id]);
  let distractors: Ruler[] = [];

  if (difficulty === 'hard') {
    // Nearby rulers in chronological order make much better study distractors
    const nearby = sortedAll
      .filter((r) => !excludedIds.has(r.id))
      .sort(
        (a, b) =>
          Math.abs(a.order - correct.order) - Math.abs(b.order - correct.order),
      )
      .slice(0, 8);
    distractors = shuffle(nearby, rng).slice(0, 3);
  } else {
    const poolCandidates = activePool.filter((r) => !excludedIds.has(r.id));
    distractors = shuffle(poolCandidates, rng).slice(0, 3);
    if (distractors.length < 3) {
      const used = new Set([...excludedIds, ...distractors.map((d) => d.id)]);
      const fallback = sortedAll.filter((r) => !used.has(r.id));
      distractors = [...distractors, ...shuffle(fallback, rng).slice(0, 3 - distractors.length)];
    }
  }

  const options = shuffle([correct, ...distractors], rng);
  return { prompt, correct, options, direction };
}

export interface TimelineQuestion {
  target: Ruler;
  anchors: Ruler[];
  correctSlotIndex: number;
}

export function buildTimelineQuestion(
  activePool: readonly Ruler[],
  allRulers: readonly Ruler[],
  anchorCount: number,
  usedTargetIds: Set<string>,
  mistakeIds?: Set<string>,
  rng: Rng = Math.random,
): TimelineQuestion | null {
  const sortedAll = [...allRulers].sort((a, b) => a.order - b.order);
  if (sortedAll.length < 2) return null;

  const baseCandidates = activePool.length > 0 ? activePool : sortedAll;
  let unused = baseCandidates.filter((r) => !usedTargetIds.has(r.id));
  if (unused.length === 0) {
    unused = [...baseCandidates];
  }

  const mistakeCandidates =
    mistakeIds && mistakeIds.size > 0
      ? unused.filter((r) => mistakeIds.has(r.id))
      : [];

  const targetPool =
    mistakeCandidates.length > 0 && rng() < 0.65 ? mistakeCandidates : unused;
  const target = targetPool[Math.floor(rng() * targetPool.length)];
  if (!target) return null;

  const desiredAnchors = Math.min(Math.max(anchorCount, 2), sortedAll.length - 1);

  // Prefer anchors from activePool that do not share the exact same startYear as target
  const distinctYearActive = activePool.filter(
    (r) => r.id !== target.id && r.startYear !== target.startYear,
  );
  const distinctYearAll = sortedAll.filter(
    (r) => r.id !== target.id && r.startYear !== target.startYear,
  );

  let chosenAnchors: Ruler[] = [];
  if (distinctYearActive.length >= desiredAnchors) {
    chosenAnchors = shuffle(distinctYearActive, rng).slice(0, desiredAnchors);
  } else if (distinctYearAll.length >= desiredAnchors) {
    const picked = new Set(distinctYearActive.map((r) => r.id));
    const extra = shuffle(
      distinctYearAll.filter((r) => !picked.has(r.id)),
      rng,
    ).slice(0, desiredAnchors - distinctYearActive.length);
    chosenAnchors = [...distinctYearActive, ...extra];
  } else {
    chosenAnchors = shuffle(
      sortedAll.filter((r) => r.id !== target.id),
      rng,
    ).slice(0, desiredAnchors);
  }

  const anchors = chosenAnchors.sort((a, b) => a.order - b.order);

  // Find exact slot where target.order fits
  let correctSlotIndex = anchors.length;
  for (let i = 0; i < anchors.length; i++) {
    if (target.order < anchors[i].order) {
      correctSlotIndex = i;
      break;
    }
  }

  return { target, anchors, correctSlotIndex };
}
