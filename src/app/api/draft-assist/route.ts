import { NextRequest, NextResponse } from 'next/server';
import { getChampionStats, getMatchups, getTopChampions } from '@/lib/tournament-db';
import { analyzeCompVsComp, getChampionTags, CompAnalysis } from '@/lib/comp-analysis';
import { calculateWinProbability, WinProbabilityResult } from '@/lib/win-probability';

/**
 * Draft Assistant API
 * 
 * Provides pick/ban recommendations based on:
 * - Current draft state
 * - Pro meta data
 * - Team composition analysis
 * - Matchup data
 * 
 * Usage:
 *   GET /api/draft-assist?allyPicks=Jinx,Thresh&enemyPicks=Zed,Leona&allyBans=Corki&enemyBans=Jarvan
 */

interface DraftRecommendation {
  champion: string;
  score: number;
  reasons: string[];
  proWinRate: number | null;
  proGames: number;
  counters: string[];
  synergies: string[];
}

interface BanRecommendation {
  champion: string;
  score: number;
  reasons: string[];
  proWinRate: number | null;
  proGames: number;
  threatLevel: 'low' | 'medium' | 'high' | 'critical';
}

interface DraftState {
  allyPicks: string[];
  enemyPicks: string[];
  allyBans: string[];
  enemyBans: string[];
  availableChampions: string[];
}

interface DraftAssistResponse {
  draftState: DraftState;
  
  // Pick recommendations
  recommendedPicks: DraftRecommendation[];
  
  // Ban recommendations
  recommendedBans: BanRecommendation[];
  
  // Current comp analysis (if picks exist)
  allyCompAnalysis: CompAnalysis | null;
  enemyCompAnalysis: CompAnalysis | null;
  
  // Win probability (if both teams have picks)
  winProbability: WinProbabilityResult | null;
  
  // What your team needs
  teamNeeds: string[];
  
  // Warnings about enemy comp
  enemyThreats: string[];
}

function getAllChampions(): string[] {
  const top = getTopChampions(200);
  return top.map(c => c.champion);
}

