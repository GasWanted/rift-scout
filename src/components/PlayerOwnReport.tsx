'use client';

import { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import { ScoutingReport, CurrentGameParticipant, DDRAGON_VERSION } from '@/lib/types';
import { useChampionName } from '@/hooks/useChampionName';
import { getChampionGuide, ChampionGuide } from '@/lib/champion-guides';
import {
  analyzeTeamComp,
  findSynergies,
  findThreats,
  getItemizationAdvice,
  generateWinCondition,
} from '@/lib/champion-analysis';

// Pro match data from GRID API
interface ProChampionData {
  matches: Array<{
    playerName: string;
    teamName: string;
    opponent: string;
    result: 'win' | 'loss';
    kills: number;
    deaths: number;
    assists: number;
    tournament: string;
    date: string;
  }>;
  stats: {
    totalGames: number;
    wins: number;
    winRate: number;
    avgKDA: number;
    topPlayers: Array<{ name: string; games: number; winRate: number }>;
  };
}

// Pro builds data (cached from Riot API)
interface ProBuildsData {
  found: boolean;
  coreBuild?: string[];
  boots?: string;
  runes?: { primary: string; secondary: string };
  winRate?: number;
  gamesAnalyzed?: number;
  topPlayers?: Array<{ name: string; team: string; games: number; winRate: number }>;
  recentGames?: Array<{
    player: string;
    team: string;
    win: boolean;
    kda: string;
    items: string[];
    date: number;
  }>;
}

interface PlayerOwnReportProps {
  gameName: string;
  tagLine: string;
  region: string;
  championId?: number;
  opponentReports?: Map<string, ScoutingReport>;
  allies?: CurrentGameParticipant[];
  opponents?: CurrentGameParticipant[];
}

// Hook to get multiple champion names
function useChampionNames(championIds: number[]): Map<number, string> {
  const [names, setNames] = useState<Map<number, string>>(new Map());

  useEffect(() => {
    const fetchNames = async () => {
      try {
        const response = await fetch(
          `https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VERSION}/data/en_US/champion.json`
        );
        const data = await response.json();
        const champData = data.data as Record<string, { id: string; key: string; name: string }>;

        const newNames = new Map<number, string>();
        for (const [, champ] of Object.entries(champData)) {
          if (championIds.includes(parseInt(champ.key))) {
            newNames.set(parseInt(champ.key), champ.id);
          }
        }
        setNames(newNames);
      } catch (error) {
        console.error('Failed to fetch champion names:', error);
      }
    };

    if (championIds.length > 0) {
      fetchNames();
    }
  }, [championIds.join(',')]);

  return names;
}

function getChampionIconUrl(championName: string): string {
  const nameMap: Record<string, string> = {
    'MonkeyKing': 'Wukong',
    'FiddleSticks': 'Fiddlesticks',
  };
  const normalized = nameMap[championName] || championName.replace(/[^a-zA-Z]/g, '');
  return `https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VERSION}/img/champion/${normalized}.png`;
}

// Analyze opponents to find threats and weak links based on their stats
function analyzeOpponentStats(reports: ScoutingReport[]): {
  biggestThreats: Array<{
    report: ScoutingReport;
    threatScore: number;
    reasons: string[];
  }>;
  weakestLinks: Array<{
    report: ScoutingReport;
    vulnerabilityScore: number;
    reasons: string[];
  }>;
} {
  const analyzed = reports.map(report => {
    let threatScore = 50;
    let vulnerabilityScore = 50;
    const threatReasons: string[] = [];
    const vulnerabilityReasons: string[] = [];

    // Analyze threat level
    if (report.stats.avgKDA > 3) {
      threatScore += 15;
      threatReasons.push(`High KDA (${report.stats.avgKDA.toFixed(1)})`);
    }
    if (report.stats.winRate > 55) {
      threatScore += 10;
      threatReasons.push(`${report.stats.winRate.toFixed(0)}% win rate`);
    }
    if (report.recentForm.winStreak >= 3) {
      threatScore += 15;
      threatReasons.push(`${report.recentForm.winStreak} game win streak`);
    }
    if (report.rank?.hotStreak) {
      threatScore += 10;
      threatReasons.push('Hot streak');
    }
    if (report.stats.avgSoloKills > 1) {
      threatScore += 10;
      threatReasons.push(`${report.stats.avgSoloKills.toFixed(1)} solo kills/game`);
    }

    // Analyze vulnerability
    if (report.stats.avgDeaths > 5) {
      vulnerabilityScore += 20;
      vulnerabilityReasons.push(`Dies a lot (${report.stats.avgDeaths.toFixed(1)}/game)`);
    }
    if (report.stats.avgKDA < 2) {
      vulnerabilityScore += 15;
      vulnerabilityReasons.push(`Poor KDA (${report.stats.avgKDA.toFixed(1)})`);
    }
    if (report.recentForm.lossStreak >= 2) {
      vulnerabilityScore += 20;
      vulnerabilityReasons.push(`${report.recentForm.lossStreak} loss streak - TILTED`);
    }
    if (report.stats.winRate < 45) {
      vulnerabilityScore += 15;
      vulnerabilityReasons.push(`Low WR (${report.stats.winRate.toFixed(0)}%)`);
    }

    // Champion comfort
    const currentChamp = report.currentChampion?.championName;
    if (currentChamp) {
      const champStats = report.championPool.find(c => c.championName === currentChamp);
      if (champStats) {
        if (champStats.games < 5) {
          vulnerabilityScore += 15;
          vulnerabilityReasons.push(`Only ${champStats.games} games on ${currentChamp}`);
        }
        if (champStats.winRate < 40 && champStats.games >= 3) {
          vulnerabilityScore += 10;
          vulnerabilityReasons.push(`${champStats.winRate.toFixed(0)}% WR on ${currentChamp}`);
        }
        if (champStats.winRate > 60 && champStats.games >= 5) {
          threatScore += 10;
          threatReasons.push(`${champStats.winRate.toFixed(0)}% WR on ${currentChamp}`);
        }
      } else {
        vulnerabilityScore += 20;
        vulnerabilityReasons.push(`First timing ${currentChamp}!`);
      }
    }

    return { report, threatScore, threatReasons, vulnerabilityScore, vulnerabilityReasons };
  });

  const biggestThreats = analyzed
    .filter(a => a.threatReasons.length > 0)
    .sort((a, b) => b.threatScore - a.threatScore)
    .slice(0, 2)
    .map(a => ({ report: a.report, threatScore: a.threatScore, reasons: a.threatReasons }));

  const weakestLinks = analyzed
    .filter(a => a.vulnerabilityReasons.length > 0)
    .sort((a, b) => b.vulnerabilityScore - a.vulnerabilityScore)
    .slice(0, 2)
    .map(a => ({ report: a.report, vulnerabilityScore: a.vulnerabilityScore, reasons: a.vulnerabilityReasons }));

  return { biggestThreats, weakestLinks };
}

export default function PlayerOwnReport({
  gameName,
  tagLine,
  region,
  championId,
  opponentReports,
  allies,
  opponents,
}: PlayerOwnReportProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [proData, setProData] = useState<ProChampionData | null>(null);
  const [proDataLoading, setProDataLoading] = useState(false);
  const [proBuilds, setProBuilds] = useState<ProBuildsData | null>(null);
  const [proBuildsLoading, setProBuildsLoading] = useState(false);

  const championName = useChampionName(championId);
  const guide: ChampionGuide | null = championName ? getChampionGuide(championName) : null;

  // Fetch pro builds from our cached database (Riot API data)
  useEffect(() => {
    if (!championName) return;

    const fetchProBuilds = async () => {
      setProBuildsLoading(true);
      try {
        const response = await fetch(`/api/pro/builds?champion=${encodeURIComponent(championName)}&summary=true`);
        if (response.ok) {
          const data = await response.json();
          setProBuilds(data);
        }
      } catch (error) {
        console.error('Failed to fetch pro builds:', error);
      } finally {
        setProBuildsLoading(false);
      }
    };

    fetchProBuilds();
  }, [championName]);

  // Fetch pro match data from GRID API (tournament stats)
  useEffect(() => {
    if (!championName) return;

    const fetchProData = async () => {
      setProDataLoading(true);
      try {
        const response = await fetch(`/api/pro/champion?champion=${encodeURIComponent(championName)}&limit=10`);
        if (response.ok) {
          const data = await response.json();
          setProData(data);
        }
      } catch (error) {
        console.error('Failed to fetch pro data:', error);
      } finally {
        setProDataLoading(false);
      }
    };

    fetchProData();
  }, [championName]);

  // Get all champion IDs for name lookup
  const allChampionIds = useMemo(() => {
    const ids: number[] = [];
    if (allies) ids.push(...allies.map(a => a.championId));
    if (opponents) ids.push(...opponents.map(o => o.championId));
    return ids;
  }, [allies, opponents]);

  const championNames = useChampionNames(allChampionIds);

  // Get team champion names
  const allyChampNames = useMemo(() => {
    if (!allies) return [];
    return allies.map(a => championNames.get(a.championId)).filter(Boolean) as string[];
  }, [allies, championNames]);

  const enemyChampNames = useMemo(() => {
    if (!opponents) return [];
    return opponents.map(o => championNames.get(o.championId)).filter(Boolean) as string[];
  }, [opponents, championNames]);

  // Team composition analysis
  const allyCompAnalysis = useMemo(() => {
    if (allyChampNames.length === 0) return null;
    const allAllies = championName ? [championName, ...allyChampNames] : allyChampNames;
    return analyzeTeamComp(allAllies);
  }, [championName, allyChampNames]);

  const enemyCompAnalysis = useMemo(() => {
    if (enemyChampNames.length === 0) return null;
    return analyzeTeamComp(enemyChampNames);
  }, [enemyChampNames]);

  // Synergies with teammates
  const synergies = useMemo(() => {
    if (!championName || allyChampNames.length === 0) return [];
    return findSynergies(championName, allyChampNames);
  }, [championName, allyChampNames]);

  // Threats from enemies
  const threats = useMemo(() => {
    if (!championName || enemyChampNames.length === 0) return [];
    return findThreats(championName, enemyChampNames);
  }, [championName, enemyChampNames]);

  // Itemization advice
  const itemAdvice = useMemo(() => {
    if (!championName || enemyChampNames.length === 0) return [];
    return getItemizationAdvice(championName, enemyChampNames);
  }, [championName, enemyChampNames]);

  // Win conditions
  const winConditions = useMemo(() => {
    if (!championName || !allyCompAnalysis || !enemyCompAnalysis) return [];
    return generateWinCondition(championName, allyChampNames, enemyChampNames, allyCompAnalysis, enemyCompAnalysis);
  }, [championName, allyChampNames, enemyChampNames, allyCompAnalysis, enemyCompAnalysis]);

  // Opponent analysis based on their stats
  const opponentAnalysis = useMemo(() => {
    if (!opponentReports || opponentReports.size === 0) return null;
    return analyzeOpponentStats(Array.from(opponentReports.values()));
  }, [opponentReports]);

  return (
    <div className="bg-gradient-to-r from-rift-accent/10 to-rift-blue/10 border border-rift-accent/30 rounded-xl overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full p-4 flex items-center justify-between hover:bg-rift-accent/5 transition-colors"
      >
        <div className="flex items-center gap-4">
          {championName && (
            <div className="w-14 h-14 rounded-lg overflow-hidden border-2 border-rift-accent">
              <Image src={getChampionIconUrl(championName)} alt={championName} width={56} height={56} className="object-cover" unoptimized />
            </div>
          )}
          <div className="text-left">
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              Your Game Plan
              {championName && <span className="text-rift-accent">- {championName}</span>}
            </h3>
            <p className="text-sm text-gray-400">Contextual strategy for this game</p>
          </div>
        </div>
        <svg className={`w-5 h-5 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isExpanded && (
        <div className="p-4 pt-0 space-y-6">
          {/* Win Conditions - The Main Strategy */}
          {winConditions.length > 0 && (
            <div>
              <h4 className="text-rift-gold font-semibold mb-3 flex items-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                </svg>
                Win Condition
              </h4>
              <div className="bg-rift-card/50 rounded-lg p-4">
                <ul className="space-y-2">
                  {winConditions.map((condition, idx) => (
                    <li key={idx} className="text-sm text-gray-300 flex items-start gap-2">
                      <span className="text-rift-gold font-bold">{idx + 1}.</span>
                      {condition}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Team Comp Overview */}
          {(allyCompAnalysis || enemyCompAnalysis) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Your Team */}
              {allyCompAnalysis && (
                <div className="bg-rift-card/50 rounded-lg p-4">
                  <h5 className="text-rift-blue font-semibold mb-2">Your Team Comp</h5>
                  <div className="flex gap-2 mb-2">
                    {championName && (
                      <Image src={getChampionIconUrl(championName)} alt={championName} width={32} height={32} className="rounded" unoptimized />
                    )}
                    {allyChampNames.map((name, i) => (
                      <Image key={i} src={getChampionIconUrl(name)} alt={name} width={32} height={32} className="rounded" unoptimized />
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1 mb-2">
                    {allyCompAnalysis.tags.map((tag, i) => (
                      <span key={i} className="text-xs px-2 py-0.5 bg-rift-blue/20 text-rift-blue rounded">{tag}</span>
                    ))}
                  </div>
                  <div className="text-xs text-gray-400">
                    AD: {allyCompAnalysis.damageProfile.ad.toFixed(0)} | AP: {allyCompAnalysis.damageProfile.ap.toFixed(0)}
                  </div>
                </div>
              )}

              {/* Enemy Team */}
              {enemyCompAnalysis && (
                <div className="bg-rift-card/50 rounded-lg p-4">
                  <h5 className="text-rift-red font-semibold mb-2">Enemy Team Comp</h5>
                  <div className="flex gap-2 mb-2">
                    {enemyChampNames.map((name, i) => (
                      <Image key={i} src={getChampionIconUrl(name)} alt={name} width={32} height={32} className="rounded" unoptimized />
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1 mb-2">
                    {enemyCompAnalysis.tags.map((tag, i) => (
                      <span key={i} className="text-xs px-2 py-0.5 bg-rift-red/20 text-rift-red rounded">{tag}</span>
                    ))}
                  </div>
                  <div className="text-xs text-gray-400">
                    AD: {enemyCompAnalysis.damageProfile.ad.toFixed(0)} | AP: {enemyCompAnalysis.damageProfile.ap.toFixed(0)}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Team Synergies */}
          {synergies.length > 0 && (
            <div>
              <h4 className="text-rift-blue font-semibold mb-3 flex items-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
                </svg>
                Play With Your Team
              </h4>
              <div className="bg-rift-card/50 rounded-lg p-4">
                <ul className="space-y-2">
                  {synergies.map((synergy, idx) => (
                    <li key={idx} className="text-sm text-gray-300 flex items-start gap-2">
                      <span className="text-rift-blue">→</span>
                      {synergy}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Itemization Advice */}
          {itemAdvice.length > 0 && (
            <div>
              <h4 className="text-rift-accent font-semibold mb-3 flex items-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 2a4 4 0 00-4 4v1H5a1 1 0 00-.994.89l-1 9A1 1 0 004 18h12a1 1 0 00.994-1.11l-1-9A1 1 0 0015 7h-1V6a4 4 0 00-4-4zm2 5V6a2 2 0 10-4 0v1h4zm-6 3a1 1 0 112 0 1 1 0 01-2 0zm7-1a1 1 0 100 2 1 1 0 000-2z" clipRule="evenodd" />
                </svg>
                Build Against This Comp
              </h4>
              <div className="bg-rift-card/50 rounded-lg p-4">
                <ul className="space-y-2">
                  {itemAdvice.map((advice, idx) => (
                    <li key={idx} className="text-sm text-gray-300 flex items-start gap-2">
                      <span className="text-rift-accent">•</span>
                      {advice}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Pro Builds - Actual Item Builds from Pro Players' Solo Queue */}
          {proBuilds?.found && proBuilds.coreBuild && proBuilds.coreBuild.length > 0 && (
            <div>
              <h4 className="text-rift-gold font-semibold mb-3 flex items-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                Pro Player Builds ({proBuilds.gamesAnalyzed} games analyzed)
              </h4>
              <div className="bg-rift-card/50 rounded-lg p-4 space-y-4">
                {/* Core Build Path */}
                <div>
                  <h5 className="text-sm text-gray-400 mb-2">Core Build</h5>
                  <div className="flex items-center gap-2 flex-wrap">
                    {proBuilds.coreBuild.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-1">
                        <span className="px-3 py-1.5 bg-rift-darker rounded text-sm text-white font-medium">
                          {item}
                        </span>
                        {idx < proBuilds.coreBuild!.length - 1 && (
                          <span className="text-gray-500">→</span>
                        )}
                      </div>
                    ))}
                  </div>
                  {proBuilds.boots && (
                    <div className="mt-2 text-sm text-gray-400">
                      Boots: <span className="text-gray-300">{proBuilds.boots}</span>
                    </div>
                  )}
                </div>

                {/* Runes */}
                {proBuilds.runes && proBuilds.runes.primary !== 'Unknown' && (
                  <div>
                    <h5 className="text-sm text-gray-400 mb-2">Runes</h5>
                    <div className="flex items-center gap-3">
                      <span className="px-3 py-1 bg-rift-accent/20 text-rift-accent rounded text-sm">
                        {proBuilds.runes.primary}
                      </span>
                      <span className="text-gray-500">+</span>
                      <span className="px-3 py-1 bg-rift-blue/20 text-rift-blue rounded text-sm">
                        {proBuilds.runes.secondary}
                      </span>
                    </div>
                  </div>
                )}

                {/* Win Rate & Stats */}
                <div className="flex items-center gap-6 pt-2 border-t border-rift-border">
                  <div>
                    <span className="text-xs text-gray-500">Win Rate</span>
                    <div className={`text-lg font-bold ${proBuilds.winRate && proBuilds.winRate >= 50 ? 'text-rift-green' : 'text-rift-red'}`}>
                      {proBuilds.winRate?.toFixed(0)}%
                    </div>
                  </div>
                  <div>
                    <span className="text-xs text-gray-500">Games</span>
                    <div className="text-lg font-bold text-white">{proBuilds.gamesAnalyzed}</div>
                  </div>
                </div>

                {/* Top Pro Players */}
                {proBuilds.topPlayers && proBuilds.topPlayers.length > 0 && (
                  <div>
                    <h5 className="text-sm text-gray-400 mb-2">Played By</h5>
                    <div className="flex flex-wrap gap-2">
                      {proBuilds.topPlayers.slice(0, 4).map((player, idx) => (
                        <div key={idx} className="px-3 py-1 bg-rift-darker rounded text-xs">
                          <span className="text-white font-medium">{player.name}</span>
                          <span className="text-gray-500 ml-1">({player.team})</span>
                          <span className={`ml-2 ${player.winRate >= 50 ? 'text-rift-green' : 'text-rift-red'}`}>
                            {player.winRate.toFixed(0)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recent Pro Games */}
                {proBuilds.recentGames && proBuilds.recentGames.length > 0 && (
                  <details className="text-sm">
                    <summary className="cursor-pointer text-gray-400 hover:text-gray-300">
                      Recent Pro Games (click to expand)
                    </summary>
                    <div className="mt-2 space-y-1">
                      {proBuilds.recentGames.slice(0, 3).map((game, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2 bg-rift-darker rounded text-xs">
                          <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${game.win ? 'bg-rift-green' : 'bg-rift-red'}`} />
                            <span className="text-white">{game.player}</span>
                            <span className="text-gray-500">({game.team})</span>
                            <span className="text-gray-400">{game.kda}</span>
                          </div>
                          <div className="text-gray-500 truncate max-w-48">
                            {game.items.slice(0, 3).join(' → ')}
                          </div>
                        </div>
                      ))}
                    </div>
                  </details>
                )}
              </div>
            </div>
          )}

          {/* Pro Builds Loading */}
          {proBuildsLoading && (
            <div className="bg-rift-card/50 rounded-lg p-4">
              <div className="flex items-center gap-3">
                <div className="animate-spin w-5 h-5 border-2 border-rift-accent border-t-transparent rounded-full" />
                <span className="text-gray-400 text-sm">Fetching pro player builds...</span>
              </div>
            </div>
          )}

          {/* Pro Play Stats from GRID API */}
          {proData && proData.stats.totalGames > 0 && (
            <div>
              <h4 className="text-rift-gold font-semibold mb-3 flex items-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                </svg>
                {championName} in Pro Play (GRID Data)
              </h4>
              <div className="bg-rift-card/50 rounded-lg p-4 space-y-4">
                {/* Stats Overview */}
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-white">{proData.stats.totalGames}</div>
                    <div className="text-xs text-gray-400">Pro Games</div>
                  </div>
                  <div>
                    <div className={`text-2xl font-bold ${proData.stats.winRate >= 50 ? 'text-rift-green' : 'text-rift-red'}`}>
                      {proData.stats.winRate.toFixed(0)}%
                    </div>
                    <div className="text-xs text-gray-400">Win Rate</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-rift-blue">{proData.stats.avgKDA.toFixed(1)}</div>
                    <div className="text-xs text-gray-400">Avg KDA</div>
                  </div>
                </div>

                {/* Top Pro Players */}
                {proData.stats.topPlayers.length > 0 && (
                  <div>
                    <h5 className="text-sm text-gray-400 mb-2">Top Pro Players on {championName}</h5>
                    <div className="flex flex-wrap gap-2">
                      {proData.stats.topPlayers.map((player, idx) => (
                        <div key={idx} className="px-3 py-1 bg-rift-darker rounded-full text-sm">
                          <span className="text-white font-medium">{player.name}</span>
                          <span className="text-gray-400 ml-2">{player.games}g</span>
                          <span className={`ml-1 ${player.winRate >= 50 ? 'text-rift-green' : 'text-rift-red'}`}>
                            {player.winRate.toFixed(0)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recent Pro Matches */}
                {proData.matches.length > 0 && (
                  <div>
                    <h5 className="text-sm text-gray-400 mb-2">Recent Pro Matches</h5>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {proData.matches.slice(0, 5).map((match, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs p-2 bg-rift-darker rounded">
                          <div className="flex items-center gap-2">
                            <span className={`w-1.5 h-1.5 rounded-full ${match.result === 'win' ? 'bg-rift-green' : 'bg-rift-red'}`} />
                            <span className="text-white font-medium">{match.playerName}</span>
                            <span className="text-gray-500">({match.teamName})</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-gray-400">vs {match.opponent}</span>
                            <span className="text-gray-300">{match.kills}/{match.deaths}/{match.assists}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Pro Data Loading State */}
          {proDataLoading && (
            <div className="bg-rift-card/50 rounded-lg p-4 text-center">
              <p className="text-gray-400 text-sm">Loading pro play data from GRID...</p>
            </div>
          )}

          {/* Threats from Enemy Comp */}
          {threats.length > 0 && (
            <div>
              <h4 className="text-rift-red font-semibold mb-3 flex items-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                Watch Out For
              </h4>
              <div className="bg-rift-card/50 rounded-lg p-4">
                <ul className="space-y-2">
                  {threats.map((threat, idx) => (
                    <li key={idx} className="text-sm text-gray-300 flex items-start gap-2">
                      <span className="text-rift-red">⚠</span>
                      {threat}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Target Priority (from player stats) */}
          {opponentAnalysis && opponentAnalysis.weakestLinks.length > 0 && (
            <div>
              <h4 className="text-rift-green font-semibold mb-3 flex items-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.707l-3-3a1 1 0 00-1.414 0l-3 3a1 1 0 001.414 1.414L9 9.414V13a1 1 0 102 0V9.414l1.293 1.293a1 1 0 001.414-1.414z" clipRule="evenodd" />
                </svg>
                Target Priority (Weak Links)
              </h4>
              <div className="space-y-2">
                {opponentAnalysis.weakestLinks.map((weak, idx) => (
                  <div key={idx} className="p-3 rounded-lg bg-rift-green/10 border border-rift-green/30">
                    <div className="flex items-center gap-3">
                      {weak.report.currentChampion?.championName && (
                        <Image src={getChampionIconUrl(weak.report.currentChampion.championName)} alt="" width={36} height={36} className="rounded" unoptimized />
                      )}
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-white font-medium text-sm">{weak.report.summoner.gameName}</span>
                          {weak.report.currentChampion?.championName && (
                            <span className="text-gray-400 text-xs">({weak.report.currentChampion.championName})</span>
                          )}
                          <span className="text-xs px-2 py-0.5 bg-rift-green/20 text-rift-green rounded-full">FOCUS</span>
                        </div>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {weak.reasons.slice(0, 2).map((reason, i) => (
                            <span key={i} className="text-xs text-gray-400">{reason}</span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Danger Players (from player stats) */}
          {opponentAnalysis && opponentAnalysis.biggestThreats.length > 0 && (
            <div>
              <h4 className="text-yellow-500 font-semibold mb-3 flex items-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M12.395 2.553a1 1 0 00-1.45-.385c-.345.23-.614.558-.822.88-.214.33-.403.713-.57 1.116-.334.804-.614 1.768-.84 2.734a31.365 31.365 0 00-.613 3.58 2.64 2.64 0 01-.945-1.067c-.328-.68-.398-1.534-.398-2.654A1 1 0 005.05 6.05 6.981 6.981 0 003 11a7 7 0 1011.95-4.95c-.592-.591-.98-.985-1.348-1.467-.363-.476-.724-1.063-1.207-2.03zM12.12 15.12A3 3 0 017 13s.879.5 2.5.5c0-1 .5-4 1.25-4.5.5 1 .786 1.293 1.371 1.879A2.99 2.99 0 0113 13a2.99 2.99 0 01-.879 2.121z" clipRule="evenodd" />
                </svg>
                Danger Players (Popping Off)
              </h4>
              <div className="space-y-2">
                {opponentAnalysis.biggestThreats.map((threat, idx) => (
                  <div key={idx} className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/30">
                    <div className="flex items-center gap-3">
                      {threat.report.currentChampion?.championName && (
                        <Image src={getChampionIconUrl(threat.report.currentChampion.championName)} alt="" width={36} height={36} className="rounded" unoptimized />
                      )}
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-white font-medium text-sm">{threat.report.summoner.gameName}</span>
                          {threat.report.currentChampion?.championName && (
                            <span className="text-gray-400 text-xs">({threat.report.currentChampion.championName})</span>
                          )}
                          <span className="text-xs px-2 py-0.5 bg-yellow-500/20 text-yellow-400 rounded-full">DANGER</span>
                        </div>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {threat.reasons.slice(0, 2).map((reason, i) => (
                            <span key={i} className="text-xs text-gray-400">{reason}</span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Champion Guide Section - Collapsible */}
          {guide && (
            <details className="bg-rift-card/30 rounded-lg">
              <summary className="p-4 cursor-pointer hover:bg-rift-card/50 rounded-lg">
                <span className="text-gray-300 font-medium">📖 {championName} Quick Reference (Click to expand)</span>
              </summary>
              <div className="p-4 pt-0 space-y-4">
                {/* Combo */}
                <div>
                  <h5 className="text-white font-medium mb-1">Combo</h5>
                  <p className="text-sm text-rift-accent font-mono">{guide.combo}</p>
                </div>

                {/* Power Spikes */}
                <div>
                  <h5 className="text-white font-medium mb-2">Power Spikes</h5>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="p-2 bg-rift-darker rounded">
                      <span className="text-yellow-400 font-medium">EARLY</span>
                      <p className="text-gray-300 mt-1">{guide.powerspikes.early}</p>
                    </div>
                    <div className="p-2 bg-rift-darker rounded">
                      <span className="text-orange-400 font-medium">MID</span>
                      <p className="text-gray-300 mt-1">{guide.powerspikes.mid}</p>
                    </div>
                    <div className="p-2 bg-rift-darker rounded">
                      <span className="text-red-400 font-medium">LATE</span>
                      <p className="text-gray-300 mt-1">{guide.powerspikes.late}</p>
                    </div>
                  </div>
                </div>

                {/* Core Build */}
                <div>
                  <h5 className="text-white font-medium mb-1">Core Build</h5>
                  <p className="text-sm text-gray-300">{guide.coreItems.join(' → ')}</p>
                </div>
              </div>
            </details>
          )}

          {/* Loading state */}
          {(!winConditions.length && !synergies.length && !threats.length) && (
            <div className="bg-rift-card/50 rounded-lg p-4 text-center">
              <p className="text-gray-400">Loading team composition analysis...</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
