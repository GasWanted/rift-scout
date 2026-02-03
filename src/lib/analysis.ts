import {
  Match,
  MatchParticipant,
  ChampionStats,
  PlayerStats,
  ScoutingReport,
  LeagueEntry,
  Account,
  Summoner,
  DetailedAnalysis,
  DDRAGON_VERSION,
} from './types';

// Champion ID to Name mapping
let championData: Record<string, { id: string; name: string; key: string }> = {};

export async function loadChampionData(): Promise<void> {
  try {
    const response = await fetch(
      `https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VERSION}/data/en_US/champion.json`,
      { cache: 'force-cache' }
    );
    const data = await response.json();
    championData = data.data;
  } catch (error) {
    console.error('Failed to load champion data:', error);
  }
}

export function getChampionNameById(championId: number): string {
  for (const [, champ] of Object.entries(championData)) {
    if (champ.key === String(championId)) {
      return champ.name;
    }
  }
  return `Champion ${championId}`;
}

// ============================================
// FULL MATCH DATA EXTRACTION
// ============================================

interface ExtractedMatchData {
  // Basic info
  win: boolean;
  championId: number;
  championName: string;
  role: string;
  gameDuration: number; // in minutes

  // Core stats
  kills: number;
  deaths: number;
  assists: number;
  kda: number;

  // Farming
  cs: number;
  csPerMin: number;

  // Economy
  gold: number;
  goldPerMin: number;

  // Damage
  damage: number;
  damagePerMin: number;
  damageShare: number;
  damageTaken: number;

  // Vision
  visionScore: number;
  visionScorePerMin: number;
  wardsPlaced: number;
  wardsKilled: number;
  controlWards: number;

  // Combat
  killParticipation: number;
  soloKills: number;
  multiKills: number;
  ccTime: number;

  // Objectives
  turretDamage: number;
  objectiveParticipation: number;

  // Survival
  deathTime: number;
  longestLife: number;

  // Early game
  first10CS: number;
  firstBlood: boolean;
  firstTower: boolean;

  // Support
  healing: number;
  shielding: number;
}

function extractMatchData(match: Match, puuid: string): ExtractedMatchData | null {
  const participant = match.info.participants.find(p => p.puuid === puuid);
  if (!participant) return null;

  const gameDuration = match.info.gameDuration / 60; // Convert to minutes
  const team = match.info.teams.find(t => t.teamId === participant.teamId);
  const teamKills = match.info.participants
    .filter(p => p.teamId === participant.teamId)
    .reduce((sum, p) => sum + p.kills, 0);
  const teamDamage = match.info.participants
    .filter(p => p.teamId === participant.teamId)
    .reduce((sum, p) => sum + p.totalDamageDealtToChampions, 0);

  const cs = participant.totalMinionsKilled + participant.neutralMinionsKilled;
  const kda = participant.deaths > 0
    ? (participant.kills + participant.assists) / participant.deaths
    : participant.kills + participant.assists;

  return {
    win: participant.win,
    championId: participant.championId,
    championName: participant.championName,
    role: participant.teamPosition || participant.individualPosition || 'UNKNOWN',
    gameDuration,

    kills: participant.kills,
    deaths: participant.deaths,
    assists: participant.assists,
    kda,

    cs,
    csPerMin: gameDuration > 0 ? cs / gameDuration : 0,

    gold: participant.goldEarned,
    goldPerMin: gameDuration > 0 ? participant.goldEarned / gameDuration : 0,

    damage: participant.totalDamageDealtToChampions,
    damagePerMin: gameDuration > 0 ? participant.totalDamageDealtToChampions / gameDuration : 0,
    damageShare: teamDamage > 0 ? (participant.totalDamageDealtToChampions / teamDamage) * 100 : 0,
    damageTaken: participant.totalDamageTaken,

    visionScore: participant.visionScore,
    visionScorePerMin: gameDuration > 0 ? participant.visionScore / gameDuration : 0,
    wardsPlaced: participant.wardsPlaced,
    wardsKilled: participant.wardsKilled,
    controlWards: participant.controlWardsPlaced || participant.detectorWardsPlaced || 0,

    killParticipation: teamKills > 0 ? ((participant.kills + participant.assists) / teamKills) * 100 : 0,
    soloKills: participant.challenges?.soloKills || 0,
    multiKills: participant.doubleKills + participant.tripleKills + participant.quadraKills + participant.pentaKills,
    ccTime: participant.timeCCingOthers,

    turretDamage: participant.damageDealtToTurrets,
    objectiveParticipation: team ? (
      (participant.dragonKills + participant.baronKills) /
      Math.max(1, team.objectives.dragon.kills + team.objectives.baron.kills)
    ) * 100 : 0,

    deathTime: participant.totalTimeSpentDead,
    longestLife: participant.longestTimeSpentLiving,

    first10CS: participant.challenges?.laneMinionsFirst10Minutes || 0,
    firstBlood: participant.firstBloodKill || participant.firstBloodAssist,
    firstTower: participant.firstTowerKill || participant.firstTowerAssist,

    healing: participant.totalHealsOnTeammates,
    shielding: participant.totalDamageShieldedOnTeammates,
  };
}

