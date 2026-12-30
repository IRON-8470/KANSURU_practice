import React from 'react';
import { Layers, ListChecks, AlertCircle, ChevronRight } from 'lucide-react';

interface HomeScreenProps {
  totalQuestions: number;
  totalSets: number;
  mistakeCount: number;
  onOpenSetup: (mode: 'practice' | 'practical') => void;
  onOpenMistakes: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  totalQuestions,
  totalSets,
  mistakeCount,
  onOpenSetup,
  onOpenMistakes,
}) => {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-slate-50">
      <header className="pt-safe">
        <div className="max-w-4xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 animate-pulse" />
            <span className="text-sm sm:text-base font-bold tracking-tight text-slate-900">
              共通テスト化学 正誤特訓
            </span>
          </div>
          <span className="text-xs text-slate-500 font-mono hidden sm:inline">
            2020–2026年 追試・本試完全対応
          </span>
        </div>
      </header>

      <main className="grow max-w-4xl w-full mx-auto px-5 sm:px-8 flex flex-col justify-center py-8 space-y-6 animate-fade-in">
        {/* Heading */}
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-900 text-balance">
            モードを選んでスタート
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            全{totalQuestions}問（119セット）収録 · 1問1答と本番形式で弱点を克服
          </p>
        </div>

        {/* The 2 Core Modes: 2-column on PC (md+), stacked on mobile */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => onOpenSetup('practice')}
            className="group w-full text-left bg-white border border-slate-200 hover:border-indigo-400 hover:shadow-lg rounded-2xl p-5 sm:p-6 flex items-start gap-4 active:scale-[0.99] transition-all cursor-pointer"
          >
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 group-hover:bg-indigo-600 text-indigo-600 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
              <Layers className="w-6 h-6" />
            </div>
            <div className="grow min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                  単語カード練習
                </span>
                <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all shrink-0" />
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
                1問ずつ表示し「〇 / ✕」を即座に判定。知識の定着と高速周回に最適です。
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOpenSetup('practical')}
            className="group w-full text-left bg-white border border-slate-200 hover:border-indigo-400 hover:shadow-lg rounded-2xl p-5 sm:p-6 flex items-start gap-4 active:scale-[0.99] transition-all cursor-pointer"
          >
            <div className="w-12 h-12 rounded-2xl bg-slate-100 group-hover:bg-slate-900 text-slate-700 group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
              <ListChecks className="w-6 h-6" />
            </div>
            <div className="grow min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                  本番4択演習
                </span>
                <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all shrink-0" />
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
                各大問の4つの記述から「適当なもの」「誤り」「組合せ」を選ぶ本番直前演習。
              </p>
            </div>
          </button>
        </div>

        {/* Recorded Mistakes Row */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-2 sm:p-2.5">
          <button
            type="button"
            onClick={onOpenMistakes}
            className="w-full text-left py-2.5 px-3.5 rounded-xl hover:bg-slate-50 flex items-center justify-between gap-3 min-h-[52px] active:scale-[0.99] transition-all cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                mistakeCount > 0 ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-400'
              }`}>
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <span className="text-sm sm:text-base font-bold text-slate-900">
                  間違えた問題
                </span>
                <p className="text-xs text-slate-400 hidden sm:block">
                  演習中に間違えた問題が自動記録されます
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className={`text-sm sm:text-base font-bold font-mono tabular-nums px-2.5 py-0.5 rounded-full ${
                mistakeCount > 0 ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-500'
              }`}>
                {mistakeCount}問
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </div>
          </button>
        </div>
      </main>
    </div>
  );
};
