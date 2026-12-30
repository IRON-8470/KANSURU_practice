export interface Question {
  id: string;
  setId: string;
  index: number;
  year: number;
  subject: string;
  exam: string;
  major: string;
  minor: string;
  topic: string;
  choiceNumber: string;
  statement: string;
  underline: string;
  isCorrect: boolean;
  explanation: string;
  keyPoint: string;
}

export type QuestionType = 'select_one_correct' | 'select_one_incorrect' | 'combination';

export interface QuestionSet {
  id: string;
  year: number;
  subject: string;
  exam: string;
  major: string;
  minor: string;
  topic: string;
  questionType: QuestionType;
  promptTitle: string;
  choiceIds: string[];
  targetChoiceId: string | null;
}

export interface MistakeRecord {
  id: string;
  count: number;
  lastMissedAt: number;
}

export interface FilterState {
  subject: string; // 'all' | '化学基礎' | '化学'
  year: string;    // 'all' | '2026' | ...
  exam: string;    // 'all' | '本試験' | '追試験' | ...
  target: 'all' | 'mistakes_only';
  shuffle: boolean;
  limit: number;   // 0 = all
}

export type ScreenRoute =
  | { view: 'home' }
  | { view: 'setup'; mode: 'practice' | 'practical'; presetTarget?: 'all' | 'mistakes_only' }
  | { view: 'practice'; filter: FilterState }
  | { view: 'practical'; filter: FilterState }
  | { view: 'mistakes' };
