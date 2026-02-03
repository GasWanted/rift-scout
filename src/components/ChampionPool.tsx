'use client';

import Image from 'next/image';
import { ChampionStats, DDRAGON_VERSION } from '@/lib/types';

interface ChampionPoolProps {
  champions: ChampionStats[];
  maxDisplay?: number;
}

function getChampionIconUrl(championName: string): string {
  // Normalize champion name for DDragon
  const normalized = championName
    .replace(/[^a-zA-Z]/g, '')
    .replace(/^./, c => c.toUpperCase());
  return `https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VERSION}/img/champion/${normalized}.png`;
}

export default function ChampionPool({ champions, maxDisplay = 5 }: ChampionPoolProps) {
  const displayChamps = champions.slice(0, maxDisplay);

  if (displayChamps.length === 0) {
    return (
      <div className="text-gray-500 text-sm italic">
        No recent champion data available
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {displayChamps.map((champ) => (
        <div
          key={champ.championId}
          className="flex items-center gap-3 p-2 bg-rift-darker/50 rounded-lg hover:bg-rift-darker transition-colors"
        >
          {/* Champion Icon */}
          <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-rift-border">
            <Image
              src={getChampionIconUrl(champ.championName)}
              alt={champ.championName}
              fill
              className="object-cover"
              unoptimized
            />
          </div>

          {/* Champion Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-white font-medium truncate">
                {champ.championName}
              </span>
              <span className="text-gray-500 text-sm">
                {champ.games} games
              </span>
            </div>

            {/* Stats Bar */}
            <div className="flex items-center gap-2 mt-1">
              {/* Win Rate Bar */}
              <div className="flex-1 h-1.5 bg-rift-border rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    champ.winRate >= 55 ? 'bg-rift-green' :
                    champ.winRate >= 45 ? 'bg-yellow-500' : 'bg-rift-red'
                  }`}
                  style={{ width: `${champ.winRate}%` }}
                />
              </div>
              <span className={`text-xs font-medium min-w-[40px] text-right ${
                champ.winRate >= 55 ? 'text-rift-green' :
                champ.winRate >= 45 ? 'text-yellow-500' : 'text-rift-red'
              }`}>
                {champ.winRate.toFixed(0)}%
              </span>
            </div>
          </div>

          {/* KDA */}
          <div className="text-right">
            <div className="text-sm text-gray-300">
              {champ.avgKills.toFixed(1)} / {champ.avgDeaths.toFixed(1)} / {champ.avgAssists.toFixed(1)}
            </div>
            <div className="text-xs text-gray-500">
              {champ.avgCSPerMin.toFixed(1)} CS/min
            </div>
          </div>
        </div>
      ))}

      {champions.length > maxDisplay && (
        <div className="text-gray-500 text-sm text-center pt-1">
          +{champions.length - maxDisplay} more champions
        </div>
      )}
    </div>
  );
}