function getPickRecommendations(
  draftState: DraftState,
  limit: number = 5
): DraftRecommendation[] {
  const { allyPicks, enemyPicks, allyBans, enemyBans, availableChampions } = draftState;
  const recommendations: DraftRecommendation[] = [];
  
  // Analyze what ally comp needs
  const allyComp = allyPicks.length > 0 
    ? analyzeCompVsComp(allyPicks, enemyPicks.length > 0 ? enemyPicks : ['Placeholder'])
    : null;
  
  const missingElements = allyComp?.allyComp.missingElements || [];
  
  for (const champion of availableChampions) {
    const stats = getChampionStats(champion);
    if (!stats || stats.gamesPlayed < 10) continue;
    
    let score = stats.winRate; // Base score is pro win rate
    const reasons: string[] = [];
    const counters: string[] = [];
    const synergies: string[] = [];
    
    // Bonus for high win rate
    if (stats.winRate >= 53) {
      score += 5;
      reasons.push(`Strong meta pick (${stats.winRate}% WR)`);
    }
    
    // Bonus for filling team needs
    const tags = getChampionTags(champion);
    for (const need of missingElements) {
      if (tags.includes(need as any)) {
        score += 8;
        reasons.push(`Fills team need: ${need}`);
        break;
      }
    }
    
    // Check matchups against enemy picks
    const matchups = getMatchups(champion);
    for (const enemy of enemyPicks) {
      const goodMatchup = matchups.goodMatchups.find(m => 
        m.opponent.toLowerCase() === enemy.toLowerCase()
      );
      const badMatchup = matchups.badMatchups.find(m =>
        m.opponent.toLowerCase() === enemy.toLowerCase()
      );
      
      if (goodMatchup && goodMatchup.games >= 3) {
        score += 5;
        counters.push(`${enemy} (${goodMatchup.winRate}% WR)`);
        reasons.push(`Counters ${enemy}`);
      } else if (badMatchup && badMatchup.games >= 3) {
        score -= 7;
        reasons.push(`Weak into ${enemy}`);
      }
    }
    
    // Check synergies with ally picks
    for (const ally of allyPicks) {
      const allyTags = getChampionTags(ally);
      
      // Engage + Follow-up synergy
      if (allyTags.includes('engage') && tags.includes('burst')) {
        score += 3;
        synergies.push(`Burst follows ${ally} engage`);
      }
      // Peel + Scaling synergy
      if (tags.includes('peel') && allyTags.includes('scaling')) {
        score += 3;
        synergies.push(`Protects ${ally}`);
      }
      // AoE combos
      if (allyTags.includes('aoe') && tags.includes('aoe')) {
        score += 2;
        synergies.push(`AoE combo with ${ally}`);
      }
    }
    
    recommendations.push({
      champion,
      score: Math.round(score * 10) / 10,
      reasons: reasons.slice(0, 3),
      proWinRate: stats.winRate,
      proGames: stats.gamesPlayed,
      counters: counters.slice(0, 2),
      synergies: synergies.slice(0, 2),
    });
  }
  
  // Sort by score and return top picks
  return recommendations
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

function getBanRecommendations(
  draftState: DraftState,
  limit: number = 5
): BanRecommendation[] {
  const { allyPicks, allyBans, enemyBans, availableChampions } = draftState;
  const recommendations: BanRecommendation[] = [];
  
  // Get meta threats
  const allChampions = getTopChampions(50);
  
  for (const champ of allChampions) {
    // Skip already banned
    if (allyBans.includes(champ.champion) || enemyBans.includes(champ.champion)) continue;
    if (!availableChampions.includes(champ.champion)) continue;
    
    const stats = getChampionStats(champ.champion);
    if (!stats || stats.gamesPlayed < 20) continue;
    
    let score = 0;
    const reasons: string[] = [];
    let threatLevel: BanRecommendation['threatLevel'] = 'low';
    
    // High win rate = ban worthy
    if (stats.winRate >= 54) {
      score += 20;
      reasons.push(`Dominant win rate: ${stats.winRate}%`);
      threatLevel = 'high';
    } else if (stats.winRate >= 52) {
      score += 10;
      reasons.push(`Strong win rate: ${stats.winRate}%`);
      threatLevel = 'medium';
    }
    
    // High pick rate = meta threat
    if (stats.gamesPlayed >= 100) {
      score += 10;
      reasons.push(`High priority pick (${stats.gamesPlayed} games)`);
      if (threatLevel === 'high') threatLevel = 'critical';
      else if (threatLevel === 'low') threatLevel = 'medium';
    }
    
    // Check if it counters our picks
    const matchups = getMatchups(champ.champion);
    for (const ally of allyPicks) {
      const countersUs = matchups.goodMatchups.find(m =>
        m.opponent.toLowerCase() === ally.toLowerCase() && m.games >= 3
      );
      if (countersUs) {
        score += 15;
        reasons.push(`Counters your ${ally}`);
        threatLevel = threatLevel === 'low' ? 'medium' : threatLevel === 'medium' ? 'high' : 'critical';
      }
    }
    
    recommendations.push({
      champion: champ.champion,
      score: Math.round(score * 10) / 10,
      reasons: reasons.slice(0, 3),
      proWinRate: stats.winRate,
      proGames: stats.gamesPlayed,
      threatLevel,
    });
  }
  
  return recommendations
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  
  // Parse draft state from query params
  const allyPicks = searchParams.get('allyPicks')?.split(',').filter(Boolean) || [];
  const enemyPicks = searchParams.get('enemyPicks')?.split(',').filter(Boolean) || [];
  const allyBans = searchParams.get('allyBans')?.split(',').filter(Boolean) || [];
  const enemyBans = searchParams.get('enemyBans')?.split(',').filter(Boolean) || [];
  
  // Get all available champions (not picked or banned)
  const allChamps = getAllChampions();
  const unavailable = new Set([...allyPicks, ...enemyPicks, ...allyBans, ...enemyBans].map(c => c.toLowerCase()));
  const availableChampions = allChamps.filter(c => !unavailable.has(c.toLowerCase()));
  
  const draftState: DraftState = {
    allyPicks,
    enemyPicks,
    allyBans,
    enemyBans,
    availableChampions,
  };
  
  // Get recommendations
  const recommendedPicks = getPickRecommendations(draftState, 8);
  const recommendedBans = getBanRecommendations(draftState, 5);
  
  // Analyze comps if picks exist
  let allyCompAnalysis: CompAnalysis | null = null;
  let enemyCompAnalysis: CompAnalysis | null = null;
  let winProbability: WinProbabilityResult | null = null;
  
  if (allyPicks.length >= 2) {
    const analysis = analyzeCompVsComp(
      allyPicks,
      enemyPicks.length > 0 ? enemyPicks : ['Placeholder']
    );
    allyCompAnalysis = analysis.allyComp;
    
    if (enemyPicks.length >= 2) {
      enemyCompAnalysis = analysis.enemyComp;
      winProbability = calculateWinProbability(allyPicks, enemyPicks);
    }
  }
  
  // Determine team needs
  const teamNeeds: string[] = [];
  if (allyCompAnalysis) {
    for (const missing of allyCompAnalysis.missingElements) {
      teamNeeds.push(`Need ${missing}`);
    }
    if (allyCompAnalysis.weaknesses.length > 0) {
      teamNeeds.push(...allyCompAnalysis.weaknesses.slice(0, 2));
    }
  } else {
    teamNeeds.push('Build a balanced composition');
  }
  
  // Identify enemy threats
  const enemyThreats: string[] = [];
  for (const enemy of enemyPicks) {
    const stats = getChampionStats(enemy);
    if (stats && stats.winRate >= 53) {
      enemyThreats.push(`${enemy} is a meta threat (${stats.winRate}% WR)`);
    }
  }
  if (enemyCompAnalysis) {
    enemyThreats.push(...enemyCompAnalysis.strengths.slice(0, 2).map(s => `Enemy: ${s}`));
  }
  
  return NextResponse.json({
    draftState: {
      ...draftState,
      availableChampions: availableChampions.slice(0, 20), // Limit for response size
    },
    recommendedPicks,
    recommendedBans,
    allyCompAnalysis,
    enemyCompAnalysis,
    winProbability,
    teamNeeds: teamNeeds.slice(0, 5),
    enemyThreats: enemyThreats.slice(0, 5),
  } as DraftAssistResponse);
}
