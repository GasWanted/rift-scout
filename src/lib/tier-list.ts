/**
 * Meta Tier List
 * 
 * Generates S/A/B/C/D tier rankings by role based on:
 * - Pro win rate
 * - Pick rate
 * - Ban rate (when available)
 * - Recent performance trends
 */

import { getTopChampions, getChampionStats } from './tournament-db';
import { getChampionTags } from './comp-analysis';

export type Tier = 'S' | 'A' | 'B' | 'C' | 'D';
export type Role = 'TOP' | 'JUNGLE' | 'MID' | 'ADC' | 'SUPPORT';

export interface TierEntry {
  champion: string;
  tier: Tier;
  score: number;
  winRate: number;
  pickRate: number;
  games: number;
  trend: 'rising' | 'stable' | 'falling';
  note?: string;
}

export interface TierList {
  role: Role;
  patch: string;
  lastUpdated: string;
  tiers: {
    S: TierEntry[];
    A: TierEntry[];
    B: TierEntry[];
    C: TierEntry[];
    D: TierEntry[];
  };
}

// Role assignments based on champion tags and common knowledge
const ROLE_CHAMPIONS: Record<Role, string[]> = {
  TOP: [
    'Aatrox', 'Ambessa', 'Camille', 'Chogath', 'Darius', 'Fiora', 'Gangplank', 
    'Gnar', 'Gragas', 'Gwen', 'Illaoi', 'Irelia', 'Jax', 'Jayce', 'Kennen',
    'Kled', 'KSante', 'Malphite', 'Mordekaiser', 'Olaf', 'Ornn', 'Renekton',
    'Riven', 'Rumble', 'Sett', 'Shen', 'Sion', 'Teemo', 'Tryndamere', 'Urgot',
    'Vladimir', 'Volibear', 'Yone', 'Yorick', 'DrMundo', 'Nasus', 'Singed',
    'Tahm Kench', 'Trundle', 'Warwick', 'Wukong', 'Quinn', 'Vayne', 'Akali',
    'Aurora', 'Pantheon', 'Rengar', 'Smolder'
  ],
  JUNGLE: [
    'Elise', 'Evelynn', 'Graves', 'Hecarim', 'Jarvan IV', 'Karthus', 'Kayn',
    'Khazix', 'Kindred', 'Lee Sin', 'Lillia', 'Maokai', 'Master Yi', 'Nidalee',
    'Nocturne', 'Nunu', 'Olaf', 'Rek\'Sai', 'Rengar', 'Sejuani', 'Shyvana',
    'Udyr', 'Viego', 'Warwick', 'Xin Zhao', 'Zac', 'Amumu', 'Brand', 'Diana',
    'Ekko', 'Fiddlesticks', 'Gragas', 'Ivern', 'Kha\'Zix', 'Poppy', 'Rammus',
    'Rek\'Sai', 'Skarner', 'Taliyah', 'Vi', 'Volibear', 'Wukong', 'Pantheon'
  ],
  MID: [
    'Ahri', 'Akali', 'Anivia', 'Annie', 'Aurelion Sol', 'Aurora', 'Azir', 
    'Cassiopeia', 'Corki', 'Diana', 'Ekko', 'Fizz', 'Galio', 'Hwei', 
    'Kassadin', 'Katarina', 'LeBlanc', 'Lissandra', 'Lux', 'Malzahar',
    'Naafiri', 'Neeko', 'Orianna', 'Qiyana', 'Ryze', 'Sylas', 'Syndra',
    'Taliyah', 'Talon', 'Twisted Fate', 'Veigar', 'Vel\'Koz', 'Vex',
    'Viktor', 'Xerath', 'Yasuo', 'Yone', 'Zed', 'Ziggs', 'Zoe', 'Smolder'
  ],
  ADC: [
    'Aphelios', 'Ashe', 'Caitlyn', 'Draven', 'Ezreal', 'Jhin', 'Jinx',
    'Kai\'Sa', 'Kalista', 'Kog\'Maw', 'Lucian', 'Miss Fortune', 'Nilah',
    'Samira', 'Sivir', 'Smolder', 'Tristana', 'Twitch', 'Varus', 'Vayne',
    'Xayah', 'Zeri', 'Corki', 'Yasuo', 'Ziggs'
  ],
  SUPPORT: [
    'Alistar', 'Bard', 'Blitzcrank', 'Braum', 'Janna', 'Karma', 'Leona',
    'Lulu', 'Milio', 'Morgana', 'Nami', 'Nautilus', 'Pyke', 'Rakan',
    'Rell', 'Renata Glasc', 'Senna', 'Seraphine', 'Sona', 'Soraka',
    'Tahm Kench', 'Taric', 'Thresh', 'Yuumi', 'Zyra', 'Xerath', 'Vel\'Koz',
    'Lux', 'Neeko', 'Pantheon', 'Poppy', 'Maokai', 'Ashe'
  ],
};

