'use client';

import { useMatchTracking, MatchStats, TrackedMatch } from '@/hooks/useMatchTracking';
import { useSearchHistory } from '@/hooks/useSearchHistory';
import { useFavorites } from '@/hooks/useFavorites';

interface StatsDashboardProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function StatsDashboard({ isOpen, onClose }: StatsDashboardProps) {
  const { matches, getStats, updateMatchResult, removeMatch } = useMatchTracking();
  const { history } = useSearchHistory();
  const { favorites } = useFavorites();

  if (!isOpen) return null;

  const stats = getStats();
  const recentMatches = matches.slice(0, 10);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-4xl max-h-[90vh] bg-rift-dark border border-rift-border rounded-xl overflow-hidden shadow-2xl animate-scale-in">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-rift-border bg-gradient-to-r from-rift-card to-rift-darker">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-rift-accent to-rift-purple rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Your Statistics</h2>
              <p className="text-sm text-gray-400">Track your scouting performance</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(90vh-100px)] p-6">
          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <StatCard
              label="Matches Tracked"
              value={stats.totalMatches}
              icon={
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              }
              color="rift-accent"
            />
            <StatCard
              label="Win Rate"
              value={`${stats.winRate.toFixed(0)}%`}
              icon={
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
              }
              color={stats.winRate >= 50 ? 'rift-green' : 'rift-red'}
            />
            <StatCard
              label="Recent Searches"
              value={history.length}
              icon={
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              }
              color="rift-blue"
            />
            <StatCard
              label="Favorites"
              value={favorites.length}
              icon={
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              }
              color="rift-gold"
            />
          </div>

          {/* Win/Loss Chart */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="bg-rift-card border border-rift-border rounded-lg p-4">
              <h3 className="text-lg font-semibold text-white mb-4">Win/Loss Breakdown</h3>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <div className="flex h-4 rounded-full overflow-hidden bg-rift-darker">
                    {stats.totalMatches > 0 && (
                      <>
                        <div
                          className="bg-rift-green transition-all"
                          style={{ width: `${(stats.wins / (stats.wins + stats.losses || 1)) * 100}%` }}
                        />
                        <div
                          className="bg-rift-red transition-all"
                          style={{ width: `${(stats.losses / (stats.wins + stats.losses || 1)) * 100}%` }}
                        />
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex justify-between mt-3 text-sm">
                <span className="text-rift-green">{stats.wins} Wins</span>
                <span className="text-rift-red">{stats.losses} Losses</span>
              </div>
              {stats.pending > 0 && (
                <p className="text-xs text-gray-500 mt-2">
                  {stats.pending} matches pending result
                </p>
              )}
            </div>

            <div className="bg-rift-card border border-rift-border rounded-lg p-4">
              <h3 className="text-lg font-semibold text-white mb-4">Current Streak</h3>
              {stats.recentStreak > 0 ? (
                <div className="flex items-center gap-3">
                  <div className={`w-16 h-16 rounded-full flex items-center justify-center ${
                    stats.streakType === 'win' ? 'bg-rift-green/20' : 'bg-rift-red/20'
                  }`}>
                    <span className={`text-2xl font-bold ${
                      stats.streakType === 'win' ? 'text-rift-green' : 'text-rift-red'
                    }`}>
                      {stats.recentStreak}
                    </span>
                  </div>
                  <div>
                    <p className={`font-semibold ${
                      stats.streakType === 'win' ? 'text-rift-green' : 'text-rift-red'
                    }`}>
                      {stats.streakType === 'win' ? 'Win Streak' : 'Loss Streak'}
                    </p>
                    <p className="text-sm text-gray-400">
                      {stats.streakType === 'win'
                        ? 'Keep it up!'
                        : 'Time to turn it around!'}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-gray-400">No recent streak</p>
              )}
            </div>
          </div>

          {/* Recent Matches */}
          <div className="bg-rift-card border border-rift-border rounded-lg p-4">
            <h3 className="text-lg font-semibold text-white mb-4">Recent Matches</h3>
            {recentMatches.length === 0 ? (
              <div className="text-center py-8">
                <svg className="w-12 h-12 text-gray-600 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <p className="text-gray-400">No matches tracked yet</p>
                <p className="text-sm text-gray-500">Matches will appear here when you scout opponents</p>
              </div>
            ) : (
              <div className="space-y-2">
                {recentMatches.map((match) => (
                  <MatchRow
                    key={match.id}
                    match={match}
                    onSetResult={(result) => updateMatchResult(match.id, result)}
                    onRemove={() => removeMatch(match.id)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <div className="bg-rift-card border border-rift-border rounded-lg p-4">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-lg bg-${color}/20 flex items-center justify-center text-${color}`}>
          {icon}
        </div>
        <div>
          <p className="text-2xl font-bold text-white">{value}</p>
          <p className="text-xs text-gray-400">{label}</p>
        </div>
      </div>
    </div>
  );
}

function MatchRow({
  match,
  onSetResult,
  onRemove,
}: {
  match: TrackedMatch;
  onSetResult: (result: 'win' | 'loss') => void;
  onRemove: () => void;
}) {
  const timeAgo = getTimeAgo(match.timestamp);

  return (
    <div className="flex items-center gap-4 p-3 bg-rift-darker rounded-lg group">
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="text-white font-medium">{match.gameName}</span>
          <span className="text-gray-500 text-sm">#{match.tagLine}</span>
          {match.championPlayed && (
            <span className="text-xs text-rift-accent">• {match.championPlayed}</span>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
          <span>{match.opponents.length} opponents scouted</span>
          <span>•</span>
          <span>{timeAgo}</span>
        </div>
      </div>

      {match.result ? (
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
          match.result === 'win'
            ? 'bg-rift-green/20 text-rift-green'
            : 'bg-rift-red/20 text-rift-red'
        }`}>
          {match.result === 'win' ? 'Victory' : 'Defeat'}
        </span>
      ) : (
        <div className="flex gap-2">
          <button
            onClick={() => onSetResult('win')}
            className="px-3 py-1 text-xs bg-rift-green/10 text-rift-green border border-rift-green/30 rounded hover:bg-rift-green/20 transition-colors"
          >
            Won
          </button>
          <button
            onClick={() => onSetResult('loss')}
            className="px-3 py-1 text-xs bg-rift-red/10 text-rift-red border border-rift-red/30 rounded hover:bg-rift-red/20 transition-colors"
          >
            Lost
          </button>
        </div>
      )}

      <button
        onClick={onRemove}
        className="p-1 text-gray-600 hover:text-rift-red opacity-0 group-hover:opacity-100 transition-all"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>
    </div>
  );
}

function getTimeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);

  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return new Date(timestamp).toLocaleDateString();
}
