// Champion analysis data for team composition analysis
// Used to generate contextual game plans based on team comps

export interface ChampionData {
  name: string;
  class: 'Tank' | 'Fighter' | 'Assassin' | 'Mage' | 'Marksman' | 'Support';
  subclass?: string;
  damageType: 'AD' | 'AP' | 'Mixed' | 'True';
  tags: string[];
  hasKnockup?: boolean;
  hasHardCC?: boolean;
  hasExecute?: boolean;
  hasShield?: boolean;
  hasHeal?: boolean;
  hasStealth?: boolean;
  hasGlobalUlt?: boolean;
  hasDash?: boolean;
  synergyWith?: string[]; // Champions that synergize well
  strongAgainst?: string[]; // Champions this counters
  weakAgainst?: string[]; // Champions that counter this
}

// Comprehensive champion database
export const CHAMPION_DATA: Record<string, ChampionData> = {
  // Tanks
  Malphite: {
    name: 'Malphite',
    class: 'Tank',
    subclass: 'Vanguard',
    damageType: 'AP',
    tags: ['engage', 'armor-stacker', 'aoe-cc', 'anti-ad'],
    hasKnockup: true,
    hasHardCC: true,
    synergyWith: ['Yasuo', 'Samira', 'MissFortune', 'Orianna'],
    strongAgainst: ['Jax', 'Tryndamere', 'ADCs'],
    weakAgainst: ['Sylas', 'Mordekaiser', 'Gwen', 'Vayne', 'Fiora', 'AP-tops', 'true-damage'],
  },
  Ornn: {
    name: 'Ornn',
    class: 'Tank',
    subclass: 'Vanguard',
    damageType: 'Mixed',
    tags: ['engage', 'scaling', 'item-upgrades', 'cc-chain'],
    hasKnockup: true,
    hasHardCC: true,
    synergyWith: ['Jinx', 'Yasuo', 'Samira', 'scaling-comps'],
    strongAgainst: ['Sion', 'Maokai', 'Cho\'Gath'],
    weakAgainst: ['Fiora', 'Vayne', 'Gwen'],
  },
  Leona: {
    name: 'Leona',
    class: 'Support',
    subclass: 'Vanguard',
    damageType: 'AP',
    tags: ['engage', 'all-in', 'cc-chain', 'tanky'],
    hasHardCC: true,
    synergyWith: ['Samira', 'MissFortune', 'Draven', 'burst-adcs'],
    strongAgainst: ['Senna', 'Soraka', 'Yuumi', 'enchanters'],
    weakAgainst: ['Morgana', 'Tahm Kench', 'Braum'],
  },
  Nautilus: {
    name: 'Nautilus',
    class: 'Support',
    subclass: 'Vanguard',
    damageType: 'AP',
    tags: ['engage', 'hook', 'cc-chain', 'point-click-cc'],
    hasKnockup: true,
    hasHardCC: true,
    synergyWith: ['Samira', 'Kaisa', 'Lucian', 'follow-up'],
    strongAgainst: ['Senna', 'Lux', 'Xerath', 'immobile'],
    weakAgainst: ['Morgana', 'Sivir', 'Ezreal'],
  },
  Blitzcrank: {
    name: 'Blitzcrank',
    class: 'Support',
    subclass: 'Catcher',
    damageType: 'AP',
    tags: ['hook', 'pick', 'silence', 'roam'],
    hasKnockup: true,
    hasHardCC: true,
    synergyWith: ['Draven', 'Lucian', 'burst-adcs'],
    strongAgainst: ['Senna', 'Soraka', 'Jinx', 'immobile'],
    weakAgainst: ['Morgana', 'Sivir', 'Ezreal'],
  },

  // Fighters
  Jax: {
    name: 'Jax',
    class: 'Fighter',
    subclass: 'Skirmisher',
    damageType: 'Mixed',
    tags: ['split-push', 'duelist', 'anti-aa', 'scaling'],
    hasHardCC: true,
    hasDash: true,
    synergyWith: ['Lulu', 'Karma', 'buff-supports'],
    strongAgainst: ['Tryndamere', 'Fiora', 'Irelia', 'auto-attackers'],
    weakAgainst: ['Malphite', 'Teemo', 'Gragas'],
  },
  Darius: {
    name: 'Darius',
    class: 'Fighter',
    subclass: 'Juggernaut',
    damageType: 'AD',
    tags: ['lane-bully', 'execute', 'bleed', 'teamfight-resets'],
    hasExecute: true,
    hasHardCC: true,
    synergyWith: ['Yuumi', 'Lulu', 'Orianna', 'speed-buffs'],
    strongAgainst: ['Garen', 'Sion', 'Maokai', 'melee-tanks'],
    weakAgainst: ['Vayne', 'Quinn', 'Kayle', 'ranged'],
  },
  Aatrox: {
    name: 'Aatrox',
    class: 'Fighter',
    subclass: 'Juggernaut',
    damageType: 'AD',
    tags: ['drain-tank', 'teamfight', 'aoe', 'sustain'],
    hasKnockup: true,
    hasHardCC: true,
    hasHeal: true,
    synergyWith: ['Lulu', 'Yuumi', 'Orianna'],
    strongAgainst: ['Sion', 'Maokai', 'Ornn', 'tanks'],
    weakAgainst: ['Fiora', 'Irelia', 'Camille'],
  },
  Garen: {
    name: 'Garen',
    class: 'Fighter',
    subclass: 'Juggernaut',
    damageType: 'Mixed',
    tags: ['simple', 'execute', 'silence', 'passive-regen'],
    hasExecute: true,
    hasHeal: true,
    synergyWith: ['Yuumi', 'Lulu', 'Morgana'],
    strongAgainst: ['Nasus', 'Sion', 'melee-weak-early'],
    weakAgainst: ['Vayne', 'Quinn', 'Teemo', 'ranged'],
  },
  Camille: {
    name: 'Camille',
    class: 'Fighter',
    subclass: 'Diver',
    damageType: 'Mixed',
    tags: ['split-push', 'lockdown', 'true-damage', 'mobility'],
    hasHardCC: true,
    hasShield: true,
    hasDash: true,
    synergyWith: ['Orianna', 'Lulu', 'Karma'],
    strongAgainst: ['Sion', 'Maokai', 'Ornn', 'immobile-tanks'],
    weakAgainst: ['Jax', 'Renekton', 'Poppy'],
  },
  Renekton: {
    name: 'Renekton',
    class: 'Fighter',
    subclass: 'Diver',
    damageType: 'AD',
    tags: ['lane-bully', 'early-game', 'stun', 'sustain'],
    hasHardCC: true,
    hasHeal: true,
    hasDash: true,
    synergyWith: ['Jarvan', 'Orianna', 'dive-comps'],
    strongAgainst: ['Riven', 'Fiora', 'early-weak'],
    weakAgainst: ['Quinn', 'Vayne', 'Illaoi'],
  },

  // Assassins
  Zed: {
    name: 'Zed',
    class: 'Assassin',
    damageType: 'AD',
    tags: ['burst', 'outplay', 'split-push', 'ad-assassin'],
    hasDash: true,
    synergyWith: ['Nautilus', 'Leona', 'engage-supports'],
    strongAgainst: ['Lux', 'Xerath', 'Syndra', 'immobile-mages'],
    weakAgainst: ['Lissandra', 'Malzahar', 'Galio'],
  },
  Katarina: {
    name: 'Katarina',
    class: 'Assassin',
    damageType: 'Mixed',
    tags: ['resets', 'aoe', 'roam', 'snowball'],
    hasDash: true,
    synergyWith: ['Nautilus', 'Leona', 'Amumu', 'cc-setup'],
    strongAgainst: ['Lux', 'Veigar', 'immobile-mages'],
    weakAgainst: ['Diana', 'Kassadin', 'Galio'],
  },
  Talon: {
    name: 'Talon',
    class: 'Assassin',
    damageType: 'AD',
    tags: ['roam', 'burst', 'parkour', 'early-game'],
    hasDash: true,
    hasStealth: true,
    synergyWith: ['Nautilus', 'Leona', 'engage-supports'],
    strongAgainst: ['Lux', 'Xerath', 'immobile-mages'],
    weakAgainst: ['Pantheon', 'Malzahar', 'Lissandra'],
  },
  Akali: {
    name: 'Akali',
    class: 'Assassin',
    damageType: 'AP',
    tags: ['outplay', 'shroud', 'mobility', 'ap-assassin'],
    hasDash: true,
    hasStealth: true,
    synergyWith: ['Nautilus', 'Jarvan', 'Orianna'],
    strongAgainst: ['Lux', 'Viktor', 'immobile-mages'],
    weakAgainst: ['Kassadin', 'Galio', 'Annie'],
  },
  KhaZix: {
    name: 'Kha\'Zix',
    class: 'Assassin',
    damageType: 'AD',
    tags: ['isolation', 'resets', 'stealth', 'invade'],
    hasDash: true,
    hasStealth: true,
    synergyWith: ['Orianna', 'Lulu', 'Nautilus'],
    strongAgainst: ['Evelynn', 'Nidalee', 'squishies'],
    weakAgainst: ['Rammus', 'Lee Sin', 'Elise'],
  },

  // Mages
  Ahri: {
    name: 'Ahri',
    class: 'Mage',
    subclass: 'Burst',
    damageType: 'AP',
    tags: ['pick', 'mobility', 'safe', 'charm'],
    hasHardCC: true,
    hasDash: true,
    hasHeal: true,
    synergyWith: ['Lee Sin', 'Jarvan', 'engage-junglers'],
    strongAgainst: ['Viktor', 'Xerath', 'immobile-mages'],
    weakAgainst: ['Kassadin', 'Galio', 'Fizz'],
  },
  Viktor: {
    name: 'Viktor',
    class: 'Mage',
    subclass: 'Control',
    damageType: 'AP',
    tags: ['scaling', 'zone-control', 'aoe', 'waveclear'],
    hasHardCC: true,
    hasShield: true,
    synergyWith: ['Jarvan', 'Amumu', 'wombo-combo'],
    strongAgainst: ['Lux', 'Xerath', 'artillery'],
    weakAgainst: ['Fizz', 'Zed', 'Kassadin'],
  },
  Lux: {
    name: 'Lux',
    class: 'Mage',
    subclass: 'Artillery',
    damageType: 'AP',
    tags: ['poke', 'burst', 'catch', 'shield'],
    hasHardCC: true,
    hasShield: true,
    hasGlobalUlt: true,
    synergyWith: ['Jarvan', 'Amumu', 'MissFortune'],
    strongAgainst: ['Veigar', 'Annie', 'short-range'],
    weakAgainst: ['Fizz', 'Zed', 'Yasuo'],
  },
  Syndra: {
    name: 'Syndra',
    class: 'Mage',
    subclass: 'Burst',
    damageType: 'AP',
    tags: ['burst', 'zone', 'stun', 'lane-bully'],
    hasHardCC: true,
    synergyWith: ['Jarvan', 'Lee Sin', 'engage'],
    strongAgainst: ['Veigar', 'Annie', 'short-range'],
    weakAgainst: ['Fizz', 'Kassadin', 'Yasuo'],
  },

  // Marksmen
  Jinx: {
    name: 'Jinx',
    class: 'Marksman',
    damageType: 'AD',
    tags: ['hypercarry', 'resets', 'aoe', 'scaling'],
    hasHardCC: true,
    hasGlobalUlt: true,
    synergyWith: ['Lulu', 'Thresh', 'Nautilus', 'peel-supports'],
    strongAgainst: ['Ezreal', 'Sivir', 'utility-adcs'],
    weakAgainst: ['Draven', 'Lucian', 'Caitlyn', 'lane-bullies'],
  },
  Vayne: {
    name: 'Vayne',
    class: 'Marksman',
    damageType: 'Mixed',
    tags: ['tank-shredder', 'duelist', 'scaling', 'outplay'],
    hasHardCC: true,
    hasDash: true,
    hasStealth: true,
    synergyWith: ['Lulu', 'Thresh', 'Braum', 'peel-supports'],
    strongAgainst: ['Malphite', 'Ornn', 'tanks'],
    weakAgainst: ['Caitlyn', 'Draven', 'MissFortune', 'lane-bullies'],
  },
  Caitlyn: {
    name: 'Caitlyn',
    class: 'Marksman',
    damageType: 'AD',
    tags: ['lane-bully', 'siege', 'range', 'traps'],
    hasDash: true,
    synergyWith: ['Lux', 'Morgana', 'Karma', 'poke-supports'],
    strongAgainst: ['Vayne', 'Kaisa', 'short-range'],
    weakAgainst: ['Samira', 'Sivir', 'Draven'],
  },
  Ezreal: {
    name: 'Ezreal',
    class: 'Marksman',
    damageType: 'Mixed',
    tags: ['poke', 'safe', 'mobility', 'spell-weave'],
    hasDash: true,
    hasGlobalUlt: true,
    synergyWith: ['Karma', 'Yuumi', 'Braum'],
    strongAgainst: ['Ashe', 'Jinx', 'immobile-adcs'],
    weakAgainst: ['Draven', 'Kalista', 'Lucian'],
  },
  MissFortune: {
    name: 'Miss Fortune',
    class: 'Marksman',
    damageType: 'AD',
    tags: ['lane-bully', 'wombo-combo', 'aoe-ult', 'simple'],
    synergyWith: ['Leona', 'Nautilus', 'Amumu', 'cc-chains'],
    strongAgainst: ['Ezreal', 'Vayne', 'scaling-adcs'],
    weakAgainst: ['Samira', 'Yasuo', 'Sivir'],
  },

  // Supports
  Thresh: {
    name: 'Thresh',
    class: 'Support',
    subclass: 'Catcher',
    damageType: 'AP',
    tags: ['playmaking', 'lantern', 'hook', 'peel'],
    hasKnockup: true,
    hasHardCC: true,
    hasShield: true,
    synergyWith: ['Kalista', 'Samira', 'Draven'],
    strongAgainst: ['Senna', 'Soraka', 'enchanters'],
    weakAgainst: ['Morgana', 'Sivir', 'Ezreal'],
  },
  Lulu: {
    name: 'Lulu',
    class: 'Support',
    subclass: 'Enchanter',
    damageType: 'AP',
    tags: ['peel', 'polymorph', 'buff', 'anti-assassin'],
    hasKnockup: true,
    hasHardCC: true,
    hasShield: true,
    synergyWith: ['Kogmaw', 'Jinx', 'Vayne', 'Twitch', 'hypercarries'],
    strongAgainst: ['Zed', 'Talon', 'Katarina', 'assassins'],
    weakAgainst: ['Zyra', 'Brand', 'Xerath', 'poke-mages'],
  },
  Milio: {
    name: 'Milio',
    class: 'Support',
    subclass: 'Enchanter',
    damageType: 'AP',
    tags: ['cleanse', 'peel', 'range-buff', 'sustain'],
    hasShield: true,
    hasHeal: true,
    synergyWith: ['Jinx', 'Kogmaw', 'Twitch', 'hypercarries'],
    strongAgainst: ['Ashe', 'Leona', 'cc-comps'],
    weakAgainst: ['Blitzcrank', 'Nautilus', 'Leona', 'engage'],
  },
  Soraka: {
    name: 'Soraka',
    class: 'Support',
    subclass: 'Enchanter',
    damageType: 'AP',
    tags: ['healing', 'global-ult', 'sustain', 'silence'],
    hasHardCC: true,
    hasHeal: true,
    hasGlobalUlt: true,
    synergyWith: ['Kogmaw', 'Jinx', 'Vayne', 'hypercarries'],
    strongAgainst: ['Senna', 'poke-lanes'],
    weakAgainst: ['Pyke', 'Blitzcrank', 'Nautilus', 'all-in'],
  },
  Senna: {
    name: 'Senna',
    class: 'Support',
    subclass: 'Enchanter',
    damageType: 'AD',
    tags: ['scaling', 'poke', 'heal', 'camo'],
    hasHardCC: true,
    hasHeal: true,
    hasGlobalUlt: true,
    hasStealth: true,
    synergyWith: ['Tahm Kench', 'Seraphine', 'Jhin'],
    strongAgainst: ['Soraka', 'poke-lanes'],
    weakAgainst: ['Blitzcrank', 'Nautilus', 'Leona', 'engage'],
  },
  Pyke: {
    name: 'Pyke',
    class: 'Support',
    subclass: 'Assassin',
    damageType: 'AD',
    tags: ['execute', 'gold-share', 'roam', 'hook'],
    hasExecute: true,
    hasHardCC: true,
    hasDash: true,
    hasStealth: true,
    synergyWith: ['Draven', 'Kalista', 'Lucian'],
    strongAgainst: ['Soraka', 'Senna', 'enchanters'],
    weakAgainst: ['Nautilus', 'Leona', 'Morgana'],
  },

  // Junglers
  LeeSin: {
    name: 'Lee Sin',
    class: 'Fighter',
    subclass: 'Diver',
    damageType: 'AD',
    tags: ['early-game', 'playmaking', 'insec', 'invade'],
    hasKnockup: true,
    hasHardCC: true,
    hasDash: true,
    hasShield: true,
    synergyWith: ['Yasuo', 'Orianna', 'Samira'],
    strongAgainst: ['Evelynn', 'Nidalee', 'squishies'],
    weakAgainst: ['Rammus', 'Elise', 'Shyvana'],
  },
  Viego: {
    name: 'Viego',
    class: 'Fighter',
    subclass: 'Skirmisher',
    damageType: 'AD',
    tags: ['resets', 'possess', 'sustain', 'flexible'],
    hasHardCC: true,
    hasDash: true,
    hasStealth: true,
    hasHeal: true,
    synergyWith: ['Lulu', 'Orianna', 'Karma'],
    strongAgainst: ['Evelynn', 'Nidalee', 'squishies'],
    weakAgainst: ['Rammus', 'Poppy', 'Lee Sin'],
  },
  Hecarim: {
    name: 'Hecarim',
    class: 'Fighter',
    subclass: 'Diver',
    damageType: 'AD',
    tags: ['engage', 'speed', 'teamfight', 'scaling'],
    hasHardCC: true,
    hasHeal: true,
    synergyWith: ['Orianna', 'Lulu', 'Yasuo'],
    strongAgainst: ['Evelynn', 'Karthus', 'farm-junglers'],
    weakAgainst: ['Lillia', 'Kindred', 'Graves'],
  },

  // Add Yasuo for synergy detection
  Yasuo: {
    name: 'Yasuo',
    class: 'Fighter',
    subclass: 'Skirmisher',
    damageType: 'AD',
    tags: ['knockup-synergy', 'windwall', 'scaling', 'crit'],
    hasKnockup: true,
    hasHardCC: true,
    hasDash: true,
    hasShield: true,
    synergyWith: ['Malphite', 'Diana', 'Gragas', 'Alistar', 'knockup-champs'],
    strongAgainst: ['Lux', 'Xerath', 'projectile-mages'],
    weakAgainst: ['Renekton', 'Pantheon', 'Annie'],
  },
  Samira: {
    name: 'Samira',
    class: 'Marksman',
    damageType: 'AD',
    tags: ['resets', 'windwall', 'all-in', 'melee-range'],
    hasDash: true,
    synergyWith: ['Nautilus', 'Leona', 'Thresh', 'cc-supports'],
    strongAgainst: ['Ezreal', 'Sivir', 'poke-adcs'],
    weakAgainst: ['Tristana', 'Draven', 'self-peel-adcs'],
  },
};