// ============================================
// ANALYZE MATCH HISTORY
// ============================================

export function analyzeMatchHistory(
  matches: Match[],
  puuid: string
): {
  championPool: ChampionStats[];
  stats: PlayerStats;
  recentForm: ScoutingReport['recentForm'];
} {
  const extractedData: ExtractedMatchData[] = [];
  const championStatsMap: Map<number, {
    games: number;
    wins: number;
    kills: number;
    deaths: number;
    assists: number;
    cs: number;
    damage: number;
    gold: number;
    gameDurations: number[];
    visionScores: number[];
  }> = new Map();

  // Extract data from all matches
  for (const match of matches) {
    const data = extractMatchData(match, puuid);
    if (data) {
      extractedData.push(data);

      // Aggregate champion stats
      const existing = championStatsMap.get(data.championId) || {
        games: 0,
        wins: 0,
        kills: 0,
        deaths: 0,
        assists: 0,
        cs: 0,
        damage: 0,
        gold: 0,
        gameDurations: [],
        visionScores: [],
      };

      existing.games++;
      if (data.win) existing.wins++;
      existing.kills += data.kills;
      existing.deaths += data.deaths;
      existing.assists += data.assists;
      existing.cs += data.cs;
      existing.damage += data.damage;
      existing.gold += data.gold;
      existing.gameDurations.push(data.gameDuration);
      existing.visionScores.push(data.visionScore);

      championStatsMap.set(data.championId, existing);
    }
  }

  const gamesAnalyzed = extractedData.length;

  // Build champion pool
  const championPool: ChampionStats[] = Array.from(championStatsMap.entries())
    .map(([championId, stats]) => {
      const avgGameDuration = stats.gameDurations.reduce((a, b) => a + b, 0) / stats.gameDurations.length;
      return {
        championId,
        championName: getChampionNameById(championId),
        games: stats.games,
        wins: stats.wins,
        losses: stats.games - stats.wins,
        winRate: (stats.wins / stats.games) * 100,
        avgKills: stats.kills / stats.games,
        avgDeaths: stats.deaths / stats.games,
        avgAssists: stats.assists / stats.games,
        avgCS: stats.cs / stats.games,
        avgCSPerMin: stats.cs / stats.games / avgGameDuration,
        avgVisionScore: stats.visionScores.reduce((a, b) => a + b, 0) / stats.visionScores.length,
        avgDamage: stats.damage / stats.games,
        avgGold: stats.gold / stats.games,
      };
    })
    .sort((a, b) => b.games - a.games);

  // Calculate aggregate stats
  const sum = (arr: number[]) => arr.reduce((a, b) => a + b, 0);
  const avg = (arr: number[]) => arr.length > 0 ? sum(arr) / arr.length : 0;

  const stats: PlayerStats = {
    avgKDA: avg(extractedData.map(d => d.kda)),
    avgKills: avg(extractedData.map(d => d.kills)),
    avgDeaths: avg(extractedData.map(d => d.deaths)),
    avgAssists: avg(extractedData.map(d => d.assists)),
    winRate: gamesAnalyzed > 0 ? (extractedData.filter(d => d.win).length / gamesAnalyzed) * 100 : 0,
    totalGames: gamesAnalyzed,

    avgCSPerMin: avg(extractedData.map(d => d.csPerMin)),
    avgCS: avg(extractedData.map(d => d.cs)),

    avgGoldPerMin: avg(extractedData.map(d => d.goldPerMin)),
    avgGold: avg(extractedData.map(d => d.gold)),

    avgDamagePerMin: avg(extractedData.map(d => d.damagePerMin)),
    avgDamage: avg(extractedData.map(d => d.damage)),
    avgDamageShare: avg(extractedData.map(d => d.damageShare)),
    avgDamageTaken: avg(extractedData.map(d => d.damageTaken)),

    avgVisionScore: avg(extractedData.map(d => d.visionScore)),
    avgVisionScorePerMin: avg(extractedData.map(d => d.visionScorePerMin)),
    avgWardsPlaced: avg(extractedData.map(d => d.wardsPlaced)),
    avgWardsKilled: avg(extractedData.map(d => d.wardsKilled)),
    avgControlWards: avg(extractedData.map(d => d.controlWards)),

    avgKillParticipation: avg(extractedData.map(d => d.killParticipation)),
    avgSoloKills: avg(extractedData.map(d => d.soloKills)),
    avgMultiKills: avg(extractedData.map(d => d.multiKills)),
    avgCCTime: avg(extractedData.map(d => d.ccTime)),

    avgTurretDamage: avg(extractedData.map(d => d.turretDamage)),
    avgObjectiveParticipation: avg(extractedData.map(d => d.objectiveParticipation)),

    avgDeathTime: avg(extractedData.map(d => d.deathTime)),
    avgLongestLife: avg(extractedData.map(d => d.longestLife)),

    avgFirst10CS: avg(extractedData.map(d => d.first10CS)),
    firstBloodRate: gamesAnalyzed > 0 ? (extractedData.filter(d => d.firstBlood).length / gamesAnalyzed) * 100 : 0,
    firstTowerRate: gamesAnalyzed > 0 ? (extractedData.filter(d => d.firstTower).length / gamesAnalyzed) * 100 : 0,

    avgHealing: avg(extractedData.map(d => d.healing)),
    avgShielding: avg(extractedData.map(d => d.shielding)),
  };

  // Calculate recent form
  const last5 = extractedData.slice(0, 5);
  let winStreak = 0;
  let lossStreak = 0;

  for (const game of extractedData) {
    if (game.win) {
      if (lossStreak === 0) winStreak++;
      else break;
    } else {
      if (winStreak === 0) lossStreak++;
      else break;
    }
  }

  const recentWinRate = last5.length > 0 ? (last5.filter(d => d.win).length / last5.length) * 100 : 50;
  let trend: 'improving' | 'declining' | 'stable' = 'stable';
  if (recentWinRate > stats.winRate + 10) trend = 'improving';
  else if (recentWinRate < stats.winRate - 10) trend = 'declining';

  const recentForm: ScoutingReport['recentForm'] = {
    last5Games: last5.map(d => ({
      win: d.win,
      champion: d.championName,
      kda: d.kda,
    })),
    winStreak,
    lossStreak,
    trend,
  };

  return { championPool, stats, recentForm };
}

