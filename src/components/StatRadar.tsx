'use client';

import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { PlayerStats } from '@/lib/types';

interface StatRadarProps {
  stats: PlayerStats;
}

export default function StatRadar({ stats }: StatRadarProps) {
  // Normalize stats to 0-100 scale for radar chart
  const normalizeValue = (value: number, max: number, min: number = 0) => {
    return Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
  };

  const radarData = [
    {
      stat: 'KDA',
      value: normalizeValue(stats.avgKDA, 5, 0),
      actual: stats.avgKDA.toFixed(2),
    },
    {
      stat: 'CS/min',
      value: normalizeValue(stats.avgCSPerMin, 10, 0),
      actual: stats.avgCSPerMin.toFixed(1),
    },
    {
      stat: 'Vision',
      value: normalizeValue(stats.avgVisionScore, 60, 0),
      actual: stats.avgVisionScore.toFixed(0),
    },
    {
      stat: 'Kill Part.',
      value: stats.avgKillParticipation,
      actual: `${stats.avgKillParticipation.toFixed(0)}%`,
    },
    {
      stat: 'Dmg Share',
      value: stats.avgDamageShare,
      actual: `${stats.avgDamageShare.toFixed(0)}%`,
    },
    {
      stat: 'Win Rate',
      value: stats.winRate,
      actual: `${stats.winRate.toFixed(0)}%`,
    },
  ];

  interface TooltipPayload {
    payload?: {
      stat: string;
      actual: string;
    };
  }

  const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: TooltipPayload[] }) => {
    if (active && payload && payload.length && payload[0].payload) {
      const data = payload[0].payload;
      return (
        <div className="bg-rift-card border border-rift-border rounded-lg px-3 py-2 shadow-lg">
          <p className="text-white font-medium">{data.stat}</p>
          <p className="text-rift-accent">{data.actual}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={radarData} margin={{ top: 20, right: 30, bottom: 20, left: 30 }}>
          <PolarGrid stroke="#1e2a38" />
          <PolarAngleAxis
            dataKey="stat"
            tick={{ fill: '#9ca3af', fontSize: 12 }}
          />
          <PolarRadiusAxis
            angle={30}
            domain={[0, 100]}
            tick={{ fill: '#6b7280', fontSize: 10 }}
            tickCount={5}
          />
          <Radar
            name="Stats"
            dataKey="value"
            stroke="#00d9ff"
            fill="#00d9ff"
            fillOpacity={0.3}
            strokeWidth={2}
          />
          <Tooltip content={<CustomTooltip />} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
