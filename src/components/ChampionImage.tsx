'use client';

import Image from 'next/image';
import { getChampionSquare, getChampionSplash } from '@/lib/ddragon';
import { useState } from 'react';

interface ChampionImageProps {
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'square' | 'splash';
  className?: string;
  showBorder?: boolean;
  tier?: 'S' | 'A' | 'B' | 'C' | 'D';
}

const SIZES = {
  sm: 32,
  md: 48,
  lg: 64,
  xl: 96,
};

const TIER_BORDERS = {
  S: 'ring-2 ring-yellow-400 shadow-lg shadow-yellow-400/25',
  A: 'ring-2 ring-purple-400 shadow-lg shadow-purple-400/25',
  B: 'ring-2 ring-blue-400 shadow-lg shadow-blue-400/25',
  C: 'ring-2 ring-green-400 shadow-lg shadow-green-400/20',
  D: 'ring-2 ring-slate-500',
};

export default function ChampionImage({
  name,
  size = 'md',
  variant = 'square',
  className = '',
  showBorder = false,
  tier,
}: ChampionImageProps) {
  const [error, setError] = useState(false);
  const dimension = SIZES[size];
  const src = variant === 'splash' ? getChampionSplash(name) : getChampionSquare(name);

  const borderClass = tier ? TIER_BORDERS[tier] : showBorder ? 'ring-2 ring-slate-600' : '';

  if (error) {
    return (
      <div
        className={`bg-slate-700 rounded-lg flex items-center justify-center text-slate-500 ${borderClass} ${className}`}
        style={{ width: dimension, height: dimension }}
      >
        {name.charAt(0)}
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-lg ${borderClass} ${className}`}
      style={{ width: dimension, height: dimension }}
    >
      <Image
        src={src}
        alt={name}
        width={dimension}
        height={dimension}
        className="object-cover"
        onError={() => setError(true)}
        unoptimized
      />
    </div>
  );
}

// Champion card with image and stats overlay
export function ChampionCard({
  name,
  winRate,
  games,
  tier,
  trend,
  onClick,
  className = '',
}: {
  name: string;
  winRate?: number;
  games?: number;
  tier?: 'S' | 'A' | 'B' | 'C' | 'D';
  trend?: 'rising' | 'stable' | 'falling';
  onClick?: () => void;
  className?: string;
}) {
  return (
    <div
      onClick={onClick}
      className={`group relative bg-slate-800/80 backdrop-blur rounded-xl overflow-hidden border border-slate-700/50 hover:border-blue-500/50 transition-all hover:scale-[1.02] cursor-pointer ${className}`}
    >
      {/* Background splash */}
      <div className="absolute inset-0 opacity-30 group-hover:opacity-50 transition-opacity">
        <Image
          src={getChampionSplash(name)}
          alt=""
          fill
          className="object-cover object-top"
          unoptimized
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/80 to-transparent" />
      </div>

      {/* Content */}
      <div className="relative p-4">
        <div className="flex items-center gap-3">
          <ChampionImage name={name} size="lg" tier={tier} />
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-white truncate group-hover:text-blue-400 transition-colors">
              {name}
            </h3>
            {winRate !== undefined && (
              <div className="flex items-center gap-2 mt-1">
                <span className={`text-sm font-semibold ${
                  winRate >= 52 ? 'text-green-400' :
                  winRate >= 48 ? 'text-yellow-400' :
                  'text-red-400'
                }`}>
                  {winRate}% WR
                </span>
                {trend === 'rising' && <span className="text-green-400 text-xs">↑</span>}
                {trend === 'falling' && <span className="text-red-400 text-xs">↓</span>}
              </div>
            )}
            {games !== undefined && (
              <div className="text-xs text-slate-400 mt-0.5">{games} games</div>
            )}
          </div>
          {tier && (
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm ${
              tier === 'S' ? 'bg-gradient-to-br from-yellow-400 to-orange-500' :
              tier === 'A' ? 'bg-gradient-to-br from-purple-400 to-pink-500' :
              tier === 'B' ? 'bg-gradient-to-br from-blue-400 to-cyan-500' :
              tier === 'C' ? 'bg-gradient-to-br from-green-400 to-emerald-500' :
              'bg-slate-600'
            }`}>
              {tier}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
