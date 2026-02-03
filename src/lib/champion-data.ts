// Champion role and archetype data for contextual tips
// This is a simplified version - in production, use Data Dragon or Community Dragon

export type ChampionRole = 'assassin' | 'mage' | 'tank' | 'fighter' | 'marksman' | 'support' | 'specialist';
export type Lane = 'top' | 'jungle' | 'mid' | 'bot' | 'support';

interface ChampionInfo {
  roles: ChampionRole[];
  primaryLanes: Lane[];
  threatLevel: 'low' | 'medium' | 'high'; // How dangerous in teamfights
  earlyGameStrength: 'weak' | 'medium' | 'strong';
  scalingPower: 'weak' | 'medium' | 'strong';
  burstDamage: boolean;
  crowdControl: 'none' | 'light' | 'heavy';
  mobility: 'low' | 'medium' | 'high';
}

// Champion database (common champions)
export const CHAMPION_DATA: Record<string, ChampionInfo> = {
  // Assassins
  Zed: { roles: ['assassin'], primaryLanes: ['mid'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'medium', burstDamage: true, crowdControl: 'none', mobility: 'high' },
  Talon: { roles: ['assassin'], primaryLanes: ['mid', 'jungle'], threatLevel: 'high', earlyGameStrength: 'strong', scalingPower: 'medium', burstDamage: true, crowdControl: 'light', mobility: 'high' },
  Katarina: { roles: ['assassin'], primaryLanes: ['mid'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: true, crowdControl: 'none', mobility: 'high' },
  Akali: { roles: ['assassin'], primaryLanes: ['mid', 'top'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: true, crowdControl: 'none', mobility: 'high' },
  Fizz: { roles: ['assassin'], primaryLanes: ['mid'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: true, crowdControl: 'light', mobility: 'high' },
  LeBlanc: { roles: ['assassin', 'mage'], primaryLanes: ['mid'], threatLevel: 'high', earlyGameStrength: 'strong', scalingPower: 'medium', burstDamage: true, crowdControl: 'light', mobility: 'high' },
  Qiyana: { roles: ['assassin'], primaryLanes: ['mid', 'jungle'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'medium', burstDamage: true, crowdControl: 'heavy', mobility: 'high' },
  Yone: { roles: ['assassin', 'fighter'], primaryLanes: ['mid', 'top'], threatLevel: 'high', earlyGameStrength: 'weak', scalingPower: 'strong', burstDamage: true, crowdControl: 'light', mobility: 'high' },
  Yasuo: { roles: ['assassin', 'fighter'], primaryLanes: ['mid', 'top'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: true, crowdControl: 'light', mobility: 'high' },
  Khazix: { roles: ['assassin'], primaryLanes: ['jungle'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: true, crowdControl: 'light', mobility: 'high' },
  Rengar: { roles: ['assassin'], primaryLanes: ['jungle', 'top'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: true, crowdControl: 'light', mobility: 'medium' },
  Evelynn: { roles: ['assassin'], primaryLanes: ['jungle'], threatLevel: 'high', earlyGameStrength: 'weak', scalingPower: 'strong', burstDamage: true, crowdControl: 'light', mobility: 'medium' },

  // Mages
  Ahri: { roles: ['mage', 'assassin'], primaryLanes: ['mid'], threatLevel: 'medium', earlyGameStrength: 'medium', scalingPower: 'medium', burstDamage: true, crowdControl: 'light', mobility: 'high' },
  Lux: { roles: ['mage', 'support'], primaryLanes: ['mid', 'support'], threatLevel: 'medium', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: true, crowdControl: 'light', mobility: 'low' },
  Syndra: { roles: ['mage'], primaryLanes: ['mid'], threatLevel: 'high', earlyGameStrength: 'strong', scalingPower: 'strong', burstDamage: true, crowdControl: 'light', mobility: 'low' },
  Orianna: { roles: ['mage'], primaryLanes: ['mid'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: true, crowdControl: 'heavy', mobility: 'low' },
  Viktor: { roles: ['mage'], primaryLanes: ['mid'], threatLevel: 'high', earlyGameStrength: 'weak', scalingPower: 'strong', burstDamage: true, crowdControl: 'light', mobility: 'low' },
  Azir: { roles: ['mage'], primaryLanes: ['mid'], threatLevel: 'high', earlyGameStrength: 'weak', scalingPower: 'strong', burstDamage: false, crowdControl: 'heavy', mobility: 'medium' },
  Xerath: { roles: ['mage'], primaryLanes: ['mid', 'support'], threatLevel: 'medium', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: true, crowdControl: 'light', mobility: 'low' },
  Veigar: { roles: ['mage'], primaryLanes: ['mid'], threatLevel: 'high', earlyGameStrength: 'weak', scalingPower: 'strong', burstDamage: true, crowdControl: 'heavy', mobility: 'low' },
  Annie: { roles: ['mage'], primaryLanes: ['mid', 'support'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: true, crowdControl: 'heavy', mobility: 'low' },
  Brand: { roles: ['mage'], primaryLanes: ['support', 'mid'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: true, crowdControl: 'light', mobility: 'low' },
  Cassiopeia: { roles: ['mage'], primaryLanes: ['mid'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: false, crowdControl: 'heavy', mobility: 'low' },
  Ryze: { roles: ['mage'], primaryLanes: ['mid', 'top'], threatLevel: 'medium', earlyGameStrength: 'weak', scalingPower: 'strong', burstDamage: false, crowdControl: 'light', mobility: 'medium' },

  // Tanks
  Ornn: { roles: ['tank'], primaryLanes: ['top'], threatLevel: 'medium', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: false, crowdControl: 'heavy', mobility: 'low' },
  Malphite: { roles: ['tank'], primaryLanes: ['top'], threatLevel: 'high', earlyGameStrength: 'weak', scalingPower: 'strong', burstDamage: true, crowdControl: 'heavy', mobility: 'medium' },
  Maokai: { roles: ['tank'], primaryLanes: ['jungle', 'support', 'top'], threatLevel: 'medium', earlyGameStrength: 'medium', scalingPower: 'medium', burstDamage: false, crowdControl: 'heavy', mobility: 'low' },
  Sion: { roles: ['tank'], primaryLanes: ['top'], threatLevel: 'medium', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: false, crowdControl: 'heavy', mobility: 'medium' },
  Chogath: { roles: ['tank'], primaryLanes: ['top'], threatLevel: 'medium', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: true, crowdControl: 'heavy', mobility: 'low' },
  Shen: { roles: ['tank'], primaryLanes: ['top'], threatLevel: 'medium', earlyGameStrength: 'medium', scalingPower: 'medium', burstDamage: false, crowdControl: 'light', mobility: 'high' },

  // Fighters/Bruisers
  Darius: { roles: ['fighter'], primaryLanes: ['top'], threatLevel: 'high', earlyGameStrength: 'strong', scalingPower: 'medium', burstDamage: true, crowdControl: 'light', mobility: 'low' },
  Garen: { roles: ['fighter', 'tank'], primaryLanes: ['top'], threatLevel: 'medium', earlyGameStrength: 'medium', scalingPower: 'medium', burstDamage: true, crowdControl: 'light', mobility: 'medium' },
  Renekton: { roles: ['fighter'], primaryLanes: ['top'], threatLevel: 'high', earlyGameStrength: 'strong', scalingPower: 'weak', burstDamage: true, crowdControl: 'light', mobility: 'medium' },
  Camille: { roles: ['fighter'], primaryLanes: ['top'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: true, crowdControl: 'heavy', mobility: 'high' },
  Fiora: { roles: ['fighter'], primaryLanes: ['top'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: true, crowdControl: 'light', mobility: 'high' },
  Irelia: { roles: ['fighter'], primaryLanes: ['top', 'mid'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: true, crowdControl: 'light', mobility: 'high' },
  Jax: { roles: ['fighter'], primaryLanes: ['top', 'jungle'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: true, crowdControl: 'light', mobility: 'medium' },
  Riven: { roles: ['fighter'], primaryLanes: ['top'], threatLevel: 'high', earlyGameStrength: 'strong', scalingPower: 'strong', burstDamage: true, crowdControl: 'light', mobility: 'high' },
  Aatrox: { roles: ['fighter'], primaryLanes: ['top'], threatLevel: 'high', earlyGameStrength: 'strong', scalingPower: 'medium', burstDamage: false, crowdControl: 'light', mobility: 'medium' },
  Mordekaiser: { roles: ['fighter'], primaryLanes: ['top'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: false, crowdControl: 'light', mobility: 'low' },
  Sett: { roles: ['fighter', 'tank'], primaryLanes: ['top'], threatLevel: 'high', earlyGameStrength: 'strong', scalingPower: 'medium', burstDamage: true, crowdControl: 'heavy', mobility: 'low' },

  // Marksmen/ADCs
  Jinx: { roles: ['marksman'], primaryLanes: ['bot'], threatLevel: 'high', earlyGameStrength: 'weak', scalingPower: 'strong', burstDamage: false, crowdControl: 'light', mobility: 'low' },
  Caitlyn: { roles: ['marksman'], primaryLanes: ['bot'], threatLevel: 'medium', earlyGameStrength: 'strong', scalingPower: 'strong', burstDamage: false, crowdControl: 'light', mobility: 'medium' },
  Ezreal: { roles: ['marksman'], primaryLanes: ['bot'], threatLevel: 'medium', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: false, crowdControl: 'none', mobility: 'high' },
  Vayne: { roles: ['marksman'], primaryLanes: ['bot', 'top'], threatLevel: 'high', earlyGameStrength: 'weak', scalingPower: 'strong', burstDamage: true, crowdControl: 'light', mobility: 'high' },
  Kaisa: { roles: ['marksman'], primaryLanes: ['bot'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: true, crowdControl: 'none', mobility: 'high' },
  Jhin: { roles: ['marksman'], primaryLanes: ['bot'], threatLevel: 'high', earlyGameStrength: 'strong', scalingPower: 'strong', burstDamage: true, crowdControl: 'light', mobility: 'medium' },
  Aphelios: { roles: ['marksman'], primaryLanes: ['bot'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: true, crowdControl: 'light', mobility: 'low' },
  Lucian: { roles: ['marksman'], primaryLanes: ['bot', 'mid'], threatLevel: 'medium', earlyGameStrength: 'strong', scalingPower: 'medium', burstDamage: true, crowdControl: 'none', mobility: 'high' },
  MissFortune: { roles: ['marksman'], primaryLanes: ['bot'], threatLevel: 'high', earlyGameStrength: 'strong', scalingPower: 'strong', burstDamage: true, crowdControl: 'light', mobility: 'low' },
  Draven: { roles: ['marksman'], primaryLanes: ['bot'], threatLevel: 'high', earlyGameStrength: 'strong', scalingPower: 'strong', burstDamage: true, crowdControl: 'light', mobility: 'medium' },
  Tristana: { roles: ['marksman'], primaryLanes: ['bot', 'mid'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: true, crowdControl: 'light', mobility: 'high' },
  Samira: { roles: ['marksman'], primaryLanes: ['bot'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: true, crowdControl: 'none', mobility: 'high' },

  // Supports
  Thresh: { roles: ['support', 'tank'], primaryLanes: ['support'], threatLevel: 'medium', earlyGameStrength: 'strong', scalingPower: 'medium', burstDamage: false, crowdControl: 'heavy', mobility: 'medium' },
  Lulu: { roles: ['support'], primaryLanes: ['support'], threatLevel: 'low', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: false, crowdControl: 'heavy', mobility: 'low' },
  Janna: { roles: ['support'], primaryLanes: ['support'], threatLevel: 'low', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: false, crowdControl: 'heavy', mobility: 'medium' },
  Nami: { roles: ['support'], primaryLanes: ['support'], threatLevel: 'low', earlyGameStrength: 'strong', scalingPower: 'medium', burstDamage: false, crowdControl: 'heavy', mobility: 'low' },
  Soraka: { roles: ['support'], primaryLanes: ['support'], threatLevel: 'low', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: false, crowdControl: 'light', mobility: 'low' },
  Yuumi: { roles: ['support'], primaryLanes: ['support'], threatLevel: 'low', earlyGameStrength: 'weak', scalingPower: 'strong', burstDamage: false, crowdControl: 'light', mobility: 'high' },
  Nautilus: { roles: ['support', 'tank'], primaryLanes: ['support'], threatLevel: 'medium', earlyGameStrength: 'strong', scalingPower: 'medium', burstDamage: false, crowdControl: 'heavy', mobility: 'low' },
  Leona: { roles: ['support', 'tank'], primaryLanes: ['support'], threatLevel: 'medium', earlyGameStrength: 'strong', scalingPower: 'medium', burstDamage: false, crowdControl: 'heavy', mobility: 'medium' },
  Blitzcrank: { roles: ['support', 'tank'], primaryLanes: ['support'], threatLevel: 'medium', earlyGameStrength: 'strong', scalingPower: 'weak', burstDamage: false, crowdControl: 'heavy', mobility: 'medium' },
  Pyke: { roles: ['support', 'assassin'], primaryLanes: ['support'], threatLevel: 'high', earlyGameStrength: 'strong', scalingPower: 'medium', burstDamage: true, crowdControl: 'heavy', mobility: 'high' },
  Senna: { roles: ['support', 'marksman'], primaryLanes: ['support'], threatLevel: 'medium', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: false, crowdControl: 'light', mobility: 'low' },

  // Junglers
  LeeSin: { roles: ['fighter'], primaryLanes: ['jungle'], threatLevel: 'high', earlyGameStrength: 'strong', scalingPower: 'weak', burstDamage: true, crowdControl: 'light', mobility: 'high' },
  Elise: { roles: ['mage', 'assassin'], primaryLanes: ['jungle'], threatLevel: 'high', earlyGameStrength: 'strong', scalingPower: 'weak', burstDamage: true, crowdControl: 'light', mobility: 'high' },
  Graves: { roles: ['marksman'], primaryLanes: ['jungle'], threatLevel: 'high', earlyGameStrength: 'strong', scalingPower: 'strong', burstDamage: true, crowdControl: 'light', mobility: 'medium' },
  Kindred: { roles: ['marksman'], primaryLanes: ['jungle'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: false, crowdControl: 'light', mobility: 'medium' },
  Nidalee: { roles: ['mage', 'assassin'], primaryLanes: ['jungle'], threatLevel: 'high', earlyGameStrength: 'strong', scalingPower: 'medium', burstDamage: true, crowdControl: 'none', mobility: 'high' },
  Viego: { roles: ['assassin', 'fighter'], primaryLanes: ['jungle'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: true, crowdControl: 'light', mobility: 'high' },
  Hecarim: { roles: ['fighter'], primaryLanes: ['jungle'], threatLevel: 'high', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: true, crowdControl: 'heavy', mobility: 'high' },
  Jarvan: { roles: ['fighter', 'tank'], primaryLanes: ['jungle'], threatLevel: 'medium', earlyGameStrength: 'strong', scalingPower: 'medium', burstDamage: false, crowdControl: 'heavy', mobility: 'high' },
  Vi: { roles: ['fighter'], primaryLanes: ['jungle'], threatLevel: 'high', earlyGameStrength: 'strong', scalingPower: 'medium', burstDamage: true, crowdControl: 'heavy', mobility: 'high' },
  Sejuani: { roles: ['tank'], primaryLanes: ['jungle'], threatLevel: 'medium', earlyGameStrength: 'medium', scalingPower: 'strong', burstDamage: false, crowdControl: 'heavy', mobility: 'medium' },
  Amumu: { roles: ['tank'], primaryLanes: ['jungle', 'support'], threatLevel: 'high', earlyGameStrength: 'weak', scalingPower: 'strong', burstDamage: false, crowdControl: 'heavy', mobility: 'medium' },
};

// Get champion info with fallback
export function getChampionInfo(championName: string): ChampionInfo {
  const normalized = championName.replace(/[^a-zA-Z]/g, '');
  return CHAMPION_DATA[normalized] || {
    roles: ['fighter'],
    primaryLanes: ['mid'],
    threatLevel: 'medium',
    earlyGameStrength: 'medium',
    scalingPower: 'medium',
    burstDamage: false,
    crowdControl: 'light',
    mobility: 'medium',
  };
}

// Generate matchup advice
export function getMatchupAdvice(yourChampion: string, enemyChampion: string): string[] {
  const you = getChampionInfo(yourChampion);
  const enemy = getChampionInfo(enemyChampion);
  const advice: string[] = [];

  // Mobility vs low mobility
  if (enemy.mobility === 'high' && you.mobility === 'low') {
    advice.push(`${enemyChampion} is very mobile - save your CC for when they commit`);
  }

  // Burst damage warning
  if (enemy.burstDamage && enemy.threatLevel === 'high') {
    advice.push(`${enemyChampion} has high burst - respect their all-in potential`);
  }

  // Heavy CC warning
  if (enemy.crowdControl === 'heavy') {
    advice.push(`Watch out for ${enemyChampion}'s CC - position carefully`);
  }

  // Early game strength
  if (enemy.earlyGameStrength === 'strong' && you.earlyGameStrength === 'weak') {
    advice.push(`${enemyChampion} is strong early - play safe and scale`);
  } else if (enemy.earlyGameStrength === 'weak' && you.earlyGameStrength === 'strong') {
    advice.push(`You're stronger early than ${enemyChampion} - look for trades`);
  }

  // Scaling
  if (enemy.scalingPower === 'strong') {
    advice.push(`${enemyChampion} scales well - try to end before late game`);
  }

  // Assassin vs squishy
  if (enemy.roles.includes('assassin') && (you.roles.includes('marksman') || you.roles.includes('mage'))) {
    advice.push(`${enemyChampion} will look to assassinate you - stay with your team`);
  }

  return advice.slice(0, 3);
}

// Get threats to watch out for
export function getThreatsToWatch(yourChampion: string, enemyChampions: string[]): Array<{
  champion: string;
  reason: string;
  dangerLevel: 'low' | 'medium' | 'high';
}> {
  const you = getChampionInfo(yourChampion);
  const threats: Array<{ champion: string; reason: string; dangerLevel: 'low' | 'medium' | 'high' }> = [];

  for (const enemyName of enemyChampions) {
    const enemy = getChampionInfo(enemyName);

    // High threat assassins
    if (enemy.roles.includes('assassin') && enemy.threatLevel === 'high') {
      threats.push({
        champion: enemyName,
        reason: 'High burst assassin - can one-shot you',
        dangerLevel: 'high',
      });
    }
    // Heavy CC threats
    else if (enemy.crowdControl === 'heavy' && enemy.threatLevel !== 'low') {
      threats.push({
        champion: enemyName,
        reason: 'Heavy CC - can lock you down',
        dangerLevel: 'medium',
      });
    }
    // Strong early game jungler
    else if (enemy.primaryLanes.includes('jungle') && enemy.earlyGameStrength === 'strong') {
      threats.push({
        champion: enemyName,
        reason: 'Strong early ganks - ward and play safe',
        dangerLevel: 'high',
      });
    }
    // Scaling carries
    else if (enemy.scalingPower === 'strong' && enemy.threatLevel === 'high') {
      threats.push({
        champion: enemyName,
        reason: 'Scales hard - shut down early or snowball',
        dangerLevel: 'medium',
      });
    }
  }

  // Sort by danger level
  return threats.sort((a, b) => {
    const order = { high: 0, medium: 1, low: 2 };
    return order[a.dangerLevel] - order[b.dangerLevel];
  }).slice(0, 4);
}
