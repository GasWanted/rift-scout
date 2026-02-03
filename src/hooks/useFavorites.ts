'use client';

import { useState, useEffect, useCallback } from 'react';
import { Region } from '@/lib/types';

export interface FavoritePlayer {
  gameName: string;
  tagLine: string;
  region: Region;
  addedAt: number;
  lastChecked?: number;
  notes?: string;
}

const STORAGE_KEY = 'rift-scout-favorites';
const MAX_FAVORITES = 50;

export function useFavorites() {
  const [favorites, setFavorites] = useState<FavoritePlayer[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as FavoritePlayer[];
        setFavorites(parsed);
      }
    } catch (e) {
      console.error('Failed to load favorites:', e);
    }
    setIsLoaded(true);
  }, []);

  // Save to localStorage when favorites change
  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
      } catch (e) {
        console.error('Failed to save favorites:', e);
      }
    }
  }, [favorites, isLoaded]);

  const addFavorite = useCallback((gameName: string, tagLine: string, region: Region, notes?: string) => {
    setFavorites((prev) => {
      // Check if already exists
      const exists = prev.some(
        (item) =>
          item.gameName.toLowerCase() === gameName.toLowerCase() &&
          item.tagLine.toLowerCase() === tagLine.toLowerCase() &&
          item.region === region
      );

      if (exists) return prev;

      // Add new favorite
      const newFavorite: FavoritePlayer = {
        gameName,
        tagLine,
        region,
        addedAt: Date.now(),
        notes,
      };

      return [...prev, newFavorite].slice(0, MAX_FAVORITES);
    });
  }, []);

  const removeFavorite = useCallback((gameName: string, tagLine: string, region: Region) => {
    setFavorites((prev) =>
      prev.filter(
        (item) =>
          !(item.gameName.toLowerCase() === gameName.toLowerCase() &&
            item.tagLine.toLowerCase() === tagLine.toLowerCase() &&
            item.region === region)
      )
    );
  }, []);

  const isFavorite = useCallback(
    (gameName: string, tagLine: string, region: Region) => {
      return favorites.some(
        (item) =>
          item.gameName.toLowerCase() === gameName.toLowerCase() &&
          item.tagLine.toLowerCase() === tagLine.toLowerCase() &&
          item.region === region
      );
    },
    [favorites]
  );

  const updateFavorite = useCallback(
    (gameName: string, tagLine: string, region: Region, updates: Partial<FavoritePlayer>) => {
      setFavorites((prev) =>
        prev.map((item) => {
          if (
            item.gameName.toLowerCase() === gameName.toLowerCase() &&
            item.tagLine.toLowerCase() === tagLine.toLowerCase() &&
            item.region === region
          ) {
            return { ...item, ...updates };
          }
          return item;
        })
      );
    },
    []
  );

  const toggleFavorite = useCallback(
    (gameName: string, tagLine: string, region: Region) => {
      if (isFavorite(gameName, tagLine, region)) {
        removeFavorite(gameName, tagLine, region);
        return false;
      } else {
        addFavorite(gameName, tagLine, region);
        return true;
      }
    },
    [isFavorite, removeFavorite, addFavorite]
  );

  return {
    favorites,
    addFavorite,
    removeFavorite,
    isFavorite,
    updateFavorite,
    toggleFavorite,
    isLoaded,
  };
}
