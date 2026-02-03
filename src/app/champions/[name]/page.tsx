'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';

interface ChampionData {
  champion: string;
  gamesPlayed: number;
  wins: number;
  winRate: number;
  avgKills: number;
  avgDeaths: number;
  avgAssists: number;
  avgKda: number;
  avgDpm: number;
  avgVision: number;
  avgCsPerMin: number;
  avgGoldPerMin: number;
  avgKillParticipation: number;
  firstBloodRate: number;
  mostCommonItems: string[];
  mostCommonBoots: string;
  topPlayers: Array<{ name: string; team: string; games: number; winRate: number; avgKda?: number }>;
  recentGames: Array<{
    player: string;
    team: string;
    win: boolean;
    kda: string;
    kills: number;
    deaths: number;
    assists: number;
    items: string[];
    tournament: string;
    date: string;
  }>;
  matchups: {
    goodMatchups: Array<{ opponent: string; games: number; winRate: number }>;
    badMatchups: Array<{ opponent: string; games: number; winRate: number }>;
  };
}

interface SynergyData {
  champion: string;
  counters: Array<{
    counters: string;
    games: number;
    winRate: number;
    counterScore: number;
    reason: string;
  }>;
}

export default function ChampionPage() {
  const params = useParams();
  const name = params.name as string;
  const [data, setData] = useState<ChampionData | null>(null);
  const [counters, setCounters] = useState<SynergyData | null>(null);
  const [loading, setLoading] = useState(true);

  const champImageUrl = `https://ddragon.leagueoflegends.com/cdn/14.24.1/img/champion/${name.charAt(0).toUpperCase() + name.slice(1)}.png`;
  const splashUrl = `https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${name.charAt(0).toUpperCase() + name.slice(1)}_0.jpg`;

  useEffect(() => {
    Promise.all([
      fetch(`/api/pro/champion?champion=${encodeURIComponent(name)}`).then((r) => r.json()),
      fetch(`/api/synergy?counters=${encodeURIComponent(name)}`).then((r) => r.json()),
    ])
      .then(([champData, counterData]) => {
        setData(champData.error ? null : champData);
        setCounters(counterData);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [name]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-slate-400 mt-4">Loading champion data...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">🔍</div>
          <h1 className="text-2xl font-bold mb-2">No Pro Data</h1>
          <p className="text-slate-400 mb-6">"{name}" hasn't been played in recent pro matches</p>
          <Link href="/champions" className="text-blue-400 hover:text-blue-300">
            ← Back to Champions
          </Link>
        </div>
      </div>
    );
  }

  const displayName = data.champion.charAt(0).toUpperCase() + data.champion.slice(1);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Hero Header */}
      <div className="relative rounded-2xl overflow-hidden">
        {/* Background splash */}
        <div className="absolute inset-0">
          <Image
            src={splashUrl}
            alt={displayName}
            fill
            className="object-cover object-top opacity-30 blur-sm"
            unoptimized
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent" />
        </div>
        
        <div className="relative p-6 md:p-8">
          <Link href="/champions" className="text-sm text-slate-400 hover:text-blue-400 mb-4 inline-flex items-center gap-1">
            ← Back to Champions
          </Link>
          
          {data.gamesPlayed < 10 && (
            <div className="mb-4 px-3 py-2 bg-amber-500/10 border border-amber-500/20 rounded-lg text-xs text-amber-400 inline-flex items-center gap-2">
              <span>⚠️</span>
              <span>Low sample size ({data.gamesPlayed} games) - stats may not be reliable</span>
            </div>
          )}
          
          <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
            {/* Champion icon */}
            <div className="relative">
              <Image
                src={champImageUrl}
                alt={displayName}
                width={100}
                height={100}
                className="rounded-2xl border-2 border-blue-500/50 shadow-xl shadow-blue-500/20"
                unoptimized
              />
              <div className="absolute -bottom-2 -right-2 px-2 py-1 bg-blue-600 rounded-lg text-xs font-bold">
                PRO
              </div>
            </div>
            
            <div className="flex-1">
              <h1 className="text-4xl md:text-5xl font-black text-white mb-2">{displayName}</h1>
              <p className="text-slate-400">{data.gamesPlayed} pro games analyzed</p>
            </div>
            
            {/* Key Stats */}
            <div className="flex gap-3 flex-wrap">
              <HeroStat 
                label="Win Rate" 
                value={`${data.winRate}%`}
                color={data.winRate >= 52 ? 'green' : data.winRate >= 48 ? 'yellow' : 'red'}
              />
              <HeroStat label="Avg KDA" value={data.avgKda.toFixed(2)} color="blue" />
              <HeroStat label="Games" value={data.gamesPlayed.toString()} color="slate" />
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid md:grid-cols-4 gap-4">
        <StatCard icon="⚔️" label="Avg Kills" value={data.avgKills.toFixed(1)} />
        <StatCard icon="💀" label="Avg Deaths" value={data.avgDeaths.toFixed(1)} subtext="per game" />
        <StatCard icon="🤝" label="Avg Assists" value={data.avgAssists.toFixed(1)} />
        <StatCard icon="📊" label="KDA Ratio" value={data.avgKda.toFixed(2)} highlight />
        {data.avgDpm > 0 && <StatCard icon="💥" label="Damage/Min" value={Math.round(data.avgDpm).toLocaleString()} />}
        {data.avgCsPerMin > 0 && <StatCard icon="🌾" label="CS/Min" value={data.avgCsPerMin.toFixed(1)} />}
        {data.avgVision > 0 && <StatCard icon="👁️" label="Vision Score" value={data.avgVision.toFixed(1)} />}
        {data.firstBloodRate > 0 && <StatCard icon="🩸" label="First Blood %" value={`${(data.firstBloodRate * 100).toFixed(0)}%`} />}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Pro Build */}
        <div className="bg-slate-900/80 backdrop-blur rounded-2xl p-6 border border-slate-800">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <span>🛠️</span> Pro Build
          </h2>
          <div className="space-y-4">
            <div>
              <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Core Items</div>
              <div className="flex flex-wrap gap-2">
                {data.mostCommonItems.slice(0, 6).map((item, i) => (
                  <div key={item} className="relative">
                    <span className={`px-3 py-2 rounded-lg text-sm font-medium ${
                      i < 3 ? 'bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border border-yellow-500/30 text-yellow-300' 
                           : 'bg-slate-800 border border-slate-700'
                    }`}>
                      {item}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            {data.mostCommonBoots && (
              <div>
                <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Boots</div>
                <span className="px-3 py-2 bg-blue-500/20 border border-blue-500/30 rounded-lg text-sm text-blue-300">
                  {data.mostCommonBoots}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Matchups */}
        <div className="bg-slate-900/80 backdrop-blur rounded-2xl p-6 border border-slate-800">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <span>⚔️</span> Matchups
          </h2>
          {data.matchups.goodMatchups.length === 0 && data.matchups.badMatchups.length === 0 ? (
            <div className="text-center py-6">
              <div className="text-3xl mb-2">📊</div>
              <p className="text-slate-400 text-sm">Not enough pro games to calculate matchups</p>
              <p className="text-slate-500 text-xs mt-1">Need 2+ games vs each opponent</p>
            </div>
          ) : (
            <div className="space-y-4">
              {data.matchups.goodMatchups.length > 0 && (
                <div>
                  <div className="text-xs text-green-400 uppercase tracking-wider mb-2">✅ Strong Against</div>
                  <div className="space-y-2">
                    {data.matchups.goodMatchups.slice(0, 4).map((m) => (
                      <Link
                        key={m.opponent}
                        href={`/champions/${m.opponent.toLowerCase()}`}
                        className="flex items-center justify-between p-2 rounded-lg bg-green-500/10 hover:bg-green-500/20 transition-colors"
                      >
                        <span className="font-medium">{m.opponent}</span>
                        <span className="text-green-400 text-sm font-bold">{m.winRate}% ({m.games})</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {data.matchups.badMatchups.length > 0 && (
                <div>
                  <div className="text-xs text-red-400 uppercase tracking-wider mb-2">⚠️ Weak Against</div>
                  <div className="space-y-2">
                    {data.matchups.badMatchups.slice(0, 4).map((m) => (
                      <Link
                        key={m.opponent}
                        href={`/champions/${m.opponent.toLowerCase()}`}
                        className="flex items-center justify-between p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 transition-colors"
                      >
                        <span className="font-medium">{m.opponent}</span>
                        <span className="text-red-400 text-sm font-bold">{m.winRate}% ({m.games})</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Counters */}
        <div className="bg-slate-900/80 backdrop-blur rounded-2xl p-6 border border-slate-800">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <span>🎯</span> Counter Picks
          </h2>
          {counters && counters.counters.length > 0 ? (
            <div className="space-y-2">
              {counters.counters.slice(0, 5).map((c, i) => (
                <Link
                  key={c.counters}
                  href={`/champions/${c.counters.toLowerCase()}`}
                  className="flex items-center gap-3 p-3 rounded-lg bg-slate-800/50 hover:bg-slate-800 transition-colors group"
                >
                  <span className="w-6 h-6 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-xs font-bold">
                    {i + 1}
                  </span>
                  <div className="flex-1">
                    <span className="font-medium group-hover:text-purple-400 transition-colors">{c.counters}</span>
                    <p className="text-xs text-slate-500">{c.reason}</p>
                  </div>
                  {c.games > 0 && <span className="text-xs text-slate-400">{c.games} games</span>}
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-6">
              <div className="text-3xl mb-2">🎯</div>
              <p className="text-slate-400 text-sm">Not enough data for counter picks</p>
              <p className="text-slate-500 text-xs mt-1">Requires matchup history from pro play</p>
            </div>
          )}
        </div>
      </div>

      {/* Top Players */}
      <div className="bg-slate-900/80 backdrop-blur rounded-2xl p-6 border border-slate-800">
        <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
          <span>⭐</span> Top Pro Players on {displayName}
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {data.topPlayers.slice(0, 10).map((player, i) => (
            <Link
              key={player.name}
              href={`/players/${encodeURIComponent(player.name)}`}
              className={`relative p-4 rounded-xl transition-all hover:scale-105 ${
                i === 0 ? 'bg-gradient-to-br from-yellow-500/20 to-orange-500/20 border border-yellow-500/30' :
                i === 1 ? 'bg-gradient-to-br from-slate-400/20 to-slate-500/20 border border-slate-400/30' :
                i === 2 ? 'bg-gradient-to-br from-amber-600/20 to-amber-700/20 border border-amber-600/30' :
                'bg-slate-800/50 border border-slate-700/50 hover:border-slate-600'
              }`}
            >
              {/* Rank badge */}
              <div className={`absolute -top-2 -left-2 w-8 h-8 rounded-full flex items-center justify-center text-sm font-black ${
                i === 0 ? 'bg-gradient-to-br from-yellow-400 to-amber-500 text-black' :
                i === 1 ? 'bg-gradient-to-br from-slate-300 to-slate-400 text-slate-800' :
                i === 2 ? 'bg-gradient-to-br from-amber-500 to-amber-600 text-white' :
                'bg-slate-700 text-slate-300'
              }`}>
                {i + 1}
              </div>
              
              <div className="mt-2">
                <div className="font-bold text-white truncate">{player.name}</div>
                <div className="text-xs text-slate-500 truncate">{player.team}</div>
              </div>
              
              <div className="mt-3 flex items-baseline gap-2">
                <span className={`text-2xl font-black ${
                  player.winRate >= 60 ? 'text-green-400' :
                  player.winRate >= 50 ? 'text-blue-400' : 'text-orange-400'
                }`}>
                  {player.winRate}%
                </span>
                <span className="text-xs text-slate-500">WR</span>
              </div>
              
              <div className="text-xs text-slate-400 mt-1">
                {player.games} games
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent Games */}
      <div className="bg-slate-900/80 backdrop-blur rounded-2xl p-6 border border-slate-800">
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <span>🎮</span> Recent Pro Games
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-xs text-slate-500 uppercase tracking-wider border-b border-slate-800">
                <th className="text-left py-3 px-2">Result</th>
                <th className="text-left py-3 px-2">Player</th>
                <th className="text-center py-3 px-2">KDA</th>
                <th className="text-left py-3 px-2">Build</th>
                <th className="text-left py-3 px-2">Tournament</th>
              </tr>
            </thead>
            <tbody>
              {data.recentGames.slice(0, 10).map((game, i) => (
                <tr key={i} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 px-2">
                    <span className={`inline-flex items-center justify-center w-8 h-8 rounded-lg text-sm font-bold ${
                      game.win
                        ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                        : 'bg-red-500/20 text-red-400 border border-red-500/30'
                    }`}>
                      {game.win ? 'W' : 'L'}
                    </span>
                  </td>
                  <td className="py-3 px-2">
                    <Link href={`/players/${encodeURIComponent(game.player)}`} className="hover:text-blue-400 transition-colors">
                      <span className="font-medium">{game.player}</span>
                      <span className="text-slate-500 text-sm ml-2">({game.team})</span>
                    </Link>
                  </td>
                  <td className="py-3 px-2 text-center">
                    <span className="font-mono text-sm">
                      <span className="text-green-400">{game.kills}</span>
                      <span className="text-slate-600">/</span>
                      <span className="text-red-400">{game.deaths}</span>
                      <span className="text-slate-600">/</span>
                      <span className="text-blue-400">{game.assists}</span>
                    </span>
                  </td>
                  <td className="py-3 px-2">
                    <div className="flex gap-1 flex-wrap">
                      {game.items.slice(0, 4).map((item, j) => (
                        <span key={j} className="px-2 py-0.5 bg-slate-800 rounded text-xs text-slate-400">
                          {item}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3 px-2 text-slate-500 text-xs">
                    {game.tournament}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function HeroStat({ label, value, color }: { label: string; value: string; color: 'green' | 'yellow' | 'red' | 'blue' | 'slate' }) {
  const colors = {
    green: 'from-green-500/20 to-emerald-500/20 border-green-500/30 text-green-400',
    yellow: 'from-yellow-500/20 to-amber-500/20 border-yellow-500/30 text-yellow-400',
    red: 'from-red-500/20 to-rose-500/20 border-red-500/30 text-red-400',
    blue: 'from-blue-500/20 to-cyan-500/20 border-blue-500/30 text-blue-400',
    slate: 'from-slate-700/50 to-slate-800/50 border-slate-600/30 text-slate-300',
  };

  return (
    <div className={`px-5 py-3 rounded-xl bg-gradient-to-br border backdrop-blur ${colors[color]}`}>
      <div className="text-2xl font-black">{value}</div>
      <div className="text-xs opacity-70">{label}</div>
    </div>
  );
}

function StatCard({ icon, label, value, subtext, highlight }: { 
  icon: string; 
  label: string; 
  value: string; 
  subtext?: string;
  highlight?: boolean;
}) {
  return (
    <div className={`p-4 rounded-xl border ${
      highlight 
        ? 'bg-gradient-to-br from-blue-500/10 to-purple-500/10 border-blue-500/30' 
        : 'bg-slate-900/80 border-slate-800'
    }`}>
      <div className="flex items-center gap-2 text-slate-400 text-sm mb-1">
        <span>{icon}</span>
        <span>{label}</span>
      </div>
      <div className={`text-2xl font-bold ${highlight ? 'text-blue-400' : 'text-white'}`}>
        {value}
      </div>
      {subtext && <div className="text-xs text-slate-500">{subtext}</div>}
    </div>
  );
}
