import type { ComponentType } from 'react';
import type { LucideIcon } from 'lucide-react';

export type EraId = 'moscow_tsars' | 'romanov_tsars' | 'emperors' | 'ussr_rf';

export interface EraInfo {
  id: EraId;
  title: string;
  shortTitle: string;
  period: string;
  description: string;
}

export interface Ruler {
  id: string;
  order: number;
  name: string;
  /** Disambiguator shown when a person appears multiple times (e.g. В. В. Путин). */
  periodLabel?: string;
  years: string;
  startYear: number;
  endYear: number | null;
  eraId: EraId;
  tableSection: string;
  role: string;
  details: string;
  /** Note documenting a typo corrected from the infotables.ru source table. */
  sourceNote?: string;
}

export type MasteryStatus = 'unseen' | 'needs_review' | 'learning' | 'mastered';

export interface RulerProgress {
  correct: number;
  wrong: number;
  streak: number;
  needsReview: boolean;
  lastSeenAt: number;
}

export type ProgressMap = Record<string, RulerProgress>;

export type ThemeMode = 'light' | 'dark';

export interface StudyModeProps {
  /** Filtered rulers matching the user's selected eras (and mistake toggle). */
  rulers: Ruler[];
  /** Full chronological list of all 43 rulers (used for neighbor lookups and context). */
  allRulers: Ruler[];
  /** Set of ruler IDs currently flagged for mistake review. */
  mistakeIds: Set<string>;
  /** Record whether the user answered correctly for a specific ruler. */
  onRecordResult: (rulerId: string, correct: boolean) => void;
  /** Return to the home mode picker. */
  onExit: () => void;
}

export interface StudyModeDefinition {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  badge: string;
  icon: LucideIcon;
  minRulers: number;
  accentClass: string;
  component: ComponentType<StudyModeProps>;
}