// ============================================
// ROLE-BASED BENCHMARKS
// ============================================

const ROLE_BENCHMARKS: Record<string, Partial<PlayerStats>> = {
  default: {
    avgKDA: 2.5,
    avgCSPerMin: 6.0,
    avgVisionScore: 25,
    avgDamagePerMin: 550,
    avgGoldPerMin: 380,
    avgKillParticipation: 55,
    avgDeaths: 5,
    avgControlWards: 2,
  },
  TOP: {
    avgKDA: 2.2,
    avgCSPerMin: 7.2,
    avgVisionScore: 18,
    avgDamagePerMin: 520,
    avgDamageShare: 22,
    avgSoloKills: 1.5,
    avgTurretDamage: 3000,
  },
  JUNGLE: {
    avgKDA: 2.8,
    avgCSPerMin: 5.0,
    avgVisionScore: 28,
    avgDamagePerMin: 420,
    avgKillParticipation: 65,
    avgObjectiveParticipation: 60,
    firstBloodRate: 30,
  },
  MIDDLE: {
    avgKDA: 2.6,
    avgCSPerMin: 7.5,
    avgVisionScore: 20,
    avgDamagePerMin: 650,
    avgDamageShare: 28,
    avgSoloKills: 2.0,
  },
  BOTTOM: {
    avgKDA: 3.2,
    avgCSPerMin: 8.0,
    avgVisionScore: 16,
    avgDamagePerMin: 700,
    avgDamageShare: 30,
  },
  UTILITY: {
    avgKDA: 3.5,
    avgCSPerMin: 1.2,
    avgVisionScore: 50,
    avgDamagePerMin: 200,
    avgKillParticipation: 70,
    avgControlWards: 5,
    avgHealing: 5000,
    avgShielding: 3000,
  },
};

// ============================================
// GENERATE INSIGHTS
// ============================================

