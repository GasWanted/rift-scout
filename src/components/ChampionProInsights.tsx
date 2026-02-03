'use client';

import { useState, useEffect } from 'react';

interface ProChampionStats {
  matches: Array<{
    playerName: string;
    teamName: string;
    opponent: string;
    result: 'win' | 'loss';
    kills: number;
    deaths: number;
    assists: number;
    tournament: string;
    date: string;
  }>;
  stats: {
    totalGames: number;
    wins: number;
    winRate: number;
    avgKDA: number;
    topPlayers: Array<{ name: string; games: number; winRate: number }>;
  };
}

interface ChampionProInsightsProps {
  championName: string;
  defaultExpanded?: boolean;
  compact?: boolean;
}

export default function ChampionProInsights({ championName, defaultExpanded = true, compact = false }: ChampionProInsightsProps) {
  const [data, setData] = useState<ProChampionStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/pro/champion?champion=${encodeURIComponent(championName)}&limit=10`);
        if (res.ok) {
          const result = await res.json();
          setData(result);
        }
      } catch (error) {
        console.error('Failed to fetch pro champion data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    if (championName) {
      fetchData();
    }
  }, [championName]);

  if (isLoading) {
    if (compact) {
      return (
        <div className="mt-2 pt-2 border-t border-rift-border/50">
          <div className="animate-pulse h-3 w-32 bg-rift-card rounded" />
        </div>
      );
    }
    return (
      <div className="mt-3 p-3 bg-rift-darker rounded-lg border border-rift-border">
        <div className="animate-pulse">
          <div className="h-4 w-32 bg-rift-card rounded mb-2" />
          <div className="h-3 w-48 bg-rift-card rounded" />
        </div>
      </div>
    );
  }

  if (!data || data.stats.totalGames === 0) {
    return null;
  }

  // Compact mode - just a simple inline display
  if (compact) {
    return (
      <div className="mt-2 pt-2 border-t border-rift-border/50">
        <div className="flex items-center gap-2 text-xs">
          <svg className="w-3 h-3 text-rift-gold" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
          <span className="text-rift-gold font-medium">Pro:</span>
          <span className={data.stats.winRate >= 50 ? 'text-rift-green' : 'text-rift-red'}>
            {data.stats.winRate.toFixed(0)}% WR
          </span>
          <span className="text-gray-500">|</span>
          <span className="text-gray-400">{data.stats.avgKDA.toFixed(1)} KDA</span>
          <span className="text-gray-500">|</span>
          <span className="text-gray-400">{data.stats.totalGames} games</span>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-3 p-3 bg-rift-darker rounded-lg border border-rift-gold/30">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between"
      >
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-rift-gold" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
          <span className="text-rift-gold text-sm font-medium">Pro Insights</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-gray-400 text-xs">
            {data.stats.winRate.toFixed(0)}% WR in {data.stats.totalGames} pro games
          </span>
          <svg
            className={`w-4 h-4 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {isExpanded && (
        <div className="mt-3 pt-3 border-t border-rift-border">
          {/* Stats Summary */}
          <div className="grid grid-cols-3 gap-2 mb-3">
            <div className="text-center p-2 bg-rift-card rounded">
              <div className={`text-lg font-bold ${data.stats.winRate >= 50 ? 'text-rift-green' : 'text-rift-red'}`}>
                {data.stats.winRate.toFixed(0)}%
              </div>
              <div className="text-xs text-gray-400">Win Rate</div>
            </div>
            <div className="text-center p-2 bg-rift-card rounded">
              <div className="text-lg font-bold text-white">
                {data.stats.avgKDA.toFixed(2)}
              </div>
              <div className="text-xs text-gray-400">Avg KDA</div>
            </div>
            <div className="text-center p-2 bg-rift-card rounded">
              <div className="text-lg font-bold text-white">
                {data.stats.totalGames}
              </div>
              <div className="text-xs text-gray-400">Pro Games</div>
            </div>
          </div>

          {/* Top Players */}
          {data.stats.topPlayers.length > 0 && (
            <div className="mb-3">
              <p className="text-xs text-gray-400 mb-2">Top Pros Playing {championName}:</p>
              <div className="flex flex-wrap gap-2">
                {data.stats.topPlayers.slice(0, 3).map((player) => (
                  <span
                    key={player.name}
                    className="px-2 py-1 bg-rift-card rounded text-xs text-white"
                  >
                    {player.name}
                    <span className={`ml-1 ${player.winRate >= 50 ? 'text-rift-green' : 'text-rift-red'}`}>
                      {player.winRate.toFixed(0)}%
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Recent Matches */}
          <div>
            <p className="text-xs text-gray-400 mb-2">Recent Pro Games:</p>
            <div className="space-y-1">
              {data.matches.slice(0, 3).map((match, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className={match.result === 'win' ? 'text-rift-green' : 'text-rift-red'}>
                      {match.result === 'win' ? 'W' : 'L'}
                    </span>
                    <span className="text-white">{match.playerName}</span>
                    <span className="text-gray-500">({match.teamName})</span>
                  </div>
                  <span className="text-gray-400">
                    {match.kills}/{match.deaths}/{match.assists}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