// Champion role mapping
export const CHAMPION_ROLES: Record<string, string[]> = {
  Top: ['Malphite', 'Ornn', 'Jax', 'Darius', 'Aatrox', 'Garen', 'Camille', 'Renekton'],
  Jungle: ['LeeSin', 'Viego', 'KhaZix', 'Hecarim'],
  Mid: ['Ahri', 'Viktor', 'Lux', 'Syndra', 'Zed', 'Katarina', 'Talon', 'Akali', 'Yasuo'],
  ADC: ['Jinx', 'Vayne', 'Caitlyn', 'Ezreal', 'MissFortune', 'Samira'],
  Support: ['Thresh', 'Lulu', 'Nautilus', 'Leona', 'Blitzcrank', 'Milio', 'Soraka', 'Senna', 'Pyke'],
};

// Get champion data by name (handles formatting)
export function getChampionData(championName: string): ChampionData | null {
  // Direct match
  if (CHAMPION_DATA[championName]) {
    return CHAMPION_DATA[championName];
  }

  // Try without spaces and special chars
  const normalized = championName.replace(/[^a-zA-Z]/g, '');
  for (const [key, data] of Object.entries(CHAMPION_DATA)) {
    if (key.replace(/[^a-zA-Z]/g, '').toLowerCase() === normalized.toLowerCase()) {
      return data;
    }
  }

  return null;
}

