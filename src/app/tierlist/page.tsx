'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { getChampionSquare, getChampionSplash } from '@/lib/ddragon';

type Role = 'TOP' | 'JUNGLE' | 'MID' | 'ADC' | 'SUPPORT';
type Tier = 'S' | 'A' | 'B' | 'C' | 'D';

interface TierEntry {
  champion: string;
  tier: Tier;
  score: number;
  winRate: number;
  pickRate: number;
  games: number;
  trend: 'rising' | 'stable' | 'falling';
  note?: string;
}

interface TierList {
  role: Role;
  patch: string;
  tiers: Record<Tier, TierEntry[]>;
}

const ROLE_ICONS: Record<Role, { icon: string; color: string }> = {
  TOP: { icon: '🗡️', color: 'from-red-500 to-orange-500' },
  JUNGLE: { icon: '🌲', color: 'from-green-500 to-emerald-500' },
  MID: { icon: '🔮', color: 'from-purple-500 to-pink-500' },
  ADC: { icon: '🏹', color: 'from-yellow-500 to-amber-500' },
  SUPPORT: { icon: '🛡️', color: 'from-blue-500 to-cyan-500' },
};

const TIER_STYLES: Record<Tier, { gradient: string; border: string; glow: string }> = {
  S: { 
    gradient: 'from-yellow-500 to-orange-500', 
    border: 'border-yellow-500/50',
    glow: 'shadow-yellow-500/20',
  },
  A: { 
    gradient: 'from-purple-500 to-pink-500', 
    border: 'border-purple-500/50',
    glow: 'shadow-purple-500/20',
  },
  B: { 
    gradient: 'from-blue-500 to-cyan-500', 
    border: 'border-blue-500/50',
    glow: 'shadow-blue-500/20',
  },
  C: { 
    gradient: 'from-green-500 to-emerald-500', 
    border: 'border-green-500/50',
    glow: 'shadow-green-500/20',
  },
  D: { 
    gradient: 'from-slate-500 to-slate-600', 
    border: 'border-slate-500/50',
    glow: '',
  },
};

export default function TierListPage() {
  const [role, setRole] = useState<Role>('MID');
  const [tierList, setTierList] = useState<TierList | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/tier-list?role=${role}`)
      .then((res) => res.json())
      .then((data) => {
        setTierList(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [role]);

  return (
    <div className="container mx-auto px-4 py-6 space-y-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-4xl md:text-5xl font-black mb-3">
          <span className="bg-gradient-to-r from-yellow-400 via-orange-400 to-red-400 bg-clip-text text-transparent">
            Pro Meta Tier List
          </span>
        </h1>
        <p className="text-slate-400 text-lg">Rankings based on professional tournament data</p>
      </div>

      {/* Role Selector */}
      <div className="flex justify-center gap-2 flex-wrap">
        {(Object.keys(ROLE_ICONS) as Role[]).map((r) => (
          <button
            key={r}
            onClick={() => setRole(r)}
            className={`relative px-6 py-3 rounded-xl font-bold transition-all ${
              role === r
                ? `bg-gradient-to-r ${ROLE_ICONS[r].color} text-white scale-105 shadow-lg`
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:scale-[1.02]'
            }`}
          >
            <span className="mr-2 text-lg">{ROLE_ICONS[r].icon}</span>
            {r}
            {role === r && (
              <div className={`absolute -bottom-1 left-1/2 -translate-x-1/2 w-8 h-1 rounded-full bg-gradient-to-r ${ROLE_ICONS[r].color}`} />
            )}
          </button>
        ))}
      </div>

      {/* Tier List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400 mt-4">Loading tier list...</p>
        </div>
      ) : tierList ? (
        <div className="space-y-6">
          {(['S', 'A', 'B', 'C', 'D'] as Tier[]).map((tier) => (
            <TierRow key={tier} tier={tier} entries={tierList.tiers[tier]} />
          ))}
        </div>
      ) : (
        <div className="text-center py-20 text-slate-400">
          Failed to load tier list
        </div>
      )}

      {/* Legend */}
      <div className="bg-slate-900/50 rounded-2xl p-6 border border-slate-800">
        <h3 className="font-bold text-lg mb-4">📖 How to Read This Tier List</h3>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-green-400" />
            <span className="text-slate-300">High win rate (52%+)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-yellow-400" />
            <span className="text-slate-300">Balanced (48-52%)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-green-400">↑</span>
            <span className="text-slate-300">Rising in meta</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-red-400">↓</span>
            <span className="text-slate-300">Falling in meta</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function TierRow({ tier, entries }: { tier: Tier; entries: TierEntry[] }) {
  if (entries.length === 0) return null;

  const styles = TIER_STYLES[tier];

  return (
    <div className={`rounded-2xl border ${styles.border} bg-slate-900/50 backdrop-blur overflow-hidden shadow-lg ${styles.glow}`}>
      <div className="flex items-stretch">
        {/* Tier Label */}
        <div className={`w-20 md:w-24 flex-shrink-0 bg-gradient-to-br ${styles.gradient} flex items-center justify-center`}>
          <span className="text-4xl md:text-5xl font-black text-white drop-shadow-lg">{tier}</span>
        </div>

        {/* Champions */}
        <div className="flex-1 p-4">
          <div className="flex flex-wrap gap-3">
            {entries.map((entry) => (
              <ChampionTierCard key={entry.champion} entry={entry} tier={tier} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ChampionTierCard({ entry, tier }: { entry: TierEntry; tier: Tier }) {
  const styles = TIER_STYLES[tier];
  
  return (
    <Link
      href={`/champions/${entry.champion.toLowerCase()}`}
      className="group relative bg-slate-800/80 hover:bg-slate-700/80 rounded-xl overflow-hidden transition-all hover:scale-105 hover:z-10"
    >
      <div className="flex items-center gap-3 p-2 pr-4">
        {/* Champion Image */}
        <div className={`relative w-12 h-12 rounded-lg overflow-hidden ring-2 ${styles.border}`}>
          <Image
            src={getChampionSquare(entry.champion)}
            alt={entry.champion}
            width={48}
            height={48}
            className="object-cover"
            unoptimized
          />
        </div>
        
        {/* Info */}
        <div>
          <div className="flex items-center gap-2">
            <span className="font-bold text-white group-hover:text-blue-400 transition-colors">
              {entry.champion}
            </span>
            {entry.trend === 'rising' && <span className="text-green-400 text-sm">↑</span>}
            {entry.trend === 'falling' && <span className="text-red-400 text-sm">↓</span>}
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className={`font-semibold ${
              entry.winRate >= 52 ? 'text-green-400' :
              entry.winRate >= 48 ? 'text-yellow-400' :
              'text-red-400'
            }`}>
              {entry.winRate}%
            </span>
            <span className="text-slate-500">•</span>
            <span className="text-slate-400">{entry.games} games</span>
          </div>
        </div>
      </div>
      
      {/* Hover tooltip with note */}
      {entry.note && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-300 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-xl z-20">
          {entry.note}
          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900" />
        </div>
      )}
    </Link>
  );
}
