'use client';

import Image from 'next/image';
import { ScoutingReport, DDRAGON_VERSION } from '@/lib/types';
import ChampionProInsights from './ChampionProInsights';

interface OpponentCardProps {
  report: ScoutingReport;
  onClick: () => void;
}

function getChampionIconUrl(championName: string): string {
  const normalized = championName.replace(/[^a-zA-Z]/g, '');
  return `https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VERSION}/img/champion/${normalized}.png`;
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

export default function OpponentCard({ report, onClick }: OpponentCardProps) {
  const rankDisplay = report.rank
    ? `${report.rank.tier} ${report.rank.division}`
    : 'Unranked';

  return (
    <button
      onClick={onClick}
      className="w-full p-4 bg-rift-card border border-rift-border rounded-lg
                 hover:border-rift-accent/50 transition-all text-left group"
    >
      <div className="flex items-center gap-4">
        {/* Champion Icon (if in game) */}
        {report.currentChampion && (
          <div className="relative w-14 h-14 rounded-lg overflow-hidden border-2 border-rift-border
                        group-hover:border-rift-accent/50 transition-colors">
            <Image
              src={getChampionIconUrl(report.currentChampion.championName)}
              alt={report.currentChampion.championName}
              fill
              className="object-cover"
              unoptimized
            />
          </div>
        )}

        {/* Player Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-white font-semibold truncate">
              {report.summoner.gameName}
            </h3>
            <span className="text-gray-500 text-sm">
              #{report.summoner.tagLine}
            </span>
            {report.isProPlayer && (
              <span className="px-2 py-0.5 bg-rift-gold/20 text-rift-gold text-xs rounded-full font-medium">
                PRO
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 mt-1">
            <span className={`text-sm font-medium ${getRankColor(report.rank?.tier)}`}>
              {rankDisplay}
            </span>
            {report.rank && (
              <span className="text-gray-500 text-sm">
                {report.rank.winRate.toFixed(0)}% WR
              </span>
            )}
          </div>

          {/* Quick Stats */}
          <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
            <span>KDA: {report.stats.avgKDA.toFixed(2)}</span>
            <span>CS/min: {report.stats.avgCSPerMin.toFixed(1)}</span>
            <span>{report.stats.totalGames} games</span>
          </div>
        </div>

        {/* Arrow */}
        <svg
          className="w-5 h-5 text-gray-500 group-hover:text-rift-accent transition-colors"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </div>

      {/* Key Insight Preview */}
      {report.weaknesses.length > 0 && (
        <div className="mt-3 pt-3 border-t border-rift-border/50">
          <div className="flex items-start gap-2">
            <svg className="w-4 h-4 text-rift-red mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <span className="text-sm text-gray-400 line-clamp-1">
              {report.weaknesses[0]}
            </span>
          </div>
        </div>
      )}

      {/* Pro Insights Preview for Current Champion */}
      {report.currentChampion && (
        <ChampionProInsights
          championName={report.currentChampion.championName}
          defaultExpanded={false}
          compact={true}
        />
      )}
    </button>
  );
}
