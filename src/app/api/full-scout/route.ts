import { NextRequest, NextResponse } from 'next/server';
import {
  getCurrentGame,
  getAccountByRiotId,
  getAccountByPuuid,
  getMatchHistory,
  getMatchDetails,
  getMatchTimeline,
  RiotAPIError,
} from '@/lib/riot-api';
import {
  getPlayer,
  getPlayerChampionStats,
  isPlayerFresh,
  PlayerChampionStats,
} from '@/lib/player-db';
import { ensurePlayerSynced, startSyncWorker } from '@/lib/player-sync';
import { buildPlayerChampionProfile, PlayerChampionProfile } from '@/lib/player-champion-profile';
import { getChampionStats, getMatchups, getTopChampions } from '@/lib/tournament-db';
import { analyzeCompVsComp } from '@/lib/comp-analysis';
import { calculateWinProbability } from '@/lib/win-probability';
import { analyzePlayerTendencies, PlayerTendencies } from '@/lib/enemy-tendencies';
import { compareToProBenchmark, extractPersonalStats } from '@/lib/personal-comparison';
import { generateContextualStrategy, getChampionProfile, EnemyInfo } from '@/lib/champion-interactions';
import { generatePlayerFocusedAnalysis, PlayerFocusedAnalysis } from '@/lib/player-focused-analysis';
import { Region, Match } from '@/lib/types';

/**
 * Full Scout API - The Ultimate Pre-Game Intelligence
 * 
 * Combines:
 * - Live game detection
 * - Pro meta insights for all champions
 * - Team composition analysis
 * - Win probability calculation
 * - Enemy player tendencies (from match history)
 * - Personal comparison to pro benchmarks
 * 
 * This is the "killer feature" endpoint.
 */

// Champion ID to name mapping
let championIdToName: Record<number, string> = {};
let championDataLoaded = false;

async function loadChampionData() {
  if (championDataLoaded) return;
  try {
    const res = await fetch('https://ddragon.leagueoflegends.com/cdn/14.24.1/data/en_US/champion.json');
    const data = await res.json();
    for (const [name, info] of Object.entries(data.data)) {
      const champ = info as { key: string };
      championIdToName[parseInt(champ.key, 10)] = name;
    }
    championDataLoaded = true;
  } catch (e) {
    console.error('Failed to load champion data:', e);
  }
}

interface FullScoutParticipant {
  summonerName: string;
  riotId: string;  // gameName#tagLine if available
  puuid: string;
  championId: number;
  championName: string;
  championImage: string;  // DDragon URL
  teamId: number;
  
  // Pro insight for their champion
  proInsight: {
    winRate: number | null;
    games: number;
    kda: number | null;
    build: string[];
    boots: string | null;
  };
  
  // Matchup analysis
  matchupNotes: string[];
  
  // Player tendencies (if we could fetch their history)
  tendencies: PlayerTendencies | null;
  
  // Their performance on this specific champion vs pro
  personalVsPro: {
    rating: string;
    kdaComparison: string;
    tip: string;
  } | null;
  
  // NEW: Detailed player-champion profile (specific to this player on this champ)
  playerChampionProfile: PlayerChampionProfile | null;
}

interface FullScoutResponse {
  inGame: boolean;
  message?: string;
  
  // Game info
  gameInfo?: {
    gameId: number;
    gameMode: string;
    gameType: string;
    mapId: number;
    queueId: number;
  };
  
  // Quick executive summary
  summary?: {
    winProbability: number;
    winProbabilityConfidence: string;
    draftAdvantage: string;
    keyThreat: string;
    keyTip: string;
  };
  
  // Team analysis
  allyTeam?: {
    participants: FullScoutParticipant[];
    compAnalysis: {
      archetype: string;
      strengths: string[];
      weaknesses: string[];
      winCondition: string;
    };
  };
  
  enemyTeam?: {
    participants: FullScoutParticipant[];
    compAnalysis: {
      archetype: string;
      strengths: string[];
      weaknesses: string[];
      winCondition: string;
    };
    threats: string[];
  };
  
  // Actionable advice
  advice?: {
    earlyGame: string[];
    midGame: string[];
    lateGame: string[];
    teamfightTips: string[];
  };
  
