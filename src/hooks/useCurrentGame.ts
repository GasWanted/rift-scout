'use client';

import { useState, useEffect, useCallback } from 'react';
import { Region, CurrentGameParticipant, BannedChampion } from '@/lib/types';

interface GameInfo {
  gameId: number;
  gameMode: string;
  gameType: string;
  gameStartTime: number;
  gameLength: number;
  mapId: number;
  queueId: number;
}

interface CurrentGameData {
  inGame: boolean;
  gameInfo?: GameInfo;
  userPuuid?: string;
  userTeamId?: number;
  userParticipant?: CurrentGameParticipant;
  allies?: CurrentGameParticipant[];
  opponents?: CurrentGameParticipant[];
  bannedChampions?: BannedChampion[];
  error?: string;
}

export function useCurrentGame(
  gameName: string | null,
  tagLine: string | null,
  region: Region,
  pollInterval: number = 30000 // 30 seconds default
) {
  const [data, setData] = useState<CurrentGameData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCurrentGame = useCallback(async () => {
    if (!gameName || !tagLine) {
      setData(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        gameName,
        tagLine,
        region,
      });

      const response = await fetch(`/api/spectator?${params}`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch game data');
      }

      setData(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(message);
      setData(null);
    } finally {
      setIsLoading(false);
    }
  }, [gameName, tagLine, region]);

  // Initial fetch
  useEffect(() => {
    fetchCurrentGame();
  }, [fetchCurrentGame]);

  // Polling
  useEffect(() => {
    if (!gameName || !tagLine) return;

    const interval = setInterval(fetchCurrentGame, pollInterval);
    return () => clearInterval(interval);
  }, [gameName, tagLine, pollInterval, fetchCurrentGame]);

  return {
    data,
    isLoading,
    error,
    refresh: fetchCurrentGame,
  };
}
