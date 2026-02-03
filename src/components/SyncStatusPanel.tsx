'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

interface SyncStatus {
  sync: {
    isRunning: boolean;
    queue: {
      pending: number;
      syncing: number;
      done: number;
      error: number;
    };
  };
  database: {
    players: number;
    matches: number;
    playerMatches: number;
  };
}

interface TrackedPlayer {
  puuid: string;
  gameName: string;
  tagLine: string;
  region: string;
  status: 'pending' | 'syncing' | 'done' | 'error';
  gamesStored: number;
  winRate: number | null;
  lastSync: string | null;
  // For animation tracking
  prevWinRate?: number;
  prevGamesStored?: number;
}

interface AnimatedNumberProps {
  value: number;
  prevValue?: number;
  suffix?: string;
  decimals?: number;
  colorCode?: boolean;
}

function AnimatedNumber({ value, prevValue, suffix = '', decimals = 0, colorCode = false }: AnimatedNumberProps) {
  const [displayValue, setDisplayValue] = useState(value);
  const [isAnimating, setIsAnimating] = useState(false);
  const [direction, setDirection] = useState<'up' | 'down' | null>(null);
  
  useEffect(() => {
    if (prevValue !== undefined && prevValue !== value) {
      setDirection(value > prevValue ? 'up' : 'down');
      setIsAnimating(true);
      
      // Animate the number
      const start = prevValue;
      const end = value;
      const duration = 500;
      const startTime = Date.now();
      
      const animate = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // Easing function
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = start + (end - start) * eased;
        
        setDisplayValue(current);
        
        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          setTimeout(() => {
            setIsAnimating(false);
            setDirection(null);
          }, 1000);
        }
      };
      
      requestAnimationFrame(animate);
    } else {
      setDisplayValue(value);
    }
  }, [value, prevValue]);
  
  const formattedValue = decimals > 0 
    ? displayValue.toFixed(decimals) 
    : Math.round(displayValue).toLocaleString();
  
  let colorClass = 'text-white';
  if (colorCode && direction) {
    colorClass = direction === 'up' ? 'text-green-400' : 'text-red-400';
  }
  
  return (
    <span className={`relative inline-flex items-center gap-1 transition-colors duration-300 ${colorClass}`}>
      <span className={isAnimating ? 'animate-pulse' : ''}>
        {formattedValue}{suffix}
      </span>
      {isAnimating && direction && (
        <span className={`text-xs animate-bounce ${direction === 'up' ? 'text-green-400' : 'text-red-400'}`}>
          {direction === 'up' ? '▲' : '▼'}
        </span>
      )}
    </span>
  );
}

