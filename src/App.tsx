import React, { useState, useCallback } from 'react';
import { allQuestions, allSets } from './data/questions';
import { useStudyState } from './hooks/useStudyState';
import { HomeScreen } from './components/HomeScreen';
import { SessionSetupView } from './components/SessionSetupView';
import { PracticeMode } from './components/PracticeMode';
import { PracticalMode } from './components/PracticalMode';
import { MistakesView } from './components/MistakesView';
import { ScreenRoute, FilterState } from './types';

export default function App() {
  const [route, setRoute] = useState<ScreenRoute>({ view: 'home' });

  const {
    mistakes,
    mistakeCount,
    recordMistake,
    removeMistake,
    clearMistakes,
  } = useStudyState();

  const goHome = useCallback(() => {
    setRoute({ view: 'home' });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const openSetup = useCallback((mode: 'practice' | 'practical') => {
    setRoute({ view: 'setup', mode, presetTarget: 'all' });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const startSession = useCallback(
    (mode: 'practice' | 'practical', filter: FilterState) => {
      setRoute({ view: mode, filter });
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    []
  );

  const openMistakes = useCallback(() => {
    setRoute({ view: 'mistakes' });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const startMistakesPractice = useCallback(() => {
    setRoute({
      view: 'practice',
      filter: {
        subject: 'all',
        year: 'all',
        exam: 'all',
        target: 'mistakes_only',
        shuffle: true,
        limit: 20,
      },
    });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  if (route.view === 'setup') {
    return (
      <SessionSetupView
        mode={route.mode}
        presetTarget={route.presetTarget}
        questions={allQuestions}
        sets={allSets}
        mistakes={mistakes}
        onBack={goHome}
        onStart={filter => startSession(route.mode, filter)}
      />
    );
  }

  if (route.view === 'practice') {
    return (
      <PracticeMode
        questions={allQuestions}
        mistakes={mistakes}
        filter={route.filter}
        onRecordMistake={recordMistake}
        onExit={goHome}
      />
    );
  }

  if (route.view === 'practical') {
    return (
      <PracticalMode
        sets={allSets}
        mistakes={mistakes}
        filter={route.filter}
        onRecordMistake={recordMistake}
        onExit={goHome}
      />
    );
  }

  if (route.view === 'mistakes') {
    return (
      <MistakesView
        questions={allQuestions}
        mistakes={mistakes}
        onRemoveMistake={removeMistake}
        onClearMistakes={clearMistakes}
        onPracticeMistakes={startMistakesPractice}
        onBack={goHome}
      />
    );
  }

  return (
    <HomeScreen
      totalQuestions={allQuestions.length}
      totalSets={allSets.length}
      mistakeCount={mistakeCount}
      onOpenSetup={openSetup}
      onOpenMistakes={openMistakes}
    />
  );
}
