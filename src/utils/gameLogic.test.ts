import { describe, expect, it } from 'vitest';
import { ERAS, RULERS } from '../data/rulers';
import {
  applyAnswerToProgress,
  buildNextRulerQuestion,
  buildTimelineQuestion,
  formatRulerName,
  getMasteryStatus,
  getNextRulerCandidates,
  pickOrderBatch,
} from './gameLogic';

function makeSeededRng(seed = 42) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

describe('RULERS dataset integrity', () => {
  it('contains all 43 rulers from Ivan III to Vladimir Putin (2nd period)', () => {
    expect(RULERS).toHaveLength(43);
    expect(RULERS[0].id).toBe('ivan-3');
    expect(RULERS[0].startYear).toBe(1462);
    expect(RULERS[RULERS.length - 1].id).toBe('putin-2');
    expect(RULERS[RULERS.length - 1].startYear).toBe(2012);
  });

  it('has unique IDs, strictly sequential orders 1..43, and valid eras', () => {
    const ids = new Set(RULERS.map((r) => r.id));
    expect(ids.size).toBe(RULERS.length);

    const validEras = new Set(ERAS.map((e) => e.id));
    RULERS.forEach((ruler, index) => {
      expect(ruler.order).toBe(index + 1);
      expect(validEras.has(ruler.eraId)).toBe(true);
      expect(ruler.years.length).toBeGreaterThan(0);
    });
  });

  it('fixes known infotables.ru date typos', () => {
    const sofia = RULERS.find((r) => r.id === 'sofia-alekseevna');
    const alex3 = RULERS.find((r) => r.id === 'alexander-3');
    const khrushchev = RULERS.find((r) => r.id === 'khrushchev');

    expect(sofia?.years).toBe('1682–1689');
    expect(alex3?.years).toBe('1881–1894');
    expect(khrushchev?.years).toBe('1953–1964');
  });

  it('disambiguates Vladimir Putin periods in display names', () => {
    const putin1 = RULERS.find((r) => r.id === 'putin-1')!;
    const putin2 = RULERS.find((r) => r.id === 'putin-2')!;
    expect(formatRulerName(putin1)).not.toBe(formatRulerName(putin2));
  });
});

describe('progress mastery logic', () => {
  it('flags mistakes for review and clears after two consecutive correct answers', () => {
    expect(getMasteryStatus(undefined)).toBe('unseen');

    const afterWrong = applyAnswerToProgress(undefined, false, 100);
    expect(afterWrong.needsReview).toBe(true);
    expect(getMasteryStatus(afterWrong)).toBe('needs_review');

    const afterOneRight = applyAnswerToProgress(afterWrong, true, 200);
    expect(afterOneRight.needsReview).toBe(true);
    expect(afterOneRight.streak).toBe(1);

    const afterTwoRight = applyAnswerToProgress(afterOneRight, true, 300);
    expect(afterTwoRight.needsReview).toBe(false);
    expect(getMasteryStatus(afterTwoRight)).toBe('learning');

    const afterThreeRight = applyAnswerToProgress(afterTwoRight, true, 400);
    expect(getMasteryStatus(afterThreeRight)).toBe('mastered');
  });
});

describe('pickOrderBatch', () => {
  it('returns chronologically sorted answer and non-identical shuffled batch', () => {
    const rng = makeSeededRng(7);
    const batch = pickOrderBatch(RULERS, 5, 'spread', undefined, rng);
    expect(batch.ordered).toHaveLength(5);
    expect(batch.shuffled).toHaveLength(5);

    for (let i = 1; i < batch.ordered.length; i++) {
      expect(batch.ordered[i].order).toBeGreaterThan(batch.ordered[i - 1].order);
    }
    const isSameOrder = batch.shuffled.every((r, i) => r.id === batch.ordered[i].id);
    expect(isSameOrder).toBe(false);
  });

  it('returns contiguous rulers in adjacent mode', () => {
    const rng = makeSeededRng(13);
    const batch = pickOrderBatch(RULERS, 4, 'adjacent', undefined, rng);
    expect(batch.ordered).toHaveLength(4);
    for (let i = 1; i < batch.ordered.length; i++) {
      expect(batch.ordered[i].order).toBe(batch.ordered[i - 1].order + 1);
    }
  });
});

describe('NextRuler question builder', () => {
  it('excludes boundary rulers for next and prev directions', () => {
    const nextCandidates = getNextRulerCandidates(RULERS, RULERS, 'next');
    const prevCandidates = getNextRulerCandidates(RULERS, RULERS, 'prev');

    expect(nextCandidates.some((r) => r.id === 'putin-2')).toBe(false);
    expect(prevCandidates.some((r) => r.id === 'ivan-3')).toBe(false);
    expect(nextCandidates).toHaveLength(42);
    expect(prevCandidates).toHaveLength(42);
  });

  it('builds 4 unique options containing the true chronological successor', () => {
    const rng = makeSeededRng(21);
    const peter1 = RULERS.find((r) => r.id === 'peter-1')!;
    const q = buildNextRulerQuestion(peter1, RULERS, [peter1], 'next', 'hard', rng);

    expect(q).not.toBeNull();
    expect(q!.correct.id).toBe('catherine-1');
    expect(q!.options).toHaveLength(4);
    expect(new Set(q!.options.map((o) => o.id)).size).toBe(4);
    expect(q!.options.some((o) => o.id === 'catherine-1')).toBe(true);
    expect(q!.options.some((o) => o.id === 'peter-1')).toBe(false);
  });
});

describe('TimelineInsert question builder', () => {
  it('places target in the exact chronological slot relative to sorted anchors', () => {
    const rng = makeSeededRng(99);
    for (let i = 0; i < 20; i++) {
      const q = buildTimelineQuestion(RULERS, RULERS, 4, new Set(), undefined, rng);
      expect(q).not.toBeNull();
      const { target, anchors, correctSlotIndex } = q!;
      expect(anchors).toHaveLength(4);

      for (let a = 1; a < anchors.length; a++) {
        expect(anchors[a].order).toBeGreaterThan(anchors[a - 1].order);
      }
      if (correctSlotIndex > 0) {
        expect(target.order).toBeGreaterThan(anchors[correctSlotIndex - 1].order);
      }
      if (correctSlotIndex < anchors.length) {
        expect(target.order).toBeLessThan(anchors[correctSlotIndex].order);
      }
    }
  });
});
