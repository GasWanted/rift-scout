'use client';

import { useState, useEffect, useCallback } from 'react';
import { Region } from '@/lib/types';

export interface TrackedMatch {
  id: string;
  gameName: string;
  tagLine: string;
  region: Region;
  gameId: string;
  championPlayed?: string;
  opponents: Array<{
    gameName: string;
    tagLine: string;
    championPlayed: string;
  }>;
  timestamp: number;
  result?: 'win' | 'loss';
  notes?: string;
}

export interface MatchStats {
  totalMatches: number;
  wins: number;
  losses: number;
  pending: number;
  winRate: number;
  recentStreak: number;
  streakType: 'win' | 'loss' | 'none';
}

const STORAGE_KEY = 'rift-scout-match-tracking';
const MAX_MATCHES = 100;

export function useMatchTracking() {
  const [matches, setMatches] = useState<TrackedMatch[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as TrackedMatch[];
        setMatches(parsed);
      }
    } catch (e) {
      console.error('Failed to load match tracking:', e);
    }
    setIsLoaded(true);
  }, []);

  // Save to localStorage when matches change
  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(matches));
      } catch (e) {
        console.error('Failed to save match tracking:', e);
      }
    }
  }, [matches, isLoaded]);

  const addMatch = useCallback((match: Omit<TrackedMatch, 'id' | 'timestamp'>) => {
    const newMatch: TrackedMatch = {
      ...match,
      id: `match-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
    };

    setMatches((prev) => [newMatch, ...prev].slice(0, MAX_MATCHES));
    return newMatch.id;
  }, []);

  const updateMatchResult = useCallback((matchId: string, result: 'win' | 'loss') => {
    setMatches((prev) =>
      prev.map((m) => (m.id === matchId ? { ...m, result } : m))
    );
  }, []);

  const getStats = useCallback((): MatchStats => {
    const completedMatches = matches.filter((m) => m.result);
    const wins = completedMatches.filter((m) => m.result === 'win').length;
    const losses = completedMatches.filter((m) => m.result === 'loss').length;
    const pending = matches.length - completedMatches.length;

    // Calculate streak
    let streak = 0;
    let streakType: 'win' | 'loss' | 'none' = 'none';
    for (const match of matches) {
      if (!match.result) continue;
      if (streakType === 'none') {
        streakType = match.result;
        streak = 1;
      } else if (match.result === streakType) {
        streak++;
      } else {
        break;
      }
    }

    return {
      totalMatches: matches.length,
      wins,
      losses,
      pending,
      winRate: completedMatches.length > 0 ? (wins / completedMatches.length) * 100 : 0,
      recentStreak: streak,
      streakType,
    };
  }, [matches]);

  const getRecentMatches = useCallback((limit = 10) => {
    return matches.slice(0, limit);
  }, [matches]);

  const removeMatch = useCallback((matchId: string) => {
    setMatches((prev) => prev.filter((m) => m.id !== matchId));
  }, []);

  const clearMatches = useCallback(() => {
    setMatches([]);
  }, []);

  return {
    matches,
    addMatch,
    updateMatchResult,
    getStats,
    getRecentMatches,
    removeMatch,
    clearMatches,
    isLoaded,
  };
}
