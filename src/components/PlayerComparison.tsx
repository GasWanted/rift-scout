'use client';

import Image from 'next/image';
import { ScoutingReport, DDRAGON_VERSION } from '@/lib/types';

interface PlayerComparisonProps {
  player1: ScoutingReport;
  player2: ScoutingReport;
  onClose: () => void;
}

function getProfileIconUrl(iconId: number): string {
  return `https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VERSION}/img/profileicon/${iconId}.png`;
}

function getRankColor(tier?: string): string {
  if (!tier) return 'text-gray-400';
  const colors: Record<string, string> = {
    IRON: 'text-gray-400',
    BRONZE: 'text-amber-700',
    SILVER: 'text-gray-300',
    GOLD: 'text-yellow-500',
    PLATINUM: 'text-cyan-400',
    EMERALD: 'text-emerald-400',
    DIAMOND: 'text-blue-400',
    MASTER: 'text-purple-400',
    GRANDMASTER: 'text-red-500',
    CHALLENGER: 'text-yellow-300',
  };
  return colors[tier] || 'text-gray-400';
}

interface ComparisonStat {
  label: string;
  player1Value: number;
  player2Value: number;
  format?: (v: number) => string;
  higherIsBetter?: boolean;
}

export default function PlayerComparison({ player1, player2, onClose }: PlayerComparisonProps) {
  const stats: ComparisonStat[] = [
    { label: 'KDA', player1Value: player1.stats.avgKDA, player2Value: player2.stats.avgKDA, format: v => v.toFixed(2) },
    { label: 'Win Rate', player1Value: player1.stats.winRate, player2Value: player2.stats.winRate, format: v => `${v.toFixed(0)}%` },
    { label: 'CS/min', player1Value: player1.stats.avgCSPerMin, player2Value: player2.stats.avgCSPerMin, format: v => v.toFixed(1) },
    { label: 'Vision Score', player1Value: player1.stats.avgVisionScore, player2Value: player2.stats.avgVisionScore, format: v => v.toFixed(0) },
    { label: 'Damage/min', player1Value: player1.stats.avgDamagePerMin, player2Value: player2.stats.avgDamagePerMin, format: v => v.toFixed(0) },
    { label: 'Gold/min', player1Value: player1.stats.avgGoldPerMin, player2Value: player2.stats.avgGoldPerMin, format: v => v.toFixed(0) },
    { label: 'Kill Participation', player1Value: player1.stats.avgKillParticipation, player2Value: player2.stats.avgKillParticipation, format: v => `${v.toFixed(0)}%` },
    { label: 'First Blood Rate', player1Value: player1.stats.firstBloodRate, player2Value: player2.stats.firstBloodRate, format: v => `${v.toFixed(0)}%` },
    { label: 'Avg Deaths', player1Value: player1.stats.avgDeaths, player2Value: player2.stats.avgDeaths, format: v => v.toFixed(1), higherIsBetter: false },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-4xl max-h-[90vh] bg-rift-dark border border-rift-border rounded-xl overflow-hidden shadow-2xl animate-scale-in">
        {/* Header */}
        <div className="relative bg-gradient-to-r from-rift-card to-rift-darker p-6 border-b border-rift-border">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <h2 className="text-2xl font-bold text-white text-center mb-6">Player Comparison</h2>

          {/* Player Headers */}
          <div className="flex justify-between items-center">
            {/* Player 1 */}
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl overflow-hidden border-2 border-rift-accent">
                <Image
                  src={getProfileIconUrl(player1.summoner.profileIconId)}
                  alt={player1.summoner.gameName}
                  width={64}
                  height={64}
                  className="object-cover"
                  unoptimized
                />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">
                  {player1.summoner.gameName}
                  <span className="text-gray-400 text-sm ml-1">#{player1.summoner.tagLine}</span>
                </h3>
                <p className={`text-sm ${getRankColor(player1.rank?.tier)}`}>
                  {player1.rank ? `${player1.rank.tier} ${player1.rank.division}` : 'Unranked'}
                </p>
              </div>
            </div>

            <div className="text-2xl font-bold text-gray-500">VS</div>

            {/* Player 2 */}
            <div className="flex items-center gap-4 text-right">
              <div>
                <h3 className="text-lg font-semibold text-white">
                  <span className="text-gray-400 text-sm mr-1">#{player2.summoner.tagLine}</span>
                  {player2.summoner.gameName}
                </h3>
                <p className={`text-sm ${getRankColor(player2.rank?.tier)}`}>
                  {player2.rank ? `${player2.rank.tier} ${player2.rank.division}` : 'Unranked'}
                </p>
              </div>
              <div className="w-16 h-16 rounded-xl overflow-hidden border-2 border-rift-purple">
                <Image
                  src={getProfileIconUrl(player2.summoner.profileIconId)}
                  alt={player2.summoner.gameName}
                  width={64}
                  height={64}
                  className="object-cover"
                  unoptimized
                />
              </div>
            </div>
          </div>
        </div>

        {/* Stats Comparison */}
        <div className="overflow-y-auto max-h-[calc(90vh-200px)] p-6">
          <div className="space-y-4">
            {stats.map((stat) => {
              const higherIsBetter = stat.higherIsBetter !== false;
              const p1Wins = higherIsBetter
                ? stat.player1Value > stat.player2Value
                : stat.player1Value < stat.player2Value;
              const p2Wins = higherIsBetter
                ? stat.player2Value > stat.player1Value
                : stat.player2Value < stat.player1Value;
              const isDraw = stat.player1Value === stat.player2Value;

              return (
                <div key={stat.label} className="bg-rift-card border border-rift-border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className={`font-medium ${p1Wins ? 'text-rift-green' : isDraw ? 'text-white' : 'text-gray-400'}`}>
                      {stat.format ? stat.format(stat.player1Value) : stat.player1Value}
                    </span>
                    <span className="text-sm text-gray-400">{stat.label}</span>
                    <span className={`font-medium ${p2Wins ? 'text-rift-green' : isDraw ? 'text-white' : 'text-gray-400'}`}>
                      {stat.format ? stat.format(stat.player2Value) : stat.player2Value}
                    </span>
                  </div>
                  <div className="flex gap-1 h-2">
                    <div
                      className={`rounded-l transition-all ${p1Wins ? 'bg-rift-accent' : isDraw ? 'bg-gray-500' : 'bg-gray-600'}`}
                      style={{
                        width: `${(stat.player1Value / (stat.player1Value + stat.player2Value)) * 100}%`,
                      }}
                    />
                    <div
                      className={`rounded-r transition-all ${p2Wins ? 'bg-rift-purple' : isDraw ? 'bg-gray-500' : 'bg-gray-600'}`}
                      style={{
                        width: `${(stat.player2Value / (stat.player1Value + stat.player2Value)) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Champion Pool Comparison */}
          <div className="mt-6 grid grid-cols-2 gap-6">
            <div className="bg-rift-card border border-rift-border rounded-lg p-4">
              <h4 className="text-sm font-semibold text-white mb-3">Top Champions</h4>
              <div className="space-y-2">
                {player1.championPool.slice(0, 5).map((champ) => (
                  <div key={champ.championName} className="flex items-center justify-between text-sm">
                    <span className="text-gray-300">{champ.championName}</span>
                    <span className="text-rift-accent">{champ.winRate.toFixed(0)}% WR</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-rift-card border border-rift-border rounded-lg p-4">
              <h4 className="text-sm font-semibold text-white mb-3">Top Champions</h4>
              <div className="space-y-2">
                {player2.championPool.slice(0, 5).map((champ) => (
                  <div key={champ.championName} className="flex items-center justify-between text-sm">
                    <span className="text-gray-300">{champ.championName}</span>
                    <span className="text-rift-purple">{champ.winRate.toFixed(0)}% WR</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Strengths/Weaknesses Comparison */}
          <div className="mt-6 grid grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="bg-rift-green/10 border border-rift-green/20 rounded-lg p-4">
                <h4 className="text-sm font-semibold text-rift-green mb-2">Strengths</h4>
                <ul className="space-y-1">
                  {player1.strengths.slice(0, 3).map((s, i) => (
                    <li key={i} className="text-xs text-gray-300">• {s}</li>
                  ))}
                </ul>
              </div>
              <div className="bg-rift-red/10 border border-rift-red/20 rounded-lg p-4">
                <h4 className="text-sm font-semibold text-rift-red mb-2">Weaknesses</h4>
                <ul className="space-y-1">
                  {player1.weaknesses.slice(0, 3).map((w, i) => (
                    <li key={i} className="text-xs text-gray-300">• {w}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="space-y-4">
              <div className="bg-rift-green/10 border border-rift-green/20 rounded-lg p-4">
                <h4 className="text-sm font-semibold text-rift-green mb-2">Strengths</h4>
                <ul className="space-y-1">
                  {player2.strengths.slice(0, 3).map((s, i) => (
                    <li key={i} className="text-xs text-gray-300">• {s}</li>
                  ))}
                </ul>
              </div>
              <div className="bg-rift-red/10 border border-rift-red/20 rounded-lg p-4">
                <h4 className="text-sm font-semibold text-rift-red mb-2">Weaknesses</h4>
                <ul className="space-y-1">
                  {player2.weaknesses.slice(0, 3).map((w, i) => (
                    <li key={i} className="text-xs text-gray-300">• {w}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
