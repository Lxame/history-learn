import type { ReactNode } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Crown,
  GraduationCap,
  Moon,
  Sun,
} from 'lucide-react';
import type { ThemeMode } from '../types/app';

export type NavTab = 'train' | 'reference' | 'progress';

interface LayoutProps {
  activeTab: NavTab;
  activeModeTitle?: string;
  activeFilterSummary?: string;
  mistakeCount: number;
  theme: ThemeMode;
  onSelectTab: (tab: NavTab) => void;
  onExitMode: () => void;
  onToggleTheme: () => void;
  children: ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof GraduationCap }[] = [
  { id: 'train', label: 'Тренажёр', icon: GraduationCap },
  { id: 'reference', label: 'Справочник', icon: BookOpen },
  { id: 'progress', label: 'Прогресс', icon: BarChart3 },
];

export function Layout({
  activeTab,
  activeModeTitle,
  activeFilterSummary,
  mistakeCount,
  theme,
  onSelectTab,
  onExitMode,
  onToggleTheme,
  children,
}: LayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-20 border-b border-stone-200/80 bg-[#faf8f4]/90 backdrop-blur-md dark:border-stone-800/80 dark:bg-[#141210]/90">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          {activeModeTitle ? (
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={onExitMode}
                aria-label="Вернуться к выбору режимов"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 transition hover:bg-stone-100 dark:border-stone-800 dark:bg-[#1f1c19] dark:text-stone-200 dark:hover:bg-stone-800"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-base font-bold leading-tight">
                  {activeModeTitle}
                </h1>
                {activeFilterSummary && (
                  <p className="truncate text-[11px] text-stone-500 dark:text-stone-400">
                    {activeFilterSummary}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-900 text-amber-50 shadow-xs dark:bg-amber-600">
                <Crown className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-base font-bold leading-tight sm:text-lg">
                  Правители России
                </h1>
                <p className="text-[11px] text-stone-500 dark:text-stone-400">
                  Хронология · 1462 — н.в.
                </p>
              </div>
            </div>
          )}

          {/* Desktop Nav + Theme Toggle */}
          <div className="flex items-center gap-1.5">
            {!activeModeTitle && (
              <nav className="hidden items-center gap-1 rounded-xl bg-stone-200/60 p-1 sm:flex dark:bg-stone-800/70">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      className={`relative inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-stone-100'
                          : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {item.label}
                      {item.id === 'progress' && mistakeCount > 0 && (
                        <span className="ml-0.5 rounded-full bg-rose-600 px-1.5 py-0.2 text-[10px] font-bold text-white">
                          {mistakeCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 transition hover:bg-stone-100 dark:border-stone-800 dark:bg-[#1f1c19] dark:text-stone-200 dark:hover:bg-stone-800"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-4 pb-24 sm:pb-10">
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      {!activeModeTitle && (
        <nav className="safe-bottom fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-[#faf8f4]/95 backdrop-blur-md sm:hidden dark:border-stone-800 dark:bg-[#141210]/95">
          <div className="mx-auto grid max-w-md grid-cols-3 px-2 pt-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                    active
                      ? 'text-amber-900 dark:text-amber-400'
                      : 'text-stone-500 dark:text-stone-400'
                  }`}
                >
                  <div className="relative">
                    <Icon className="h-5 w-5" />
                    {item.id === 'progress' && mistakeCount > 0 && (
                      <span className="absolute -top-1 -right-2.5 rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white">
                        {mistakeCount}
                      </span>
                    )}
                  </div>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
