/**
 * Synergy Matrix & Counter Picker
 * 
 * Analyzes champion synergies (duo win rates) and counters from pro data.
 */

import Database from 'better-sqlite3';
import path from 'path';
import { getChampionStats, getMatchups } from './tournament-db';
import { getChampionTags, ChampionTag } from './comp-analysis';

const DB_PATH = path.join(process.cwd(), 'data', 'tournament-meta.db');

let db: Database.Database | null = null;

function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
  }
  return db;
}

export interface Synergy {
  champion1: string;
  champion2: string;
  games: number;
  wins: number;
  winRate: number;
  synergyScore: number; // How much better than expected
  reason: string;
}

export interface Counter {
  champion: string;
  counters: string;
  games: number;
  winRate: number;
  counterScore: number;
  reason: string;
}

// Tag-based synergies
const TAG_SYNERGIES: Array<{
  tags1: ChampionTag[];
  tags2: ChampionTag[];
  bonus: number;
  reason: string;
}> = [
  { tags1: ['engage'], tags2: ['burst'], bonus: 8, reason: 'Engage + burst combo' },
  { tags1: ['engage'], tags2: ['aoe'], bonus: 10, reason: 'Engage + AoE wombo' },
  { tags1: ['peel'], tags2: ['scaling'], bonus: 7, reason: 'Peel protects hypercarry' },
  { tags1: ['peel'], tags2: ['dps'], bonus: 6, reason: 'Peel enables DPS' },
  { tags1: ['engage'], tags2: ['dps'], bonus: 5, reason: 'Engage creates DPS windows' },
  { tags1: ['pick'], tags2: ['burst'], bonus: 6, reason: 'Pick into burst delete' },
  { tags1: ['dive'], tags2: ['dive'], bonus: 4, reason: 'Double dive threat' },
  { tags1: ['poke'], tags2: ['poke'], bonus: 5, reason: 'Poke synergy' },
  { tags1: ['sustain'], tags2: ['scaling'], bonus: 5, reason: 'Sustain enables scaling' },
  { tags1: ['utility'], tags2: ['dps'], bonus: 4, reason: 'Utility buffs DPS' },
];

// Famous synergies (hardcoded known combos)
const KNOWN_SYNERGIES: Record<string, { partner: string; bonus: number; reason: string }[]> = {
  'Yasuo': [
    { partner: 'Malphite', bonus: 15, reason: 'Malphite R → Yasuo R combo' },
    { partner: 'Diana', bonus: 12, reason: 'Diana R → Yasuo R combo' },
    { partner: 'Gragas', bonus: 10, reason: 'Gragas R → Yasuo R combo' },
    { partner: 'Alistar', bonus: 10, reason: 'Alistar Q → Yasuo R combo' },
    { partner: 'Yone', bonus: 8, reason: 'Double windwall brothers' },
  ],
  'Yone': [
    { partner: 'Malphite', bonus: 12, reason: 'Malphite R → Yone R combo' },
    { partner: 'Diana', bonus: 10, reason: 'Diana R gather → Yone R' },
  ],
  'Miss Fortune': [
    { partner: 'Amumu', bonus: 12, reason: 'Amumu R → MF R wombo' },
    { partner: 'Leona', bonus: 8, reason: 'Leona lockdown → MF R' },
    { partner: 'Nautilus', bonus: 8, reason: 'Nautilus CC chain → MF R' },
  ],
  'Orianna': [
    { partner: 'Malphite', bonus: 10, reason: 'Ball delivery system' },
    { partner: 'Hecarim', bonus: 8, reason: 'Hec E → Ori R' },
    { partner: 'Jarvan IV', bonus: 8, reason: 'J4 R → Ori R' },
  ],
  'Samira': [
    { partner: 'Nautilus', bonus: 10, reason: 'Naut CC → Samira passive stack' },
    { partner: 'Rell', bonus: 10, reason: 'Rell engage → Samira R' },
    { partner: 'Alistar', bonus: 8, reason: 'Alistar CC → Samira stacks' },
  ],
  'Kalista': [
    { partner: 'Thresh', bonus: 8, reason: 'Kalista R → Thresh R engage' },
    { partner: 'Blitzcrank', bonus: 7, reason: 'Kalista R → Blitz deliver' },
  ],
  'Xayah': [
    { partner: 'Rakan', bonus: 15, reason: 'Lovers duo - shared recall, W boost' },
  ],
  'Rakan': [
    { partner: 'Xayah', bonus: 15, reason: 'Lovers duo - shared recall, E range' },
  ],
  'Lucian': [
    { partner: 'Nami', bonus: 10, reason: 'Nami E + Lucian passive = insane trades' },
    { partner: 'Braum', bonus: 7, reason: 'Braum passive + Lucian passive' },
  ],
  'Twitch': [
    { partner: 'Lulu', bonus: 10, reason: 'Lulu buffs + Twitch R hypercarry' },
    { partner: 'Yuumi', bonus: 8, reason: 'Yuumi ride + Twitch stealth' },
  ],
  'Kog\'Maw': [
    { partner: 'Lulu', bonus: 12, reason: 'Juggermaw protect the puppy' },
  ],
};

