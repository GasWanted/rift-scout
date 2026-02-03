/**
 * Personal vs Pro Comparison
 * 
 * Compares a player's stats on a champion to pro benchmarks
 * and provides actionable improvement tips.
 */

import { getChampionStats } from './tournament-db';
import { Match } from './types';

export interface ProBenchmark {
  champion: string;
  proGames: number;
  proWinRate: number;
  proAvgKills: number;
  proAvgDeaths: number;
  proAvgAssists: number;
  proAvgKda: number;
  proAvgCs: number;
  proAvgCsPerMin: number;
  proAvgVision: number;
  proAvgKillParticipation: number;
}

export interface PersonalStats {
  champion: string;
  games: number;
  winRate: number;
  avgKills: number;
  avgDeaths: number;
  avgAssists: number;
  avgKda: number;
  avgCs: number;
  avgCsPerMin: number;
  avgVision: number;
  avgKillParticipation: number;
  avgGameLength: number;
}

export interface ComparisonResult {
  champion: string;
  personalStats: PersonalStats;
  proBenchmark: ProBenchmark | null;
  comparison: StatComparison[];
  overallRating: 'below' | 'average' | 'above' | 'exceptional';
  improvementTips: string[];
  strengths: string[];
}

export interface StatComparison {
  stat: string;
  personal: number;
  pro: number;
  diff: number;
  diffPercent: number;
  rating: 'poor' | 'below' | 'average' | 'above' | 'excellent';
  tip?: string;
}

function getRating(diffPercent: number, higherIsBetter: boolean): StatComparison['rating'] {
  const adjusted = higherIsBetter ? diffPercent : -diffPercent;
  
  if (adjusted >= 20) return 'excellent';
  if (adjusted >= 5) return 'above';
  if (adjusted >= -10) return 'average';
  if (adjusted >= -25) return 'below';
  return 'poor';
}

export function extractPersonalStats(
  matches: Match[],
  championName: string,
  puuid: string
): PersonalStats | null {
  // Filter matches for this champion
  const championMatches = matches.filter(m => {
    const participant = m.info.participants.find(p => p.puuid === puuid);
    return participant?.championName?.toLowerCase() === championName.toLowerCase();
  });
  
  if (championMatches.length === 0) return null;
  
  let totalKills = 0;
  let totalDeaths = 0;
  let totalAssists = 0;
  let totalCs = 0;
  let totalVision = 0;
  let totalKillParticipation = 0;
  let totalGameLength = 0;
  let wins = 0;
  
  for (const match of championMatches) {
    const participant = match.info.participants.find(p => p.puuid === puuid);
    if (!participant) continue;
    
    totalKills += participant.kills || 0;
    totalDeaths += participant.deaths || 0;
    totalAssists += participant.assists || 0;
    totalCs += (participant.totalMinionsKilled || 0) + (participant.neutralMinionsKilled || 0);
    totalVision += participant.visionScore || 0;
    
    // Calculate kill participation
    const teamKills = match.info.participants
      .filter(p => p.teamId === participant.teamId)
      .reduce((sum, p) => sum + (p.kills || 0), 0);
    if (teamKills > 0) {
      totalKillParticipation += ((participant.kills || 0) + (participant.assists || 0)) / teamKills;
    }
    
    totalGameLength += match.info.gameDuration || 0;
    if (participant.win) wins++;
  }
  
  const n = championMatches.length;
  const avgGameMinutes = (totalGameLength / n) / 60;
  
  const avgKills = totalKills / n;
  const avgDeaths = totalDeaths / n;
  const avgAssists = totalAssists / n;
  
  return {
    champion: championName,
    games: n,
    winRate: Math.round((wins / n) * 100 * 10) / 10,
    avgKills: Math.round(avgKills * 10) / 10,
    avgDeaths: Math.round(avgDeaths * 10) / 10,
    avgAssists: Math.round(avgAssists * 10) / 10,
    avgKda: avgDeaths > 0 
      ? Math.round(((avgKills + avgAssists) / avgDeaths) * 100) / 100
      : Math.round((avgKills + avgAssists) * 100) / 100,
    avgCs: Math.round(totalCs / n),
    avgCsPerMin: avgGameMinutes > 0 
      ? Math.round((totalCs / n / avgGameMinutes) * 10) / 10
      : 0,
    avgVision: Math.round(totalVision / n),
    avgKillParticipation: Math.round((totalKillParticipation / n) * 100),
    avgGameLength: Math.round(avgGameMinutes),
  };
}

