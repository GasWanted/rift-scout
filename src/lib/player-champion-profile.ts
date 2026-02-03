/**
 * Player-Champion Profile
 * 
 * THE KEY INSIGHT: Analysis of THIS PLAYER on THIS CHAMPION
 * Not generic champion advice. Not generic player tendencies.
 * SPECIFIC: "This Yone player dies at 3:20 to ganks, plays hyper-aggressive level 1"
 * 
 * Compared against GRID pro benchmarks for the same champion.
 */

import { Match, MatchParticipant, MatchTimeline, TimelineFrame, TimelineEvent } from './types';
import { getChampionStats } from './tournament-db';

export interface PlayerChampionProfile {
  // Identity
  playerName: string;
  puuid: string;
  champion: string;
  gamesOnChampion: number;
  
  // Core Stats vs Pro
  stats: {
    winRate: number;
    avgKda: number;
    avgKills: number;
    avgDeaths: number;
    avgAssists: number;
    avgCs: number;
    avgCsPerMin: number;
    avgDamagePerMin: number;
    avgVisionScore: number;
    avgGoldPerMin: number;
    // Comparison to pro
    proWinRate: number | null;
    proAvgKda: number | null;
    vsProRating: 'much-worse' | 'worse' | 'similar' | 'better' | 'much-better';
  };
  
  // Early Game Patterns (most exploitable)
  earlyGame: {
    firstBloodRate: number;           // % of games getting/giving FB
    firstBloodVictim: number;         // % of games DYING to FB
    avgFirstDeathTime: number | null; // Seconds - when do they typically die first?
    earlyDeathCause: string | null;   // "ganks" | "1v1" | "invade" | "dive"
    level1Aggression: 'passive' | 'normal' | 'aggressive';
    level3Aggression: 'passive' | 'normal' | 'aggressive';
    preLv6Deaths: number;             // Avg deaths before level 6
    csAt10: number;                   // Avg CS at 10 min
    csDiffAt10: number;               // Avg CS diff vs opponent at 10
    killsAt10: number;                // Avg kills by 10 min
  };
  
  // Trading Patterns
  trading: {
    tradesWon: number;                // % - estimated from kill/death timing
    tradesLost: number;
    allInTendency: 'never' | 'rare' | 'sometimes' | 'often' | 'always';
    overextends: boolean;             // Dies in enemy territory
    respectsGanks: boolean;           // Backs off when jungler missing
    flashUsage: 'aggressive' | 'defensive' | 'mixed';
  };
  
  // Teamfight Behavior
  teamfights: {
    killParticipation: number;
    positioning: 'frontline' | 'midline' | 'backline';
    targetSelection: 'carries' | 'frontline' | 'random';
    survives: number;                 // % teamfights they survive
    clutchFactor: number;             // Gets kills when low HP
  };
  
  // Exploitable Weaknesses
  weaknesses: string[];               // Specific, actionable
  
  // Their Strengths to Respect
  strengths: string[];
  
  // How to Beat Them (SPECIFIC to this player on this champ)
  counterplay: {
    inLane: string[];
    inTeamfights: string[];
    macro: string[];
  };
  
  // Comparison to Pro Play
  proBenchmark: {
    proAvgKda: number | null;
    proWinRate: number | null;
    proCsPerMin: number | null;
    proDpm: number | null;
    proKillParticipation: number | null;
    topProPlayers: string[];
    differenceFromPro: string[];      // Key gaps
  };
}

/**
 * Analyze a player's performance on a SPECIFIC champion
 */