export function generateInsights(
  stats: PlayerStats,
  championPool: ChampionStats[],
  recentForm: ScoutingReport['recentForm'],
  role?: string
): {
  strengths: string[];
  weaknesses: string[];
  tendencies: string[];
  tips: string[];
  detailedAnalysis: DetailedAnalysis;
} {
  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const tendencies: string[] = [];
  const tips: string[] = [];

  const benchmarks = { ...ROLE_BENCHMARKS.default, ...ROLE_BENCHMARKS[role || 'default'] };

  // ============ SURVIVAL ANALYSIS ============
  if (stats.avgDeaths < 3.5) {
    strengths.push(`Very low deaths (${stats.avgDeaths.toFixed(1)}/game) - plays safe`);
    tendencies.push('Unlikely to take risky plays or overextend');
  } else if (stats.avgDeaths > 6) {
    weaknesses.push(`High deaths (${stats.avgDeaths.toFixed(1)}/game) - frequently caught out`);
    tips.push('Look for picks when they overextend or rotate poorly');
    tendencies.push('Tends to int or get caught - punish their aggression');
  }

  // ============ KDA ANALYSIS ============
  if (stats.avgKDA > 3.5) {
    strengths.push(`Excellent KDA (${stats.avgKDA.toFixed(2)}) - efficient player`);
  } else if (stats.avgKDA < 2.0) {
    weaknesses.push(`Poor KDA (${stats.avgKDA.toFixed(2)}) - struggles to stay relevant`);
  }

  // ============ KILL PARTICIPATION ============
  if (stats.avgKillParticipation > 70) {
    strengths.push(`Very high kill participation (${stats.avgKillParticipation.toFixed(0)}%) - always involved in fights`);
    tendencies.push('Will likely roam and group for fights');
  } else if (stats.avgKillParticipation < 45) {
    weaknesses.push(`Low kill participation (${stats.avgKillParticipation.toFixed(0)}%) - often missing from fights`);
    tips.push('Force fights when this player is split from team');
    tendencies.push('Tends to farm side lanes, doesn\'t group well');
  }

  // ============ FARMING ANALYSIS ============
  const csBenchmark = benchmarks.avgCSPerMin || 6.0;
  if (stats.avgCSPerMin > csBenchmark * 1.15) {
    strengths.push(`Strong CS (${stats.avgCSPerMin.toFixed(1)}/min) - wins through farming`);
    tendencies.push('Prioritizes farm, may give up early pressure');
  } else if (stats.avgCSPerMin < csBenchmark * 0.8) {
    weaknesses.push(`Poor CS (${stats.avgCSPerMin.toFixed(1)}/min) - falls behind in gold`);
    tips.push('They lose farm battles - deny CS and build lead');
  }

  // ============ VISION ANALYSIS ============
  const visionBenchmark = benchmarks.avgVisionScore || 25;
  if (stats.avgVisionScore > visionBenchmark * 1.3) {
    strengths.push(`Excellent vision (${stats.avgVisionScore.toFixed(0)} avg) - hard to catch`);
    tendencies.push('Places defensive wards, has good map awareness');
    tips.push('Clear their wards before ganking, they track well');
  } else if (stats.avgVisionScore < visionBenchmark * 0.6) {
    weaknesses.push(`Poor vision (${stats.avgVisionScore.toFixed(0)} avg) - easy to gank`);
    tips.push('Gank without warning - they don\'t ward');
    tendencies.push('Plays with low vision, exploitable with ganks');
  }

  // ============ DAMAGE ANALYSIS ============
  const damageBenchmark = benchmarks.avgDamagePerMin || 550;
  if (stats.avgDamagePerMin > damageBenchmark * 1.25) {
    strengths.push(`High damage (${stats.avgDamagePerMin.toFixed(0)} DPM) - major threat in fights`);
    tips.push('Prioritize shutting them down in teamfights');
  } else if (stats.avgDamagePerMin < damageBenchmark * 0.7) {
    weaknesses.push(`Low damage (${stats.avgDamagePerMin.toFixed(0)} DPM) - not a teamfight threat`);
    tips.push('Focus their teammates who deal actual damage');
  }

  // ============ DAMAGE SHARE ============
  if (stats.avgDamageShare > 30) {
    strengths.push(`Team\'s primary carry (${stats.avgDamageShare.toFixed(0)}% damage share)`);
    tips.push('Shut them down and their team loses damage');
  } else if (stats.avgDamageShare < 15 && role !== 'UTILITY') {
    weaknesses.push(`Low damage share (${stats.avgDamageShare.toFixed(0)}%) - not pulling weight`);
  }

  // ============ EARLY GAME ============
  if (stats.firstBloodRate > 30) {
    strengths.push(`High first blood rate (${stats.firstBloodRate.toFixed(0)}%) - aggressive early`);
    tips.push('Expect level 1-3 aggression, respect their early power');
    tendencies.push('Will look for early all-ins and invades');
  } else if (stats.firstBloodRate < 8) {
    tendencies.push('Passive early - farm focus, not aggressive');
  }

  if (stats.firstTowerRate > 35) {
    strengths.push(`High first tower rate (${stats.firstTowerRate.toFixed(0)}%) - creates early pressure`);
    tendencies.push('Will push and look for early tower plates');
  }

  // ============ SOLO KILLS ============
  if (stats.avgSoloKills > 2) {
    strengths.push(`Frequent solo kills (${stats.avgSoloKills.toFixed(1)}/game) - strong 1v1`);
    tips.push('Don\'t take isolated 1v1s against this player');
    tendencies.push('Will look for solo outplays');
  } else if (stats.avgSoloKills < 0.5 && role !== 'UTILITY') {
    weaknesses.push('Rarely solo kills - not a 1v1 threat');
    tips.push('Safe to fight them 1v1');
  }

  // ============ TURRET DAMAGE ============
  if (stats.avgTurretDamage > 4000) {
    strengths.push(`High turret damage (${(stats.avgTurretDamage/1000).toFixed(1)}k avg) - splits well`);
    tendencies.push('Will look to split push and take towers');
    tips.push('Watch for split push, don\'t let them take towers free');
  }

  // ============ CONTROL WARDS ============
  if (stats.avgControlWards > 4) {
    strengths.push(`Buys control wards (${stats.avgControlWards.toFixed(1)}/game) - good vision control`);
  } else if (stats.avgControlWards < 1) {
    weaknesses.push(`Rarely buys control wards - poor vision investment`);
  }

  // ============ CC TIME ============
  if (stats.avgCCTime > 40) {
    strengths.push(`High CC output (${stats.avgCCTime.toFixed(0)}s avg) - strong setup`);
    tips.push('They provide engage - watch for CC chains');
  }

  // ============ MULTI KILLS ============
  if (stats.avgMultiKills > 1.5) {
    strengths.push(`Frequent multi-kills - pops off in teamfights`);
    tips.push('Focus them early in fights before they can snowball');
  }

  // ============ RECENT FORM ============
  if (recentForm.winStreak >= 3) {
    strengths.push(`On a ${recentForm.winStreak} game win streak - high confidence`);
    tendencies.push('Riding momentum, may play more confident/aggressive');
  } else if (recentForm.lossStreak >= 3) {
    weaknesses.push(`On a ${recentForm.lossStreak} game loss streak - may be tilted`);
    tips.push('They may be tilted - apply early pressure');
    tendencies.push('Possibly tilted, may make frustrated plays');
  }

  if (recentForm.trend === 'declining') {
    weaknesses.push('Recent performance declining - struggling lately');
  } else if (recentForm.trend === 'improving') {
    strengths.push('Performance trending upward - playing well recently');
  }

  // ============ CHAMPION POOL ANALYSIS ============
  if (championPool.length > 0) {
    const topChamp = championPool[0];

    if (topChamp.games >= 5 && topChamp.winRate > 60) {
      strengths.push(`${topChamp.championName} specialist (${topChamp.winRate.toFixed(0)}% WR over ${topChamp.games} games)`);
      tips.push(`Consider banning ${topChamp.championName} - their best pick`);
    }

    if (topChamp.games >= 5 && topChamp.winRate < 40) {
      weaknesses.push(`Losing on ${topChamp.championName} despite playing it often`);
    }

    // One-trick detection
    if (championPool.length >= 1 && championPool[0].games >= 6) {
      const totalGames = championPool.reduce((sum, c) => sum + c.games, 0);
      const mainChampRate = championPool[0].games / totalGames;

      if (mainChampRate > 0.6) {
        tendencies.push(`${championPool[0].championName} one-trick (${(mainChampRate * 100).toFixed(0)}% of games) - BAN IT`);
        tips.push(`Heavy ${championPool[0].championName} player - banning forces them off comfort`);
      }
    }

    // Champion diversity
    const playedChamps = championPool.filter(c => c.games >= 2).length;
    if (playedChamps >= 7) {
      tendencies.push('Deep champion pool - hard to ban out');
    } else if (playedChamps <= 2) {
      tendencies.push('Shallow pool - can be banned out easily');
    }
  }

  // ============ SUPPORT SPECIFIC ============
  if (role === 'UTILITY') {
    if (stats.avgHealing > 8000 || stats.avgShielding > 5000) {
      strengths.push('High heal/shield output - keeps team alive');
      tips.push('Build Grievous Wounds to cut their healing');
    }
  }

  // ============ DETAILED ANALYSIS ============
  const detailedAnalysis: DetailedAnalysis = {
    playstyle: stats.avgDeaths > 5.5 && stats.avgKills > 6 ? 'aggressive' :
               stats.avgDeaths < 4 && stats.avgKillParticipation < 55 ? 'passive' : 'balanced',
    lanePhase: stats.avgFirst10CS > 70 || stats.firstBloodRate > 25 ? 'strong' :
               stats.avgFirst10CS < 50 && stats.firstBloodRate < 10 ? 'weak' : 'average',
    teamfighting: stats.avgKillParticipation > 65 || stats.avgDamageShare > 28 ? 'strong' :
                  stats.avgKillParticipation < 45 ? 'weak' : 'average',
    objective_focus: stats.avgTurretDamage > 3500 || stats.avgObjectiveParticipation > 50 ? 'high' :
                     stats.avgTurretDamage < 1500 ? 'low' : 'average',
    consistency: stats.avgKDA > 2.5 && stats.avgDeaths < 5 ? 'consistent' :
                 stats.avgDeaths > 6.5 ? 'inconsistent' : 'average',
  };

  // Ensure at least one item in each category
  if (strengths.length === 0) {
    strengths.push('No standout strengths identified - average player');
  }
  if (weaknesses.length === 0) {
    weaknesses.push('No major weaknesses - well-rounded player');
  }
  if (tendencies.length === 0) {
    tendencies.push('Standard playstyle - adapts to game state');
  }
  if (tips.length === 0) {
    tips.push('Play your game - no specific exploits identified');
  }

  return { strengths, weaknesses, tendencies, tips, detailedAnalysis };
}