// Analyze team composition
export interface TeamCompAnalysis {
  damageProfile: { ad: number; ap: number; true_: number };
  hasEngange: boolean;
  hasPeel: boolean;
  hasSustain: boolean;
  hasWaveclear: boolean;
  hasSplitPush: boolean;
  scalingScore: number; // 1-10
  earlyGameScore: number; // 1-10
  teamfightScore: number; // 1-10
  pickScore: number; // 1-10
  tags: string[];
}

export function analyzeTeamComp(champions: string[]): TeamCompAnalysis {
  const analysis: TeamCompAnalysis = {
    damageProfile: { ad: 0, ap: 0, true_: 0 },
    hasEngange: false,
    hasPeel: false,
    hasSustain: false,
    hasWaveclear: false,
    hasSplitPush: false,
    scalingScore: 5,
    earlyGameScore: 5,
    teamfightScore: 5,
    pickScore: 5,
    tags: [],
  };

  for (const champ of champions) {
    const data = getChampionData(champ);
    if (!data) continue;

    // Damage profile
    if (data.damageType === 'AD') analysis.damageProfile.ad++;
    else if (data.damageType === 'AP') analysis.damageProfile.ap++;
    else if (data.damageType === 'Mixed') {
      analysis.damageProfile.ad += 0.5;
      analysis.damageProfile.ap += 0.5;
    }

    // Team traits
    if (data.tags.includes('engage')) analysis.hasEngange = true;
    if (data.tags.includes('peel') || data.tags.includes('polymorph')) analysis.hasPeel = true;
    if (data.hasHeal || data.tags.includes('sustain')) analysis.hasSustain = true;
    if (data.tags.includes('waveclear') || data.tags.includes('aoe')) analysis.hasWaveclear = true;
    if (data.tags.includes('split-push') || data.tags.includes('duelist')) analysis.hasSplitPush = true;

    // Scoring
    if (data.tags.includes('scaling') || data.tags.includes('hypercarry')) analysis.scalingScore += 1;
    if (data.tags.includes('early-game') || data.tags.includes('lane-bully')) analysis.earlyGameScore += 1;
    if (data.tags.includes('teamfight') || data.tags.includes('aoe-cc')) analysis.teamfightScore += 1;
    if (data.tags.includes('pick') || data.tags.includes('hook') || data.tags.includes('catch')) analysis.pickScore += 1;
  }

  // Identify comp type
  if (analysis.scalingScore >= 7) analysis.tags.push('Late-game scaling');
  if (analysis.earlyGameScore >= 7) analysis.tags.push('Early-game focused');
  if (analysis.teamfightScore >= 7) analysis.tags.push('Strong teamfight');
  if (analysis.pickScore >= 7) analysis.tags.push('Pick composition');
  if (analysis.hasSplitPush) analysis.tags.push('Split-push threat');

  // Damage balance
  if (analysis.damageProfile.ad >= 4) analysis.tags.push('Heavy AD (stack armor)');
  if (analysis.damageProfile.ap >= 3) analysis.tags.push('Heavy AP (stack MR)');

  return analysis;
}

