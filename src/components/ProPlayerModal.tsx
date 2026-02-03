'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';

interface ProPlayerData {
  playerId: string;
  playerName: string;
  teamName: string;
  teamLogo?: string;
  role: string;
  recentMatches: Array<{
    matchId: string;
    tournament: string;
    opponent: string;
    result: 'win' | 'loss';
    champion: string;
    kills: number;
    deaths: number;
    assists: number;
    cs: number;
    date: string;
  }>;
  careerStats: {
    totalGames: number;
    winRate: number;
    avgKDA: number;
    signatureChampions: string[];
  };
}

interface ProPlayerModalProps {
  playerName: string;
  team: string;
  league: string;
  riotId: {
    gameName: string;
    tagLine: string;
    region: string;
  };
  onClose: () => void;
  onScout: (gameName: string, tagLine: string, region: string) => void;
}

const DDRAGON_VERSION = '14.24.1';

function getChampionIconUrl(championName: string): string {
  const normalized = championName.replace(/[^a-zA-Z]/g, '');
  return `https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VERSION}/img/champion/${normalized}.png`;
}

export default function ProPlayerModal({
  playerName,
  team,
  league,
  riotId,
  onClose,
  onScout,
}: ProPlayerModalProps) {
  const [proData, setProData] = useState<ProPlayerData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const res = await fetch(`/api/pro/players?name=${encodeURIComponent(playerName)}`);
        if (res.ok) {
          const data = await res.json();
          if (data.player) {
            setProData(data.player);
          } else {
            setError('No GRID data available for this player');
          }
        } else {
          setError('Failed to fetch pro player data');
        }
      } catch (e) {
        console.error('Error fetching pro player:', e);
        setError('Failed to connect to GRID API');
      } finally {
        setIsLoading(false);
      }
    };

    fetchProData();
  }, [playerName]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-2xl max-h-[90vh] bg-rift-dark border border-rift-border rounded-xl overflow-hidden shadow-2xl animate-scale-in">
        {/* Header */}
        <div className="relative bg-gradient-to-r from-rift-gold/20 to-rift-card p-6 border-b border-rift-border">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-rift-darker rounded-xl flex items-center justify-center text-3xl border-2 border-rift-gold">
              {proData?.teamLogo ? (
                <Image
                  src={proData.teamLogo}
                  alt={team}
                  width={64}
                  height={64}
                  className="object-contain"
                  unoptimized
                />
              ) : (
                '🏆'
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-bold text-white">{playerName}</h2>
                <span className="px-2 py-0.5 bg-rift-gold/20 text-rift-gold text-xs rounded-full font-medium">
                  PRO
                </span>
              </div>
              <p className="text-rift-gold">{team}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs px-2 py-0.5 bg-rift-darker text-gray-400 rounded">
                  {league}
                </span>
                <span className="text-xs text-gray-500">
                  {riotId.gameName}#{riotId.tagLine}
                </span>
              </div>
            </div>
          </div>

          {/* Scout Button */}
          <button
            onClick={() => onScout(riotId.gameName, riotId.tagLine, riotId.region)}
            className="mt-4 px-4 py-2 bg-rift-accent text-rift-dark font-medium rounded-lg hover:bg-rift-accent/90 transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            Scout Solo Queue
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[calc(90vh-200px)] p-6">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-10 h-10 border-2 border-rift-gold border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-gray-400">Loading GRID tournament data...</p>
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 mx-auto mb-4 bg-rift-card border border-rift-border rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <p className="text-gray-400 mb-2">{error}</p>
              <p className="text-sm text-gray-500">
                You can still scout their solo queue games
              </p>
            </div>
          ) : proData ? (
            <div className="space-y-6">
              {/* Career Stats */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-rift-card border border-rift-border rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-white">{proData.careerStats.totalGames}</div>
                  <div className="text-xs text-gray-400">Pro Games</div>
                </div>
                <div className="bg-rift-card border border-rift-border rounded-lg p-4 text-center">
                  <div className={`text-2xl font-bold ${proData.careerStats.winRate >= 50 ? 'text-rift-green' : 'text-rift-red'}`}>
                    {proData.careerStats.winRate.toFixed(1)}%
                  </div>
                  <div className="text-xs text-gray-400">Win Rate</div>
                </div>
                <div className="bg-rift-card border border-rift-border rounded-lg p-4 text-center">
                  <div className="text-2xl font-bold text-rift-accent">
                    {proData.careerStats.avgKDA.toFixed(2)}
                  </div>
                  <div className="text-xs text-gray-400">Avg KDA</div>
                </div>
              </div>

              {/* Signature Champions */}
              {proData.careerStats.signatureChampions.length > 0 && (
                <div className="bg-rift-card border border-rift-border rounded-lg p-4">
                  <h3 className="text-sm font-semibold text-white mb-3">Signature Champions</h3>
                  <div className="flex gap-3">
                    {proData.careerStats.signatureChampions.map((champ) => (
                      <div key={champ} className="flex items-center gap-2 px-3 py-2 bg-rift-darker rounded-lg">
                        <div className="w-8 h-8 rounded overflow-hidden">
                          <Image
                            src={getChampionIconUrl(champ)}
                            alt={champ}
                            width={32}
                            height={32}
                            className="object-cover"
                            unoptimized
                          />
                        </div>
                        <span className="text-sm text-white">{champ}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent Tournament Matches */}
              {proData.recentMatches.length > 0 && (
                <div className="bg-rift-card border border-rift-border rounded-lg p-4">
                  <h3 className="text-sm font-semibold text-white mb-3">Recent Tournament Matches</h3>
                  <div className="space-y-2">
                    {proData.recentMatches.slice(0, 10).map((match) => (
                      <div
                        key={match.matchId}
                        className={`flex items-center gap-3 p-3 rounded-lg ${
                          match.result === 'win' ? 'bg-rift-green/10' : 'bg-rift-red/10'
                        }`}
                      >
                        <div className={`w-8 text-center font-bold ${
                          match.result === 'win' ? 'text-rift-green' : 'text-rift-red'
                        }`}>
                          {match.result === 'win' ? 'W' : 'L'}
                        </div>
                        <div className="w-8 h-8 rounded overflow-hidden">
                          <Image
                            src={getChampionIconUrl(match.champion)}
                            alt={match.champion}
                            width={32}
                            height={32}
                            className="object-cover"
                            unoptimized
                          />
                        </div>
                        <div className="flex-1">
                          <div className="text-sm text-white">vs {match.opponent}</div>
                          <div className="text-xs text-gray-500">{match.tournament}</div>
                        </div>
                        <div className="text-sm text-gray-300">
                          {match.kills}/{match.deaths}/{match.assists}
                        </div>
                        <div className="text-xs text-gray-500">
                          {new Date(match.date).toLocaleDateString()}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