export function compareToProBenchmark(
  personalStats: PersonalStats
): ComparisonResult {
  const proStats = getChampionStats(personalStats.champion);
  
  const comparison: StatComparison[] = [];
  const improvementTips: string[] = [];
  const strengths: string[] = [];
  
  if (!proStats) {
    return {
      champion: personalStats.champion,
      personalStats,
      proBenchmark: null,
      comparison: [],
      overallRating: 'average',
      improvementTips: ['No pro data available for comparison'],
      strengths: [],
    };
  }
  
  const proBenchmark: ProBenchmark = {
    champion: proStats.champion,
    proGames: proStats.gamesPlayed,
    proWinRate: proStats.winRate,
    proAvgKills: proStats.avgKills,
    proAvgDeaths: proStats.avgDeaths,
    proAvgAssists: proStats.avgAssists,
    proAvgKda: proStats.avgKda,
    proAvgCs: 0, // Not tracked in current schema
    proAvgCsPerMin: proStats.avgCsPerMin,
    proAvgVision: proStats.avgVision,
    proAvgKillParticipation: proStats.avgKillParticipation,
  };
  
  // KDA comparison
  const kdaDiff = personalStats.avgKda - proBenchmark.proAvgKda;
  const kdaDiffPercent = proBenchmark.proAvgKda > 0 
    ? (kdaDiff / proBenchmark.proAvgKda) * 100 
    : 0;
  const kdaRating = getRating(kdaDiffPercent, true);
  
  comparison.push({
    stat: 'KDA',
    personal: personalStats.avgKda,
    pro: proBenchmark.proAvgKda,
    diff: Math.round(kdaDiff * 100) / 100,
    diffPercent: Math.round(kdaDiffPercent),
    rating: kdaRating,
    tip: kdaRating === 'poor' || kdaRating === 'below'
      ? 'Focus on dying less - trade 1-for-1 is rarely worth it'
      : undefined,
  });
  
  if (kdaRating === 'excellent' || kdaRating === 'above') {
    strengths.push('Strong KDA management');
  } else if (kdaRating === 'poor' || kdaRating === 'below') {
    improvementTips.push(`KDA ${personalStats.avgKda} vs pro ${proBenchmark.proAvgKda} - focus on positioning and not overchasing`);
  }
  
  // Deaths comparison (lower is better)
  const deathsDiff = personalStats.avgDeaths - proBenchmark.proAvgDeaths;
  const deathsDiffPercent = proBenchmark.proAvgDeaths > 0
    ? (deathsDiff / proBenchmark.proAvgDeaths) * 100
    : 0;
  const deathsRating = getRating(deathsDiffPercent, false);
  
  comparison.push({
    stat: 'Deaths',
    personal: personalStats.avgDeaths,
    pro: proBenchmark.proAvgDeaths,
    diff: Math.round(deathsDiff * 10) / 10,
    diffPercent: Math.round(deathsDiffPercent),
    rating: deathsRating,
    tip: deathsRating === 'poor' || deathsRating === 'below'
      ? 'You die too often - review your deaths and identify patterns'
      : undefined,
  });
  
  if (deathsRating === 'poor') {
    improvementTips.push(`${personalStats.avgDeaths} deaths/game is too high. Pros average ${proBenchmark.proAvgDeaths}. Watch your replays.`);
  }
  
  // CS/min comparison (if available)
  if (proBenchmark.proAvgCsPerMin > 0 && personalStats.avgCsPerMin > 0) {
    const csDiff = personalStats.avgCsPerMin - proBenchmark.proAvgCsPerMin;
    const csDiffPercent = (csDiff / proBenchmark.proAvgCsPerMin) * 100;
    const csRating = getRating(csDiffPercent, true);
    
    comparison.push({
      stat: 'CS/min',
      personal: personalStats.avgCsPerMin,
      pro: proBenchmark.proAvgCsPerMin,
      diff: Math.round(csDiff * 10) / 10,
      diffPercent: Math.round(csDiffPercent),
      rating: csRating,
      tip: csRating === 'poor' || csRating === 'below'
        ? 'Practice last-hitting in practice tool - CS is free gold'
        : undefined,
    });
    
    if (csRating === 'excellent' || csRating === 'above') {
      strengths.push('Excellent CS fundamentals');
    } else if (csRating === 'poor') {
      improvementTips.push(`${personalStats.avgCsPerMin} CS/min is low. Pros hit ${proBenchmark.proAvgCsPerMin}. You're missing ~${Math.round((proBenchmark.proAvgCsPerMin - personalStats.avgCsPerMin) * personalStats.avgGameLength * 20)} gold per game.`);
    }
  }
  
  // Kill participation
  if (proBenchmark.proAvgKillParticipation > 0) {
    const kpDiff = personalStats.avgKillParticipation - proBenchmark.proAvgKillParticipation;
    const kpDiffPercent = (kpDiff / proBenchmark.proAvgKillParticipation) * 100;
    const kpRating = getRating(kpDiffPercent, true);
    
    comparison.push({
      stat: 'Kill Participation',
      personal: personalStats.avgKillParticipation,
      pro: proBenchmark.proAvgKillParticipation,
      diff: Math.round(kpDiff),
      diffPercent: Math.round(kpDiffPercent),
      rating: kpRating,
      tip: kpRating === 'poor' || kpRating === 'below'
        ? 'Join more fights - watch minimap for skirmishes'
        : undefined,
    });
    
    if (kpRating === 'poor' || kpRating === 'below') {
      improvementTips.push(`${personalStats.avgKillParticipation}% KP is low. You're missing team fights.`);
    }
  }
  
  // Win rate comparison
  const wrDiff = personalStats.winRate - proBenchmark.proWinRate;
  comparison.push({
    stat: 'Win Rate',
    personal: personalStats.winRate,
    pro: proBenchmark.proWinRate,
    diff: Math.round(wrDiff * 10) / 10,
    diffPercent: Math.round(wrDiff),
    rating: wrDiff >= 5 ? 'excellent' : wrDiff >= 0 ? 'above' : wrDiff >= -5 ? 'average' : wrDiff >= -10 ? 'below' : 'poor',
  });
  
  // Calculate overall rating
  const ratings = comparison.map(c => c.rating);
  const ratingScores = { excellent: 2, above: 1, average: 0, below: -1, poor: -2 };
  const avgScore = ratings.reduce((sum, r) => sum + ratingScores[r], 0) / ratings.length;
  
  let overallRating: ComparisonResult['overallRating'] = 'average';
  if (avgScore >= 1) overallRating = 'exceptional';
  else if (avgScore >= 0.3) overallRating = 'above';
  else if (avgScore >= -0.5) overallRating = 'average';
  else overallRating = 'below';
  
  // Add general tips based on role (simplified)
  if (improvementTips.length === 0 && overallRating !== 'exceptional') {
    improvementTips.push('Review your deaths - most games are lost by dying at wrong times');
    improvementTips.push('Track your CS at 10 min - aim for 80+ in lane');
  }
  
  return {
    champion: personalStats.champion,
    personalStats,
    proBenchmark,
    comparison,
    overallRating,
    improvementTips: improvementTips.slice(0, 5),
    strengths: strengths.slice(0, 3),
  };
}

export function compareAllChampions(
  matches: Match[],
  puuid: string,
  minGames: number = 3
): ComparisonResult[] {
  // Group matches by champion
  const championGames: Record<string, Match[]> = {};
  
  for (const match of matches) {
    const participant = match.info.participants.find(p => p.puuid === puuid);
    if (!participant?.championName) continue;
    
    const champ = participant.championName;
    if (!championGames[champ]) championGames[champ] = [];
    championGames[champ].push(match);
  }
  
  // Compare each champion with enough games
  const results: ComparisonResult[] = [];
  
  for (const [champion, champMatches] of Object.entries(championGames)) {
    if (champMatches.length < minGames) continue;
    
    const personalStats = extractPersonalStats(champMatches, champion, puuid);
    if (!personalStats) continue;
    
    results.push(compareToProBenchmark(personalStats));
  }
  
  // Sort by games played
  return results.sort((a, b) => b.personalStats.games - a.personalStats.games);
}