// Known counters
const KNOWN_COUNTERS: Record<string, { counter: string; score: number; reason: string }[]> = {
  'Zed': [
    { counter: 'Malphite', score: 15, reason: 'Armor stacking, can\'t be bursted' },
    { counter: 'Lissandra', score: 12, reason: 'Self-R negates Zed R' },
    { counter: 'Zhonya\'s', score: 10, reason: 'Zhonya users counter Zed R' },
  ],
  'Katarina': [
    { counter: 'Kassadin', score: 12, reason: 'Interrupts R with Q' },
    { counter: 'Diana', score: 10, reason: 'Shield + all-in beats Kat' },
  ],
  'Yasuo': [
    { counter: 'Renekton', score: 12, reason: 'Early bully, breaks shield easily' },
    { counter: 'Pantheon', score: 10, reason: 'Point-click stun through windwall' },
  ],
  'Vayne': [
    { counter: 'Draven', score: 12, reason: 'Early lane bully destroys Vayne' },
    { counter: 'Caitlyn', score: 10, reason: 'Range advantage in lane' },
  ],
  'Yone': [
    { counter: 'Renekton', score: 12, reason: 'Early dominance, W breaks shield' },
    { counter: 'Pantheon', score: 10, reason: 'Wins early, point-click stun' },
  ],
};

export function calculateSynergy(champion1: string, champion2: string): Synergy {
  const d = getDb();
  
  // Get games where both champions were on same team
  const result = d.prepare(`
    SELECT 
      COUNT(DISTINCT pg1.game_id) as games,
      SUM(CASE WHEN pg1.win = 1 THEN 1 ELSE 0 END) as wins
    FROM player_games pg1
    JOIN player_games pg2 ON pg1.game_id = pg2.game_id 
      AND pg1.team_name = pg2.team_name
      AND pg1.id != pg2.id
    WHERE LOWER(pg1.champion) = LOWER(?)
      AND LOWER(pg2.champion) = LOWER(?)
  `).get(champion1, champion2) as { games: number; wins: number } | undefined;
  
  const games = result?.games || 0;
  const wins = result?.wins || 0;
  const winRate = games > 0 ? Math.round((wins / games) * 100 * 10) / 10 : 50;
  
  // Calculate synergy score
  let synergyScore = winRate - 50; // Base: how much above 50%
  let reason = 'Statistical synergy';
  
  // Check known synergies
  const known = KNOWN_SYNERGIES[champion1]?.find(
    s => s.partner.toLowerCase() === champion2.toLowerCase()
  ) || KNOWN_SYNERGIES[champion2]?.find(
    s => s.partner.toLowerCase() === champion1.toLowerCase()
  );
  
  if (known) {
    synergyScore += known.bonus;
    reason = known.reason;
  } else {
    // Check tag synergies
    const tags1 = getChampionTags(champion1);
    const tags2 = getChampionTags(champion2);
    
    for (const tagSyn of TAG_SYNERGIES) {
      const match1 = tagSyn.tags1.some(t => tags1.includes(t)) && 
                     tagSyn.tags2.some(t => tags2.includes(t));
      const match2 = tagSyn.tags1.some(t => tags2.includes(t)) && 
                     tagSyn.tags2.some(t => tags1.includes(t));
      
      if (match1 || match2) {
        synergyScore += tagSyn.bonus;
        reason = tagSyn.reason;
        break;
      }
    }
  }
  
  return {
    champion1,
    champion2,
    games,
    wins,
    winRate,
    synergyScore: Math.round(synergyScore * 10) / 10,
    reason,
  };
}

export function getCounters(champion: string, limit: number = 5): Counter[] {
  const matchups = getMatchups(champion);
  const counters: Counter[] = [];
  
  // Add from matchup data
  for (const bad of matchups.badMatchups) {
    counters.push({
      champion,
      counters: bad.opponent,
      games: bad.games,
      winRate: bad.winRate,
      counterScore: 50 - bad.winRate,
      reason: `${bad.winRate}% WR in ${bad.games} pro games`,
    });
  }
  
  // Add known counters if not already included
  const knownCounters = KNOWN_COUNTERS[champion] || [];
  for (const kc of knownCounters) {
    if (!counters.find(c => c.counters.toLowerCase() === kc.counter.toLowerCase())) {
      counters.push({
        champion,
        counters: kc.counter,
        games: 0,
        winRate: 50 - kc.score,
        counterScore: kc.score,
        reason: kc.reason,
      });
    }
  }
  
  // Sort by counter score
  counters.sort((a, b) => b.counterScore - a.counterScore);
  
  return counters.slice(0, limit);
}