// Find synergies between your champion and teammates
export function findSynergies(yourChamp: string, teammates: string[]): string[] {
  const synergies: string[] = [];
  const yourData = getChampionData(yourChamp);
  if (!yourData) return synergies;

  for (const teammate of teammates) {
    const teamData = getChampionData(teammate);
    if (!teamData) continue;

    // Check explicit synergies
    if (yourData.synergyWith?.some(s => teammate.toLowerCase().includes(s.toLowerCase()))) {
      synergies.push(`${yourChamp} + ${teammate} is a strong combo`);
    }

    // Knockup synergy for Yasuo
    if (yourChamp === 'Yasuo' && teamData.hasKnockup) {
      synergies.push(`${teammate} knockup → Yasuo R is devastating`);
    }
    if (teammate === 'Yasuo' && yourData.hasKnockup) {
      synergies.push(`Your knockup sets up Yasuo R`);
    }

    // Wombo combo detection
    if (yourData.tags.includes('aoe-ult') || yourData.tags.includes('wombo-combo')) {
      if (teamData.hasKnockup || teamData.tags.includes('engage')) {
        synergies.push(`${teammate} engage → ${yourChamp} follow-up`);
      }
    }

    // Hypercarry + peel
    if (yourData.tags.includes('hypercarry') && teamData.tags.includes('peel')) {
      synergies.push(`${teammate} can peel for you - play safe and scale`);
    }

    // Engage + follow-up
    if (yourData.tags.includes('engage') && (teamData.tags.includes('burst') || teamData.class === 'Marksman')) {
      synergies.push(`Engage for ${teammate} - they have the damage`);
    }
  }

  return [...new Set(synergies)].slice(0, 4);
}