export function buildPlayerChampionProfile(
  matches: Match[],
  timelines: (MatchTimeline | null)[],
  puuid: string,
  champion: string
): PlayerChampionProfile | null {
  // Filter to only games on this champion
  const relevantMatches = matches.filter(m => {
    const participant = m.info?.participants?.find(p => p.puuid === puuid);
    return participant?.championName?.toLowerCase() === champion.toLowerCase();
  });
  
  if (relevantMatches.length === 0) return null;
  
  const playerName = relevantMatches[0]?.info?.participants?.find(p => p.puuid === puuid)?.summonerName || 'Unknown';
  
  // Get pro benchmarks
  const proStats = getChampionStats(champion);
  
  // Aggregate stats
  let totalKills = 0, totalDeaths = 0, totalAssists = 0;
  let totalCs = 0, totalDamage = 0, totalVision = 0, totalGold = 0;
  let totalDuration = 0;
  let wins = 0;
  let firstBloods = 0, firstBloodDeaths = 0;
  let preLv6Deaths = 0;
  let earlyKills = 0;
  const firstDeathTimes: number[] = [];
  let highDeathGames = 0;
  let overextendDeaths = 0;
  let totalKillParticipation = 0;
  
  // Process each match
  for (let i = 0; i < relevantMatches.length; i++) {
    const match = relevantMatches[i];
    const timeline = timelines[i];
    const participant = match.info?.participants?.find(p => p.puuid === puuid);
    if (!participant) continue;
    
    const duration = match.info?.gameDuration || 0;
    totalDuration += duration;
    
    // Basic stats
    totalKills += participant.kills || 0;
    totalDeaths += participant.deaths || 0;
    totalAssists += participant.assists || 0;
    totalCs += (participant.totalMinionsKilled || 0) + (participant.neutralMinionsKilled || 0);
    totalDamage += participant.totalDamageDealtToChampions || 0;
    totalVision += participant.visionScore || 0;
    totalGold += participant.goldEarned || 0;
    
    if (participant.win) wins++;
    if (participant.firstBloodKill) firstBloods++;
    if (participant.firstBloodAssist) firstBloods++;
    
    // Check for high death games (overextending indicator)
    if ((participant.deaths || 0) >= 7) highDeathGames++;
    
    // Total team kills for KP calculation
    const teamId = participant.teamId;
    const teamKills = match.info?.participants
      ?.filter(p => p.teamId === teamId)
      ?.reduce((sum, p) => sum + (p.kills || 0), 0) || 1;
    const kp = teamKills > 0 ? ((participant.kills || 0) + (participant.assists || 0)) / teamKills : 0;
    totalKillParticipation += kp;
    
    // Timeline analysis for early game patterns
    if (timeline?.info?.frames) {
      analyzeTimeline(timeline, puuid, participant, (data) => {
        if (data.firstDeathTime !== null) {
          firstDeathTimes.push(data.firstDeathTime);
          if (data.firstDeathTime < 360) { // Before 6 min ≈ pre-lv6
            preLv6Deaths++;
          }
        }
        if (data.diedToGank) overextendDeaths++;
        if (data.firstBloodVictim) firstBloodDeaths++;
        earlyKills += data.killsBefore10;
      });
    }
  }
  
  const gamesOnChampion = relevantMatches.length;
  const avgDuration = totalDuration / gamesOnChampion;
  
  // Calculate averages
  const avgKills = totalKills / gamesOnChampion;
  const avgDeaths = totalDeaths / gamesOnChampion;
  const avgAssists = totalAssists / gamesOnChampion;
  const avgKda = totalDeaths > 0 ? (totalKills + totalAssists) / totalDeaths : totalKills + totalAssists;
  const avgCs = totalCs / gamesOnChampion;
  const avgCsPerMin = totalCs / (totalDuration / 60);
  const avgDpm = totalDamage / (totalDuration / 60);
  const avgVision = totalVision / gamesOnChampion;
  const avgGoldPerMin = totalGold / (totalDuration / 60);
  const winRate = Math.round((wins / gamesOnChampion) * 100);
  const killParticipation = Math.round((totalKillParticipation / gamesOnChampion) * 100);
  
  // Early game stats
  const avgFirstDeathTime = firstDeathTimes.length > 0 
    ? Math.round(firstDeathTimes.reduce((a, b) => a + b, 0) / firstDeathTimes.length)
    : null;
  const avgPreLv6Deaths = preLv6Deaths / gamesOnChampion;
  const avgKillsAt10 = earlyKills / gamesOnChampion;
  
  // Compare to pro
  let vsProRating: PlayerChampionProfile['stats']['vsProRating'] = 'similar';
  if (proStats) {
    const kdaDiff = avgKda - proStats.avgKda;
    const wrDiff = winRate - proStats.winRate;
    
    if (kdaDiff < -1.5 || wrDiff < -15) vsProRating = 'much-worse';
    else if (kdaDiff < -0.5 || wrDiff < -8) vsProRating = 'worse';
    else if (kdaDiff > 1.5 || wrDiff > 15) vsProRating = 'much-better';
    else if (kdaDiff > 0.5 || wrDiff > 8) vsProRating = 'better';
  }
  
  // Determine aggression levels
  const level1Aggression = avgKillsAt10 >= 3 ? 'aggressive' : avgKillsAt10 <= 1 ? 'passive' : 'normal';
  const level3Aggression = avgPreLv6Deaths >= 1.5 ? 'aggressive' : avgPreLv6Deaths <= 0.3 ? 'passive' : 'normal';
  
  // Trading patterns
  const overextends = highDeathGames / gamesOnChampion >= 0.3;
  const allInTendency = avgDeaths >= 7 && avgKills >= 8 ? 'always' :
                        avgDeaths >= 5 ? 'often' :
                        avgKills >= 6 ? 'sometimes' : 'rare';
  
  // Generate weaknesses (SPECIFIC and ACTIONABLE)
  const weaknesses: string[] = [];
  const strengths: string[] = [];
  
  if (avgFirstDeathTime && avgFirstDeathTime < 300) {
    weaknesses.push(`Dies early - avg first death at ${formatTime(avgFirstDeathTime)}, gank at this timing`);
  }
  if (firstBloodDeaths / gamesOnChampion >= 0.3) {
    weaknesses.push(`First blood victim ${Math.round((firstBloodDeaths / gamesOnChampion) * 100)}% of games - punish level 1-2`);
  }
  if (avgPreLv6Deaths >= 1.5) {
    weaknesses.push(`${avgPreLv6Deaths.toFixed(1)} deaths before level 6 avg - camp them early`);
  }
  if (overextends) {
    weaknesses.push('Overextends frequently - set up ganks when pushed');
  }
  if (avgDeaths >= 7) {
    weaknesses.push(`High deaths (${avgDeaths.toFixed(1)}/game) - will give shutdown gold`);
  }
  if (vsProRating === 'much-worse' || vsProRating === 'worse') {
    weaknesses.push(`Below pro level on ${champion} - ${avgKda.toFixed(1)} KDA vs ${proStats?.avgKda?.toFixed(1) || '?'} pro avg`);
  }
  if (killParticipation < 50) {
    weaknesses.push(`Low kill participation (${killParticipation}%) - doesn't help team`);
  }
  if (avgCsPerMin < 6) {
    weaknesses.push(`Poor CS (${avgCsPerMin.toFixed(1)}/min) - outfarm them`);
  }
  
  // Strengths
  if (winRate >= 60) {
    strengths.push(`High win rate on ${champion} (${winRate}%) - respect their experience`);
  }
  if (avgKda >= 4) {
    strengths.push(`Strong KDA (${avgKda.toFixed(1)}) - plays smart`);
  }
  if (firstBloods / gamesOnChampion >= 0.3) {
    strengths.push(`Gets first blood ${Math.round((firstBloods / gamesOnChampion) * 100)}% - careful early`);
  }
  if (avgKillsAt10 >= 3) {
    strengths.push('Aggressive early - respect their level 1-3');
  }
  if (killParticipation >= 70) {
    strengths.push(`High KP (${killParticipation}%) - always in fights`);
  }
  
  // Generate specific counterplay
  const counterplay = generateCounterplay(
    avgFirstDeathTime,
    avgPreLv6Deaths,
    overextends,
    level1Aggression,
    avgKda,
    killParticipation,
    champion
  );
  
  // Pro benchmark comparison
  const differenceFromPro: string[] = [];
  if (proStats) {
    if (avgKda < proStats.avgKda - 0.5) {
      differenceFromPro.push(`KDA ${(proStats.avgKda - avgKda).toFixed(1)} lower than pro avg`);
    }
    if (avgCsPerMin < (proStats.avgCsPerMin || 8) - 1) {
      differenceFromPro.push(`CS/min ${((proStats.avgCsPerMin || 8) - avgCsPerMin).toFixed(1)} lower than pro`);
    }
    if (winRate < proStats.winRate - 10) {
      differenceFromPro.push(`Win rate ${proStats.winRate - winRate}% lower than pro meta`);
    }
  }
  
  return {
    playerName,
    puuid,
    champion,
    gamesOnChampion,
    stats: {
      winRate,
      avgKda: Math.round(avgKda * 100) / 100,
      avgKills: Math.round(avgKills * 10) / 10,
      avgDeaths: Math.round(avgDeaths * 10) / 10,
      avgAssists: Math.round(avgAssists * 10) / 10,
      avgCs: Math.round(avgCs),
      avgCsPerMin: Math.round(avgCsPerMin * 10) / 10,
      avgDamagePerMin: Math.round(avgDpm),
      avgVisionScore: Math.round(avgVision),
      avgGoldPerMin: Math.round(avgGoldPerMin),
      proWinRate: proStats?.winRate || null,
      proAvgKda: proStats?.avgKda || null,
      vsProRating,
    },
    earlyGame: {
      firstBloodRate: Math.round((firstBloods / gamesOnChampion) * 100),
      firstBloodVictim: Math.round((firstBloodDeaths / gamesOnChampion) * 100),
      avgFirstDeathTime,
      earlyDeathCause: overextendDeaths > preLv6Deaths * 0.5 ? 'ganks' : '1v1',
      level1Aggression,
      level3Aggression,
      preLv6Deaths: Math.round(avgPreLv6Deaths * 10) / 10,
      csAt10: 0, // Would need timeline
      csDiffAt10: 0, // Would need timeline + opponent
      killsAt10: Math.round(avgKillsAt10 * 10) / 10,
    },
    trading: {
      tradesWon: 50, // Would need more detailed analysis
      tradesLost: 50,
      allInTendency,
      overextends,
      respectsGanks: !overextends,
      flashUsage: avgDeaths >= 6 ? 'aggressive' : 'defensive',
    },
    teamfights: {
      killParticipation,
      positioning: avgDeaths >= 5 ? 'frontline' : 'backline',
      targetSelection: 'carries', // Would need more data
      survives: Math.round((1 - (avgDeaths / 10)) * 100),
      clutchFactor: 50,
    },
    weaknesses,
    strengths,
    counterplay,
    proBenchmark: {
      proAvgKda: proStats?.avgKda || null,
      proWinRate: proStats?.winRate || null,
      proCsPerMin: proStats?.avgCsPerMin || null,
      proDpm: proStats?.avgDpm || null,
      proKillParticipation: proStats?.avgKillParticipation || null,
      topProPlayers: proStats?.topPlayers?.map(p => p.name) || [],
      differenceFromPro,
    },
  };
}