export function getBestCounterPick(
  enemyChampions: string[],
  availableChampions?: string[]
): Array<{
  champion: string;
  totalCounterScore: number;
  counters: Array<{ enemy: string; score: number; reason: string }>;
}> {
  const d = getDb();
  
  // Get all champions if not specified
  const candidates = availableChampions || 
    (d.prepare('SELECT DISTINCT champion FROM player_games').all() as { champion: string }[])
      .map(r => r.champion);
  
  const results: Array<{
    champion: string;
    totalCounterScore: number;
    counters: Array<{ enemy: string; score: number; reason: string }>;
  }> = [];
  
  for (const candidate of candidates) {
    if (enemyChampions.map(e => e.toLowerCase()).includes(candidate.toLowerCase())) continue;
    
    let totalScore = 0;
    const counters: Array<{ enemy: string; score: number; reason: string }> = [];
    
    for (const enemy of enemyChampions) {
      const matchups = getMatchups(candidate);
      const goodMatchup = matchups.goodMatchups.find(
        m => m.opponent.toLowerCase() === enemy.toLowerCase()
      );
      
      if (goodMatchup && goodMatchup.games >= 3) {
        const score = goodMatchup.winRate - 50;
        totalScore += score;
        counters.push({
          enemy,
          score,
          reason: `${goodMatchup.winRate}% WR vs ${enemy}`,
        });
      }
      
      // Check known counters (reverse lookup)
      const knownCounter = KNOWN_COUNTERS[enemy]?.find(
        kc => kc.counter.toLowerCase() === candidate.toLowerCase()
      );
      if (knownCounter && !counters.find(c => c.enemy.toLowerCase() === enemy.toLowerCase())) {
        totalScore += knownCounter.score;
        counters.push({
          enemy,
          score: knownCounter.score,
          reason: knownCounter.reason,
        });
      }
    }
    
    if (counters.length > 0) {
      results.push({
        champion: candidate,
        totalCounterScore: Math.round(totalScore * 10) / 10,
        counters,
      });
    }
  }
  
  // Sort by total counter score
  results.sort((a, b) => b.totalCounterScore - a.totalCounterScore);
  
  return results.slice(0, 10);
}

export function getBestSynergyPick(
  allyChampions: string[],
  availableChampions?: string[]
): Array<{
  champion: string;
  totalSynergyScore: number;
  synergies: Array<{ ally: string; score: number; reason: string }>;
}> {
  const d = getDb();
  
  const candidates = availableChampions || 
    (d.prepare('SELECT DISTINCT champion FROM player_games').all() as { champion: string }[])
      .map(r => r.champion);
  
  const results: Array<{
    champion: string;
    totalSynergyScore: number;
    synergies: Array<{ ally: string; score: number; reason: string }>;
  }> = [];
  
  for (const candidate of candidates) {
    if (allyChampions.map(a => a.toLowerCase()).includes(candidate.toLowerCase())) continue;
    
    let totalScore = 0;
    const synergies: Array<{ ally: string; score: number; reason: string }> = [];
    
    for (const ally of allyChampions) {
      const syn = calculateSynergy(candidate, ally);
      if (syn.synergyScore > 3) { // Only include meaningful synergies
        totalScore += syn.synergyScore;
        synergies.push({
          ally,
          score: syn.synergyScore,
          reason: syn.reason,
        });
      }
    }
    
    if (synergies.length > 0) {
      results.push({
        champion: candidate,
        totalSynergyScore: Math.round(totalScore * 10) / 10,
        synergies,
      });
    }
  }
  
  results.sort((a, b) => b.totalSynergyScore - a.totalSynergyScore);
  
  return results.slice(0, 10);
}

export function getSynergyMatrix(champions: string[]): {
  pairs: Synergy[];
  bestPair: Synergy | null;
  totalSynergyScore: number;
} {
  const pairs: Synergy[] = [];
  
  for (let i = 0; i < champions.length; i++) {
    for (let j = i + 1; j < champions.length; j++) {
      pairs.push(calculateSynergy(champions[i], champions[j]));
    }
  }
  
  pairs.sort((a, b) => b.synergyScore - a.synergyScore);
  
  return {
    pairs,
    bestPair: pairs[0] || null,
    totalSynergyScore: Math.round(pairs.reduce((sum, p) => sum + p.synergyScore, 0) * 10) / 10,
  };
}