// Find threats from enemy team
export function findThreats(yourChamp: string, enemies: string[]): string[] {
  const threats: string[] = [];
  const yourData = getChampionData(yourChamp);

  for (const enemy of enemies) {
    const enemyData = getChampionData(enemy);

    // Check if this champion explicitly counters you
    if (yourData?.weakAgainst?.some(c => enemy.toLowerCase().includes(c.toLowerCase()))) {
      threats.push(`${enemy} counters you - play safe`);
    }

    // Tank-specific threats (Vayne, Fiora, etc. with true damage/tank-shredding)
    if (yourData?.class === 'Tank' || yourData?.tags.includes('armor-stacker')) {
      const tankShredders = ['vayne', 'fiora', 'gwen', 'kog\'maw', 'brand'];
      if (tankShredders.some(ts => enemy.toLowerCase().includes(ts))) {
        threats.push(`${enemy} shreds tanks - avoid extended trades`);
      }
    }

    if (!enemyData) continue;

    // Assassin vs squishy
    if (enemyData.class === 'Assassin' && yourData && (yourData.class === 'Marksman' || yourData.class === 'Mage')) {
      threats.push(`Watch for ${enemy} flanks`);
    }

    // Anti-heal needed
    if (enemyData.hasHeal || enemyData.tags.includes('drain-tank') || enemyData.tags.includes('sustain')) {
      threats.push(`Build anti-heal for ${enemy}`);
    }

    // Hook threats
    if (enemyData.tags.includes('hook') && yourData && !yourData.hasDash) {
      threats.push(`Dodge ${enemy} hooks - you have no escape`);
    }

    // Engage threats
    if (enemyData.tags.includes('engage') && yourData && (yourData.class === 'Marksman' || yourData.class === 'Mage')) {
      threats.push(`Respect ${enemy} engage range`);
    }

    // Dive threats
    if ((enemyData.subclass === 'Diver' || enemyData.subclass === 'Assassin') && yourData?.class === 'Marksman') {
      threats.push(`${enemy} will dive you - stay near peel`);
    }
  }

  return [...new Set(threats)].slice(0, 5);
}

