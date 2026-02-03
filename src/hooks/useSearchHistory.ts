'use client';

import { useState, useEffect, useCallback } from 'react';
import { Region } from '@/lib/types';

export interface SearchHistoryItem {
  gameName: string;
  tagLine: string;
  region: Region;
  timestamp: number;
}

const STORAGE_KEY = 'rift-scout-search-history';
const MAX_HISTORY = 10;

export function useSearchHistory() {
  const [history, setHistory] = useState<SearchHistoryItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as SearchHistoryItem[];
        setHistory(parsed);
      }
    } catch (e) {
      console.error('Failed to load search history:', e);
    }
    setIsLoaded(true);
  }, []);

  // Save to localStorage when history changes
  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
      } catch (e) {
        console.error('Failed to save search history:', e);
      }
    }
  }, [history, isLoaded]);

  const addSearch = useCallback((gameName: string, tagLine: string, region: Region) => {
    setHistory((prev) => {
      // Remove duplicate if exists
      const filtered = prev.filter(
        (item) =>
          !(item.gameName.toLowerCase() === gameName.toLowerCase() &&
            item.tagLine.toLowerCase() === tagLine.toLowerCase() &&
            item.region === region)
      );

      // Add new item at the start
      const newItem: SearchHistoryItem = {
        gameName,
        tagLine,
        region,
        timestamp: Date.now(),
      };

      // Keep only MAX_HISTORY items
      return [newItem, ...filtered].slice(0, MAX_HISTORY);
    });
  }, []);

  const removeSearch = useCallback((gameName: string, tagLine: string, region: Region) => {
    setHistory((prev) =>
      prev.filter(
        (item) =>
          !(item.gameName.toLowerCase() === gameName.toLowerCase() &&
            item.tagLine.toLowerCase() === tagLine.toLowerCase() &&
            item.region === region)
      )
    );
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  return {
    history,
    addSearch,
    removeSearch,
    clearHistory,
    isLoaded,
  };
}
