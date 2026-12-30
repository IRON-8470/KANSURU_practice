import React, { useState, useMemo } from 'react';
import { Question, MistakeRecord } from '../types';
import { UnderlineStatement } from './UnderlineStatement';
import {
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Trash2,
  Play,
  Lightbulb,
} from 'lucide-react';

interface MistakesViewProps {
  questions: Question[];
  mistakes: Record<string, MistakeRecord>;
  onRemoveMistake: (id: string) => void;
  onClearMistakes: () => void;
  onPracticeMistakes: () => void;
  onBack: () => void;
}

export const MistakesView: React.FC<MistakesViewProps> = ({
  questions,
  mistakes,
  onRemoveMistake,
  onClearMistakes,
  onPracticeMistakes,
  onBack,
}) => {
  const [subject, setSubject] = useState<'all' | '化学基礎' | '化学'>('all');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [confirmClear, setConfirmClear] = useState(false);

  const questionsMap = useMemo(
    () => new Map<string, Question>(questions.map(q => [q.id, q])),
    [questions]
  );

  const allItems = useMemo(() => {
    return Object.values(mistakes)
      .map(record => ({ record, question: questionsMap.get(record.id) }))
      .filter((entry): entry is { record: MistakeRecord; question: Question } => Boolean(entry.question))
      .sort((a, b) => b.record.lastMissedAt - a.record.lastMissedAt);
  }, [mistakes, questionsMap]);

  const filteredItems = useMemo(() => {
    if (subject === 'all') return allItems;
    return allItems.filter(({ question }) => question.subject === subject);
  }, [allItems, subject]);

  const toggleExpand = (id: string) => {
    setExpandedIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-slate-50">
      {/* Sticky Header */}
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
            間違えた問題（{allItems.length}）
          </h1>
          <div className="w-16 shrink-0 flex justify-end pr-2">
            {allItems.length > 0 && !confirmClear && (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="text-xs font-semibold text-slate-400 hover:text-rose-600 whitespace-nowrap transition-colors cursor-pointer"
              >
                全消去
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="grow max-w-2xl lg:max-w-3xl w-full mx-auto px-4 sm:px-6 pt-5 pb-16 space-y-4 animate-fade-in">
        {/* Inline Clear Confirmation */}
        {confirmClear && (
          <div className="bg-white border border-rose-200 rounded-2xl p-4 space-y-3">
            <p className="text-xs text-slate-700">
              間違えた問題の記録（{allItems.length}問）をすべて消去しますか？
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="h-10 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearMistakes();
                  setConfirmClear(false);
                }}
                className="h-10 rounded-xl bg-rose-600 text-white text-xs font-bold"
              >
                消去する
              </button>
            </div>
          </div>
        )}

        {allItems.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-1.5 mt-6">
            <p className="text-sm font-bold text-slate-700">
              記録された問題はありません
            </p>
            <p className="text-xs text-slate-500">
              間違えた問題が自動的にここへ記録されます
            </p>
          </div>
        ) : (
          <>
            {/* Quick Retry Button */}
            <button
              type="button"
              onClick={onPracticeMistakes}
              className="w-full h-12 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer shadow-sm"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>間違えた問題をカードで解き直す</span>
            </button>

            {/* Simple Subject Filter */}
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-200/70 rounded-2xl">
              {([
                { id: 'all', label: 'すべて' },
                { id: '化学基礎', label: '化学基礎' },
                { id: '化学', label: '化学' },
              ] as const).map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSubject(tab.id)}
                  className={`min-h-[40px] rounded-xl text-xs font-semibold transition-all ${
                    subject === tab.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* List */}
            {filteredItems.length === 0 ? (
              <p className="text-center text-xs text-slate-500 py-8">
                この科目の間違い記録はありません
              </p>
            ) : (
              <div className="space-y-3">
                {filteredItems.map(({ record, question }) => {
                  const isExpanded = Boolean(expandedIds[question.id]);

                  return (
                    <article
                      key={question.id}
                      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <div className="flex flex-wrap items-center gap-x-1.5 min-w-0">
                          <span className="font-semibold text-slate-700">{question.year}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-indigo-600">{question.subject}</span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{question.topic}</span>
                        </div>
                        {record.count > 1 && (
                          <span className="font-mono tabular-nums font-bold text-rose-600 shrink-0">
                            ×{record.count}
                          </span>
                        )}
                      </div>

                      <p className="text-[15px] leading-[1.7] text-slate-900 select-text">
                        <UnderlineStatement
                          statement={question.statement}
                          underline={question.underline}
                        />
                      </p>

                      <div className="pt-1 flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-3">
                          <span className={`font-bold ${question.isCorrect ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {question.isCorrect ? '〇 正' : '✕ 誤'}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleExpand(question.id)}
                            className="min-h-[38px] inline-flex items-center gap-1 font-semibold text-indigo-600"
                          >
                            <span>{isExpanded ? '解説を閉じる' : '解説'}</span>
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveMistake(question.id)}
                          className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 transition-colors"
                          aria-label="記録から削除"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="pt-3 border-t border-slate-100 space-y-2.5 animate-fade-in">
                          <p className="text-[13.5px] sm:text-sm leading-[1.7] text-slate-700 whitespace-pre-line select-text">
                            {question.explanation}
                          </p>
                          {question.keyPoint && (
                            <div className="flex items-start gap-2 text-xs text-amber-900 bg-amber-50/70 rounded-xl px-3 py-2">
                              <Lightbulb className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                              <span>{question.keyPoint}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};