// Generate itemization advice
export function getItemizationAdvice(yourChamp: string, enemies: string[]): string[] {
  const advice: string[] = [];
  const yourData = getChampionData(yourChamp);

  let adCount = 0;
  let apCount = 0;
  let healCount = 0;
  let shieldCount = 0;

  for (const enemy of enemies) {
    const data = getChampionData(enemy);

    // If we don't have data, infer from champion class/name
    if (!data) {
      // Common AD champions
      const adChamps = ['zed', 'talon', 'graves', 'draven', 'pyke', 'khazix', 'rengar', 'yasuo', 'yone', 'viego', 'kayn'];
      const apChamps = ['syndra', 'ahri', 'leblanc', 'veigar', 'brand', 'zyra'];

      if (adChamps.some(c => enemy.toLowerCase().includes(c))) {
        adCount++;
      } else if (apChamps.some(c => enemy.toLowerCase().includes(c))) {
        apCount++;
      }
      continue;
    }

    if (data.damageType === 'AD') adCount++;
    else if (data.damageType === 'AP') apCount++;
    else if (data.damageType === 'Mixed') {
      adCount += 0.5;
      apCount += 0.5;
    }
    if (data.hasHeal || data.tags.includes('sustain') || data.tags.includes('drain-tank')) healCount++;
    if (data.hasShield) shieldCount++;
  }

  // Defensive itemization
  if (adCount >= 4) {
    advice.push('Stack armor - enemy is full AD');
  } else if (adCount >= 3) {
    advice.push('Prioritize armor items - heavy AD threat');
  }

  if (apCount >= 3) {
    advice.push('Build MR - heavy AP threat');
  } else if (apCount >= 2) {
    advice.push('Consider MR - multiple AP threats');
  }

  // Anti-heal
  if (healCount >= 2) {
    if (yourData?.damageType === 'AD') {
      advice.push('Rush Executioner\'s Calling - multiple healing threats');
    } else {
      advice.push('Build Oblivion Orb early - multiple healing threats');
    }
  } else if (healCount >= 1) {
    advice.push('Consider anti-heal for sustain threats');
  }

  // Shield-breaking
  if (shieldCount >= 2) {
    advice.push('Consider Serpent\'s Fang - multiple shields');
  }

  return advice;
}