/**
 * Analyze timeline for early game patterns
 */
function analyzeTimeline(
  timeline: MatchTimeline,
  puuid: string,
  participant: MatchParticipant,
  callback: (data: {
    firstDeathTime: number | null;
    diedToGank: boolean;
    firstBloodVictim: boolean;
    killsBefore10: number;
  }) => void
) {
  let firstDeathTime: number | null = null;
  let diedToGank = false;
  let firstBloodVictim = false;
  let killsBefore10 = 0;
  
  // Find participantId from timeline's participant list using puuid
  const timelineParticipant = timeline.info?.participants?.find(p => p.puuid === puuid);
  const participantId = timelineParticipant?.participantId;
  
  if (!participantId) {
    callback({ firstDeathTime: null, diedToGank: false, firstBloodVictim: false, killsBefore10: 0 });
    return;
  }
  
  for (const frame of timeline.info?.frames || []) {
    const timestamp = frame.timestamp / 1000; // Convert to seconds
    
    for (const event of frame.events || []) {
      // Track deaths
      if (event.type === 'CHAMPION_KILL' && event.victimId === participantId) {
        if (firstDeathTime === null) {
          firstDeathTime = timestamp;
          // Check if multiple killers (gank indicator)
          if (event.assistingParticipantIds && event.assistingParticipantIds.length >= 1) {
            diedToGank = true;
          }
        }
        // First blood check
        if (timestamp < 180) { // Before 3 min
          firstBloodVictim = true;
        }
      }
      
      // Track kills before 10 min
      if (event.type === 'CHAMPION_KILL' && event.killerId === participantId && timestamp < 600) {
        killsBefore10++;
      }
    }
  }
  
  callback({ firstDeathTime, diedToGank, firstBloodVictim, killsBefore10 });
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function generateCounterplay(
  avgFirstDeathTime: number | null,
  avgPreLv6Deaths: number,
  overextends: boolean,
  aggression: 'passive' | 'normal' | 'aggressive',
  avgKda: number,
  kp: number,
  champion: string
): PlayerChampionProfile['counterplay'] {
  const inLane: string[] = [];
  const inTeamfights: string[] = [];
  const macro: string[] = [];
  
  // Lane counterplay
  if (avgFirstDeathTime && avgFirstDeathTime < 360) {
    inLane.push(`Gank at ${formatTime(avgFirstDeathTime)} - their avg first death timing`);
  }
  if (avgPreLv6Deaths >= 1.5) {
    inLane.push('Camp pre-6 - they die early consistently');
  }
  if (aggression === 'aggressive') {
    inLane.push('Bait their aggression, call jungler for counter');
  } else if (aggression === 'passive') {
    inLane.push('Push and roam - they won\'t punish');
  }
  if (overextends) {
    inLane.push('Let them push, set up ganks - they overextend');
  }
  if (avgKda < 2.5) {
    inLane.push('Trade aggressively - they don\'t trade well');
  }
  
  // Teamfight counterplay
  if (kp < 50) {
    inTeamfights.push('Force 5v5s - they don\'t participate');
  }
  if (avgKda >= 4) {
    inTeamfights.push('Focus them with CC - they\'re the carry');
  } else {
    inTeamfights.push('Ignore them, kill their teammates first');
  }
  
  // Macro counterplay
  if (overextends) {
    macro.push('Catch them in rotations - they push without vision');
  }
  if (kp < 50) {
    macro.push('Group and force - they\'ll be late to fights');
  }
  macro.push(`Deny ${champion}'s win condition based on their build`);
  
  return { inLane, inTeamfights, macro };
}

/**
 * Build profiles for all enemies on their current champions
 */
export async function buildAllEnemyProfiles(
  enemies: Array<{
    puuid: string;
    champion: string;
    matches: Match[];
    timelines: (MatchTimeline | null)[];
  }>
): Promise<Map<string, PlayerChampionProfile>> {
  const profiles = new Map<string, PlayerChampionProfile>();
  
  for (const enemy of enemies) {
    const profile = buildPlayerChampionProfile(
      enemy.matches,
      enemy.timelines,
      enemy.puuid,
      enemy.champion
    );
    if (profile) {
      profiles.set(enemy.champion, profile);
    }
  }
  
  return profiles;
}

export type { MatchTimeline, TimelineFrame, TimelineEvent };