// ============================================
// BUILD SCOUTING REPORT
// ============================================

export function buildScoutingReport(
  account: Account,
  summoner: Summoner,
  leagues: LeagueEntry[],
  matches: Match[],
  currentChampionId?: number,
  isProPlayer: boolean = false,
  gridData?: ScoutingReport['gridData']
): ScoutingReport {
  const { championPool, stats, recentForm } = analyzeMatchHistory(matches, account.puuid);

  // Determine primary role
  const roleCounts: Record<string, number> = {};
  matches.forEach(m => {
    const participant = m.info.participants.find(p => p.puuid === account.puuid);
    if (participant?.teamPosition) {
      roleCounts[participant.teamPosition] = (roleCounts[participant.teamPosition] || 0) + 1;
    }
  });
  const mainRole = Object.entries(roleCounts)
    .sort((a, b) => b[1] - a[1])[0]?.[0];

  const { strengths, weaknesses, tendencies, tips, detailedAnalysis } = generateInsights(
    stats,
    championPool,
    recentForm,
    mainRole
  );

  // Get ranked info
  const soloQueue = leagues.find(l => l.queueType === 'RANKED_SOLO_5x5');
  const flexQueue = leagues.find(l => l.queueType === 'RANKED_FLEX_SR');
  const rankedInfo = soloQueue || flexQueue;

  let rank: ScoutingReport['rank'] = null;
  if (rankedInfo) {
    rank = {
      tier: rankedInfo.tier,
      division: rankedInfo.rank,
      lp: rankedInfo.leaguePoints,
      wins: rankedInfo.wins,
      losses: rankedInfo.losses,
      winRate: (rankedInfo.wins / (rankedInfo.wins + rankedInfo.losses)) * 100,
      hotStreak: rankedInfo.hotStreak,
    };
  }

  return {
    summoner: {
      puuid: account.puuid,
      gameName: account.gameName,
      tagLine: account.tagLine,
      profileIconId: summoner.profileIconId,
      summonerLevel: summoner.summonerLevel,
    },
    rank,
    championPool: championPool.slice(0, 10),
    stats,
    recentForm,
    strengths,
    weaknesses,
    tendencies,
    tips,
    detailedAnalysis,
    isProPlayer,
    gridData,
    currentChampion: currentChampionId ? {
      championId: currentChampionId,
      championName: getChampionNameById(currentChampionId),
    } : undefined,
  };
}

export { loadChampionData as initChampionData };
