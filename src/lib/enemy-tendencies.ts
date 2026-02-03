/**
 * Enemy Tendencies Analysis
 * 
 * Analyzes a player's match history to identify patterns and tendencies:
 * - Champion pool and comfort picks
 * - Playstyle (aggressive vs passive)
 * - Role performance
 * - Recent form
 */

import { Match } from './types';

export interface PlayerTendencies {
  puuid: string;
  summonerName: string;
  gamesAnalyzed: number;
  
  // Champion pool
  championPool: ChampionPoolEntry[];
  mostPlayedChampion: string;
  oneTricker: boolean;
  championPoolSize: number; // Unique champs in recent games
  
  // Playstyle indicators
  playstyle: {
    aggression: 'passive' | 'balanced' | 'aggressive' | 'hyper-aggressive';
    aggressionScore: number; // 0-100
    earlyGameOriented: boolean;
    teamfighter: boolean;
    splitpusher: boolean;
  };
  
  // Performance patterns
  performance: {
    recentForm: 'cold' | 'normal' | 'hot' | 'on-fire';
    winStreak: number;
    lossStreak: number;
    last5WinRate: number;
    last10WinRate: number;
    avgKda: number;
    deathsPerGame: number;
    tilted: boolean; // Multiple losses in a row with high deaths
  };
  
  // Role analysis (for junglers especially)
  rolePatterns: RolePattern[];
  
  // Predictable behaviors
  tendencies: string[];
  
  // Warnings for opponent
  warnings: string[];
}

export interface ChampionPoolEntry {
  champion: string;
  games: number;
  wins: number;
  winRate: number;
  avgKda: number;
  isComfortPick: boolean;
}

export interface RolePattern {
  pattern: string;
  frequency: number; // 0-100
  description: string;
}

function getRole(participant: {
  teamPosition?: string;
  individualPosition?: string;
  lane?: string;
  role?: string;
}): string {
  // Try multiple fields to determine role
  if (participant.teamPosition && participant.teamPosition !== 'Invalid') {
    return participant.teamPosition.toUpperCase();
  }
  if (participant.individualPosition && participant.individualPosition !== 'Invalid') {
    return participant.individualPosition.toUpperCase();
  }
  return participant.lane?.toUpperCase() || 'UNKNOWN';
}

