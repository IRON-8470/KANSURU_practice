import { useState, useEffect, useCallback } from 'react';
import { MistakeRecord } from '../types';

const MISTAKES_STORAGE_KEY = 'chem_study_mistakes_v1';
const LEGACY_REVIEWS_KEY = 'chem_study_reviews_v1';

export function useStudyState() {
  const [mistakes, setMistakes] = useState<Record<string, MistakeRecord>>(() => {
    try {
      const saved = localStorage.getItem(MISTAKES_STORAGE_KEY);
      if (saved) return JSON.parse(saved);

      // Migrate any previously recorded wrong answers from legacy storage once
      const legacyRaw = localStorage.getItem(LEGACY_REVIEWS_KEY);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw) as Record<string, { id: string; reasons?: string[]; addedAt?: number; lastReviewedAt?: number }>;
        const migrated: Record<string, MistakeRecord> = {};
        Object.values(legacy).forEach(item => {
          if (item.reasons?.includes('mistake')) {
            migrated[item.id] = {
              id: item.id,
              count: 1,
              lastMissedAt: item.lastReviewedAt || item.addedAt || Date.now(),
            };
          }
        });
        return migrated;
      }
      return {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(MISTAKES_STORAGE_KEY, JSON.stringify(mistakes));
    } catch {
      // Ignore storage quota errors
    }
  }, [mistakes]);

  const recordMistake = useCallback((id: string) => {
    setMistakes(prev => {
      const existing = prev[id];
      return {
        ...prev,
        [id]: {
          id,
          count: existing ? existing.count + 1 : 1,
          lastMissedAt: Date.now(),
        },
      };
    });
  }, []);

  const removeMistake = useCallback((id: string) => {
    setMistakes(prev => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const clearMistakes = useCallback(() => {
    setMistakes({});
  }, []);

  return {
    mistakes,
    mistakeCount: Object.keys(mistakes).length,
    recordMistake,
    removeMistake,
    clearMistakes,
  };
}
