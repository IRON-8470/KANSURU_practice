import rawData from './questionsData.json';
import { Question, QuestionSet } from '../types';

export const allQuestions: Question[] = rawData.questions as Question[];
export const allSets: QuestionSet[] = rawData.sets as QuestionSet[];

export const questionsMap = new Map<string, Question>(
  allQuestions.map(q => [q.id, q])
);

export const setsMap = new Map<string, QuestionSet>(
  allSets.map(s => [s.id, s])
);

export const availableYears = Array.from(
  new Set(allQuestions.map(q => q.year))
).sort((a, b) => b - a);

export const availableSubjects = Array.from(
  new Set(allQuestions.map(q => q.subject))
);

export const availableExams = Array.from(
  new Set(allQuestions.map(q => q.exam))
);

export function getQuestionsForSet(setId: string): Question[] {
  const set = setsMap.get(setId);
  if (!set) return [];
  return set.choiceIds.map(id => questionsMap.get(id)).filter((q): q is Question => Boolean(q));
}