export function analyzePlayerTendencies(
  matches: Match[],
  puuid: string
): PlayerTendencies | null {
  if (!matches || matches.length === 0) return null;
  
  // Get summoner name from first match
  const firstParticipant = matches[0]?.info?.participants?.find(p => p.puuid === puuid);
  const summonerName = firstParticipant?.summonerName || 'Unknown';
  
  // Champion pool analysis
  const championStats: Record<string, {
    games: number;
    wins: number;
    kills: number;
    deaths: number;
    assists: number;
  }> = {};
  
  let totalKills = 0;
  let totalDeaths = 0;
  let totalAssists = 0;
  let recentWins = 0;
  let consecutiveWins = 0;
  let consecutiveLosses = 0;
  let currentStreak = 0;
  let streakIsWins = true;
  let earlyKillGames = 0;
  let highDeathGames = 0;
  let validGames = 0;
  
  // Sort matches by game creation (newest first)
  const sortedMatches = [...matches].sort((a, b) => 
    (b.info?.gameCreation || 0) - (a.info?.gameCreation || 0)
  );
  
  for (let i = 0; i < sortedMatches.length; i++) {
    const match = sortedMatches[i];
    const participant = match?.info?.participants?.find(p => p.puuid === puuid);
    if (!participant) continue;
    
    validGames++;
    const champ = participant.championName || 'Unknown';
    const won = participant.win;
    const kills = participant.kills || 0;
    const deaths = participant.deaths || 0;
    const assists = participant.assists || 0;
    
    // Track champion stats
    if (!championStats[champ]) {
      championStats[champ] = { games: 0, wins: 0, kills: 0, deaths: 0, assists: 0 };
    }
    championStats[champ].games++;
    if (won) championStats[champ].wins++;
    championStats[champ].kills += kills;
    championStats[champ].deaths += deaths;
    championStats[champ].assists += assists;
    
    // Track totals
    totalKills += kills;
    totalDeaths += deaths;
    totalAssists += assists;
    
    // Track recent form (last 5, last 10)
    if (i < 5 && won) recentWins++;
    if (i < 10 && won) recentWins++;
    
    // Track streaks (for most recent games)
    if (i === 0) {
      streakIsWins = won;
      currentStreak = 1;
    } else if ((won && streakIsWins) || (!won && !streakIsWins)) {
      currentStreak++;
    }
    
    // Track aggressive play
    if (kills >= 3 && (match.info?.gameDuration || 0) < 1200) { // 3+ kills before 20 min
      earlyKillGames++;
    }
    
    // Track dying a lot
    if (deaths >= 7) {
      highDeathGames++;
    }
  }
  
  if (validGames === 0) return null;
  
  // Build champion pool
  const championPool: ChampionPoolEntry[] = Object.entries(championStats)
    .map(([champion, stats]) => ({
      champion,
      games: stats.games,
      wins: stats.wins,
      winRate: Math.round((stats.wins / stats.games) * 100),
      avgKda: stats.deaths > 0 
        ? Math.round(((stats.kills + stats.assists) / stats.deaths) * 100) / 100
        : stats.kills + stats.assists,
      isComfortPick: stats.games >= 3 && (stats.wins / stats.games) >= 0.5,
    }))
    .sort((a, b) => b.games - a.games);
  
  const mostPlayedChampion = championPool[0]?.champion || 'Unknown';
  const oneTricker = championPool[0]?.games >= validGames * 0.5;
  const championPoolSize = championPool.length;
  
  // Calculate aggression score
  const avgKillsPerGame = totalKills / validGames;
  const avgDeathsPerGame = totalDeaths / validGames;
  const earlyGameRatio = earlyKillGames / validGames;
  
  let aggressionScore = 50;
  aggressionScore += (avgKillsPerGame - 5) * 5; // +5 per kill above 5
  aggressionScore += earlyGameRatio * 20; // +20 if always getting early kills
  aggressionScore -= (avgDeathsPerGame > 6 ? 10 : 0); // Penalize if dying too much
  aggressionScore = Math.max(0, Math.min(100, aggressionScore));
  
  let aggression: PlayerTendencies['playstyle']['aggression'] = 'balanced';
  if (aggressionScore >= 75) aggression = 'hyper-aggressive';
  else if (aggressionScore >= 60) aggression = 'aggressive';
  else if (aggressionScore <= 35) aggression = 'passive';
  
  // Determine recent form
  consecutiveWins = streakIsWins ? currentStreak : 0;
  consecutiveLosses = !streakIsWins ? currentStreak : 0;
  
  const last5WinRate = Math.round((recentWins / Math.min(5, validGames)) * 100);
  const last10WinRate = Math.round((recentWins / Math.min(10, validGames)) * 100);
  
  let recentForm: PlayerTendencies['performance']['recentForm'] = 'normal';
  if (consecutiveWins >= 4) recentForm = 'on-fire';
  else if (consecutiveWins >= 2 || last5WinRate >= 80) recentForm = 'hot';
  else if (consecutiveLosses >= 3 || last5WinRate <= 20) recentForm = 'cold';
  
  const tilted = consecutiveLosses >= 2 && avgDeathsPerGame >= 7;
  
  // Build tendencies and warnings
  const tendencies: string[] = [];
  const warnings: string[] = [];
  
  if (oneTricker) {
    tendencies.push(`One-tricks ${mostPlayedChampion} - knows all matchups`);
    warnings.push(`Experienced on ${mostPlayedChampion} - respect their champion knowledge`);
  }
  
  if (aggression === 'hyper-aggressive' || aggression === 'aggressive') {
    tendencies.push('Aggressive early player - expects to fight');
    warnings.push('Will likely look for early trades/all-ins');
  } else if (aggression === 'passive') {
    tendencies.push('Passive laner - farms and scales');
  }
  
  if (earlyGameRatio >= 0.4) {
    tendencies.push('Strong early game - gets leads before 15 min');
    warnings.push('Track them early - they spike fast');
  }
  
  if (tilted) {
    tendencies.push('Possibly tilted - on a loss streak with high deaths');
    warnings.push('May make desperate plays');
  }
  
  if (recentForm === 'on-fire' || recentForm === 'hot') {
    tendencies.push('On a hot streak - playing confidently');
    warnings.push('Playing with momentum - don\'t underestimate');
  } else if (recentForm === 'cold') {
    tendencies.push('Cold streak - may be tilted or trying new things');
  }
  
  if (avgDeathsPerGame >= 7) {
    tendencies.push('Dies frequently - can be punished');
  }
  
  if (championPoolSize <= 3) {
    tendencies.push('Small champion pool - predictable picks');
  } else if (championPoolSize >= 8) {
    tendencies.push('Large champion pool - flexible player');
  }
  
  // Role patterns (simplified)
  const rolePatterns: RolePattern[] = [];
  
  if (aggression === 'aggressive' || aggression === 'hyper-aggressive') {
    rolePatterns.push({
      pattern: 'early_aggression',
      frequency: Math.round(aggressionScore),
      description: 'Looks for early fights and trades',
    });
  }
  
  if (highDeathGames / validGames >= 0.3) {
    rolePatterns.push({
      pattern: 'overextends',
      frequency: Math.round((highDeathGames / validGames) * 100),
      description: 'Tends to overextend and die',
    });
  }
  
  return {
    puuid,
    summonerName,
    gamesAnalyzed: validGames,
    championPool: championPool.slice(0, 5),
    mostPlayedChampion,
    oneTricker,
    championPoolSize,
    playstyle: {
      aggression,
      aggressionScore: Math.round(aggressionScore),
      earlyGameOriented: earlyGameRatio >= 0.3,
      teamfighter: true, // Would need more data to determine
      splitpusher: false, // Would need more data
    },
    performance: {
      recentForm,
      winStreak: consecutiveWins,
      lossStreak: consecutiveLosses,
      last5WinRate,
      last10WinRate,
      avgKda: totalDeaths > 0 
        ? Math.round(((totalKills + totalAssists) / totalDeaths) * 100) / 100
        : totalKills + totalAssists,
      deathsPerGame: Math.round(avgDeathsPerGame * 10) / 10,
      tilted,
    },
    rolePatterns,
    tendencies: tendencies.slice(0, 5),
    warnings: warnings.slice(0, 3),
  };
}

export function analyzeMultiplePlayers(
  playerMatches: Array<{ puuid: string; matches: Match[] }>
): Map<string, PlayerTendencies> {
  const results = new Map<string, PlayerTendencies>();
  
  for (const { puuid, matches } of playerMatches) {
    const tendencies = analyzePlayerTendencies(matches, puuid);
    if (tendencies) {
      results.set(puuid, tendencies);
    }
  }
  
  return results;
}
