'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ProPlayerModal from '@/components/ProPlayerModal';

interface ProPlayer {
  id: string;
  name: string;
  team: string;
  teamLogo?: string;
  role: string;
  league: string;
  riotId: {
    gameName: string;
    tagLine: string;
    region: string;
  };
  inGame: boolean;
  gameInfo?: {
    gameMode: string;
    gameLength: number;
    championId: number;
  };
}

function getChampionIconUrl(championId: number): string {
  // We'll need to map champion ID to name for the URL
  return `https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champion-icons/${championId}.png`;
}

function formatGameTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

const ROLE_ICONS: Record<string, string> = {
  Top: '🛡️',
  Jungle: '🌲',
  Mid: '⚡',
  ADC: '🎯',
  Support: '💚',
};

export default function ProPlayersPage() {
  const router = useRouter();
  const [players, setPlayers] = useState<ProPlayer[]>([]);
  const [livePlayers, setLivePlayers] = useState<ProPlayer[]>([]);
  const [selectedLeague, setSelectedLeague] = useState<string | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isCheckingLive, setIsCheckingLive] = useState(false);
  const [lastChecked, setLastChecked] = useState<string | null>(null);
  const [selectedPlayer, setSelectedPlayer] = useState<ProPlayer | null>(null);

  const handleScoutPlayer = useCallback((gameName: string, tagLine: string, region: string) => {
    // Navigate to main page with the player's info
    router.push(`/?gameName=${encodeURIComponent(gameName)}&tagLine=${encodeURIComponent(tagLine)}&region=${region}`);
  }, [router]);

  // Fetch players from our indexed database
  const fetchPlayers = useCallback(async (checkLive: boolean = false) => {
    setIsLoading(true);
    if (checkLive) setIsCheckingLive(true);

    try {
      const params = new URLSearchParams();
      if (selectedLeague) params.set('league', selectedLeague);
      if (selectedTeam) params.set('team', selectedTeam);
      params.set('checkLive', checkLive.toString());

      const res = await fetch(`/api/pro/live?${params}`);
      if (res.ok) {
        const data = await res.json();
        setPlayers(data.players || []);
        setLivePlayers(data.livePlayers || []);
        if (data.checkedAt) setLastChecked(data.checkedAt);
      }
    } catch (error) {
      console.error('Failed to fetch pro players:', error);
    } finally {
      setIsLoading(false);
      setIsCheckingLive(false);
    }
  }, [selectedLeague, selectedTeam]);

  // Initial load without live check (faster)
  useEffect(() => {
    fetchPlayers(false);
  }, [fetchPlayers]);

  // Filter players for display
  const displayPlayers = searchQuery
    ? players.filter(p =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.team.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.riotId.gameName.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : players;

  // Get unique leagues and teams
  const leagues = [...new Set(players.map(p => p.league))];
  const teams = [...new Set(players.map(p => p.team))];

  return (
    <main className="min-h-screen">
      {/* Header */}
      <header className="border-b border-rift-border bg-rift-dark/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-rift-accent to-rift-blue rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">Rift Scout</h1>
                <p className="text-xs text-gray-400">Pro Players Hub</p>
              </div>
            </Link>
          </div>

          <Link
            href="/"
            className="px-4 py-2 text-sm text-gray-400 hover:text-white border border-rift-border rounded-lg hover:border-rift-accent transition-colors"
          >
            Back to Scouting
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="py-8 px-4 border-b border-rift-border bg-gradient-to-r from-rift-accent/5 to-rift-blue/5">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-white mb-2">
            Pro Players Hub
          </h2>
          <p className="text-gray-400 mb-4">
            Track professional League of Legends players. Check if they&apos;re live in solo queue and learn from their games.
          </p>

          {/* Check Live Button */}
          <button
            onClick={() => fetchPlayers(true)}
            disabled={isCheckingLive}
            className={`px-6 py-3 rounded-lg font-medium flex items-center gap-2 transition-colors ${
              isCheckingLive
                ? 'bg-rift-card text-gray-400 cursor-not-allowed'
                : 'bg-rift-accent text-white hover:bg-rift-accent/80'
            }`}
          >
            {isCheckingLive ? (
              <>
                <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Checking Live Games...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                </svg>
                Check Who&apos;s Live
              </>
            )}
          </button>

          {lastChecked && (
            <p className="text-xs text-gray-500 mt-2">
              Last checked: {new Date(lastChecked).toLocaleTimeString()}
            </p>
          )}
        </div>
      </section>

      {/* Live Now Section */}
      {livePlayers.length > 0 && (
        <section className="py-6 px-4 border-b border-rift-border bg-rift-green/5">
          <div className="max-w-7xl mx-auto">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <span className="w-3 h-3 bg-rift-green rounded-full animate-pulse" />
              Live Now ({livePlayers.length})
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {livePlayers.map((player) => (
                <button
                  key={player.id}
                  onClick={() => setSelectedPlayer(player)}
                  className="p-4 bg-rift-card border border-rift-green/30 rounded-lg hover:border-rift-green/50 transition-all text-left cursor-pointer hover:scale-[1.02] hover:shadow-lg hover:shadow-rift-green/10"
                >
                  <div className="flex items-center gap-3">
                    {player.gameInfo?.championId && (
                      <div className="w-12 h-12 rounded-lg overflow-hidden border-2 border-rift-green animate-pulse-ring">
                        <Image
                          src={getChampionIconUrl(player.gameInfo.championId)}
                          alt="Champion"
                          width={48}
                          height={48}
                          className="object-cover"
                          unoptimized
                        />
                      </div>
                    )}
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="text-white font-semibold">{player.name}</h4>
                        <span className="text-xs px-2 py-0.5 bg-rift-green/20 text-rift-green rounded-full">
                          LIVE
                        </span>
                      </div>
                      <p className="text-gray-400 text-sm">{player.team}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-gray-500">{player.gameInfo?.gameMode}</span>
                        {player.gameInfo?.gameLength !== undefined && (
                          <span className="text-xs text-gray-500">
                            {formatGameTime(player.gameInfo.gameLength)}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-lg" title={player.role}>{ROLE_ICONS[player.role] || '🎮'}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Search & Filters */}
      <section className="py-6 px-4 border-b border-rift-border">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            {/* Search */}
            <div className="flex gap-2 w-full sm:w-auto">
              <input
                type="text"
                placeholder="Search player or team..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="px-4 py-2 bg-rift-card border border-rift-border rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-rift-accent flex-1 sm:w-64"
              />
            </div>

            {/* League Filter */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => { setSelectedLeague(null); setSelectedTeam(null); }}
                className={`px-3 py-1 rounded-full text-sm transition-colors ${
                  !selectedLeague && !selectedTeam
                    ? 'bg-rift-accent text-white'
                    : 'bg-rift-card text-gray-400 border border-rift-border hover:text-white'
                }`}
              >
                All
              </button>
              {leagues.map((league) => (
                <button
                  key={league}
                  onClick={() => { setSelectedLeague(league); setSelectedTeam(null); }}
                  className={`px-3 py-1 rounded-full text-sm transition-colors ${
                    selectedLeague === league
                      ? 'bg-rift-accent text-white'
                      : 'bg-rift-card text-gray-400 border border-rift-border hover:text-white'
                  }`}
                >
                  {league}
                </button>
              ))}
            </div>
          </div>

          {/* Team Filter */}
          {selectedLeague && (
            <div className="flex flex-wrap gap-2 mt-4">
              <span className="text-gray-400 text-sm py-1">Teams:</span>
              {teams
                .filter(team => players.some(p => p.team === team && p.league === selectedLeague))
                .map((team) => (
                  <button
                    key={team}
                    onClick={() => setSelectedTeam(selectedTeam === team ? null : team)}
                    className={`px-3 py-1 rounded-full text-sm transition-colors ${
                      selectedTeam === team
                        ? 'bg-rift-blue text-white'
                        : 'bg-rift-card text-gray-400 border border-rift-border hover:text-white'
                    }`}
                  >
                    {team}
                  </button>
                ))}
            </div>
          )}
        </div>
      </section>

      {/* Players List */}
      <section className="py-8 px-4">
        <div className="max-w-7xl mx-auto">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(9)].map((_, i) => (
                <div key={i} className="h-24 bg-rift-card border border-rift-border rounded-lg shimmer" />
              ))}
            </div>
          ) : displayPlayers.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-20 h-20 mx-auto mb-4 bg-rift-card border border-rift-border rounded-full flex items-center justify-center">
                <svg className="w-10 h-10 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">No Players Found</h3>
              <p className="text-gray-400">
                {searchQuery ? 'Try a different search term' : 'No players in database yet'}
              </p>
            </div>
          ) : (
            <>
              <h3 className="text-lg font-semibold text-white mb-4">
                {selectedTeam || selectedLeague || 'All'} Players ({displayPlayers.length})
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {displayPlayers.map((player) => (
                  <button
                    key={player.id}
                    onClick={() => setSelectedPlayer(player)}
                    className={`p-4 bg-rift-card border rounded-lg transition-all text-left hover:scale-[1.02] cursor-pointer ${
                      player.inGame
                        ? 'border-rift-green/30 hover:border-rift-green/50 hover:shadow-lg hover:shadow-rift-green/10'
                        : 'border-rift-border hover:border-rift-accent/50 hover:shadow-lg hover:shadow-rift-accent/10'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-rift-darker rounded-lg flex items-center justify-center text-xl">
                          {ROLE_ICONS[player.role] || '🎮'}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-white font-semibold">{player.name}</h4>
                            {player.inGame && (
                              <span className="w-2 h-2 bg-rift-green rounded-full animate-pulse" title="Live" />
                            )}
                          </div>
                          <p className="text-gray-400 text-sm">{player.team}</p>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-xs px-2 py-1 bg-rift-darker text-gray-400 rounded">
                          {player.league}
                        </span>
                        <p className="text-xs text-gray-500 mt-1" title="Riot ID">
                          {player.riotId.gameName}
                        </p>
                      </div>
                    </div>

                    {/* Click hint */}
                    <div className="mt-3 pt-3 border-t border-rift-border/50 flex items-center justify-between">
                      <span className="text-xs text-gray-500">Click for tournament stats</span>
                      <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Info Section */}
      <section className="py-8 px-4 border-t border-rift-border">
        <div className="max-w-7xl mx-auto">
          <div className="bg-rift-card border border-rift-border rounded-lg p-6">
            <h3 className="text-lg font-semibold text-white mb-3">About Pro Player Tracking</h3>
            <ul className="space-y-2 text-sm text-gray-400">
              <li className="flex items-start gap-2">
                <span className="text-rift-accent">•</span>
                Click &quot;Check Who&apos;s Live&quot; to see which pro players are currently in a game
              </li>
              <li className="flex items-start gap-2">
                <span className="text-rift-accent">•</span>
                Live checking uses Riot&apos;s Spectator API and may take a few seconds
              </li>
              <li className="flex items-start gap-2">
                <span className="text-rift-accent">•</span>
                Pro player Riot IDs may change - some accounts might not be current
              </li>
              <li className="flex items-start gap-2">
                <span className="text-rift-accent">•</span>
                Currently tracking LCS, LEC, and LCK players
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-rift-border py-6 px-4 mt-auto">
        <div className="max-w-7xl mx-auto text-center text-gray-500 text-sm">
          Pro player data curated for Rift Scout - GRID API for tournament stats - Riot API for live game detection
        </div>
      </footer>

      {/* Pro Player Modal */}
      {selectedPlayer && (
        <ProPlayerModal
          playerName={selectedPlayer.name}
          team={selectedPlayer.team}
          league={selectedPlayer.league}
          riotId={selectedPlayer.riotId}
          onClose={() => setSelectedPlayer(null)}
          onScout={handleScoutPlayer}
        />
      )}
    </main>
  );
}
