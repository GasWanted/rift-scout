/**
 * Team Composition Analysis
 * 
 * Tags champions by role archetype and analyzes team compositions
 * for synergies, weaknesses, and strategic insights.
 */

// Champion archetypes/tags
export type ChampionTag = 
  | 'engage'      // Hard engage initiators (Malphite, Leona)
  | 'peel'        // Protectors (Lulu, Janna)
  | 'dive'        // Backline access (Zed, Irelia)
  | 'poke'        // Long range harass (Xerath, Jayce)
  | 'burst'       // One-shot potential (LeBlanc, Syndra)
  | 'dps'         // Sustained damage (Jinx, Cassiopeia)
  | 'tank'        // Frontline (Ornn, Sion)
  | 'split'       // Splitpush threat (Fiora, Tryndamere)
  | 'pick'        // Catch potential (Blitzcrank, Ahri)
  | 'scaling'     // Late game monsters (Kayle, Kassadin)
  | 'early'       // Early game bullies (Draven, Renekton)
  | 'utility'     // Team buffs/utility (Shen, Karma)
  | 'aoe'         // Teamfight AoE (Orianna, Miss Fortune)
  | 'sustain';    // Healing/sustain (Soraka, Vladimir)

// Champion tag mappings (simplified - would be more comprehensive in production)
const CHAMPION_TAGS: Record<string, ChampionTag[]> = {
  // Top laners
  'Aatrox': ['dive', 'sustain', 'aoe'],
  'Ambessa': ['dive', 'burst', 'early'],
  'Camille': ['dive', 'split', 'pick'],
  'Chogath': ['tank', 'engage', 'scaling'],
  'Darius': ['early', 'tank', 'dps'],
  'Fiora': ['split', 'dps', 'scaling'],
  'Gangplank': ['poke', 'aoe', 'scaling'],
  'Gnar': ['engage', 'tank', 'poke'],
  'Gragas': ['engage', 'burst', 'peel'],
  'Gwen': ['dps', 'scaling', 'dive'],
  'Illaoi': ['dps', 'sustain', 'tank'],
  'Irelia': ['dive', 'dps', 'early'],
  'Jax': ['split', 'dps', 'scaling'],
  'Jayce': ['poke', 'early', 'burst'],
  'Kennen': ['engage', 'aoe', 'burst'],
  'Kled': ['engage', 'dive', 'early'],
  'KSante': ['tank', 'engage', 'peel'],
  'Malphite': ['engage', 'tank', 'aoe'],
  'Mordekaiser': ['dps', 'tank', 'pick'],
  'Olaf': ['dive', 'early', 'dps'],
  'Ornn': ['tank', 'engage', 'utility'],
  'Renekton': ['early', 'dive', 'burst'],
  'Riven': ['dive', 'burst', 'early'],
  'Rumble': ['aoe', 'poke', 'early'],
  'Sett': ['engage', 'tank', 'early'],
  'Shen': ['utility', 'tank', 'engage'],
  'Sion': ['tank', 'engage', 'aoe'],
  'Teemo': ['poke', 'split', 'utility'],
  'Tryndamere': ['split', 'dps', 'scaling'],
  'Urgot': ['dps', 'tank', 'early'],
  'Vladimir': ['sustain', 'scaling', 'aoe'],
  'Volibear': ['dive', 'tank', 'early'],
  'Yone': ['dive', 'dps', 'scaling'],
  'Yorick': ['split', 'tank', 'scaling'],
  
  // Junglers
  'Elise': ['early', 'dive', 'pick'],
  'Evelynn': ['pick', 'burst', 'scaling'],
  'Graves': ['dps', 'early', 'burst'],
  'Hecarim': ['engage', 'dive', 'aoe'],
  'JarvanIV': ['engage', 'early', 'utility'],
  'Karthus': ['scaling', 'aoe', 'dps'],
  'Kayn': ['dive', 'dps', 'scaling'],
  'Khazix': ['pick', 'burst', 'dive'],
  'Kindred': ['dps', 'scaling', 'utility'],
  'LeeSin': ['early', 'pick', 'dive'],
  'Lillia': ['dps', 'engage', 'scaling'],
  'Maokai': ['engage', 'tank', 'utility'],
  'MasterYi': ['dps', 'scaling', 'dive'],
  'Nidalee': ['early', 'poke', 'pick'],
  'Nocturne': ['dive', 'pick', 'burst'],
  'Nunu': ['engage', 'tank', 'early'],
  'RekSai': ['early', 'engage', 'pick'],
  'Rengar': ['pick', 'burst', 'dive'],
  'Sejuani': ['engage', 'tank', 'utility'],
  'Shyvana': ['dps', 'scaling', 'aoe'],
  'Udyr': ['early', 'tank', 'split'],
  'Viego': ['dive', 'dps', 'scaling'],
  'Warwick': ['early', 'sustain', 'dive'],
  'XinZhao': ['early', 'engage', 'dive'],
  'Zac': ['engage', 'tank', 'aoe'],
  
  // Mid laners
  'Ahri': ['pick', 'burst', 'utility'],
  'Akali': ['dive', 'burst', 'pick'],
  'Anivia': ['scaling', 'aoe', 'poke'],
  'Annie': ['burst', 'engage', 'aoe'],
  'AurelionSol': ['scaling', 'aoe', 'poke'],
  'Azir': ['dps', 'scaling', 'poke'],
  'Cassiopeia': ['dps', 'scaling', 'engage'],
  'Corki': ['poke', 'burst', 'scaling'],
  'Diana': ['dive', 'burst', 'aoe'],
  'Ekko': ['dive', 'burst', 'pick'],
  'Fizz': ['dive', 'burst', 'pick'],
  'Galio': ['engage', 'tank', 'utility'],
  'Hwei': ['poke', 'aoe', 'utility'],
  'Kassadin': ['dive', 'burst', 'scaling'],
  'Katarina': ['dive', 'burst', 'aoe'],
  'LeBlanc': ['burst', 'pick', 'early'],
  'Lissandra': ['engage', 'burst', 'utility'],
  'Lux': ['poke', 'burst', 'utility'],
  'Malzahar': ['pick', 'dps', 'utility'],
  'Neeko': ['engage', 'burst', 'aoe'],
  'Orianna': ['aoe', 'utility', 'poke'],
  'Qiyana': ['burst', 'pick', 'aoe'],
  'Ryze': ['scaling', 'dps', 'utility'],
  'Sylas': ['dive', 'burst', 'sustain'],
  'Syndra': ['burst', 'poke', 'pick'],
  'Taliyah': ['poke', 'utility', 'aoe'],
  'TwistedFate': ['utility', 'pick', 'scaling'],
  'Veigar': ['burst', 'scaling', 'pick'],
  'Velkoz': ['poke', 'burst', 'aoe'],
  'Vex': ['engage', 'burst', 'aoe'],
  'Viktor': ['poke', 'aoe', 'scaling'],
  'Xerath': ['poke', 'burst', 'aoe'],
  'Yasuo': ['dps', 'dive', 'scaling'],
  'Zed': ['dive', 'burst', 'pick'],
  'Ziggs': ['poke', 'aoe', 'split'],
  'Zoe': ['poke', 'burst', 'pick'],
  
  // ADCs
  'Aphelios': ['dps', 'scaling', 'aoe'],
  'Ashe': ['utility', 'dps', 'engage'],
  'Caitlyn': ['poke', 'dps', 'early'],
  'Draven': ['early', 'dps', 'burst'],
  'Ezreal': ['poke', 'dps', 'scaling'],
  'Jhin': ['pick', 'burst', 'utility'],
  'Jinx': ['dps', 'scaling', 'aoe'],
  'Kaisa': ['dive', 'dps', 'scaling'],
  'Kalista': ['dps', 'utility', 'early'],
  'Kogmaw': ['dps', 'scaling', 'poke'],
  'Lucian': ['early', 'burst', 'dps'],
  'MissFortune': ['aoe', 'burst', 'early'],
  'Samira': ['dive', 'dps', 'aoe'],
  'Sivir': ['utility', 'dps', 'aoe'],
  'Smolder': ['scaling', 'poke', 'dps'],
  'Tristana': ['dps', 'scaling', 'dive'],
  'Twitch': ['dps', 'scaling', 'aoe'],
  'Varus': ['poke', 'engage', 'dps'],
  'Vayne': ['dps', 'scaling', 'tank'],
  'Xayah': ['dps', 'utility', 'burst'],
  'Zeri': ['dps', 'scaling', 'dive'],
  
  // Supports
  'Alistar': ['engage', 'tank', 'peel'],
  'Bard': ['utility', 'pick', 'poke'],
  'Blitzcrank': ['pick', 'engage', 'early'],
  'Braum': ['peel', 'tank', 'utility'],
  'Janna': ['peel', 'utility', 'sustain'],
  'Karma': ['poke', 'utility', 'peel'],
  'Leona': ['engage', 'tank', 'early'],
  'Lulu': ['peel', 'utility', 'scaling'],
  'Milio': ['peel', 'sustain', 'utility'],
  'Morgana': ['pick', 'peel', 'utility'],
  'Nami': ['sustain', 'peel', 'engage'],
  'Nautilus': ['engage', 'tank', 'pick'],
  'Pyke': ['pick', 'early', 'dive'],
  'Rakan': ['engage', 'peel', 'utility'],
  'Rell': ['engage', 'tank', 'aoe'],
  'Renata': ['utility', 'peel', 'engage'],
  'Senna': ['sustain', 'poke', 'scaling'],
  'Seraphine': ['utility', 'sustain', 'aoe'],
  'Sona': ['sustain', 'utility', 'scaling'],
  'Soraka': ['sustain', 'peel', 'utility'],
  'Tahm Kench': ['peel', 'tank', 'pick'],
  'Taric': ['peel', 'sustain', 'engage'],
  'Thresh': ['pick', 'peel', 'utility'],
  'Yuumi': ['sustain', 'utility', 'scaling'],
  'Zyra': ['poke', 'aoe', 'pick'],
};

