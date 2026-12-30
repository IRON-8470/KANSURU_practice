import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Question, MistakeRecord, FilterState } from '../types';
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

interface PracticeModeProps {
  questions: Question[];
  mistakes: Record<string, MistakeRecord>;
  filter: FilterState;
  onRecordMistake: (id: string) => void;
  onExit: () => void;
}

export const PracticeMode: React.FC<PracticeModeProps> = ({
  questions,
  mistakes,
  filter,
  onRecordMistake,
  onExit,
}) => {
  const [initialDeck] = useState<Question[]>(() => {
    let list = questions.filter(q => {
      if (filter.subject !== 'all' && q.subject !== filter.subject) return false;
      if (filter.year !== 'all' && q.year.toString() !== filter.year) return false;
      if (filter.exam !== 'all' && q.exam !== filter.exam) return false;
      if (filter.target === 'mistakes_only' && !mistakes[q.id]) return false;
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

  const [currentDeck, setCurrentDeck] = useState<Question[]>(initialDeck);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [isExplanationOpen, setIsExplanationOpen] = useState(false);

  const [answerState, setAnswerState] = useState<{
    isCorrect: boolean;
  } | null>(null);

  const [sessionStats, setSessionStats] = useState<{
    correct: number;
    total: number;
    missedIds: string[];
  }>({ correct: 0, total: 0, missedIds: [] });

  const currentQ: Question | undefined = currentDeck[currentIndex];
  const progressPct = currentDeck.length > 0
    ? Math.round(((currentIndex + (answerState ? 1 : 0)) / currentDeck.length) * 100)
    : 0;

  const handleNext = useCallback(() => {
    setIsExplanationOpen(false);
    if (currentIndex < currentDeck.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setAnswerState(null);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    } else {
      setIsComplete(true);
    }
  }, [currentIndex, currentDeck.length]);

  const handlePrev = useCallback(() => {
    setIsExplanationOpen(false);
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
      setAnswerState(null);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [currentIndex]);

  const handleAnswer = useCallback(
    (userSaysCorrect: boolean) => {
      if (!currentQ || answerState) return;

      const isRight = userSaysCorrect === currentQ.isCorrect;
      setAnswerState({ isCorrect: isRight });

      if (!isRight) {
        onRecordMistake(currentQ.id);
      }

      setSessionStats(prev => ({
        correct: prev.correct + (isRight ? 1 : 0),
        total: prev.total + 1,
        missedIds: isRight ? prev.missedIds : [...prev.missedIds, currentQ.id],
      }));
    },
    [currentQ, answerState, onRecordMistake]
  );

  const handleRetryMissed = () => {
    const missedSet = new Set(sessionStats.missedIds);
    const nextDeck = currentDeck.filter(q => missedSet.has(q.id));
    if (nextDeck.length === 0) return;
    setCurrentDeck(nextDeck);
    setCurrentIndex(0);
    setAnswerState(null);
    setIsExplanationOpen(false);
    setIsComplete(false);
    setSessionStats({ correct: 0, total: 0, missedIds: [] });
  };

  const handleRestartAll = () => {
    setCurrentDeck(initialDeck);
    setCurrentIndex(0);
    setAnswerState(null);
    setIsExplanationOpen(false);
    setIsComplete(false);
    setSessionStats({ correct: 0, total: 0, missedIds: [] });
  };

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

      if (!answerState) {
        if (e.key === 'ArrowLeft' || e.key === '1') {
          e.preventDefault();
          handleAnswer(false);
        } else if (e.key === 'ArrowRight' || e.key === '2') {
          e.preventDefault();
          handleAnswer(true);
        }
      } else {
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
          e.preventDefault();
          handleNext();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          handlePrev();
        } else if (e.key === 'e' || e.key === 'E') {
          e.preventDefault();
          setIsExplanationOpen(true);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isComplete, isExplanationOpen, answerState, handleAnswer, handleNext, handlePrev]);

  const missedUniqueCount = useMemo(
    () => new Set(sessionStats.missedIds).size,
    [sessionStats.missedIds]
  );

  if (currentDeck.length === 0) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center p-6 bg-slate-50 text-center">
        <div className="max-w-sm w-full bg-white border border-slate-200 rounded-3xl p-8 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            出題できる問題がありません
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
            <h2 className="text-xl font-bold text-slate-900">お疲れさまでした</h2>
            <p className="text-xs text-slate-500">
              {currentDeck.length}問の練習を完了しました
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
                <span>間違えた {missedUniqueCount}問をもう一度</span>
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
      {/* Compact Header with Inline Judgment Indicator */}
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
            {answerState && currentQ && (
              <span
                className={`inline-flex items-center gap-1 text-xs sm:text-sm font-bold whitespace-nowrap ${
                  answerState.isCorrect ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {answerState.isCorrect ? (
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

      {/* Compact Pure Flashcard Area (Top-aligned, zero height change on judgment) */}
      <main className="grow max-w-2xl lg:max-w-3xl w-full mx-auto px-3 sm:px-6 pt-3.5 pb-28 flex flex-col">
        {currentQ && (
          <article
            key={currentQ.id}
            className={`bg-white border rounded-2xl p-4 sm:p-7 flex flex-col gap-3.5 transition-colors shadow-2xs animate-card-enter ${
              answerState
                ? answerState.isCorrect
                  ? 'bg-emerald-50/50 border-emerald-500'
                  : 'bg-rose-50/50 border-rose-500'
                : 'bg-white border-slate-200'
            }`}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span className="truncate">
                  <span className="font-semibold text-slate-700">{currentQ.year}年</span>
                  {' · '}
                  <span className="font-semibold text-indigo-600">{currentQ.subject}</span>
                  {' · '}
                  {currentQ.exam} 第{currentQ.major}問{currentQ.minor}
                </span>

                {/* Reserved single-line answer slot — zero layout shift */}
                <span className="h-5 shrink-0 inline-flex items-center text-xs font-bold whitespace-nowrap">
                  {answerState ? (
                    <span className={currentQ.isCorrect ? 'text-emerald-700' : 'text-rose-700'}>
                      答え：{currentQ.isCorrect ? '〇 正しい' : '✕ 誤り'}
                    </span>
                  ) : null}
                </span>
              </div>

              {/* Prominent Topic */}
              <div
                className={`rounded-xl px-3.5 py-2 ${
                  answerState
                    ? answerState.isCorrect
                      ? 'bg-emerald-100/80'
                      : 'bg-rose-100/80'
                    : 'bg-slate-100/90'
                }`}
              >
                <div className="text-[14px] sm:text-[16px] font-bold text-slate-900 leading-snug">
                  {currentQ.topic}
                </div>
              </div>
            </div>

            <div className="py-3 sm:py-5">
              <p className="text-[15.5px] sm:text-[18px] font-medium leading-[1.65] text-slate-900 select-text">
                <UnderlineStatement
                  statement={currentQ.statement}
                  underline={currentQ.underline}
                />
              </p>
            </div>
          </article>
        )}
      </main>

      {/* Compact Bottom Controls: docked & centered on PC */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/80 px-3 sm:px-6 pt-3 pb-safe">
        <div className="max-w-2xl lg:max-w-3xl mx-auto">
          {!answerState ? (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleAnswer(false)}
                className="h-12 sm:h-13 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-bold text-base inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
              >
                <XCircle className="w-5 h-5 text-rose-500" />
                <span>誤り</span>
              </button>

              <button
                type="button"
                onClick={() => handleAnswer(true)}
                className="h-12 sm:h-13 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 font-bold text-base inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                <span>正しい</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handlePrev}
                disabled={currentIndex === 0}
                className="h-12 sm:h-13 w-12 shrink-0 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30 inline-flex items-center justify-center active:scale-[0.97] transition-all cursor-pointer"
                aria-label="前の問題"
                title="前の問題"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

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
                onClick={handleNext}
                className="h-12 sm:h-13 grow rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
              >
                <span>{currentIndex < currentDeck.length - 1 ? '次の問題へ' : '結果を見る'}</span>
                <ArrowRight className="w-4 h-4 ml-0.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Explanation Dialog / Modal (Responsive: bottom-sheet on mobile, centered modal on PC) */}
      {isExplanationOpen && currentQ && (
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
                <div className="flex items-center gap-2.5 min-w-0">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">解説</h3>
                  <span className={`text-xs sm:text-sm font-bold ${currentQ.isCorrect ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {currentQ.isCorrect ? '〇 正しい記述' : '✕ 誤りの記述'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsExplanationOpen(false)}
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 transition-colors"
                  aria-label="閉じる"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
              <p className="text-[14.5px] sm:text-[15.5px] leading-[1.75] text-slate-800 whitespace-pre-line select-text">
                {currentQ.explanation}
              </p>

              {currentQ.keyPoint && (
                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50/80 border border-amber-200/70 text-amber-950 text-xs sm:text-sm">
                  <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <p className="leading-relaxed font-medium">{currentQ.keyPoint}</p>
                </div>
              )}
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