// Generate win condition
export function generateWinCondition(
  yourChamp: string,
  teammates: string[],
  enemies: string[],
  allyAnalysis: TeamCompAnalysis,
  enemyAnalysis: TeamCompAnalysis
): string[] {
  const conditions: string[] = [];
  const yourData = getChampionData(yourChamp);

  // Scaling advantage
  if (allyAnalysis.scalingScore > enemyAnalysis.scalingScore + 2) {
    conditions.push('You outscale - play safe early, win late');
  }

  // Early game advantage
  if (allyAnalysis.earlyGameScore > enemyAnalysis.earlyGameScore + 2) {
    conditions.push('Your team is stronger early - fight before 20 min');
  }

  // Teamfight vs split
  if (allyAnalysis.teamfightScore > enemyAnalysis.teamfightScore) {
    conditions.push('Force 5v5 teamfights - you win them');
  } else if (allyAnalysis.hasSplitPush && !enemyAnalysis.hasSplitPush) {
    conditions.push('Avoid 5v5 - split push to win');
  }

  // Engage advantage
  if (allyAnalysis.hasEngange && !enemyAnalysis.hasEngange) {
    conditions.push('You have engage, they don\'t - look for picks');
  }

  // Champion-specific
  if (yourData?.tags.includes('hypercarry')) {
    conditions.push('You\'re the win condition - farm safely and carry late');
  }
  if (yourData?.tags.includes('engage')) {
    conditions.push('Look for multi-man engages to start fights');
  }

  return conditions.slice(0, 3);
}