  // Context-driven strategy for YOUR champion this game
  yourStrategy?: {
    proPlaystyle: string;
    keyThreatsToPlayAround: string[];
    allySynergies: string[];
    teamfightPlan: string[];
    winCondition: string;
    avoidThese: string[];
    powerSpikes: string[];
    playerSpecificWarnings: string[];  // Player behavior from match history
  };
  
  // Player-focused analysis (answers the 38 questions)
  playerFocused?: PlayerFocusedAnalysis;
  
  // Build recommendation for the user
  buildRecommendation?: {
    champion: string;
    coreItems: string[];
    boots: string;
    note: string;
  };
  
  // If not in game, return useful meta info
  topMetaPicks?: Array<{
    champion: string;
    winRate: number;
    games: number;
  }>;
}

// Start sync worker on first request
let syncWorkerStarted = false;

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const puuid = searchParams.get('puuid');
  const gameName = searchParams.get('gameName');
  const tagLine = searchParams.get('tagLine');
  const region = (searchParams.get('region') || 'euw1') as Region;
  // Shallow scouting is now DEFAULT to avoid rate limits
  // Fetches match history but SKIPS timelines (they cause most rate limit issues)
  // Use ?deep=true for full timeline analysis (slower, may hit rate limits)
  const deepScout = searchParams.get('deep') === 'true';
  const shallowScout = !deepScout;

  // Start background sync worker
  if (!syncWorkerStarted) {
    startSyncWorker();
    syncWorkerStarted = true;
  }

  await loadChampionData();

  let targetPuuid = puuid;

  if (!targetPuuid && gameName && tagLine) {
    try {
      const account = await getAccountByRiotId(gameName, tagLine, region);
      targetPuuid = account.puuid;
    } catch (error) {
      if (error instanceof RiotAPIError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      throw error;
    }
  }

  if (!targetPuuid) {
    return NextResponse.json(
      { error: 'puuid or gameName+tagLine required' },
      { status: 400 }
    );
  }

  try {
    const gameInfo = await getCurrentGame(targetPuuid, region);

    if (!gameInfo) {
      // Not in game - return meta info
      const topMeta = getTopChampions(10).map(c => ({
        champion: c.champion,
        winRate: c.winRate,
        games: c.games,
      }));

      return NextResponse.json({
        inGame: false,
        message: 'Not currently in a game',
        topMetaPicks: topMeta,
      } as FullScoutResponse);
    }

    // Find user and teams
    const userParticipant = gameInfo.participants.find(p => p.puuid === targetPuuid);
    const userTeamId = userParticipant?.teamId;
    
    const allyParticipants = gameInfo.participants.filter(p => p.teamId === userTeamId);
    const enemyParticipants = gameInfo.participants.filter(p => p.teamId !== userTeamId);

    // Build champion lists
    const allyChampions = allyParticipants.map(p => championIdToName[p.championId] || 'Unknown');
    const enemyChampions = enemyParticipants.map(p => championIdToName[p.championId] || 'Unknown');

    // Deep analysis
    const compAnalysis = analyzeCompVsComp(allyChampions, enemyChampions);
    const winProb = calculateWinProbability(allyChampions, enemyChampions);

    // Process participants
    const processParticipant = async (
      p: typeof gameInfo.participants[0],
      isEnemy: boolean
    ): Promise<FullScoutParticipant> => {
      const champName = championIdToName[p.championId] || 'Unknown';
      const stats = getChampionStats(champName);
      const matchups = getMatchups(champName);
      
      // Get player name - Spectator V5 often returns empty summonerName for privacy
      // Look up from PUUID if needed
      let playerName = p.summonerName;
      let riotId = p.summonerName;
      
      if (!playerName || playerName === '' || playerName === 'Unknown') {
        try {
          const account = await getAccountByPuuid(p.puuid, region);
          playerName = account.gameName || 'Unknown';
          riotId = `${account.gameName}#${account.tagLine}`;
        } catch {
          playerName = 'Unknown';
          riotId = 'Unknown';
        }
      }
      
      // Matchup notes against opposite team
      const oppositeTeam = isEnemy ? allyChampions : enemyChampions;
      const matchupNotes: string[] = [];
      
      for (const opp of oppositeTeam) {
        const good = matchups.goodMatchups.find(m => m.opponent.toLowerCase() === opp.toLowerCase());
        const bad = matchups.badMatchups.find(m => m.opponent.toLowerCase() === opp.toLowerCase());
        
        if (good && good.games >= 3) {
          matchupNotes.push(`✅ ${isEnemy ? 'Strong' : 'Good'} vs ${opp} (${good.winRate}%)`);
        } else if (bad && bad.games >= 3) {
          matchupNotes.push(`⚠️ ${isEnemy ? 'Weak' : 'Struggles'} vs ${opp} (${bad.winRate}%)`);
        }
      }

      // Get player stats - prefer cached data from our database
      let tendencies: PlayerTendencies | null = null;
      let personalVsPro = null;
      let playerChampionProfile: PlayerChampionProfile | null = null;
      let cachedStats: PlayerChampionStats | null = null;

      if (p.puuid) {
        // Queue player for background sync (will update their data over time)
        ensurePlayerSynced(p.puuid, region, {
          gameName: playerName,
          tagLine: riotId.includes('#') ? riotId.split('#')[1] : '',
        });
        
        // Check if we have cached stats for this player on this champion (BOTH teams)
        const allCachedStats = getPlayerChampionStats(p.puuid, champName);
        if (allCachedStats.length > 0) {
          cachedStats = allCachedStats[0];
          console.log(`[Scout] Using cached stats for ${playerName} on ${champName}: ${cachedStats.games} games, ${cachedStats.winRate.toFixed(1)}% WR`);
          
          // Build a playerChampionProfile from cached stats
          playerChampionProfile = {
            playerName,
            puuid: p.puuid,
            champion: champName,
            gamesOnChampion: cachedStats.games,
            stats: {
              winRate: cachedStats.winRate,
              avgKda: cachedStats.avgKda,
              avgKills: cachedStats.avgKills,
              avgDeaths: cachedStats.avgDeaths,
              avgAssists: cachedStats.avgAssists,
              avgCs: cachedStats.avgCs,
              avgCsPerMin: 0, // Not tracked in simple cache
              avgDamagePerMin: 0,
              avgVisionScore: cachedStats.avgVision,
              avgGoldPerMin: 0,
              proWinRate: stats?.winRate || null,
              proAvgKda: stats?.avgKda || null,
              vsProRating: cachedStats.winRate >= (stats?.winRate || 50) ? 'better' : 'worse',
            },
            earlyGame: {
              firstBloodRate: 0,
              firstBloodVictim: 0,
              avgFirstDeathTime: null,
              earlyDeathCause: null,
              level1Aggression: 'normal',
              level3Aggression: 'normal',
              preLv6Deaths: cachedStats.avgDeaths > 4 ? 2 : 1,
              csAt10: 0,
              csDiffAt10: 0,
              killsAt10: 0,
            },
            trading: { prefersShortTrades: false, prefersAllIn: false, pokeHeavy: false },
            deaths: { avgDeathsPerGame: cachedStats.avgDeaths, commonDeathCauses: [], deathTimings: [] },
            teamplay: { roamFrequency: 'normal', objectiveParticipation: 0, teamfightPresence: 0 },
            patterns: { favoriteFirstItem: null, wardsPerGame: 0, controlWardsPerGame: 0 },
          } as any;
        }
        
        // Only fetch from API if we don't have cached data and need fresh data
        if (!cachedStats && !isPlayerFresh(p.puuid, 60)) {
          try {
            // Fetch only 3 recent matches to reduce API calls
            const matchIds = await getMatchHistory(p.puuid, region, 3);
            const matches: Match[] = [];
            const timelines: (import('@/lib/types').MatchTimeline | null)[] = [];
            
            // Fetch matches sequentially with small delay to avoid rate limits
            for (const id of matchIds.slice(0, 3)) {
              try {
                const match = await getMatchDetails(id, region);
                matches.push(match);
                timelines.push(null); // Skip timelines to save API calls
                await new Promise(r => setTimeout(r, 100));
              } catch { /* skip failed matches */ }
            }
            
            if (matches.length > 0) {
              tendencies = analyzePlayerTendencies(matches, p.puuid);
              playerChampionProfile = buildPlayerChampionProfile(matches, timelines, p.puuid, champName);
              
              const personal = extractPersonalStats(matches, champName, p.puuid);
              if (personal && personal.games >= 2) {
                const comparison = compareToProBenchmark(personal);
                personalVsPro = {
                  rating: comparison.overallRating,
                  kdaComparison: `${personal.avgKda.toFixed(2)} KDA (pro: ${comparison.proBenchmark?.proAvgKda?.toFixed(2) || 'N/A'})`,
                  tip: comparison.improvementTips[0] || 'No specific tip',
                };
              }
            }
          } catch (e) {
            console.warn(`Failed to scout ${playerName}:`, e);
          }
        }
      }

      // Get champion image URL from DDragon
      const championImage = `https://ddragon.leagueoflegends.com/cdn/14.24.1/img/champion/${champName}.png`;

      return {
        summonerName: playerName,
        riotId: riotId,
        puuid: p.puuid,
        championId: p.championId,
        championName: champName,
        championImage,
        teamId: p.teamId,
        proInsight: {
          winRate: stats?.winRate || null,
          games: stats?.gamesPlayed || 0,
          kda: stats?.avgKda || null,
          build: stats?.mostCommonItems.slice(0, 4) || [],
          boots: stats?.mostCommonBoots || null,
        },
        matchupNotes,
        tendencies,
        personalVsPro,
        playerChampionProfile,
      };
    };

    // Process all participants
    const processedAllies = await Promise.all(
      allyParticipants.map(p => processParticipant(p, false))
    );
    const processedEnemies = await Promise.all(
      enemyParticipants.map(p => processParticipant(p, true))
    );

    // AUTO-SYNC: Queue all players in this game for background sync
    // This ensures we have player-specific data for future scouts
    const allParticipants = [...processedAllies, ...processedEnemies];
    for (const participant of allParticipants) {
      if (participant.puuid && participant.riotId) {
        const [gameName, tagLine] = participant.riotId.includes('#') 
          ? participant.riotId.split('#') 
          : [participant.riotId, region.toUpperCase()];
        
        // Queue for sync with low priority (don't block current scout)
        ensurePlayerSynced(participant.puuid, region, { gameName, tagLine }, false);
      }
    }
    console.log(`[Scout] Auto-queued ${allParticipants.length} players for sync`);

    // Identify key threat
    const keyThreat = processedEnemies
      .filter(e => e.proInsight.winRate && e.proInsight.winRate >= 52)
      .sort((a, b) => (b.proInsight.winRate || 0) - (a.proInsight.winRate || 0))[0];

    // Find user's champion for build recommendation
    const userChamp = processedAllies.find(a => a.puuid === targetPuuid);

    // Generate advice
    const advice = {
      earlyGame: [] as string[],
      midGame: [] as string[],
      lateGame: [] as string[],
      teamfightTips: [] as string[],
    };

    // Early game advice
    if (compAnalysis.enemyComp.tagCounts.early >= 3) {
      advice.earlyGame.push('Enemy has strong early game - play safe until you scale');
    }
    if (compAnalysis.allyComp.tagCounts.early >= 3) {
      advice.earlyGame.push('Your team spikes early - look for aggressive plays');
    }
    for (const enemy of processedEnemies) {
      if (enemy.tendencies?.playstyle.aggression === 'hyper-aggressive') {
        advice.earlyGame.push(`Watch ${enemy.championName} - player is hyper-aggressive`);
      }
    }

    // Mid game advice
    advice.midGame.push(compAnalysis.allyComp.winCondition);
    if (compAnalysis.enemyComp.tagCounts.pick >= 3) {
      advice.midGame.push('Enemy has high pick potential - ward and travel together');
    }

    // Late game advice
    if (compAnalysis.allyComp.tagCounts.scaling >= 3) {
      advice.lateGame.push('You outscale - play for late game if behind');
    } else if (compAnalysis.enemyComp.tagCounts.scaling >= 3) {
      advice.lateGame.push('Enemy outscales - close out before 35 min');
    }

    // Teamfight tips
    for (const tip of compAnalysis.allyTips.slice(0, 3)) {
      advice.teamfightTips.push(tip);
    }

    // Build recommendation
    const buildRec = userChamp?.proInsight.build.length ? {
      champion: userChamp.championName,
      coreItems: userChamp.proInsight.build,
      boots: userChamp.proInsight.boots || 'Situational',
      note: `Pro build from ${userChamp.proInsight.games} games (${userChamp.proInsight.winRate}% WR)`,
    } : undefined;

    // Compile threats
    const threats: string[] = [];
    if (keyThreat) {
      threats.push(`${keyThreat.championName}: ${keyThreat.proInsight.winRate}% WR meta pick`);
    }
    for (const e of processedEnemies) {
      if (e.tendencies?.performance.recentForm === 'on-fire') {
        threats.push(`${e.championName}: Player on win streak`);
      }
      if (e.tendencies?.oneTricker) {
        threats.push(`${e.championName}: One-trick player`);
      }
    }
    threats.push(...compAnalysis.threatsToWatch);

    // Generate context-driven strategy for the user's champion
    const userChampName = userChamp?.championName || '';
    // Build enemy infos with tendencies for player-specific warnings
    const enemyInfos = processedEnemies.map(e => ({
      champion: e.championName,
      tendencies: e.tendencies,
    }));
    const yourStrategy = userChampName 
      ? generateContextualStrategy(userChampName, allyChampions, enemyChampions, enemyInfos)
      : undefined;

    // Generate player-focused analysis (answers the 38 questions)
    // Detect roles based on champion pools
    const roleChampions: Record<string, string[]> = {
      top: ['Aatrox', 'Camille', 'Darius', 'Fiora', 'Gangplank', 'Garen', 'Gnar', 'Gwen', 'Illaoi', 'Irelia', 'Jax', 'Jayce', 'Kayle', 'Kennen', 'Kled', 'Malphite', 'Mordekaiser', 'Nasus', 'Olaf', 'Ornn', 'Pantheon', 'Poppy', 'Quinn', 'Renekton', 'Riven', 'Rumble', 'Sett', 'Shen', 'Singed', 'Sion', 'Teemo', 'Trundle', 'Tryndamere', 'Urgot', 'Volibear', 'Warwick', 'Wukong', 'Yorick', 'Yone', 'Gragas', 'Cho\'Gath', 'Dr. Mundo', 'Tahm Kench', 'K\'Sante', 'Ambessa'],
      jungle: ['Amumu', 'Bel\'Veth', 'Brand', 'Briar', 'Diana', 'Ekko', 'Elise', 'Evelynn', 'Fiddlesticks', 'Gragas', 'Graves', 'Hecarim', 'Ivern', 'Jarvan IV', 'Karthus', 'Kayn', 'Kha\'Zix', 'Kindred', 'Lee Sin', 'Lillia', 'Master Yi', 'Maokai', 'Nidalee', 'Nocturne', 'Nunu & Willump', 'Poppy', 'Rammus', 'Rek\'Sai', 'Rengar', 'Sejuani', 'Shaco', 'Shyvana', 'Skarner', 'Taliyah', 'Udyr', 'Vi', 'Viego', 'Warwick', 'Wukong', 'Xin Zhao', 'Zac', 'Zyra'],
      mid: ['Ahri', 'Akali', 'Akshan', 'Anivia', 'Annie', 'Aurelion Sol', 'Aurora', 'Azir', 'Cassiopeia', 'Corki', 'Fizz', 'Galio', 'Hwei', 'Kassadin', 'Katarina', 'LeBlanc', 'Lissandra', 'Lux', 'Malzahar', 'Naafiri', 'Neeko', 'Orianna', 'Qiyana', 'Ryze', 'Syndra', 'Sylas', 'Talon', 'Twisted Fate', 'Veigar', 'Vel\'Koz', 'Vex', 'Viktor', 'Vladimir', 'Xerath', 'Yasuo', 'Yone', 'Zed', 'Zoe', 'Ziggs'],
      adc: ['Aphelios', 'Ashe', 'Caitlyn', 'Draven', 'Ezreal', 'Jhin', 'Jinx', 'Kai\'Sa', 'Kalista', 'Kog\'Maw', 'Lucian', 'Miss Fortune', 'Nilah', 'Samira', 'Sivir', 'Smolder', 'Tristana', 'Twitch', 'Varus', 'Vayne', 'Xayah', 'Zeri'],
      support: ['Alistar', 'Bard', 'Blitzcrank', 'Braum', 'Janna', 'Karma', 'Leona', 'Lulu', 'Milio', 'Morgana', 'Nami', 'Nautilus', 'Pyke', 'Rakan', 'Rell', 'Renata Glasc', 'Senna', 'Seraphine', 'Sona', 'Soraka', 'Swain', 'Taric', 'Thresh', 'Yuumi', 'Zilean', 'Zyra', 'Xerath', 'Vel\'Koz', 'Lux', 'Brand'],
    };
    
    const detectRole = (champName: string): string => {
      for (const [role, champs] of Object.entries(roleChampions)) {
        if (champs.some(c => c.toLowerCase() === champName.toLowerCase())) {
          return role;
        }
      }
      return 'unknown';
    };
    
    const userRole = detectRole(userChampName);
    
    // Find lane opponent based on role
    let laneOpponent = '';
    for (const enemy of enemyChampions) {
      const enemyRole = detectRole(enemy);
      if (enemyRole === userRole) {
        laneOpponent = enemy;
        break;
      }
    }
    // Fallback: if no direct role match, use first enemy
    if (!laneOpponent) laneOpponent = enemyChampions[0] || '';
    
    // Build tendencies map for enemy players
    const enemyTendenciesMap = new Map<string, typeof processedEnemies[0]['tendencies']>();
    for (const e of processedEnemies) {
      if (e.tendencies) {
        enemyTendenciesMap.set(e.championName, e.tendencies);
      }
    }
    
    // Build player-champion profiles map (the KEY data for specific counterplay)
    const enemyProfilesMap = new Map<string, PlayerChampionProfile>();
    for (const e of processedEnemies) {
      if (e.playerChampionProfile) {
        enemyProfilesMap.set(e.championName, e.playerChampionProfile);
      }
    }
    
    // Build ally profiles map too
    const allyProfilesMap = new Map<string, PlayerChampionProfile>();
    for (const a of processedAllies) {
      if (a.playerChampionProfile) {
        allyProfilesMap.set(a.championName, a.playerChampionProfile);
      }
    }
    
    const playerFocused = userChampName
      ? generatePlayerFocusedAnalysis(
          userChampName,
          userRole,
          allyChampions,
          enemyChampions,
          laneOpponent,
          enemyTendenciesMap as Map<string, any>,
          enemyProfilesMap,
          allyProfilesMap  // Also pass ally profiles
        )
      : undefined;

    return NextResponse.json({
      inGame: true,
      userChampion: userChampName,
      userRole: userRole,
      gameInfo: {
        gameId: gameInfo.gameId,
        gameMode: gameInfo.gameMode,
        gameType: gameInfo.gameType,
        mapId: gameInfo.mapId,
        queueId: gameInfo.gameQueueConfigId,
      },
      summary: {
        winProbability: winProb.allyWinProbability,
        winProbabilityConfidence: winProb.confidence,
        draftAdvantage: compAnalysis.advantage,
        keyThreat: keyThreat 
          ? `${keyThreat.championName} (${keyThreat.proInsight.winRate}% WR)`
          : 'None identified',
        keyTip: compAnalysis.allyTips[0] || 'Play your win condition',
      },
      allyTeam: {
        participants: processedAllies,
        compAnalysis: {
          archetype: compAnalysis.allyComp.archetype,
          strengths: compAnalysis.allyComp.strengths,
          weaknesses: compAnalysis.allyComp.weaknesses,
          winCondition: compAnalysis.allyComp.winCondition,
        },
      },
      enemyTeam: {
        participants: processedEnemies,
        compAnalysis: {
          archetype: compAnalysis.enemyComp.archetype,
          strengths: compAnalysis.enemyComp.strengths,
          weaknesses: compAnalysis.enemyComp.weaknesses,
          winCondition: compAnalysis.enemyComp.winCondition,
        },
        threats: threats.slice(0, 5),
      },
      advice,
      buildRecommendation: buildRec,
      yourStrategy,
      playerFocused,
    } as FullScoutResponse);

  } catch (error) {
    if (error instanceof RiotAPIError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Full scout error:', error);
    return NextResponse.json({ error: 'Failed to generate scout report' }, { status: 500 });
  }
}
