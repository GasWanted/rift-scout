'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';

interface PlayerProfile {
  name: string;
  team: string;
  gamesPlayed: number;
  wins: number;
  winRate: number;
  avgKda: number;
  avgKills: number;
  avgDeaths: number;
  avgAssists: number;
  championPool: Array<{
    champion: string;
    games: number;
    wins: number;
    winRate: number;
    avgKda: number;
  }>;
  signatureChampion: string;
  recentForm: Array<{
    champion: string;
    result: 'W' | 'L';
    kda: string;
    kills: number;
    deaths: number;
    assists: number;
    tournament: string;
  }>;
  stats: {
    firstBloodRate: number;
    avgCs: number;
    tournaments: string[];
  };
}

function getChampionImage(champion: string) {
  const formatted = champion.replace(/['\s]/g, '').replace(/\./, '');
  return `https://ddragon.leagueoflegends.com/cdn/14.24.1/img/champion/${formatted}.png`;
}

function getChampionSplash(champion: string) {
  const formatted = champion.replace(/['\s]/g, '').replace(/\./, '');
  return `https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${formatted}_0.jpg`;
}

export default function PlayerProfilePage() {
  const params = useParams();
  const name = decodeURIComponent(params.name as string);
  const [player, setPlayer] = useState<PlayerProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/pro/players?name=${encodeURIComponent(name)}`)
      .then((r) => r.json())
      .then((data) => {
        setPlayer(data.player || null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [name]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-slate-400 mt-4">Loading player profile...</p>
        </div>
      </div>
    );
  }

  if (!player) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">👤</div>
          <h1 className="text-2xl font-bold mb-2">Player Not Found</h1>
          <p className="text-slate-400 mb-6">No pro data available for "{name}"</p>
          <Link href="/players" className="text-blue-400 hover:text-blue-300">
            ← Back to Players
          </Link>
        </div>
      </div>
    );
  }

  const recentWins = player.recentForm.filter((g) => g.result === 'W').length;
  const recentLosses = player.recentForm.length - recentWins;
  const topChamps = player.championPool.slice(0, 3);
  const signatureChamp = player.signatureChampion || topChamps[0]?.champion || 'Aatrox';

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Hero Header with Signature Champion */}
      <div className="relative rounded-2xl overflow-hidden">
        {/* Background - Signature champion splash */}
        <div className="absolute inset-0">
          <Image
            src={getChampionSplash(signatureChamp)}
            alt={signatureChamp}
            fill
            className="object-cover object-center opacity-40 blur-sm scale-110"
            unoptimized
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/90 to-slate-950/70" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 to-transparent" />
        </div>
        
        <div className="relative p-6 md:p-8">
          <Link href="/players" className="text-sm text-slate-400 hover:text-blue-400 mb-4 inline-flex items-center gap-1">
            ← Back to Players
          </Link>
          
          <div className="flex flex-col lg:flex-row items-start lg:items-center gap-6">
            {/* Player Info */}
            <div className="flex-1">
              <div className="flex items-center gap-4 mb-2">
                <h1 className="text-4xl md:text-5xl font-black text-white">{player.name}</h1>
                <span className="px-3 py-1 bg-blue-500/20 border border-blue-500/30 rounded-lg text-blue-400 text-sm font-medium">
                  PRO
                </span>
              </div>
              <p className="text-xl text-slate-400 mb-4">{player.team}</p>
              
              {/* Signature Champions Preview */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 uppercase tracking-wider">Signature:</span>
                <div className="flex -space-x-2">
                  {topChamps.map((champ, i) => (
                    <div 
                      key={champ.champion}
                      className={`relative w-10 h-10 rounded-full border-2 overflow-hidden ${
                        i === 0 ? 'border-yellow-500 z-30' : 
                        i === 1 ? 'border-slate-400 z-20' : 
                        'border-amber-600 z-10'
                      }`}
                    >
                      <Image
                        src={getChampionImage(champ.champion)}
                        alt={champ.champion}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
            
            {/* Key Stats */}
            <div className="flex gap-3 flex-wrap">
              <HeroStat 
                label="Win Rate" 
                value={`${player.winRate}%`}
                color={player.winRate >= 55 ? 'green' : player.winRate >= 45 ? 'yellow' : 'red'}
              />
              <HeroStat label="KDA" value={player.avgKda.toFixed(2)} color="blue" />
              <HeroStat label="Games" value={player.gamesPlayed.toString()} color="slate" />
            </div>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <StatCard icon="🎮" label="Total Games" value={player.gamesPlayed.toString()} />
        <StatCard icon="🏆" label="Wins" value={player.wins.toString()} />
        <StatCard icon="⚔️" label="Avg Kills" value={player.avgKills.toFixed(1)} />
        <StatCard icon="💀" label="Avg Deaths" value={player.avgDeaths.toFixed(1)} />
        <StatCard icon="🤝" label="Avg Assists" value={player.avgAssists.toFixed(1)} />
        <StatCard icon="📊" label="KDA" value={player.avgKda.toFixed(2)} highlight />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Champion Pool - Visual */}
        <div className="lg:col-span-2 bg-slate-900/80 backdrop-blur rounded-2xl p-6 border border-slate-800">
          <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
            <span>🎮</span> Champion Pool
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {player.championPool.slice(0, 6).map((champ, i) => (
              <Link
                key={champ.champion}
                href={`/champions/${champ.champion.toLowerCase()}`}
                className={`group relative rounded-xl overflow-hidden transition-all hover:scale-105 ${
                  i === 0 ? 'md:col-span-1 md:row-span-2' : ''
                }`}
              >
                {/* Champion splash background */}
                <div className={`relative ${i === 0 ? 'h-full min-h-[200px]' : 'h-32'}`}>
                  <Image
                    src={getChampionSplash(champ.champion)}
                    alt={champ.champion}
                    fill
                    className="object-cover object-top group-hover:scale-110 transition-transform duration-500"
                    unoptimized
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
                  
                  {/* Rank badge */}
                  <div className={`absolute top-2 left-2 w-8 h-8 rounded-full flex items-center justify-center text-sm font-black ${
                    i === 0 ? 'bg-gradient-to-br from-yellow-400 to-amber-500 text-black' :
                    i === 1 ? 'bg-gradient-to-br from-slate-300 to-slate-400 text-slate-800' :
                    i === 2 ? 'bg-gradient-to-br from-amber-500 to-amber-600 text-white' :
                    'bg-slate-700 text-slate-300'
                  }`}>
                    {i + 1}
                  </div>
                  
                  {/* Info overlay */}
                  <div className="absolute bottom-0 left-0 right-0 p-3">
                    <div className="font-bold text-white group-hover:text-blue-400 transition-colors">
                      {champ.champion}
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <span className={`font-bold ${champ.winRate >= 50 ? 'text-green-400' : 'text-red-400'}`}>
                        {champ.winRate}%
                      </span>
                      <span className="text-slate-400">•</span>
                      <span className="text-blue-400">{champ.avgKda.toFixed(1)} KDA</span>
                      <span className="text-slate-400">•</span>
                      <span className="text-slate-400">{champ.games} games</span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          
          {/* More champions list */}
          {player.championPool.length > 6 && (
            <div className="mt-4 pt-4 border-t border-slate-800">
              <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Also plays</div>
              <div className="flex flex-wrap gap-2">
                {player.championPool.slice(6).map((champ) => (
                  <Link
                    key={champ.champion}
                    href={`/champions/${champ.champion.toLowerCase()}`}
                    className="flex items-center gap-2 px-3 py-1.5 bg-slate-800/50 rounded-lg hover:bg-slate-800 transition-colors"
                  >
                    <Image
                      src={getChampionImage(champ.champion)}
                      alt={champ.champion}
                      width={20}
                      height={20}
                      className="rounded"
                      unoptimized
                    />
                    <span className="text-sm">{champ.champion}</span>
                    <span className={`text-xs ${champ.winRate >= 50 ? 'text-green-400' : 'text-red-400'}`}>
                      {champ.winRate}%
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Recent Form */}
        <div className="bg-slate-900/80 backdrop-blur rounded-2xl p-6 border border-slate-800">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <span>🔥</span> Recent Form
          </h2>
          
          {/* Win/Loss summary */}
          <div className="flex items-center justify-center gap-4 mb-6 p-4 bg-slate-800/50 rounded-xl">
            <div className="text-center">
              <div className="text-3xl font-black text-green-400">{recentWins}</div>
              <div className="text-xs text-slate-500">WINS</div>
            </div>
            <div className="text-2xl text-slate-600">—</div>
            <div className="text-center">
              <div className="text-3xl font-black text-red-400">{recentLosses}</div>
              <div className="text-xs text-slate-500">LOSSES</div>
            </div>
          </div>
          
          {/* Visual streak */}
          <div className="flex gap-1 mb-6 justify-center">
            {player.recentForm.slice(0, 10).map((game, i) => (
              <div
                key={i}
                className={`relative w-9 h-9 rounded-lg overflow-hidden border-2 ${
                  game.result === 'W' ? 'border-green-500/50' : 'border-red-500/50'
                }`}
                title={`${game.champion} - ${game.kda}`}
              >
                <Image
                  src={getChampionImage(game.champion)}
                  alt={game.champion}
                  fill
                  className={`object-cover ${game.result === 'L' ? 'grayscale opacity-60' : ''}`}
                  unoptimized
                />
                <div className={`absolute inset-0 flex items-center justify-center text-xs font-bold ${
                  game.result === 'W' ? 'bg-green-500/40' : 'bg-red-500/40'
                }`}>
                  {game.result}
                </div>
              </div>
            ))}
          </div>
          
          {/* Recent games list */}
          <div className="space-y-2">
            {player.recentForm.slice(0, 5).map((game, i) => (
              <div key={i} className={`flex items-center gap-3 p-2 rounded-lg ${
                game.result === 'W' ? 'bg-green-500/10' : 'bg-red-500/10'
              }`}>
                <Image
                  src={getChampionImage(game.champion)}
                  alt={game.champion}
                  width={32}
                  height={32}
                  className="rounded"
                  unoptimized
                />
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm">{game.champion}</div>
                  <div className="text-xs text-slate-500 truncate">{game.tournament}</div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-sm">
                    <span className="text-green-400">{game.kills || game.kda.split('/')[0]}</span>
                    <span className="text-slate-600">/</span>
                    <span className="text-red-400">{game.deaths || game.kda.split('/')[1]}</span>
                    <span className="text-slate-600">/</span>
                    <span className="text-blue-400">{game.assists || game.kda.split('/')[2]}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tournaments */}
      {player.stats.tournaments.length > 0 && (
        <div className="bg-slate-900/80 backdrop-blur rounded-2xl p-6 border border-slate-800">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <span>🏆</span> Tournament History
          </h2>
          <div className="flex flex-wrap gap-2">
            {player.stats.tournaments.map((t, i) => (
              <span 
                key={t} 
                className={`px-4 py-2 rounded-xl text-sm font-medium ${
                  i === 0 
                    ? 'bg-gradient-to-r from-yellow-500/20 to-amber-500/20 border border-yellow-500/30 text-yellow-300' 
                    : 'bg-slate-800/50 border border-slate-700 text-slate-300'
                }`}
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      )}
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

function StatCard({ icon, label, value, highlight }: { 
  icon: string; 
  label: string; 
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className={`p-4 rounded-xl border ${
      highlight 
        ? 'bg-gradient-to-br from-blue-500/10 to-purple-500/10 border-blue-500/30' 
        : 'bg-slate-900/80 border-slate-800'
    }`}>
      <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
        <span>{icon}</span>
        <span>{label}</span>
      </div>
      <div className={`text-xl font-bold ${highlight ? 'text-blue-400' : 'text-white'}`}>
        {value}
      </div>
    </div>
  );
}
