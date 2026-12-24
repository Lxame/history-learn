import { useMemo, useState } from 'react';
import { HomeView } from './components/HomeView';
import { Layout, type NavTab } from './components/Layout';
import { ProgressView } from './components/ProgressView';
import { ReferenceView } from './components/ReferenceView';
import { ERAS, RULERS } from './data/rulers';
import { getStudyModeById } from './modes/registry';
import { useProgressStore } from './store/useProgress';

export function App() {
  const {
    progress,
    settings,
    mistakeIds,
    activeRulers,
    summary,
    recordResult,
    resetProgress,
    toggleEra,
    selectAllEras,
    setOnlyMistakes,
    toggleTheme,
  } = useProgressStore();

  const [activeTab, setActiveTab] = useState<NavTab>('train');
  const [activeModeId, setActiveModeId] = useState<string | null>(null);

  const activeMode = getStudyModeById(activeModeId);

  const filterSummary = useMemo(() => {
    if (settings.onlyMistakes && mistakeIds.size > 0) {
      return `Работа над ошибками · ${activeRulers.length} прав.`;
    }
    if (settings.selectedEras.length === ERAS.length) {
      return `Все эпохи · ${activeRulers.length} прав.`;
    }
    return `Выбрано эпох: ${settings.selectedEras.length} · ${activeRulers.length} прав.`;
  }, [activeRulers.length, mistakeIds.size, settings.onlyMistakes, settings.selectedEras.length]);

  const handleStartMode = (modeId: string) => {
    setActiveModeId(modeId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExitMode = () => {
    setActiveModeId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePracticeMistakes = () => {
    setOnlyMistakes(true);
    setActiveTab('train');
    setActiveModeId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const ActiveModeComponent = activeMode?.component;

  return (
    <Layout
      activeTab={activeTab}
      activeModeTitle={activeMode?.title}
      activeFilterSummary={activeMode ? filterSummary : undefined}
      mistakeCount={mistakeIds.size}
      theme={settings.theme}
      onSelectTab={(tab) => {
        setActiveTab(tab);
        setActiveModeId(null);
      }}
      onExitMode={handleExitMode}
      onToggleTheme={toggleTheme}
    >
      {ActiveModeComponent ? (
        <ActiveModeComponent
          rulers={activeRulers}
          allRulers={RULERS}
          mistakeIds={mistakeIds}
          onRecordResult={recordResult}
          onExit={handleExitMode}
        />
      ) : activeTab === 'train' ? (
        <HomeView
          selectedEras={settings.selectedEras}
          onlyMistakes={settings.onlyMistakes}
          mistakeCount={mistakeIds.size}
          activeRulerCount={activeRulers.length}
          summary={summary}
          onToggleEra={toggleEra}
          onSelectAllEras={selectAllEras}
          onToggleOnlyMistakes={setOnlyMistakes}
          onStartMode={handleStartMode}
        />
      ) : activeTab === 'reference' ? (
        <ReferenceView progress={progress} />
      ) : (
        <ProgressView
          progress={progress}
          summary={summary}
          onPracticeMistakes={handlePracticeMistakes}
          onResetProgress={resetProgress}
        />
      )}
    </Layout>
  );
}

export default App;
