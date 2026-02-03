'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import SyncStatusPanel from '@/components/SyncStatusPanel';

interface ScoutResult {
  inGame: boolean;
  message?: string;
  userChampion?: string;
  userRole?: string;
  playerFocused?: PlayerFocusedAnalysis;
  summary?: {
    winProbability: number;
    winProbabilityConfidence: string;
    draftAdvantage: string;
    keyThreat: string;
    keyTip: string;
  };
  allyTeam?: {
    participants: Participant[];
    compAnalysis: CompAnalysis;
  };
  enemyTeam?: {
    participants: Participant[];
    compAnalysis: CompAnalysis;
    threats: string[];
  };
  advice?: {
    earlyGame: string[];
    midGame: string[];
    lateGame: string[];
    teamfightTips: string[];
  };
  buildRecommendation?: {
    champion: string;
    coreItems: string[];
    boots: string;
    note: string;
  };
  topMetaPicks?: Array<{
    champion: string;
    winRate: number;
    games: number;
  }>;
}

interface PlayerFocusedAnalysis {
  myChampion: {
    job: string;
    powerSpike: string[];
    skillOrder: string;
    proBuild: string[];
    proPattern: string;
    fightVsFarm: string;
    vsThisComp: string;
  };
  laneOpponent: {
    doIWin: string;
    theirSpike: string;
    dodgeThis: string;
    baitThis: string;
    killPressure: string;
    playStyle: string;
    proMatchup: string;
  };
  enemyTeam: {
    biggestThreat: string;
    focusInFight: string;
    avoid: string;
    ccToWatch: string[];
    doTheyOutscale: string;
    theirWinCondition: string;
    dangerousPlayers: string[];
  };
  myTeam: {
    bestAlly: string;
    synergy: string;
    protect: string;
    setsUpMe: string;
    carryToPlayAround: string;
    engager: string;
    needsHelp: string;
  };
  gamePlan: {
    winCondition: string;
    fightWhen: string;
    dontFightWhen: string;
    playThroughLane: string;
    objectivePriority: string;
    splitOrGroup: string;
    howToClose: string;
  };
  gutChecks: {
    favored: boolean;
    winProbability: number;
    playable: string;
    oneThingToWin: string;
    oneThingToLose: string;
  };
  overview?: {
    yourTeam: {
      strongest: { champion: string; stats: string[] } | null;
      weakest: { champion: string; stats: string[] } | null;
    };
    enemyTeam: {
      strongest: { champion: string; stats: string[] } | null;
      weakest: { champion: string; stats: string[] } | null;
    };
    strategyTips: string[];
  };
}

interface Participant {
  summonerName?: string;
  riotId?: string;
  puuid?: string;
  championName: string;
  championImage?: string;
  teamId: number;
  proInsight: {
    winRate: number | null;
    games: number;
    kda: number | null;
    build: string[];
    boots: string | null;
  };
  matchupNotes: string[];
  // Player-specific data
  playerChampionProfile?: {
    gamesOnChampion: number;
    stats: {
      winRate: number;
      avgKda: number;
      avgDeaths: number;
      vsProRating: string;
    };
    earlyGame: {
      firstBloodVictim: number;
      avgFirstDeathTime: number | null;
      preLv6Deaths: number;
    };
  } | null;
  tendencies?: {
    playstyle: {
      aggression: string;
    };
    performance: {
      recentForm: string;
    };
    oneTricker?: boolean;
  } | null;
}

interface CompAnalysis {
  archetype: string;
  strengths: string[];
  weaknesses: string[];
  winCondition: string;
}

export default function ScoutPage() {
  return (
    <Suspense fallback={<ScoutPageLoading />}>
      <ScoutPageContent />
    </Suspense>
  );
}

function ScoutPageLoading() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-slate-400">Loading scout...</p>
      </div>
    </div>
  );
}

