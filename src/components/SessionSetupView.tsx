import React, { useState, useMemo } from 'react';
import { Question, QuestionSet, MistakeRecord, FilterState } from '../types';
import { ChevronLeft, Shuffle, Play } from 'lucide-react';

interface SessionSetupViewProps {
  mode: 'practice' | 'practical';
  presetTarget?: 'all' | 'mistakes_only';
  questions: Question[];
  sets: QuestionSet[];
  mistakes: Record<string, MistakeRecord>;
  onBack: () => void;
  onStart: (filter: FilterState) => void;
}

export const SessionSetupView: React.FC<SessionSetupViewProps> = ({
  mode,
  presetTarget = 'all',
  questions,
  sets,
  mistakes,
  onBack,
  onStart,
}) => {
  const [filter, setFilter] = useState<FilterState>({
    subject: 'all',
    year: 'all',
    exam: 'all',
    target: presetTarget,
    shuffle: true,
    limit: 20,
  });

  const years = useMemo(
    () => Array.from(new Set(questions.map(q => q.year))).sort((a, b) => b - a),
    [questions]
  );

  const exams = useMemo(
    () => Array.from(new Set(questions.map(q => q.exam))),
    [questions]
  );

  const totalMatchCount = useMemo(() => {
    if (mode === 'practice') {
      return questions.filter(q => {
        if (filter.subject !== 'all' && q.subject !== filter.subject) return false;
        if (filter.year !== 'all' && q.year.toString() !== filter.year) return false;
        if (filter.exam !== 'all' && q.exam !== filter.exam) return false;
        if (filter.target === 'mistakes_only' && !mistakes[q.id]) return false;
        return true;
      }).length;
    }

    return sets.filter(s => {
      if (filter.subject !== 'all' && s.subject !== filter.subject) return false;
      if (filter.year !== 'all' && s.year.toString() !== filter.year) return false;
      if (filter.exam !== 'all' && s.exam !== filter.exam) return false;
      if (filter.target === 'mistakes_only' && !s.choiceIds.some(qId => Boolean(mistakes[qId]))) return false;
      return true;
    }).length;
  }, [mode, questions, sets, mistakes, filter]);

  const startCount = filter.limit > 0 ? Math.min(filter.limit, totalMatchCount) : totalMatchCount;
  const unitLabel = mode === 'practice' ? '問' : 'セット';
  const limitOptions = mode === 'practice' ? [10, 20, 30, 50, 0] : [5, 10, 20, 30, 0];

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) return;
      if (e.key === 'Enter' && totalMatchCount > 0) {
        e.preventDefault();
        onStart(filter);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [totalMatchCount, filter, onStart]);

  return (
    <div className="min-h-[100dvh] flex flex-col bg-slate-50">
      {/* Header */}
      <header className="sticky top-0 z-30 h-14 bg-white/90 backdrop-blur-md border-b border-slate-200/80 pt-safe">
        <div className="max-w-2xl lg:max-w-3xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] px-2.5 inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
            <span>戻る</span>
          </button>
          <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
            {mode === 'practice' ? '単語カード練習' : '本番4択演習'} の設定
          </h1>
          <div className="w-16 shrink-0" aria-hidden="true" />
        </div>
      </header>

      {/* Minimal Filter Controls */}
      <main className="grow max-w-2xl lg:max-w-3xl w-full mx-auto px-4 sm:px-6 pt-6 pb-32 space-y-5 animate-fade-in">
        {/* Target */}
        <section className="space-y-2">
          <h2 className="text-xs font-semibold text-slate-500 px-1">出題範囲</h2>
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-200/70 rounded-2xl">
            <button
              type="button"
              onClick={() => setFilter(f => ({ ...f, target: 'all' }))}
              className={`min-h-[44px] rounded-xl text-sm font-semibold transition-all ${
                filter.target === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              すべて
            </button>
            <button
              type="button"
              onClick={() => setFilter(f => ({ ...f, target: 'mistakes_only' }))}
              className={`min-h-[44px] rounded-xl text-sm font-semibold transition-all ${
                filter.target === 'mistakes_only' ? 'bg-white text-rose-600 shadow-xs' : 'text-slate-600'
              }`}
            >
              間違えた問題
            </button>
          </div>
        </section>

        {/* Subject */}
        <section className="space-y-2">
          <h2 className="text-xs font-semibold text-slate-500 px-1">科目</h2>
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-200/70 rounded-2xl">
            {([
              { id: 'all', label: '全科目' },
              { id: '化学基礎', label: '化学基礎' },
              { id: '化学', label: '化学' },
            ] as const).map(opt => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(f => ({ ...f, subject: opt.id }))}
                className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                  filter.subject === opt.id ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        {/* Question Count per Session */}
        <section className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-semibold text-slate-500">
              1回あたりの{mode === 'practice' ? '問題数' : 'セット数'}
            </h2>
            <span className="text-xs text-slate-400 font-mono tabular-nums">
              該当 {totalMatchCount}{unitLabel}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1.5 p-1 bg-slate-200/70 rounded-2xl">
            {limitOptions.map(val => (
              <button
                key={val}
                type="button"
                onClick={() => setFilter(f => ({ ...f, limit: val }))}
                className={`min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold font-mono tabular-nums transition-all whitespace-nowrap ${
                  filter.limit === val ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600'
                }`}
              >
                {val === 0 ? '全部' : val}
              </button>
            ))}
          </div>
        </section>

        {/* Year / Exam / Shuffle */}
        <section className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100 overflow-hidden">
          <label className="flex items-center justify-between px-4 min-h-[56px] cursor-pointer">
            <span className="text-sm font-medium text-slate-800">年度</span>
            <select
              value={filter.year}
              onChange={e => setFilter(f => ({ ...f, year: e.target.value }))}
              className="bg-transparent text-sm font-semibold text-indigo-600 text-right focus:outline-hidden cursor-pointer"
            >
              <option value="all" className="text-slate-900 bg-white">全年度</option>
              {years.map(y => (
                <option key={y} value={y.toString()} className="text-slate-900 bg-white">
                  {y}年
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center justify-between px-4 min-h-[56px] cursor-pointer">
            <span className="text-sm font-medium text-slate-800">試験区分</span>
            <select
              value={filter.exam}
              onChange={e => setFilter(f => ({ ...f, exam: e.target.value }))}
              className="bg-transparent text-sm font-semibold text-indigo-600 text-right focus:outline-hidden cursor-pointer"
            >
              <option value="all" className="text-slate-900 bg-white">すべて</option>
              {exams.map(ex => (
                <option key={ex} value={ex} className="text-slate-900 bg-white">
                  {ex}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => setFilter(f => ({ ...f, shuffle: !f.shuffle }))}
            className="w-full flex items-center justify-between px-4 min-h-[56px]"
          >
            <span className="text-sm font-medium text-slate-800 inline-flex items-center gap-2">
              <Shuffle className="w-4 h-4 text-slate-400" />
              <span>シャッフル出題</span>
            </span>
            <span
              className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
                filter.shuffle ? 'bg-indigo-600 justify-end' : 'bg-slate-200 justify-start'
              }`}
              aria-hidden="true"
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
            </span>
          </button>
        </section>

        {totalMatchCount === 0 && (
          <p className="text-center text-xs text-slate-500">
            条件に一致する{unitLabel}がありません。
          </p>
        )}
      </main>

      {/* Bottom Start Button */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-gradient-to-t from-slate-50 via-slate-50/95 to-transparent pt-6 pb-safe px-4 sm:px-6">
        <div className="max-w-2xl lg:max-w-3xl mx-auto">
          <button
            type="button"
            disabled={totalMatchCount === 0}
            onClick={() => onStart(filter)}
            className="w-full h-13 sm:h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer shadow-sm"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{totalMatchCount > 0 ? `スタート（${startCount}${unitLabel}）` : '該当なし'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