function calculateTierScore(winRate: number, games: number, totalGames: number): number {
  // Base score from win rate (0-100)
  let score = winRate;
  
  // Pick rate bonus (popular + winning = strong meta pick)
  const pickRate = (games / totalGames) * 100;
  if (pickRate >= 10) score += 8;
  else if (pickRate >= 5) score += 5;
  else if (pickRate >= 2) score += 2;
  
  // Sample size confidence
  if (games >= 50) score += 3;
  else if (games >= 20) score += 1;
  else if (games < 10) score -= 5; // Penalize small sample
  
  return score;
}

function getTierFromScore(score: number): Tier {
  if (score >= 58) return 'S';
  if (score >= 54) return 'A';
  if (score >= 50) return 'B';
  if (score >= 46) return 'C';
  return 'D';
}

export function generateTierList(role: Role): TierList {
  const allChampions = getTopChampions(200);
  const roleChampions = ROLE_CHAMPIONS[role].map(c => c.toLowerCase());
  const totalGames = allChampions.reduce((sum, c) => sum + c.games, 0);
  
  const entries: TierEntry[] = [];
  
  for (const champ of allChampions) {
    // Check if champion plays this role
    if (!roleChampions.includes(champ.champion.toLowerCase())) continue;
    
    const score = calculateTierScore(champ.winRate, champ.games, totalGames);
    const tier = getTierFromScore(score);
    const pickRate = Math.round((champ.games / totalGames) * 1000) / 10;
    
    // Determine trend (simplified - would use patch data in production)
    let trend: TierEntry['trend'] = 'stable';
    if (champ.winRate >= 54) trend = 'rising';
    else if (champ.winRate <= 47) trend = 'falling';
    
    // Add note for exceptional cases
    let note: string | undefined;
    if (champ.winRate >= 55 && champ.games >= 30) {
      note = 'Dominant meta pick';
    } else if (champ.winRate <= 45 && champ.games >= 30) {
      note = 'Struggling in current meta';
    } else if (champ.games >= 100) {
      note = 'High priority pick';
    }
    
    entries.push({
      champion: champ.champion,
      tier,
      score: Math.round(score * 10) / 10,
      winRate: champ.winRate,
      pickRate,
      games: champ.games,
      trend,
      note,
    });
  }
  
  // Sort by score within each tier
  entries.sort((a, b) => b.score - a.score);
  
  // Group by tier
  const tiers: TierList['tiers'] = { S: [], A: [], B: [], C: [], D: [] };
  for (const entry of entries) {
    tiers[entry.tier].push(entry);
  }
  
  return {
    role,
    patch: '14.24',
    lastUpdated: new Date().toISOString(),
    tiers,
  };
}

export function getAllTierLists(): Record<Role, TierList> {
  return {
    TOP: generateTierList('TOP'),
    JUNGLE: generateTierList('JUNGLE'),
    MID: generateTierList('MID'),
    ADC: generateTierList('ADC'),
    SUPPORT: generateTierList('SUPPORT'),
  };
}

export function getChampionTier(champion: string, role?: Role): {
  tier: Tier;
  score: number;
  roles: Array<{ role: Role; tier: Tier }>;
} | null {
  const stats = getChampionStats(champion);
  if (!stats) return null;
  
  const roles: Array<{ role: Role; tier: Tier }> = [];
  
  for (const [r, champs] of Object.entries(ROLE_CHAMPIONS)) {
    if (champs.map(c => c.toLowerCase()).includes(champion.toLowerCase())) {
      const tierList = generateTierList(r as Role);
      const entry = [...tierList.tiers.S, ...tierList.tiers.A, ...tierList.tiers.B, 
                     ...tierList.tiers.C, ...tierList.tiers.D]
        .find(e => e.champion.toLowerCase() === champion.toLowerCase());
      
      if (entry) {
        roles.push({ role: r as Role, tier: entry.tier });
      }
    }
  }
  
  // Return best role if no specific role requested
  const allChampions = getTopChampions(200);
  const totalGames = allChampions.reduce((sum, c) => sum + c.games, 0);
  const score = calculateTierScore(stats.winRate, stats.gamesPlayed, totalGames);
  const tier = getTierFromScore(score);
  
  return {
    tier,
    score: Math.round(score * 10) / 10,
    roles,
  };
}
