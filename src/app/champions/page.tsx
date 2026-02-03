'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { getChampionSplash, getChampionSquare } from '@/lib/ddragon';

interface Champion {
  champion: string;
  games: number;
  winRate: number;
  avgKda: number;
  topPlayers: string[];
}

export default function ChampionsPage() {
  const [champions, setChampions] = useState<Champion[]>([]);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'games' | 'winRate' | 'name'>('games');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/pro/champion')
      .then((res) => res.json())
      .then((data) => {
        setChampions(data.champions || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filtered = champions
    .filter((c) => c.champion.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === 'games') return b.games - a.games;
      if (sortBy === 'winRate') return b.winRate - a.winRate;
      return a.champion.localeCompare(b.champion);
    });

  return (
    <div className="container mx-auto px-4 py-6 space-y-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-4xl md:text-5xl font-black mb-3">
          <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-red-400 bg-clip-text text-transparent">
            Champion Database
          </span>
        </h1>
        <p className="text-slate-400 text-lg">
          Pro play statistics for {champions.length} champions
        </p>
      </div>

      {/* Search & Filters */}
      <div className="bg-slate-900/50 rounded-2xl p-4 border border-slate-800 backdrop-blur">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-96">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
            <input
              type="text"
              placeholder="Search champions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-slate-800/80 border border-slate-700 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
            />
          </div>
          
          <div className="flex items-center gap-2">
            <span className="text-slate-400 text-sm">Sort by:</span>
            <div className="flex bg-slate-800 rounded-lg p-1">
              {[
                { key: 'games', label: 'Games' },
                { key: 'winRate', label: 'Win Rate' },
                { key: 'name', label: 'Name' },
              ].map((option) => (
                <button
                  key={option.key}
                  onClick={() => setSortBy(option.key as typeof sortBy)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    sortBy === option.key
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Champions Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400 mt-4">Loading champions...</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filtered.map((champ) => (
            <ChampionCard key={champ.champion} champion={champ} />
          ))}
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">🔍</div>
          <p className="text-slate-400">No champions found matching "{search}"</p>
        </div>
      )}
    </div>
  );
}

function ChampionCard({ champion }: { champion: Champion }) {
  return (
    <Link
      href={`/champions/${champion.champion.toLowerCase()}`}
      className="group relative bg-slate-900/80 rounded-xl overflow-hidden border border-slate-800 hover:border-purple-500/50 transition-all hover:scale-[1.03] hover:shadow-xl hover:shadow-purple-500/10"
    >
      {/* Champion splash background */}
      <div className="aspect-[3/4] relative">
        <Image
          src={getChampionSplash(champion.champion)}
          alt={champion.champion}
          fill
          className="object-cover object-top group-hover:scale-110 transition-transform duration-700"
          unoptimized
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/60 to-transparent" />
        
        {/* Win rate badge */}
        <div className={`absolute top-3 right-3 px-2 py-1 rounded-lg text-sm font-bold backdrop-blur-sm ${
          champion.winRate >= 52 ? 'bg-green-500/80 text-white' :
          champion.winRate >= 48 ? 'bg-yellow-500/80 text-slate-900' :
          'bg-red-500/80 text-white'
        }`}>
          {champion.winRate}%
        </div>
      </div>
      
      {/* Info overlay */}
      <div className="absolute bottom-0 left-0 right-0 p-4">
        <h3 className="font-bold text-lg text-white mb-1 group-hover:text-purple-400 transition-colors">
          {champion.champion}
        </h3>
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-300">{champion.games} games</span>
          <span className="text-blue-400">{champion.avgKda} KDA</span>
        </div>
        {champion.topPlayers.length > 0 && (
          <div className="mt-2 text-xs text-slate-400 truncate">
            ⭐ {champion.topPlayers.slice(0, 2).join(', ')}
          </div>
        )}
      </div>
      
      {/* Hover glow effect */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-t from-purple-500/10 to-transparent" />
      </div>
    </Link>
  );
}
