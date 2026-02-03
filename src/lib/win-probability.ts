/**
 * Win Probability Calculator
 * 
 * Estimates win probability based on:
 * - Champion pro win rates
 * - Team composition matchups
 * - Draft advantages
 */

import { getChampionStats } from './tournament-db';
import { analyzeCompVsComp, CompVsCompAnalysis } from './comp-analysis';

export interface WinProbabilityResult {
  allyWinProbability: number;
  confidence: 'low' | 'medium' | 'high';
  factors: WinFactor[];
  compAnalysis: CompVsCompAnalysis;
}

export interface WinFactor {
  name: string;
  impact: number; // -10 to +10
  description: string;
}

export function calculateWinProbability(
  allyChampions: string[],
  enemyChampions: string[]
): WinProbabilityResult {
  const factors: WinFactor[] = [];
  let baseWinRate = 50; // Start at 50%
  
  // Factor 1: Average pro win rates
  const allyWinRates: number[] = [];
  const enemyWinRates: number[] = [];
  
  for (const champ of allyChampions) {
    const stats = getChampionStats(champ);
    if (stats && stats.gamesPlayed >= 10) {
      allyWinRates.push(stats.winRate);
    }
  }
  
  for (const champ of enemyChampions) {
    const stats = getChampionStats(champ);
    if (stats && stats.gamesPlayed >= 10) {
      enemyWinRates.push(stats.winRate);
    }
  }
  
  if (allyWinRates.length >= 3 && enemyWinRates.length >= 3) {
    const avgAlly = allyWinRates.reduce((a, b) => a + b, 0) / allyWinRates.length;
    const avgEnemy = enemyWinRates.reduce((a, b) => a + b, 0) / enemyWinRates.length;
    const diff = avgAlly - avgEnemy;
    
    // Each 1% difference in avg WR = ~0.5% win probability shift
    const impact = Math.round(diff * 0.5 * 10) / 10;
    baseWinRate += impact;
    
    factors.push({
      name: 'Pro Win Rates',
      impact: impact > 0 ? Math.min(impact, 5) : Math.max(impact, -5),
      description: `Ally avg: ${avgAlly.toFixed(1)}% vs Enemy avg: ${avgEnemy.toFixed(1)}%`,
    });
  }
  
  // Factor 2: Composition analysis
  const compAnalysis = analyzeCompVsComp(allyChampions, enemyChampions);
  
  let compImpact = 0;
  if (compAnalysis.advantage === 'ally') {
    compImpact = 3;
  } else if (compAnalysis.advantage === 'enemy') {
    compImpact = -3;
  }
  
  if (compImpact !== 0) {
    baseWinRate += compImpact;
    factors.push({
      name: 'Composition Advantage',
      impact: compImpact,
      description: compAnalysis.advantageReason,
    });
  }
  
  // Factor 3: Missing key elements
  if (compAnalysis.allyComp.missingElements.length > 0) {
    const penalty = -compAnalysis.allyComp.missingElements.length * 1.5;
    baseWinRate += penalty;
    factors.push({
      name: 'Missing Elements',
      impact: penalty,
      description: `Missing: ${compAnalysis.allyComp.missingElements.join(', ')}`,
    });
  }
  
  if (compAnalysis.enemyComp.missingElements.length > 0) {
    const bonus = compAnalysis.enemyComp.missingElements.length * 1.5;
    baseWinRate += bonus;
    factors.push({
      name: 'Enemy Missing Elements',
      impact: bonus,
      description: `They lack: ${compAnalysis.enemyComp.missingElements.join(', ')}`,
    });
  }
  
  // Factor 4: Scaling vs Early game
  const allyScaling = compAnalysis.allyComp.tagCounts.scaling;
  const enemyScaling = compAnalysis.enemyComp.tagCounts.scaling;
  const allyEarly = compAnalysis.allyComp.tagCounts.early;
  const enemyEarly = compAnalysis.enemyComp.tagCounts.early;
  
  // Scaling comps have slight edge in solo queue (games go longer)
  if (allyScaling >= 3 && enemyScaling <= 1) {
    baseWinRate += 2;
    factors.push({
      name: 'Scaling Advantage',
      impact: 2,
      description: 'Your team scales better - games often go late',
    });
  } else if (enemyScaling >= 3 && allyScaling <= 1) {
    baseWinRate -= 2;
    factors.push({
      name: 'Scaling Disadvantage',
      impact: -2,
      description: 'Enemy scales better - need to end early',
    });
  }
  
  // Factor 5: High win rate champions (meta picks)
  const metaPicks = allyChampions.filter(c => {
    const stats = getChampionStats(c);
    return stats && stats.winRate >= 53 && stats.gamesPlayed >= 30;
  });
  
  if (metaPicks.length >= 2) {
    baseWinRate += 2;
    factors.push({
      name: 'Meta Picks',
      impact: 2,
      description: `Strong meta champions: ${metaPicks.join(', ')}`,
    });
  }
  
  const enemyMetaPicks = enemyChampions.filter(c => {
    const stats = getChampionStats(c);
    return stats && stats.winRate >= 53 && stats.gamesPlayed >= 30;
  });
  
  if (enemyMetaPicks.length >= 2) {
    baseWinRate -= 2;
    factors.push({
      name: 'Enemy Meta Picks',
      impact: -2,
      description: `Enemy has meta champions: ${enemyMetaPicks.join(', ')}`,
    });
  }
  
  // Clamp win rate between 30-70% (draft alone can't guarantee wins)
  const finalWinRate = Math.max(30, Math.min(70, baseWinRate));
  
  // Determine confidence based on data availability
  let confidence: 'low' | 'medium' | 'high' = 'medium';
  if (allyWinRates.length >= 4 && enemyWinRates.length >= 4) {
    confidence = 'high';
  } else if (allyWinRates.length < 2 || enemyWinRates.length < 2) {
    confidence = 'low';
  }
  
  return {
    allyWinProbability: Math.round(finalWinRate * 10) / 10,
    confidence,
    factors,
    compAnalysis,
  };
}
