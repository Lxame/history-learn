import { useCallback, useEffect, useMemo, useState } from 'react';
import { ERAS, RULERS } from '../data/rulers';
import type { EraId, ProgressMap, ThemeMode } from '../types/app';
import { applyAnswerToProgress, getMasteryStatus } from '../utils/gameLogic';

const PROGRESS_STORAGE_KEY = 'history-learn:progress:v1';
const SETTINGS_STORAGE_KEY = 'history-learn:settings:v1';

interface StoredSettings {
  selectedEras: EraId[];
  onlyMistakes: boolean;
  theme: ThemeMode;
}

const DEFAULT_ERAS: EraId[] = ERAS.map((e) => e.id);

function loadProgress(): ProgressMap {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed as ProgressMap;
    }
  } catch {
    // Ignore corrupted storage
  }
  return {};
}

function loadSettings(): StoredSettings {
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches;

  const fallback: StoredSettings = {
    selectedEras: DEFAULT_ERAS,
    onlyMistakes: false,
    theme: prefersDark ? 'dark' : 'light',
  };

  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StoredSettings>;
    const validEraSet = new Set<EraId>(DEFAULT_ERAS);
    const eras = Array.isArray(parsed.selectedEras)
      ? parsed.selectedEras.filter((e): e is EraId => validEraSet.has(e as EraId))
      : DEFAULT_ERAS;

    return {
      selectedEras: eras.length > 0 ? eras : DEFAULT_ERAS,
      onlyMistakes: Boolean(parsed.onlyMistakes),
      theme: parsed.theme === 'dark' || parsed.theme === 'light' ? parsed.theme : fallback.theme,
    };
  } catch {
    return fallback;
  }
}

export function useProgressStore() {
  const [progress, setProgress] = useState<ProgressMap>(loadProgress);
  const [settings, setSettings] = useState<StoredSettings>(loadSettings);

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors
    }
  }, [progress]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', settings.theme === 'dark');
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', settings.theme === 'dark' ? '#1c1917' : '#7c2d12');
    }
  }, [settings.theme]);

  const recordResult = useCallback((rulerId: string, correct: boolean) => {
    setProgress((prev) => ({
      ...prev,
      [rulerId]: applyAnswerToProgress(prev[rulerId], correct),
    }));
  }, []);

  const resetProgress = useCallback(() => {
    setProgress({});
    setSettings((prev) => ({ ...prev, onlyMistakes: false }));
  }, []);

  const toggleEra = useCallback((eraId: EraId) => {
    setSettings((prev) => {
      const exists = prev.selectedEras.includes(eraId);
      if (exists && prev.selectedEras.length === 1) {
        // Keep at least one era selected
        return prev;
      }
      const nextEras = exists
        ? prev.selectedEras.filter((e) => e !== eraId)
        : [...prev.selectedEras, eraId];
      return { ...prev, selectedEras: nextEras };
    });
  }, []);

  const selectAllEras = useCallback(() => {
    setSettings((prev) => ({ ...prev, selectedEras: DEFAULT_ERAS }));
  }, []);

  const setOnlyMistakes = useCallback((value: boolean) => {
    setSettings((prev) => ({ ...prev, onlyMistakes: value }));
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  }, []);

  const mistakeIds = useMemo(() => {
    const ids = new Set<string>();
    for (const ruler of RULERS) {
      if (getMasteryStatus(progress[ruler.id]) === 'needs_review') {
        ids.add(ruler.id);
      }
    }
    return ids;
  }, [progress]);

  const eraFilteredRulers = useMemo(() => {
    const eraSet = new Set(settings.selectedEras);
    return RULERS.filter((r) => eraSet.has(r.eraId));
  }, [settings.selectedEras]);

  const activeRulers = useMemo(() => {
    if (settings.onlyMistakes) {
      const mistakesInEra = eraFilteredRulers.filter((r) => mistakeIds.has(r.id));
      if (mistakesInEra.length > 0) return mistakesInEra;
      const allMistakes = RULERS.filter((r) => mistakeIds.has(r.id));
      if (allMistakes.length > 0) return allMistakes;
    }
    return eraFilteredRulers;
  }, [eraFilteredRulers, mistakeIds, settings.onlyMistakes]);

  const summary = useMemo(() => {
    let mastered = 0;
    let learning = 0;
    let needsReview = 0;
    let unseen = 0;
    let totalCorrect = 0;
    let totalWrong = 0;

    for (const ruler of RULERS) {
      const rec = progress[ruler.id];
      const status = getMasteryStatus(rec);
      if (status === 'mastered') mastered++;
      else if (status === 'learning') learning++;
      else if (status === 'needs_review') needsReview++;
      else unseen++;

      if (rec) {
        totalCorrect += rec.correct;
        totalWrong += rec.wrong;
      }
    }

    const totalAnswers = totalCorrect + totalWrong;
    const accuracy = totalAnswers > 0 ? Math.round((totalCorrect / totalAnswers) * 100) : 0;

    return {
      total: RULERS.length,
      mastered,
      learning,
      needsReview,
      unseen,
      totalCorrect,
      totalWrong,
      totalAnswers,
      accuracy,
    };
  }, [progress]);

  return {
    progress,
    settings,
    mistakeIds,
    eraFilteredRulers,
    activeRulers,
    summary,
    recordResult,
    resetProgress,
    toggleEra,
    selectAllEras,
    setOnlyMistakes,
    toggleTheme,
  };
}