// Comp archetypes
export type CompArchetype = 
  | 'teamfight'   // 5v5 focused
  | 'pick'        // Catch composition
  | 'siege'       // Tower pressure
  | 'split'       // 1-3-1 or 1-4
  | 'dive'        // Backline focus
  | 'protect'     // Protect the carry
  | 'poke'        // Whittle down
  | 'skirmish';   // Small fights

export interface CompAnalysis {
  archetype: CompArchetype;
  archetypeConfidence: number;
  strengths: string[];
  weaknesses: string[];
  winCondition: string;
  playStyle: string;
  tagCounts: Record<ChampionTag, number>;
  missingElements: string[];
}

export function getChampionTags(championName: string): ChampionTag[] {
  // Normalize champion name (remove spaces, handle special cases)
  const normalized = championName
    .replace(/['\s]/g, '')
    .replace('Jarvan IV', 'JarvanIV')
    .replace("Kai'Sa", 'Kaisa')
    .replace("Kha'Zix", 'Khazix')
    .replace("Kog'Maw", 'Kogmaw')
    .replace("Rek'Sai", 'RekSai')
    .replace("Vel'Koz", 'Velkoz')
    .replace("K'Sante", 'KSante')
    .replace('Miss Fortune', 'MissFortune')
    .replace('Aurelion Sol', 'AurelionSol')
    .replace('Lee Sin', 'LeeSin')
    .replace('Master Yi', 'MasterYi')
    .replace('Twisted Fate', 'TwistedFate')
    .replace('Xin Zhao', 'XinZhao')
    .replace('Tahm Kench', 'Tahm Kench');
  
  return CHAMPION_TAGS[normalized] || ['dps']; // Default to dps if unknown
}

export function analyzeTeamComp(champions: string[]): CompAnalysis {
  // Count tags
  const tagCounts: Record<ChampionTag, number> = {
    engage: 0, peel: 0, dive: 0, poke: 0, burst: 0, dps: 0,
    tank: 0, split: 0, pick: 0, scaling: 0, early: 0, utility: 0,
    aoe: 0, sustain: 0,
  };
  
  for (const champ of champions) {
    const tags = getChampionTags(champ);
    for (const tag of tags) {
      tagCounts[tag]++;
    }
  }
  
  // Determine archetype
  let archetype: CompArchetype = 'teamfight';
  let archetypeConfidence = 0.5;
  
  if (tagCounts.engage >= 2 && tagCounts.aoe >= 2) {
    archetype = 'teamfight';
    archetypeConfidence = 0.8;
  } else if (tagCounts.pick >= 3) {
    archetype = 'pick';
    archetypeConfidence = 0.75;
  } else if (tagCounts.poke >= 3) {
    archetype = 'poke';
    archetypeConfidence = 0.8;
  } else if (tagCounts.split >= 2) {
    archetype = 'split';
    archetypeConfidence = 0.7;
  } else if (tagCounts.dive >= 3) {
    archetype = 'dive';
    archetypeConfidence = 0.75;
  } else if (tagCounts.peel >= 2 && tagCounts.scaling >= 2) {
    archetype = 'protect';
    archetypeConfidence = 0.8;
  } else if (tagCounts.poke >= 2 && tagCounts.utility >= 2) {
    archetype = 'siege';
    archetypeConfidence = 0.7;
  } else if (tagCounts.early >= 3) {
    archetype = 'skirmish';
    archetypeConfidence = 0.7;
  }
  
  // Determine strengths
  const strengths: string[] = [];
  if (tagCounts.engage >= 2) strengths.push('Strong engage tools');
  if (tagCounts.peel >= 2) strengths.push('Good peel for carries');
  if (tagCounts.aoe >= 3) strengths.push('Excellent teamfight AoE');
  if (tagCounts.scaling >= 3) strengths.push('Scales well into late game');
  if (tagCounts.early >= 3) strengths.push('Strong early game pressure');
  if (tagCounts.pick >= 3) strengths.push('High catch potential');
  if (tagCounts.sustain >= 2) strengths.push('Good sustain in fights');
  if (tagCounts.tank >= 2) strengths.push('Solid frontline');
  if (tagCounts.burst >= 3) strengths.push('High burst damage');
  if (tagCounts.dive >= 3) strengths.push('Strong backline access');
  
  // Determine weaknesses
  const weaknesses: string[] = [];
  if (tagCounts.engage === 0) weaknesses.push('No reliable engage');
  if (tagCounts.tank === 0) weaknesses.push('Lacks frontline');
  if (tagCounts.peel === 0) weaknesses.push('Poor peel - vulnerable to dive');
  if (tagCounts.aoe <= 1) weaknesses.push('Weak in 5v5 teamfights');
  if (tagCounts.early === 0 && tagCounts.scaling <= 1) weaknesses.push('No clear power spike');
  if (tagCounts.scaling === 0) weaknesses.push('Falls off late game');
  if (tagCounts.dps <= 1) weaknesses.push('Low sustained damage');
  if (tagCounts.sustain === 0 && tagCounts.peel === 0) weaknesses.push('Poor extended fight sustain');
  
  // Missing elements
  const missingElements: string[] = [];
  if (tagCounts.engage === 0) missingElements.push('engage');
  if (tagCounts.tank === 0) missingElements.push('tank');
  if (tagCounts.peel === 0) missingElements.push('peel');
  if (tagCounts.dps <= 1) missingElements.push('sustained DPS');
  
  // Win condition - make it specific with champion names
  const engagers = champions.filter(c => (CHAMPION_TAGS[c] || []).includes('engage'));
  const divers = champions.filter(c => (CHAMPION_TAGS[c] || []).includes('dive'));
  const scalers = champions.filter(c => (CHAMPION_TAGS[c] || []).includes('scaling'));
  const pokers = champions.filter(c => (CHAMPION_TAGS[c] || []).includes('poke'));
  const splitPushers = champions.filter(c => (CHAMPION_TAGS[c] || []).includes('split'));
  const burstChamps = champions.filter(c => (CHAMPION_TAGS[c] || []).includes('burst'));
  
  let winCondition = '';
  switch (archetype) {
    case 'teamfight':
      if (engagers.length > 0 && burstChamps.length > 0) {
        winCondition = `${engagers[0]} engages, ${burstChamps.slice(0, 2).join(' + ')} follow up with burst`;
      } else if (engagers.length > 0) {
        winCondition = `Group for 5v5, ${engagers[0]} looks for multi-man engage`;
      } else {
        winCondition = 'Group and force 5v5 fights around objectives';
      }
      break;
    case 'pick':
      winCondition = `Catch enemies with ${champions.filter(c => (CHAMPION_TAGS[c] || []).includes('pick')).slice(0, 2).join('/')} picks, avoid 5v5s`;
      break;
    case 'poke':
      winCondition = `${pokers.slice(0, 2).join(' + ')} poke before fights, siege towers`;
      break;
    case 'split':
      winCondition = `${splitPushers[0] || 'Splitpusher'} applies side lane pressure while team threatens objectives`;
      break;
    case 'dive':
      if (divers.length >= 2) {
        winCondition = `${divers.slice(0, 2).join(' + ')} dive enemy backline together`;
      } else if (divers.length === 1) {
        winCondition = `${divers[0]} dives backline, team follows up`;
      } else {
        winCondition = 'Dive enemy backline, burst carries quickly';
      }
      break;
    case 'protect':
      const carry = scalers.find(c => (CHAMPION_TAGS[c] || []).includes('dps')) || scalers[0];
      winCondition = carry ? `Protect ${carry} and scale to late game` : 'Keep carries alive, scale to late game';
      break;
    case 'siege':
      winCondition = `${pokers[0] || 'Poke'} whittles them down, take towers`;
      break;
    case 'skirmish':
      const earlyChamps = champions.filter(c => (CHAMPION_TAGS[c] || []).includes('early'));
      winCondition = earlyChamps.length > 0 
        ? `${earlyChamps.slice(0, 2).join(' + ')} snowball early, end before enemy scales`
        : 'Force early fights, snowball advantages';
      break;
  }
  
  // Add scaling note if relevant
  if (scalers.length >= 2 && archetype !== 'protect') {
    winCondition += ` (${scalers.join(', ')} scale well - play for late if behind)`;
  }
  
  // Play style
  let playStyle = '';
  if (tagCounts.early >= 3) {
    playStyle = 'Aggressive early. Look for invades, ganks, and skirmishes before 15 min.';
  } else if (tagCounts.scaling >= 3) {
    playStyle = 'Farm safely early. Scale to 2-3 items before forcing fights.';
  } else if (tagCounts.pick >= 3) {
    playStyle = 'Control vision. Look for picks in jungle and rotations.';
  } else if (tagCounts.poke >= 3) {
    playStyle = 'Poke from range. Only engage when enemies are low.';
  } else {
    playStyle = 'Balanced approach. Look for opportunities around objectives.';
  }
  
  return {
    archetype,
    archetypeConfidence,
    strengths: strengths.slice(0, 4),
    weaknesses: weaknesses.slice(0, 4),
    winCondition,
    playStyle,
    tagCounts,
    missingElements,
  };
}

export interface CompVsCompAnalysis {
  allyComp: CompAnalysis;
  enemyComp: CompAnalysis;
  advantage: 'ally' | 'enemy' | 'even';
  advantageReason: string;
  allyTips: string[];
  threatsToWatch: string[];
  keyMatchups: string[];
}

export function analyzeCompVsComp(
  allyChampions: string[],
  enemyChampions: string[]
): CompVsCompAnalysis {
  const allyComp = analyzeTeamComp(allyChampions);
  const enemyComp = analyzeTeamComp(enemyChampions);
  
  // Determine advantage
  let advantage: 'ally' | 'enemy' | 'even' = 'even';
  let advantageReason = 'Compositions are relatively even';
  
  // Check for comp counters
  if (enemyComp.archetype === 'dive' && allyComp.tagCounts.peel >= 2) {
    advantage = 'ally';
    advantageReason = 'Your peel counters their dive composition';
  } else if (allyComp.archetype === 'dive' && enemyComp.tagCounts.peel >= 2) {
    advantage = 'enemy';
    advantageReason = 'Their peel counters your dive composition';
  } else if (enemyComp.archetype === 'poke' && allyComp.tagCounts.engage >= 2) {
    advantage = 'ally';
    advantageReason = 'Your engage counters their poke composition';
  } else if (allyComp.archetype === 'poke' && enemyComp.tagCounts.engage >= 2) {
    advantage = 'enemy';
    advantageReason = 'Their engage counters your poke composition';
  } else if (enemyComp.archetype === 'protect' && allyComp.tagCounts.dive >= 3) {
    advantage = 'ally';
    advantageReason = 'Your dive can reach their protected carry';
  } else if (allyComp.tagCounts.scaling >= 3 && enemyComp.tagCounts.early >= 3) {
    advantage = 'enemy';
    advantageReason = 'They spike earlier - survive the early game';
  } else if (enemyComp.tagCounts.scaling >= 3 && allyComp.tagCounts.early >= 3) {
    advantage = 'ally';
    advantageReason = 'You spike earlier - press your advantage';
  }
  
  // Tips for ally team
  const allyTips: string[] = [];
  
  if (enemyComp.tagCounts.engage >= 2) {
    allyTips.push('Respect their engage range - don\'t cluster');
  }
  if (enemyComp.tagCounts.pick >= 3) {
    allyTips.push('Ward heavily - they want to catch you alone');
  }
  if (enemyComp.tagCounts.dive >= 3) {
    allyTips.push('Carries stay back - they will dive you');
  }
  if (enemyComp.tagCounts.poke >= 3) {
    allyTips.push('Don\'t siege - force all-ins or flank');
  }
  if (enemyComp.tagCounts.scaling >= 3 && allyComp.tagCounts.scaling < 2) {
    allyTips.push('End early - they outscale you');
  }
  if (enemyComp.tagCounts.split >= 2) {
    allyTips.push('Match their splitpusher or force 5v4');
  }
  if (allyComp.missingElements.includes('engage')) {
    allyTips.push('No engage - look for flanks or picks');
  }
  
  // Threats to watch
  const threatsToWatch: string[] = [];
  
  for (const enemy of enemyChampions) {
    const tags = getChampionTags(enemy);
    if (tags.includes('dive') && allyComp.tagCounts.peel <= 1) {
      threatsToWatch.push(`${enemy} can dive freely - no peel`);
    }
    if (tags.includes('pick') && tags.includes('burst')) {
      threatsToWatch.push(`${enemy} has high pick potential`);
    }
    if (tags.includes('scaling') && tags.includes('dps')) {
      threatsToWatch.push(`${enemy} will be a problem late`);
    }
  }
  
  // Key matchups (simplified - in production would check lane matchups)
  const keyMatchups: string[] = [];
  if (allyComp.tagCounts.early >= 2 && enemyComp.tagCounts.scaling >= 2) {
    keyMatchups.push('Early game is crucial - snowball or lose');
  }
  if (allyComp.tagCounts.engage >= 2 && enemyComp.tagCounts.poke >= 2) {
    keyMatchups.push('Land your engage before getting poked out');
  }
  
  return {
    allyComp,
    enemyComp,
    advantage,
    advantageReason,
    allyTips: allyTips.slice(0, 5),
    threatsToWatch: threatsToWatch.slice(0, 3),
    keyMatchups,
  };
}
