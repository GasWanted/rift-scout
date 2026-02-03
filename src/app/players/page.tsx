'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Player {
  name: string;
  team: string;
  games: number;
  winRate: number;
  avgKda: number;
  signatureChampion: string;
}

export default function PlayersPage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [search, setSearch] = useState('');
  const [teamFilter, setTeamFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (teamFilter) params.set('team', teamFilter);

    fetch(`/api/pro/players?${params}`)
      .then((r) => r.json())
      .then((data) => {
        setPlayers(data.players || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [search, teamFilter]);

  return (
    <div className="container mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-2">⭐ Pro Players</h1>
        <p className="text-slate-400">Statistics from professional play</p>
      </div>

      {/* Search */}
      <div className="flex flex-col md:flex-row gap-4">
        <input
          type="text"
          placeholder="Search players..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500"
        />
        <input
          type="text"
          placeholder="Filter by team..."
          value={teamFilter}
          onChange={(e) => setTeamFilter(e.target.value)}
          className="md:w-60 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500"
        />
      </div>

      {/* Players Table */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin text-4xl">⏳</div>
        </div>
      ) : (
        <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden">
          <table className="w-full">
            <thead className="bg-slate-800">
              <tr>
                <th className="text-left px-6 py-3 text-sm font-medium text-slate-400">Player</th>
                <th className="text-left px-6 py-3 text-sm font-medium text-slate-400">Team</th>
                <th className="text-center px-6 py-3 text-sm font-medium text-slate-400">Games</th>
                <th className="text-center px-6 py-3 text-sm font-medium text-slate-400">Win Rate</th>
                <th className="text-center px-6 py-3 text-sm font-medium text-slate-400">KDA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {players.map((player) => (
                <tr key={player.name} className="hover:bg-slate-800/50 transition-colors">
                  <td className="px-6 py-4">
                    <Link
                      href={`/players/${encodeURIComponent(player.name)}`}
                      className="font-medium hover:text-blue-400 transition-colors"
                    >
                      {player.name}
                    </Link>
                  </td>
                  <td className="px-6 py-4 text-slate-400">{player.team}</td>
                  <td className="px-6 py-4 text-center">{player.games}</td>
                  <td className="px-6 py-4 text-center">
                    <span className={player.winRate >= 50 ? 'text-green-400' : 'text-red-400'}>
                      {player.winRate}%
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center text-blue-400">{player.avgKda}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && players.length === 0 && (
        <div className="text-center py-12 text-slate-400">
          No players found
        </div>
      )}
    </div>
  );
}
