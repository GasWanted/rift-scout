'use client';

import { useState, useEffect } from 'react';
import { DDRAGON_VERSION } from '@/lib/types';

interface ChampionData {
  [key: string]: {
    id: string;
    key: string;
    name: string;
  };
}

let championCache: ChampionData | null = null;

export function useChampionName(championId: number | undefined): string | null {
  const [championName, setChampionName] = useState<string | null>(null);

  useEffect(() => {
    if (!championId) {
      setChampionName(null);
      return;
    }

    const fetchChampionData = async () => {
      // Use cache if available
      if (championCache) {
        const champion = Object.values(championCache).find(c => c.key === String(championId));
        setChampionName(champion?.id || null);
        return;
      }

      try {
        const res = await fetch(
          `https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VERSION}/data/en_US/champion.json`
        );
        if (res.ok) {
          const data = await res.json();
          championCache = data.data;
          const champion = Object.values(championCache!).find(
            (c: { key: string }) => c.key === String(championId)
          );
          setChampionName((champion as { id: string } | undefined)?.id || null);
        }
      } catch (error) {
        console.error('Failed to fetch champion data:', error);
      }
    };

    fetchChampionData();
  }, [championId]);

  return championName;
}

// Synchronous version for when data is already loaded
export function getChampionNameSync(championId: number): string | null {
  if (!championCache) return null;
  const champion = Object.values(championCache).find(c => c.key === String(championId));
  return champion?.id || null;
}
