'use client';

import { useState, useCallback, useRef } from 'react';
import { Region, ScoutingReport } from '@/lib/types';

interface UseScoutingReportOptions {
  gameName?: string;
  tagLine?: string;
  puuid?: string;
  region: Region;
  championId?: number;
}

// Helper to delay execution
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export function useScoutingReport() {
  const [reports, setReports] = useState<Map<string, ScoutingReport>>(new Map());
  const [loadingPuuids, setLoadingPuuids] = useState<Set<string>>(new Set());
  const [errors, setErrors] = useState<Map<string, string>>(new Map());
  const reportsRef = useRef<Map<string, ScoutingReport>>(new Map());

  const fetchReport = useCallback(async (
    options: UseScoutingReportOptions,
    retryCount = 0
  ): Promise<ScoutingReport | null> => {
    const { gameName, tagLine, puuid, region, championId } = options;
    const key = puuid || `${gameName}#${tagLine}`;

    // Check cache (use ref for immediate access)
    if (reportsRef.current.has(key)) {
      return reportsRef.current.get(key)!;
    }

    // Mark as loading
    setLoadingPuuids(prev => new Set(prev).add(key));
    setErrors(prev => {
      const next = new Map(prev);
      next.delete(key);
      return next;
    });

    try {
      const params = new URLSearchParams({ region });

      if (gameName && tagLine) {
        params.set('gameName', gameName);
        params.set('tagLine', tagLine);
      } else if (puuid) {
        params.set('puuid', puuid);
      } else {
        throw new Error('gameName+tagLine or puuid required');
      }

      if (championId) {
        params.set('championId', championId.toString());
      }

      const response = await fetch(`/api/scouting-report?${params}`);

      // Handle rate limiting with retry
      if (response.status === 429 && retryCount < 3) {
        const retryAfter = parseInt(response.headers.get('Retry-After') || '2', 10);
        const waitTime = Math.max(retryAfter * 1000, 1000 * (retryCount + 1));
        console.log(`Rate limited, retrying in ${waitTime}ms...`);
        await delay(waitTime);
        return fetchReport(options, retryCount + 1);
      }

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to fetch scouting report');
      }

      // Cache the report
      reportsRef.current.set(key, result);
      setReports(prev => new Map(prev).set(key, result));
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setErrors(prev => new Map(prev).set(key, message));
      return null;
    } finally {
      setLoadingPuuids(prev => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  }, []);

  const fetchMultipleReports = useCallback(async (
    participants: Array<{ puuid: string; championId?: number; summonerName?: string }>,
    region: Region
  ): Promise<Map<string, ScoutingReport>> => {
    const results = new Map<string, ScoutingReport>();

    // Fetch reports sequentially with small delay to avoid rate limiting
    for (let i = 0; i < participants.length; i++) {
      const p = participants[i];

      // Try to parse Riot ID from summoner name if available
      let gameName: string | undefined;
      let tagLine: string | undefined;

      if (p.summonerName && p.summonerName.includes('#')) {
        const parts = p.summonerName.split('#');
        gameName = parts[0];
        tagLine = parts[1];
      }

      const report = await fetchReport({
        puuid: p.puuid,
        gameName,
        tagLine,
        region,
        championId: p.championId,
      });

      if (report) {
        results.set(p.puuid, report);
      }

      // Small delay between requests to avoid rate limiting (except for last one)
      if (i < participants.length - 1) {
        await delay(200);
      }
    }

    return results;
  }, [fetchReport]);

  const clearCache = useCallback(() => {
    reportsRef.current = new Map();
    setReports(new Map());
    setErrors(new Map());
  }, []);

  const isLoading = useCallback((key: string) => loadingPuuids.has(key), [loadingPuuids]);
  const getError = useCallback((key: string) => errors.get(key), [errors]);
  const getReport = useCallback((key: string) => reports.get(key), [reports]);

  return {
    fetchReport,
    fetchMultipleReports,
    clearCache,
    isLoading,
    getError,
    getReport,
    reports,
    loadingPuuids,
    errors,
  };
}
