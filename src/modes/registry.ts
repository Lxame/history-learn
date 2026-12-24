import { ArrowDownUp, GitCommitHorizontal, Layers, StepForward } from 'lucide-react';
import type { StudyModeDefinition } from '../types/app';
import { FlashcardsMode } from './FlashcardsMode';
import { NextRulerMode } from './NextRulerMode';
import { OrderMode } from './OrderMode';
import { TimelineInsertMode } from './TimelineInsertMode';

/**
 * Единый реестр учебных режимов.
 * Чтобы добавить новый режим, создайте компонент с интерфейсом StudyModeProps
 * и добавьте его описание в этот массив — он автоматически появится в приложении.
 */
export const STUDY_MODES: StudyModeDefinition[] = [
  {
    id: 'flashcards',
    title: 'Карточки: Имя ↔ Годы',
    shortTitle: 'Карточки',
    description: 'Переворачивайте карточки по хронологии или случайно, отмечая «Помню» и «Не помню».',
    badge: 'Запоминание дат',
    icon: Layers,
    minRulers: 1,
    accentClass: 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300',
    component: FlashcardsMode,
  },
  {
    id: 'order',
    title: 'Расставь по порядку',
    shortTitle: 'По порядку',
    description: 'Выстройте 4–6 правителей в правильной хронологии — вразброс или подряд из одной эпохи.',
    badge: 'Хронология',
    icon: ArrowDownUp,
    minRulers: 2,
    accentClass: 'bg-sky-100 text-sky-900 dark:bg-sky-950/60 dark:text-sky-300',
    component: OrderMode,
  },
  {
    id: 'next-ruler',
    title: 'Кто следующий?',
    shortTitle: 'Следующий',
    description: 'Выберите преемника (или предшественника) из 4 вариантов с режимом сложных соседей.',
    badge: 'Цепочка правлений',
    icon: StepForward,
    minRulers: 1,
    accentClass: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300',
    component: NextRulerMode,
  },
  {
    id: 'timeline',
    title: 'Вставь на таймлайн',
    shortTitle: 'Таймлайн',
    description: 'Определите, в какой промежуток на вертикальной ленте времени попадает правитель.',
    badge: 'Ориентация в веках',
    icon: GitCommitHorizontal,
    minRulers: 1,
    accentClass: 'bg-violet-100 text-violet-900 dark:bg-violet-950/60 dark:text-violet-300',
    component: TimelineInsertMode,
  },
];

export function getStudyModeById(id: string | null): StudyModeDefinition | undefined {
  if (!id) return undefined;
  return STUDY_MODES.find((m) => m.id === id);
}