function PlayerSyncCard({ player }: { player: TrackedPlayer }) {
  const statusIcons = {
    pending: '⏳',
    syncing: '🔄',
    done: '✅',
    error: '❌',
  };
  
  const statusColors = {
    pending: 'border-yellow-500/30 bg-yellow-500/5',
    syncing: 'border-blue-500/30 bg-blue-500/5 animate-pulse',
    done: 'border-green-500/30 bg-green-500/5',
    error: 'border-red-500/30 bg-red-500/5',
  };
  
  return (
    <div className={`rounded-lg border p-3 transition-all duration-300 ${statusColors[player.status]}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className={player.status === 'syncing' ? 'animate-spin' : ''}>
            {statusIcons[player.status]}
          </span>
          <div className="truncate">
            <span className="font-medium text-white">{player.gameName}</span>
            <span className="text-slate-500">#{player.tagLine}</span>
          </div>
        </div>
        
        <div className="flex items-center gap-3 text-sm">
          <div className="text-slate-400">
            <AnimatedNumber value={player.gamesStored} prevValue={player.prevGamesStored} /> games
          </div>
          {player.winRate !== null && (
            <div className="font-bold">
              <AnimatedNumber 
                value={player.winRate} 
                prevValue={player.prevWinRate}
                suffix="%" 
                decimals={1}
                colorCode
              />
            </div>
          )}
        </div>
      </div>
      
      {player.status === 'syncing' && (
        <div className="mt-2">
          <div className="h-1 bg-slate-700 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full animate-sync-progress" />
          </div>
        </div>
      )}
    </div>
  );
}

export default function SyncStatusPanel() {
  const [status, setStatus] = useState<SyncStatus | null>(null);
  const [prevStatus, setPrevStatus] = useState<SyncStatus | null>(null);
  const [players, setPlayers] = useState<TrackedPlayer[]>([]);
  const [prevPlayers, setPrevPlayers] = useState<Map<string, TrackedPlayer>>(new Map());
  const [expanded, setExpanded] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Manual fetch - no auto polling
  const fetchAll = useCallback(async () => {
    try {
      const [statusRes, playersRes] = await Promise.all([
        fetch('/api/player-sync?action=status'),
        fetch('/api/player-sync?action=list'),
      ]);
      
      const statusData = await statusRes.json();
      const playersData = await playersRes.json();
      
      setStatus(prev => {
        setPrevStatus(prev);
        return statusData;
      });
      
      if (playersData.players) {
        setPlayers(prev => {
          const prevMap = new Map<string, TrackedPlayer>();
          prev.forEach(p => prevMap.set(p.puuid, p));
          
          return playersData.players.map((p: TrackedPlayer) => ({
            ...p,
            prevWinRate: prevMap.get(p.puuid)?.winRate ?? undefined,
            prevGamesStored: prevMap.get(p.puuid)?.gamesStored,
          }));
        });
      }
      
      setError(null);
    } catch (err) {
      setError('Failed to fetch sync status');
    }
  }, []);

  // Single fetch on mount only
  const hasFetched = useRef(false);
  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;
    fetchAll();
  }, [fetchAll]);
  
  if (!status) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <div className="bg-slate-900/90 backdrop-blur-sm border border-slate-700 rounded-xl p-4 shadow-2xl">
          <div className="flex items-center gap-2 text-slate-400">
            <div className="w-4 h-4 border-2 border-slate-500 border-t-transparent rounded-full animate-spin" />
            Loading sync status...
          </div>
        </div>
      </div>
    );
  }
  
  const { sync, database } = status;
  const totalQueue = sync.queue.pending + sync.queue.syncing;
  const isActive = sync.isRunning && totalQueue > 0;
  
  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm w-full">
      <div className="bg-slate-900/95 backdrop-blur-sm border border-slate-700 rounded-xl shadow-2xl overflow-hidden">
        {/* Header - Always visible */}
        <div className="flex items-center justify-between p-4">
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-3 hover:opacity-80 transition-opacity"
          >
            <div className={`relative ${isActive ? 'animate-pulse' : ''}`}>
              <span className="text-2xl">{isActive ? '🔄' : sync.isRunning ? '✅' : '⏸️'}</span>
              {isActive && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full animate-ping" />
              )}
            </div>
            <div>
              <div className="font-bold text-white text-left">
                {isActive ? 'Syncing Players' : sync.isRunning ? 'Sync Ready' : 'Sync Paused'}
              </div>
              <div className="text-xs text-slate-400">
                {totalQueue > 0 ? (
                  <span className="text-blue-400">{totalQueue} in queue</span>
                ) : (
                  <span className="text-green-400">All synced</span>
                )}
              </div>
            </div>
            <span className={`text-slate-500 transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`}>
              ▼
            </span>
          </button>
          
          <div className="flex items-center gap-3">
            {/* Quick stats */}
            <div className="text-right text-sm">
              <div className="text-slate-400">
                <AnimatedNumber 
                  value={database.players} 
                  prevValue={prevStatus?.database.players}
                /> players
              </div>
              <div className="text-slate-500">
                <AnimatedNumber 
                  value={database.matches}
                  prevValue={prevStatus?.database.matches}
                /> matches
              </div>
            </div>
            
            {/* Refresh button */}
            <button
              onClick={fetchAll}
              className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
              title="Refresh"
            >
              🔃
            </button>
          </div>
        </div>
        
        {/* Expanded content */}
        <div className={`overflow-hidden transition-all duration-300 ${expanded ? 'max-h-96' : 'max-h-0'}`}>
          <div className="border-t border-slate-700 p-4 space-y-4">
            {/* Queue Stats */}
            <div className="grid grid-cols-4 gap-2 text-center text-sm">
              <div className="bg-yellow-500/10 rounded-lg p-2">
                <div className="text-yellow-400 font-bold">
                  <AnimatedNumber value={sync.queue.pending} prevValue={prevStatus?.sync.queue.pending} />
                </div>
                <div className="text-[10px] text-slate-500 uppercase">Pending</div>
              </div>
              <div className="bg-blue-500/10 rounded-lg p-2">
                <div className="text-blue-400 font-bold">
                  <AnimatedNumber value={sync.queue.syncing} prevValue={prevStatus?.sync.queue.syncing} />
                </div>
                <div className="text-[10px] text-slate-500 uppercase">Syncing</div>
              </div>
              <div className="bg-green-500/10 rounded-lg p-2">
                <div className="text-green-400 font-bold">
                  <AnimatedNumber value={sync.queue.done} prevValue={prevStatus?.sync.queue.done} />
                </div>
                <div className="text-[10px] text-slate-500 uppercase">Done</div>
              </div>
              <div className="bg-red-500/10 rounded-lg p-2">
                <div className="text-red-400 font-bold">
                  <AnimatedNumber value={sync.queue.error} prevValue={prevStatus?.sync.queue.error} />
                </div>
                <div className="text-[10px] text-slate-500 uppercase">Errors</div>
              </div>
            </div>
            
            {/* Player list */}
            {players.length > 0 && (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                <div className="text-xs text-slate-500 uppercase tracking-wider">Tracked Players</div>
                {players.map((player) => (
                  <PlayerSyncCard key={player.puuid} player={player} />
                ))}
              </div>
            )}
            
            {players.length === 0 && (
              <div className="text-center text-slate-500 text-sm py-4">
                No players being tracked yet
              </div>
            )}
            
            {error && (
              <div className="text-red-400 text-sm text-center">{error}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
