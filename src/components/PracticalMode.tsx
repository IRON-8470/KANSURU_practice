import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { QuestionSet, Question, MistakeRecord, FilterState } from '../types';
import { getQuestionsForSet } from '../data/questions';
import { UnderlineStatement } from './UnderlineStatement';
import {
  CheckCircle2,
  XCircle,
  ArrowRight,
  ChevronLeft,
  Lightbulb,
  RotateCcw,
  Home,
  BookOpen,
  X,
} from 'lucide-react';

interface PracticalModeProps {
  sets: QuestionSet[];
  mistakes: Record<string, MistakeRecord>;
  filter: FilterState;
  onRecordMistake: (id: string) => void;
  onExit: () => void;
}

export const PracticalMode: React.FC<PracticalModeProps> = ({
  sets,
  mistakes,
  filter,
  onRecordMistake,
  onExit,
}) => {
  const [initialDeck] = useState<QuestionSet[]>(() => {
    let list = sets.filter(s => {
      if (filter.subject !== 'all' && s.subject !== filter.subject) return false;
      if (filter.year !== 'all' && s.year.toString() !== filter.year) return false;
      if (filter.exam !== 'all' && s.exam !== filter.exam) return false;
      if (filter.target === 'mistakes_only' && !s.choiceIds.some(qId => Boolean(mistakes[qId]))) return false;
      return true;
    });

    if (filter.shuffle) {
      const shuffled = [...list];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      list = shuffled;
    }

    if (filter.limit > 0) {
      list = list.slice(0, filter.limit);
    }

    return list;
  });

  const [currentDeck, setCurrentDeck] = useState<QuestionSet[]>(initialDeck);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [isExplanationOpen, setIsExplanationOpen] = useState(false);

  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [comboAnswers, setComboAnswers] = useState<Record<string, boolean>>({});
  const [submittedResult, setSubmittedResult] = useState<{
    isCorrect: boolean;
    wrongChoiceIds: string[];
  } | null>(null);

  const [sessionStats, setSessionStats] = useState<{
    correct: number;
    total: number;
    missedSetIds: string[];
  }>({ correct: 0, total: 0, missedSetIds: [] });

  const currentSet: QuestionSet | undefined = currentDeck[currentIndex];
  const currentQuestions: Question[] = useMemo(() => {
    return currentSet ? getQuestionsForSet(currentSet.id) : [];
  }, [currentSet]);

  const progressPct = currentDeck.length > 0
    ? Math.round(((currentIndex + (submittedResult ? 1 : 0)) / currentDeck.length) * 100)
    : 0;

  const isSelectionReady = currentSet?.questionType === 'combination'
    ? currentQuestions.every(q => comboAnswers[q.id] !== undefined)
    : Boolean(selectedChoiceId);

  const resetQuestionState = useCallback(() => {
    setSelectedChoiceId(null);
    setComboAnswers({});
    setSubmittedResult(null);
    setIsExplanationOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleNextSet = useCallback(() => {
    setIsExplanationOpen(false);
    if (currentIndex < currentDeck.length - 1) {
      setCurrentIndex(prev => prev + 1);
      resetQuestionState();
    } else {
      setIsComplete(true);
    }
  }, [currentIndex, currentDeck.length, resetQuestionState]);

  const handlePrevSet = useCallback(() => {
    setIsExplanationOpen(false);
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
      resetQuestionState();
    }
  }, [currentIndex, resetQuestionState]);

  const handleSubmit = useCallback(() => {
    if (!currentSet || submittedResult || !isSelectionReady) return;

    let isAllCorrect = false;
    const wrongIds: string[] = [];

    if (currentSet.questionType !== 'combination') {
      isAllCorrect = selectedChoiceId === currentSet.targetChoiceId;
      if (!isAllCorrect) {
        if (currentSet.targetChoiceId) {
          wrongIds.push(currentSet.targetChoiceId);
          onRecordMistake(currentSet.targetChoiceId);
        }
        if (selectedChoiceId && selectedChoiceId !== currentSet.targetChoiceId) {
          wrongIds.push(selectedChoiceId);
          onRecordMistake(selectedChoiceId);
        }
      }
    } else {
      let allMatched = true;
      currentQuestions.forEach(q => {
        const userVal = comboAnswers[q.id];
        if (userVal !== q.isCorrect) {
          allMatched = false;
          wrongIds.push(q.id);
          onRecordMistake(q.id);
        }
      });
      isAllCorrect = allMatched;
    }

    setSubmittedResult({
      isCorrect: isAllCorrect,
      wrongChoiceIds: wrongIds,
    });

    setSessionStats(prev => ({
      correct: prev.correct + (isAllCorrect ? 1 : 0),
      total: prev.total + 1,
      missedSetIds: isAllCorrect ? prev.missedSetIds : [...prev.missedSetIds, currentSet.id],
    }));
  }, [currentSet, submittedResult, isSelectionReady, selectedChoiceId, currentQuestions, comboAnswers, onRecordMistake]);

  useEffect(() => {
    if (isComplete) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)) return;

      if (isExplanationOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setIsExplanationOpen(false);
        }
        return;
      }

      if (!submittedResult) {
        // Choice selection with keys 1, 2, 3, 4
        if (currentSet?.questionType !== 'combination') {
          if (['1', '2', '3', '4'].includes(e.key)) {
            const targetQ = currentQuestions.find(q => q.choiceNumber === e.key);
            if (targetQ) {
              e.preventDefault();
              setSelectedChoiceId(targetQ.id);
            }
          }
        }
        if (e.key === 'Enter' && isSelectionReady) {
          e.preventDefault();
          handleSubmit();
        }
      } else {
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
          e.preventDefault();
          handleNextSet();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          handlePrevSet();
        } else if (e.key === 'e' || e.key === 'E') {
          e.preventDefault();
          setIsExplanationOpen(true);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isComplete,
    isExplanationOpen,
    submittedResult,
    isSelectionReady,
    currentSet,
    currentQuestions,
    handleSubmit,
    handleNextSet,
    handlePrevSet,
  ]);

  const missedUniqueCount = useMemo(
    () => new Set(sessionStats.missedSetIds).size,
    [sessionStats.missedSetIds]
  );

  const handleRetryMissed = () => {
    const missedSet = new Set(sessionStats.missedSetIds);
    const nextDeck = currentDeck.filter(s => missedSet.has(s.id));
    if (nextDeck.length === 0) return;
    setCurrentDeck(nextDeck);
    setCurrentIndex(0);
    setIsComplete(false);
    setSessionStats({ correct: 0, total: 0, missedSetIds: [] });
    resetQuestionState();
  };

  const handleRestartAll = () => {
    setCurrentDeck(initialDeck);
    setCurrentIndex(0);
    setIsComplete(false);
    setSessionStats({ correct: 0, total: 0, missedSetIds: [] });
    resetQuestionState();
  };

  if (currentDeck.length === 0) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center p-6 bg-slate-50 text-center">
        <div className="max-w-sm w-full bg-white border border-slate-200 rounded-3xl p-8 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            出題できるセットがありません
          </h2>
          <button
            type="button"
            onClick={onExit}
            className="w-full h-12 rounded-xl bg-indigo-600 text-white font-semibold text-sm"
          >
            ホームへ戻る
          </button>
        </div>
      </div>
    );
  }

  if (isComplete) {
    const accuracy = sessionStats.total > 0
      ? Math.round((sessionStats.correct / sessionStats.total) * 100)
      : 0;

    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center px-5 py-8 bg-slate-50 animate-fade-in">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-7 text-center space-y-6">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-slate-900">演習完了</h2>
            <p className="text-xs text-slate-500">
              {currentDeck.length}セットの演習を完了しました
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 py-4 border-y border-slate-100">
            <div>
              <div className="text-xs text-slate-500">正答率</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-indigo-600 mt-1">
                {accuracy}%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">正解</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-emerald-600 mt-1">
                {sessionStats.correct}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">不正解</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-rose-600 mt-1">
                {missedUniqueCount}
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            {missedUniqueCount > 0 && (
              <button
                type="button"
                onClick={handleRetryMissed}
                className="w-full h-12 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>間違えた {missedUniqueCount}セットをもう一度</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleRestartAll}
              className="w-full h-12 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm active:scale-[0.98] transition-all cursor-pointer"
            >
              最初からやり直す
            </button>

            <button
              type="button"
              onClick={onExit}
              className="w-full h-12 rounded-xl text-slate-500 hover:text-slate-800 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>ホームへ戻る</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] flex flex-col bg-slate-50">
      {/* Compact Header with Inline Judgment Indicator (0px height added on submit) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 pt-safe">
        <div className="max-w-2xl lg:max-w-3xl mx-auto h-12 px-3 sm:px-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onExit}
            className="min-h-[40px] px-2 inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>終了</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="text-xs sm:text-sm font-bold font-mono tabular-nums text-slate-800 whitespace-nowrap">
              {currentIndex + 1} / {currentDeck.length}
            </span>
            <span className="hidden md:inline-flex text-[11px] text-slate-400 font-mono">
              ({progressPct}%)
            </span>
          </div>

          <div className="w-20 shrink-0 flex justify-end pr-1">
            {submittedResult && (
              <span
                className={`inline-flex items-center gap-1 text-xs sm:text-sm font-bold whitespace-nowrap ${
                  submittedResult.isCorrect ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {submittedResult.isCorrect ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>正解</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4" />
                    <span>不正解</span>
                  </>
                )}
              </span>
            )}
          </div>
        </div>

        <div className="h-[2px] w-full bg-slate-100">
          <div
            className="h-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* Compact Exam Content (Zero height increase on submit) */}
      <main className="grow max-w-2xl lg:max-w-3xl w-full mx-auto px-3 sm:px-6 pt-3 pb-28">
        {currentSet && (
          <div key={currentSet.id} className="space-y-2.5 animate-card-enter">
            {/* Compact Header Box */}
            <div className="rounded-xl sm:rounded-2xl bg-white border border-slate-200 p-3 sm:p-4 space-y-2 shadow-2xs">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="truncate">
                  <span className="font-semibold text-slate-700">{currentSet.year}年</span>
                  {' · '}
                  <span className="font-semibold text-indigo-600">{currentSet.subject}</span>
                  {' · '}
                  {currentSet.exam} 第{currentSet.major}問{currentSet.minor}
                </span>
              </div>

              <h2 className="text-[14px] sm:text-[16px] font-bold text-slate-900 leading-snug">
                {currentSet.topic}
              </h2>

              <div
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${
                  currentSet.questionType === 'select_one_correct'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : currentSet.questionType === 'select_one_incorrect'
                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                {currentSet.questionType === 'select_one_correct' ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>正しいものを1つ選ぶ</span>
                  </>
                ) : currentSet.questionType === 'select_one_incorrect' ? (
                  <>
                    <XCircle className="w-4 h-4 shrink-0" />
                    <span>誤りを1つ選ぶ</span>
                  </>
                ) : (
                  <span>〇✕ 各記述の正誤を選ぶ</span>
                )}
              </div>
            </div>

            {/* Compact Choice Cards — Truth mark sits in left column (0 extra lines!) */}
            <div className="space-y-2">
              {currentQuestions.map(q => {
                const isSelected = selectedChoiceId === q.id;
                const isTarget = q.id === currentSet.targetChoiceId;
                const isWrongInSubmission = submittedResult?.wrongChoiceIds.includes(q.id);

                if (currentSet.questionType !== 'combination') {
                  let cardClass = 'bg-white border-slate-200 hover:border-slate-300';
                  let badgeClass = 'bg-slate-100 text-slate-700';

                  if (submittedResult) {
                    if (isTarget) {
                      cardClass = 'bg-emerald-50/50 border-emerald-500';
                      badgeClass = 'bg-emerald-600 text-white';
                    } else if (isSelected && !submittedResult.isCorrect) {
                      cardClass = 'bg-rose-50/50 border-rose-500';
                      badgeClass = 'bg-rose-600 text-white';
                    }
                  } else if (isSelected) {
                    cardClass = 'bg-indigo-50/40 border-indigo-600 shadow-xs';
                    badgeClass = 'bg-indigo-600 text-white';
                  }

                  return (
                    <div
                      key={q.id}
                      onClick={() => !submittedResult && setSelectedChoiceId(q.id)}
                      className={`group rounded-xl sm:rounded-2xl border px-3.5 py-3 transition-all ${
                        !submittedResult ? 'cursor-pointer hover:border-indigo-300 hover:shadow-xs active:scale-[0.995]' : ''
                      } ${cardClass}`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex flex-col items-center gap-0.5 shrink-0 w-7">
                          <span
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${badgeClass}`}
                          >
                            {q.choiceNumber}
                          </span>
                          <span
                            className={`text-xs font-bold leading-none h-3.5 flex items-center ${
                              submittedResult
                                ? q.isCorrect
                                  ? 'text-emerald-600'
                                  : 'text-rose-600'
                                : 'invisible'
                            }`}
                          >
                            {q.isCorrect ? '〇' : '✕'}
                          </span>
                        </div>

                        <p className="grow min-w-0 text-[13.5px] sm:text-[15px] leading-[1.55] text-slate-900 select-text pt-0.5">
                          <UnderlineStatement
                            statement={q.statement}
                            underline={q.underline}
                          />
                        </p>
                      </div>
                    </div>
                  );
                }

                // Combination mode: swap same-height h-8 row on submit (0px height jump!)
                const currentComboVal = comboAnswers[q.id];

                return (
                  <div
                    key={q.id}
                    className={`rounded-xl sm:rounded-2xl border px-3.5 py-3 space-y-2 transition-colors ${
                      submittedResult
                        ? isWrongInSubmission
                          ? 'bg-rose-50/40 border-rose-400'
                          : 'bg-emerald-50/40 border-emerald-400'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center shrink-0">
                        {q.choiceNumber}
                      </span>

                      <p className="grow min-w-0 text-[13.5px] sm:text-[15px] leading-[1.55] text-slate-900 select-text pt-0.5">
                        <UnderlineStatement
                          statement={q.statement}
                          underline={q.underline}
                        />
                      </p>
                    </div>

                    {!submittedResult ? (
                      <div className="grid grid-cols-2 gap-2 pl-10">
                        <button
                          type="button"
                          onClick={() => setComboAnswers(prev => ({ ...prev, [q.id]: false }))}
                          className={`h-9 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                            currentComboVal === false
                              ? 'bg-rose-600 text-white border-rose-600'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          ✕ 誤り
                        </button>
                        <button
                          type="button"
                          onClick={() => setComboAnswers(prev => ({ ...prev, [q.id]: true }))}
                          className={`h-9 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                            currentComboVal === true
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          〇 正しい
                        </button>
                      </div>
                    ) : (
                      <div className="h-8 pl-10 flex items-center gap-2 text-xs">
                        <span className={`font-bold ${q.isCorrect ? 'text-emerald-700' : 'text-rose-700'}`}>
                          正解：{q.isCorrect ? '〇 正' : '✕ 誤'}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="text-slate-600">
                          回答：{currentComboVal ? '〇 正' : '✕ 誤'}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Compact Bottom Action Bar: centered & docked on PC */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/80 px-3 sm:px-6 pt-3 pb-safe">
        <div className="max-w-2xl lg:max-w-3xl mx-auto flex items-center gap-2.5">
          <button
            type="button"
            onClick={handlePrevSet}
            disabled={currentIndex === 0}
            className="h-12 sm:h-13 w-12 shrink-0 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30 inline-flex items-center justify-center active:scale-[0.97] transition-all cursor-pointer"
            aria-label="前の問題セット"
            title="前の問題セット"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {!submittedResult ? (
            <button
              type="button"
              disabled={!isSelectionReady}
              onClick={handleSubmit}
              className="h-12 sm:h-13 grow rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
            >
              <span>
                {isSelectionReady
                  ? '解答を確定する'
                  : currentSet?.questionType === 'combination'
                  ? 'すべての正誤を選択'
                  : '選択肢を1つ選ぶ'}
              </span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setIsExplanationOpen(true)}
                className="h-12 sm:h-13 px-4 sm:px-6 shrink-0 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-indigo-600" />
                <span>解説</span>
              </button>

              <button
                type="button"
                onClick={handleNextSet}
                className="h-12 sm:h-13 grow rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] whitespace-nowrap cursor-pointer"
              >
                <span>{currentIndex < currentDeck.length - 1 ? '次のセットへ' : '結果を見る'}</span>
                <ArrowRight className="w-4 h-4 ml-0.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Explanation Dialog / Modal for All Choices (Responsive: bottom-sheet on mobile, centered modal on PC) */}
      {isExplanationOpen && currentSet && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4 animate-fade-in"
          onClick={() => setIsExplanationOpen(false)}
        >
          <div
            className="w-full sm:max-w-xl lg:max-w-2xl max-h-[85dvh] bg-white rounded-t-3xl sm:rounded-2xl flex flex-col animate-slide-up shadow-2xl overflow-hidden border border-slate-200/50"
            onClick={e => e.stopPropagation()}
          >
            <div className="pt-3 px-5 sm:px-6 pb-3 border-b border-slate-100 shrink-0">
              <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto mb-3 sm:hidden" />
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">解説</h3>
                  <p className="text-xs text-slate-500 truncate">{currentSet.topic}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsExplanationOpen(false)}
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 shrink-0 transition-colors"
                  aria-label="閉じる"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto divide-y divide-slate-100">
              {currentQuestions.map(q => {
                const isTarget = q.id === currentSet.targetChoiceId;
                return (
                  <div key={q.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-center gap-2">
                      <span className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                        isTarget
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}>
                        {q.choiceNumber}
                      </span>
                      <span className={`text-xs font-bold ${q.isCorrect ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {q.isCorrect ? '〇 正しい' : '✕ 誤り'}
                        {isTarget && (
                          <span className="ml-1.5 text-slate-500 font-medium">（解答）</span>
                        )}
                      </span>
                    </div>

                    <p className="text-[13.5px] sm:text-sm leading-[1.7] text-slate-800 whitespace-pre-line select-text">
                      {q.explanation}
                    </p>

                    {q.keyPoint && (
                      <div className="flex items-start gap-2.5 text-xs text-amber-950 bg-amber-50/80 border border-amber-200/50 rounded-xl px-3 py-2">
                        <Lightbulb className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <span>{q.keyPoint}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="px-5 sm:px-6 pt-3 pb-safe sm:pb-4 border-t border-slate-100 shrink-0">
              <button
                type="button"
                onClick={() => setIsExplanationOpen(false)}
                className="w-full h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm transition-colors cursor-pointer"
              >
                閉じる
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
