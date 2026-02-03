/**
 * Data Dragon (DDragon) utilities for champion images and data
 */

const DDRAGON_VERSION = '14.24.1';
const DDRAGON_BASE = `https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VERSION}`;

export function getChampionSquare(championName: string): string {
  // Handle special champion name cases
  const normalized = normalizeChampionName(championName);
  return `${DDRAGON_BASE}/img/champion/${normalized}.png`;
}

export function getChampionSplash(championName: string, skinNum: number = 0): string {
  const normalized = normalizeChampionName(championName);
  return `https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${normalized}_${skinNum}.jpg`;
}

export function getChampionLoading(championName: string, skinNum: number = 0): string {
  const normalized = normalizeChampionName(championName);
  return `https://ddragon.leagueoflegends.com/cdn/img/champion/loading/${normalized}_${skinNum}.jpg`;
}

export function getItemIcon(itemId: number): string {
  return `${DDRAGON_BASE}/img/item/${itemId}.png`;
}

export function getSpellIcon(spellName: string): string {
  return `${DDRAGON_BASE}/img/spell/${spellName}.png`;
}

export function getProfileIcon(iconId: number): string {
  return `${DDRAGON_BASE}/img/profileicon/${iconId}.png`;
}

export function getRankEmblem(tier: string): string {
  return `https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/images/ranked-emblem/emblem-${tier.toLowerCase()}.png`;
}

// Normalize champion names for DDragon URLs
function normalizeChampionName(name: string): string {
  const specialCases: Record<string, string> = {
    'aurelion sol': 'AurelionSol',
    'bel\'veth': 'Belveth',
    'cho\'gath': 'Chogath',
    'dr. mundo': 'DrMundo',
    'dr mundo': 'DrMundo',
    'jarvan iv': 'JarvanIV',
    'jarvan': 'JarvanIV',
    'kai\'sa': 'Kaisa',
    'k\'sante': 'KSante',
    'kha\'zix': 'Khazix',
    'kog\'maw': 'KogMaw',
    'lee sin': 'LeeSin',
    'master yi': 'MasterYi',
    'miss fortune': 'MissFortune',
    'nunu & willump': 'Nunu',
    'nunu': 'Nunu',
    'rek\'sai': 'RekSai',
    'renata glasc': 'Renata',
    'tahm kench': 'TahmKench',
    'twisted fate': 'TwistedFate',
    'vel\'koz': 'Velkoz',
    'wukong': 'MonkeyKing',
    'xin zhao': 'XinZhao',
  };

  const lower = name.toLowerCase();
  if (specialCases[lower]) {
    return specialCases[lower];
  }

  // Default: capitalize first letter, remove spaces and special chars
  return name
    .split(/[\s']+/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join('');
}

export { DDRAGON_VERSION, DDRAGON_BASE };