function ScoutPageContent() {
  const searchParams = useSearchParams();
  const [gameName, setGameName] = useState('');
  const [tagLine, setTagLine] = useState('');
  const [region, setRegion] = useState('euw1');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScoutResult | null>(null);
  const [error, setError] = useState('');
  const [autoSearched, setAutoSearched] = useState(false);

  const sanitize = (str: string) => str.replace(/[\u200B-\u200D\u2060-\u206F\uFEFF]/g, '').trim();

  // Handle paste/input that includes # (e.g., "ThePowerOfEvil#EUW")
  const handleGameNameChange = (value: string) => {
    // Clean invisible characters first
    const cleaned = value.replace(/[\u200B-\u200D\u2060-\u206F\uFEFF]/g, '');
    
    // Check if the input contains #
    if (cleaned.includes('#')) {
      const [name, tag] = cleaned.split('#');
      setGameName(name.trim());
      if (tag && tag.trim()) {
        setTagLine(tag.trim());
      }
    } else {
      setGameName(cleaned);
    }
  };

  const performScout = async (gn: string, tl: string, rg: string) => {
    // Clean and potentially split if # exists
    let cleanGameName = sanitize(gn);
    let cleanTagLine = sanitize(tl);
    
    // If gameName still has # (edge case), split it
    if (cleanGameName.includes('#')) {
      const [name, tag] = cleanGameName.split('#');
      cleanGameName = name.trim();
      if (tag && !cleanTagLine) {
        cleanTagLine = tag.trim();
      }
    }
    
    if (!cleanGameName || !cleanTagLine) {
      setError('Please enter both game name and tag');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await fetch(
        `/api/full-scout?gameName=${encodeURIComponent(cleanGameName)}&tagLine=${encodeURIComponent(cleanTagLine)}&region=${rg}`
      );
      const data = await res.json();

      if (data.error) {
        setError(data.error);
      } else {
        setResult(data);
      }
    } catch {
      setError('Failed to fetch scout data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const urlGameName = searchParams.get('gameName');
    const urlTagLine = searchParams.get('tagLine');
    const urlRegion = searchParams.get('region');

    if (urlGameName && !autoSearched) {
      setGameName(urlGameName);
      if (urlTagLine) setTagLine(urlTagLine);
      if (urlRegion) setRegion(urlRegion);
      setAutoSearched(true);
      setTimeout(() => {
        performScout(urlGameName, urlTagLine || '', urlRegion || 'euw1');
      }, 100);
    }
  }, [searchParams, autoSearched]);

  const scout = async () => performScout(gameName, tagLine, region);

  const pf = result?.playerFocused;
  const userChampion = result?.userChampion || 'Champion';
  const championImage = `https://ddragon.leagueoflegends.com/cdn/14.24.1/img/champion/${userChampion}.png`;

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Compact Search Bar */}
      <div className="bg-slate-900/80 backdrop-blur rounded-2xl p-4 border border-slate-800 sticky top-0 z-10">
        <div className="flex flex-col md:flex-row gap-3 items-center">
          <div className="flex-1 flex gap-2 w-full">
            <input
              type="text"
              placeholder="Name or Name#Tag"
              value={gameName}
              onChange={(e) => handleGameNameChange(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && scout()}
              className="flex-1 px-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 transition-all"
            />
            <span className="flex items-center text-slate-500 text-xl">#</span>
            <input
              type="text"
              placeholder="Tag"
              value={tagLine}
              onChange={(e) => setTagLine(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && scout()}
              className="w-24 px-4 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/50 transition-all"
            />
          </div>
          <div className="flex gap-2 w-full md:w-auto">
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="px-3 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl focus:outline-none focus:border-blue-500 text-sm"
            >
              <option value="euw1">EUW</option>
              <option value="na1">NA</option>
              <option value="kr">KR</option>
              <option value="eun1">EUNE</option>
              <option value="br1">BR</option>
              <option value="la1">LAN</option>
              <option value="la2">LAS</option>
              <option value="oc1">OCE</option>
              <option value="tr1">TR</option>
              <option value="ru">RU</option>
              <option value="jp1">JP</option>
            </select>
            <button
              onClick={scout}
              disabled={loading}
              className="flex-1 md:flex-none px-6 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 disabled:from-slate-700 disabled:to-slate-700 rounded-xl font-semibold transition-all shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30 disabled:shadow-none"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Scouting
                </span>
              ) : 'Scout'}
            </button>
          </div>
        </div>
        {error && <p className="text-red-400 text-sm mt-2 text-center">{error}</p>}
      </div>

      {/* Not in Game */}
      {result && !result.inGame && (
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-8 border border-slate-700 text-center">
          <div className="text-7xl mb-4">😴</div>
          <h2 className="text-2xl font-bold mb-2">Not In Game</h2>
          <p className="text-slate-400 mb-6">{result.message}</p>
          
          {result.topMetaPicks && result.topMetaPicks.length > 0 && (
            <div className="mt-8">
              <h3 className="text-sm font-medium text-slate-400 mb-4">TOP META PICKS</h3>
              <div className="flex flex-wrap justify-center gap-3">
                {result.topMetaPicks.map((pick) => (
                  <Link
                    key={pick.champion}
                    href={`/champions/${pick.champion.toLowerCase()}`}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-800/80 rounded-xl hover:bg-slate-700 transition-colors border border-slate-700"
                  >
                    <img 
                      src={`https://ddragon.leagueoflegends.com/cdn/14.24.1/img/champion/${pick.champion}.png`}
                      alt={pick.champion}
                      className="w-8 h-8 rounded-lg"
                    />
                    <div className="text-left">
                      <div className="font-medium text-sm">{pick.champion}</div>
                      <div className="text-xs text-green-400">{pick.winRate}%</div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* In Game Results */}
      {result?.inGame && pf && (
        <>
          {/* Hero Section - The ONE thing you need to know */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 border border-slate-700">
            {/* Background glow */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl" />
            
            <div className="relative p-6 md:p-8">
              {/* Champion + Win Rate Row */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <img 
                      src={championImage} 
                      alt={userChampion}
                      className="w-16 h-16 md:w-20 md:h-20 rounded-2xl border-2 border-blue-500/50 shadow-xl shadow-blue-500/20"
                    />
                    <div className="absolute -bottom-1 -right-1 px-2 py-0.5 bg-blue-600 rounded-lg text-xs font-bold">
                      {result.userRole?.toUpperCase() || 'ROLE'}
                    </div>
                  </div>
                  <div>
                    <h1 className="text-2xl md:text-3xl font-bold">{userChampion}</h1>
                    <p className="text-blue-400 text-sm md:text-base">{pf.myChampion.job}</p>
                  </div>
                </div>
                
                <div className={`text-center px-6 py-3 rounded-2xl ${
                  pf.gutChecks.favored 
                    ? 'bg-green-500/10 border border-green-500/30' 
                    : 'bg-orange-500/10 border border-orange-500/30'
                }`}>
                  <div className={`text-3xl md:text-4xl font-bold ${
                    pf.gutChecks.favored ? 'text-green-400' : 'text-orange-400'
                  }`}>
                    {pf.gutChecks.winProbability}%
                  </div>
                  <div className="text-xs text-slate-400 mt-1">WIN CHANCE</div>
                </div>
              </div>

              {/* Game Overview - Teams & Strategy */}
              {pf.overview && (
                <div className="space-y-4">
                  {/* Beta Notice */}
                  <div className="flex items-center gap-2 text-xs text-amber-400/80 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
                    <span>⚠️</span>
                    <span>BETA: Player stats are based on indexed match history. Data depth varies per player.</span>
                  </div>
                  
                  {/* Team Comparison */}
                  <div className="grid md:grid-cols-2 gap-4">
                    {/* Your Team */}
                    <div className="bg-blue-500/5 border border-blue-500/20 rounded-xl p-4">
                      <div className="text-blue-400 text-sm font-bold mb-3">🔵 YOUR TEAM</div>
                      <div className="space-y-3 text-sm">
                        {pf.overview.yourTeam.strongest && (
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-green-400">★</span>
                              <span className="text-slate-300">Strongest:</span>
                              <span className="font-medium">{pf.overview.yourTeam.strongest.champion}</span>
                            </div>
                            <ul className="ml-6 space-y-0.5">
                              {pf.overview.yourTeam.strongest.stats.map((stat, i) => (
                                <li key={i} className="text-slate-400 text-xs">• {stat}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {pf.overview.yourTeam.weakest && (
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-orange-400">▽</span>
                              <span className="text-slate-300">Weakest:</span>
                              <span className="font-medium">{pf.overview.yourTeam.weakest.champion}</span>
                            </div>
                            <ul className="ml-6 space-y-0.5">
                              {pf.overview.yourTeam.weakest.stats.map((stat, i) => (
                                <li key={i} className="text-slate-400 text-xs">• {stat}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    {/* Enemy Team */}
                    <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-4">
                      <div className="text-red-400 text-sm font-bold mb-3">🔴 ENEMY TEAM</div>
                      <div className="space-y-3 text-sm">
                        {pf.overview.enemyTeam.strongest && (
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-red-400">⚠️</span>
                              <span className="text-slate-300">Threat:</span>
                              <span className="font-medium">{pf.overview.enemyTeam.strongest.champion}</span>
                            </div>
                            <ul className="ml-6 space-y-0.5">
                              {pf.overview.enemyTeam.strongest.stats.map((stat, i) => (
                                <li key={i} className="text-slate-400 text-xs">• {stat}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {pf.overview.enemyTeam.weakest && (
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-green-400">🎯</span>
                              <span className="text-slate-300">Target:</span>
                              <span className="font-medium">{pf.overview.enemyTeam.weakest.champion}</span>
                            </div>
                            <ul className="ml-6 space-y-0.5">
                              {pf.overview.enemyTeam.weakest.stats.map((stat, i) => (
                                <li key={i} className="text-slate-400 text-xs">• {stat}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {/* Strategy Tips */}
                  {pf.overview.strategyTips.length > 0 && (
                    <div className="bg-purple-500/5 border border-purple-500/20 rounded-xl p-4">
                      <div className="text-purple-400 text-sm font-bold mb-3">📋 STRATEGY</div>
                      <ul className="space-y-2">
                        {pf.overview.strategyTips.map((tip, i) => (
                          <li key={i} className="text-sm flex items-start gap-2">
                            <span className="text-slate-400 mt-0.5">•</span>
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
              
              {/* Fallback: Legacy one-liners if no overview */}
              {!pf.overview && (
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="bg-green-500/5 border border-green-500/20 rounded-xl p-4">
                    <div className="flex items-center gap-2 text-green-400 text-sm font-medium mb-2">
                      <span className="text-lg">🎯</span> DO THIS TO WIN
                    </div>
                    <p className="text-lg font-semibold leading-snug">{pf.gutChecks.oneThingToWin}</p>
                  </div>
                  <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-4">
                    <div className="flex items-center gap-2 text-red-400 text-sm font-medium mb-2">
                      <span className="text-lg">💀</span> DON'T DO THIS
                    </div>
                    <p className="text-lg font-semibold leading-snug">{pf.gutChecks.oneThingToLose}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Quick Reference Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <QuickStat 
              label="Your Spike" 
              value={pf.myChampion.powerSpike[0] || 'Level 6'}
              color="blue"
            />
            <QuickStat 
              label="Key Threat" 
              value={pf.enemyTeam.biggestThreat.split(' - ')[0]}
              color="red"
            />
            <QuickStat 
              label="Focus Target" 
              value={pf.enemyTeam.focusInFight.split(' - ')[0]}
              color="green"
            />
            <QuickStat 
              label="Play With" 
              value={pf.myTeam.bestAlly.split(' - ')[0]}
              color="purple"
            />
          </div>

          {/* ===== ALL DATA IN ONE VIEW ===== */}
          
          {/* SECTION: Targets & Lane */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-300 flex items-center gap-2">
              <span className="w-8 h-px bg-slate-700" /> COMBAT INTEL
            </h2>
            
            {/* Kill vs Avoid */}
            <div className="grid md:grid-cols-2 gap-4">
              <TargetCard 
                type="kill"
                title="FOCUS IN FIGHTS"
                target={pf.enemyTeam.focusInFight}
                reason="Primary damage threat - removing them wins the fight"
              />
              <TargetCard 
                type="avoid"
                title="DON'T WASTE TIME ON"
                target={pf.enemyTeam.avoid}
                reason="Too tanky or wants you to engage - ignore them"
              />
            </div>

            {/* CC Danger Zone */}
            {pf.enemyTeam.ccToWatch.length > 0 && (
              <div className="bg-orange-500/5 border border-orange-500/20 rounded-xl p-4">
                <h3 className="text-orange-400 font-bold text-sm mb-3 flex items-center gap-2">
                  <span>⚠️</span> CC THAT KILLS YOU
                </h3>
                <div className="flex flex-wrap gap-2">
                  {pf.enemyTeam.ccToWatch.map((cc, i) => (
                    <span key={i} className="px-3 py-1.5 bg-orange-500/10 border border-orange-500/20 rounded-lg text-sm">
                      {cc}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Lane Matchup */}
            {pf.laneOpponent.doIWin !== 'No data - play safe' && (
              <div className="bg-slate-900 rounded-xl p-5 border border-slate-800">
                <h3 className="font-bold mb-4 flex items-center gap-2">
                  <span>⚔️</span> YOUR LANE
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <div className="text-xs text-slate-500 mb-1">1v1 WIN?</div>
                    <div className={`font-bold ${
                      pf.laneOpponent.doIWin.includes('Yes') ? 'text-green-400' :
                      pf.laneOpponent.doIWin.includes('No') ? 'text-red-400' : 'text-yellow-400'
                    }`}>{pf.laneOpponent.doIWin.split(' - ')[0]}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 mb-1">THEIR SPIKE</div>
                    <div className="font-medium">{pf.laneOpponent.theirSpike}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 mb-1">DODGE</div>
                    <div className="font-medium text-orange-400">{pf.laneOpponent.dodgeThis}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 mb-1">PLAY STYLE</div>
                    <div className="font-medium">{pf.laneOpponent.playStyle.split(',')[0]}</div>
                  </div>
                </div>
              </div>
            )}

            {/* Dangerous Players */}
            {pf.enemyTeam.dangerousPlayers.length > 0 && (
              <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-4">
                <h3 className="text-red-400 font-bold text-sm mb-3 flex items-center gap-2">
                  <span>🚨</span> PLAYER WARNINGS
                </h3>
                <div className="space-y-2">
                  {pf.enemyTeam.dangerousPlayers.map((warning, i) => (
                    <div key={i} className="text-sm flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-red-400 rounded-full" />
                      {warning}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* SECTION: Teams */}
          {result.allyTeam && result.enemyTeam && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-300 flex items-center gap-2">
                <span className="w-8 h-px bg-slate-700" /> TEAM COMPOSITIONS
              </h2>
              
              <div className="grid md:grid-cols-2 gap-4">
                {/* Ally Team */}
                <div className="bg-slate-900 rounded-xl border border-blue-500/30 overflow-hidden">
                  <div className="px-4 py-3 bg-blue-500/10 border-b border-blue-500/20">
                    <div className="flex items-center justify-between">
                      <h2 className="font-bold text-blue-400">🔵 YOUR TEAM</h2>
                      <span className="text-xs px-2 py-1 bg-blue-500/20 rounded-lg capitalize">
                        {result.allyTeam.compAnalysis.archetype}
                      </span>
                    </div>
                  </div>
                  
                  <div className="p-4 space-y-2">
                    {result.allyTeam.participants.map((p, i) => (
                      <TeamMemberRow key={i} participant={p} isUser={p.championName === userChampion} />
                    ))}
                  </div>
                  
                  <div className="px-4 py-3 border-t border-slate-800 space-y-2">
                    <div className="flex flex-wrap gap-1">
                      {result.allyTeam.compAnalysis.strengths.slice(0, 3).map((s, i) => (
                        <span key={i} className="text-xs px-2 py-1 bg-green-500/10 text-green-400 rounded">+ {s}</span>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {result.allyTeam.compAnalysis.weaknesses.slice(0, 3).map((w, i) => (
                        <span key={i} className="text-xs px-2 py-1 bg-red-500/10 text-red-400 rounded">- {w}</span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Enemy Team */}
                <div className="bg-slate-900 rounded-xl border border-red-500/30 overflow-hidden">
                  <div className="px-4 py-3 bg-red-500/10 border-b border-red-500/20">
                    <div className="flex items-center justify-between">
                      <h2 className="font-bold text-red-400">🔴 ENEMY TEAM</h2>
                      <span className="text-xs px-2 py-1 bg-red-500/20 rounded-lg capitalize">
                        {result.enemyTeam.compAnalysis.archetype}
                      </span>
                    </div>
                  </div>
                  
                  <div className="p-4 space-y-2">
                    {result.enemyTeam.participants.map((p, i) => (
                      <TeamMemberRow 
                        key={i} 
                        participant={p} 
                        isThreat={pf.enemyTeam.biggestThreat.includes(p.championName)}
                        isFocus={pf.enemyTeam.focusInFight.includes(p.championName)}
                      />
                    ))}
                  </div>
                  
                  <div className="px-4 py-3 border-t border-slate-800 space-y-2">
                    <div className="flex flex-wrap gap-1">
                      {result.enemyTeam.compAnalysis.strengths.slice(0, 3).map((s, i) => (
                        <span key={i} className="text-xs px-2 py-1 bg-orange-500/10 text-orange-400 rounded">⚠ {s}</span>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {result.enemyTeam.compAnalysis.weaknesses.slice(0, 3).map((w, i) => (
                        <span key={i} className="text-xs px-2 py-1 bg-green-500/10 text-green-400 rounded">✓ {w}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION: Game Plan */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-300 flex items-center gap-2">
              <span className="w-8 h-px bg-slate-700" /> GAME PLAN
            </h2>
            
            {/* Win Condition */}
            <div className="bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/20 rounded-xl p-5">
              <div className="text-purple-400 text-sm font-medium mb-2">🏆 WIN CONDITION</div>
              <p className="text-xl font-semibold">{pf.gamePlan.winCondition}</p>
            </div>

            {/* Fight Timing */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-green-500/5 border border-green-500/20 rounded-xl p-4">
                <div className="text-green-400 text-sm font-medium mb-2">✓ FIGHT WHEN</div>
                <p className="font-medium">{pf.gamePlan.fightWhen}</p>
              </div>
              <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-4">
                <div className="text-red-400 text-sm font-medium mb-2">✗ DON'T FIGHT WHEN</div>
                <p className="font-medium">{pf.gamePlan.dontFightWhen}</p>
              </div>
            </div>

            {/* Strategy Grid + Scaling */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <StrategyItem label="Objectives" value={pf.gamePlan.objectivePriority} />
              <StrategyItem label="Split/Group" value={pf.gamePlan.splitOrGroup} />
              <StrategyItem label="Close Out" value={pf.gamePlan.howToClose} />
              <div className={`rounded-xl p-3 ${
                pf.enemyTeam.doTheyOutscale.includes('Yes') 
                  ? 'bg-red-500/10 border border-red-500/20' 
                  : pf.enemyTeam.doTheyOutscale.includes('No')
                    ? 'bg-green-500/10 border border-green-500/20'
                    : 'bg-slate-800 border border-slate-700'
              }`}>
                <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">Scaling</div>
                <div className="text-sm font-medium">{pf.enemyTeam.doTheyOutscale.split(' - ')[0]}</div>
              </div>
            </div>

            {/* Team Coordination */}
            <div className="bg-slate-900 rounded-xl p-5 border border-slate-800">
              <h3 className="font-bold mb-4">👥 TEAM COORDINATION</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <div className="text-slate-500 text-xs mb-1">ENGAGER</div>
                  <div className="font-medium">{pf.myTeam.engager}</div>
                </div>
                <div>
                  <div className="text-slate-500 text-xs mb-1">PROTECT</div>
                  <div className="font-medium">{pf.myTeam.protect}</div>
                </div>
                <div>
                  <div className="text-slate-500 text-xs mb-1">SYNERGY</div>
                  <div className="font-medium">{pf.myTeam.synergy}</div>
                </div>
                <div>
                  <div className="text-slate-500 text-xs mb-1">SETS YOU UP</div>
                  <div className="font-medium">{pf.myTeam.setsUpMe}</div>
                </div>
              </div>
            </div>

            {/* Enemy Win Con */}
            <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
              <div className="text-sm text-slate-400 mb-1">🔴 ENEMY WIN CONDITION (deny this)</div>
              <p className="font-medium">{pf.enemyTeam.theirWinCondition}</p>
            </div>

            {/* Build */}
            {result.buildRecommendation && (
              <div className="bg-slate-900 rounded-xl p-5 border border-slate-800">
                <h3 className="font-bold mb-3">🛠️ RECOMMENDED BUILD</h3>
                <div className="flex flex-wrap gap-2 mb-3">
                  {result.buildRecommendation.coreItems.map((item) => (
                    <span key={item} className="px-3 py-1.5 bg-slate-800 rounded-lg text-sm font-medium">
                      {item}
                    </span>
                  ))}
                  <span className="px-3 py-1.5 bg-yellow-500/20 text-yellow-400 rounded-lg text-sm font-medium">
                    {result.buildRecommendation.boots}
                  </span>
                </div>
                <p className="text-sm text-slate-400">{result.buildRecommendation.note}</p>
              </div>
            )}
          </div>
        </>
      )}

      {/* Empty State */}
      {!result && !loading && (
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-12 border border-slate-700 text-center">
          <div className="text-7xl mb-4">🎮</div>
          <h2 className="text-2xl font-bold mb-2">Ready to Scout</h2>
          <p className="text-slate-400 max-w-md mx-auto">
            Enter a summoner name to get real-time pro-level insights while they're in-game
          </p>
        </div>
      )}
      
      {/* Show sync panel only when actively scouting */}
      {(result || loading) && <SyncStatusPanel />}
    </div>
  );
}

// Helper Components
function QuickStat({ label, value, color }: { label: string; value: string; color: 'blue' | 'red' | 'green' | 'purple' }) {
  const colors = {
    blue: 'bg-blue-500/10 border-blue-500/20 text-blue-400',
    red: 'bg-red-500/10 border-red-500/20 text-red-400',
    green: 'bg-green-500/10 border-green-500/20 text-green-400',
    purple: 'bg-purple-500/10 border-purple-500/20 text-purple-400',
  };
  
  return (
    <div className={`rounded-xl p-3 border ${colors[color]}`}>
      <div className="text-[10px] uppercase tracking-wider opacity-70 mb-1">{label}</div>
      <div className="font-bold text-white truncate">{value}</div>
    </div>
  );
}

function TargetCard({ type, title, target, reason }: { type: 'kill' | 'avoid'; title: string; target: string; reason: string }) {
  const isKill = type === 'kill';
  const championName = target.split(' - ')[0];
  const championImage = `https://ddragon.leagueoflegends.com/cdn/14.24.1/img/champion/${championName}.png`;
  
  return (
    <div className={`rounded-xl p-4 border ${
      isKill ? 'bg-green-500/5 border-green-500/20' : 'bg-red-500/5 border-red-500/20'
    }`}>
      <div className={`text-sm font-medium mb-3 ${isKill ? 'text-green-400' : 'text-red-400'}`}>
        {isKill ? '🎯' : '⛔'} {title}
      </div>
      <div className="flex items-center gap-3">
        <img 
          src={championImage} 
          alt={championName}
          className="w-12 h-12 rounded-xl border border-slate-600"
          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
        />
        <div>
          <div className="font-bold text-lg">{championName}</div>
          <div className="text-xs text-slate-400">{reason}</div>
        </div>
      </div>
    </div>
  );
}

function TeamMemberRow({ participant, isUser, isThreat, isFocus }: { 
  participant: Participant; 
  isUser?: boolean; 
  isThreat?: boolean;
  isFocus?: boolean;
}) {
  const championImage = `https://ddragon.leagueoflegends.com/cdn/14.24.1/img/champion/${participant.championName}.png`;
  const playerName = participant.summonerName || participant.riotId || 'Unknown';
  const profile = participant.playerChampionProfile;
  const tendencies = participant.tendencies;
  
  // Player-specific warnings
  const warnings: string[] = [];
  if (profile) {
    if (profile.stats.avgDeaths >= 6) warnings.push(`${profile.stats.avgDeaths.toFixed(1)} deaths/game`);
    if (profile.earlyGame.firstBloodVictim >= 20) warnings.push(`Dies to FB ${profile.earlyGame.firstBloodVictim}%`);
    if (profile.earlyGame.preLv6Deaths >= 2) warnings.push(`${profile.earlyGame.preLv6Deaths.toFixed(1)} deaths pre-6`);
  }
  if (tendencies?.playstyle.aggression === 'hyper-aggressive') warnings.push('Hyper aggressive');
  if (tendencies?.oneTricker) warnings.push('One-trick');
  
  return (
    <div className={`rounded-xl overflow-hidden ${
      isUser ? 'bg-blue-500/10 border border-blue-500/30' : 
      isThreat ? 'bg-red-500/10 border border-red-500/30' :
      isFocus ? 'bg-green-500/10 border border-green-500/30' :
      'bg-slate-800/50 border border-slate-700/50'
    }`}>
      <div className="flex items-center gap-3 p-3">
        <img 
          src={championImage} 
          alt={participant.championName}
          className="w-12 h-12 rounded-lg border border-slate-600"
          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
        />
        <div className="flex-1 min-w-0">
          {/* Player name - prominent */}
          <div className="font-bold text-white flex items-center gap-2 mb-0.5">
            <span className="truncate">{playerName}</span>
            {isUser && <span className="text-[10px] px-1.5 py-0.5 bg-blue-500 rounded text-white flex-shrink-0">YOU</span>}
            {isThreat && <span className="text-[10px] px-1.5 py-0.5 bg-red-500 rounded text-white flex-shrink-0">THREAT</span>}
            {isFocus && <span className="text-[10px] px-1.5 py-0.5 bg-green-500 rounded text-white flex-shrink-0">FOCUS</span>}
          </div>
          {/* Champion name */}
          <Link 
            href={`/champions/${participant.championName.toLowerCase()}`} 
            className="text-sm text-slate-400 hover:text-blue-400 transition-colors"
          >
            {participant.championName}
            {profile && <span className="text-slate-500 ml-1">({profile.gamesOnChampion} games)</span>}
          </Link>
        </div>
        
        {/* Stats columns */}
        <div className="flex gap-4 text-right">
          {/* Player stats - if available */}
          {profile && (
            <div>
              <div className={`text-lg font-bold ${
                profile.stats.winRate >= 55 ? 'text-green-400' : 
                profile.stats.winRate >= 45 ? 'text-yellow-400' : 'text-red-400'
              }`}>
                {profile.stats.winRate.toFixed(0)}%
              </div>
              <div className="text-[10px] text-blue-400 uppercase font-medium">Player</div>
            </div>
          )}
          {/* Pro meta stats */}
          {participant.proInsight.winRate && (
            <div>
              <div className={`text-lg font-bold ${
                participant.proInsight.winRate >= 52 ? 'text-green-400' : 
                participant.proInsight.winRate >= 48 ? 'text-yellow-400' : 'text-red-400'
              }`}>
                {participant.proInsight.winRate}%
              </div>
              <div className="text-[10px] text-slate-500 uppercase">Pro</div>
            </div>
          )}
        </div>
      </div>
      
      {/* Player-specific warnings */}
      {warnings.length > 0 && (
        <div className="px-3 pb-2 flex flex-wrap gap-1">
          {warnings.map((w, i) => (
            <span key={i} className="text-[10px] px-2 py-0.5 bg-orange-500/20 text-orange-300 rounded-full">
              ⚠ {w}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function StrategyItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-slate-800/50 rounded-xl p-3">
      <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">{label}</div>
      <div className="text-sm font-medium">{value}</div>
    </div>
  );
}
