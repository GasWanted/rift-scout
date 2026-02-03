// Curated database of known pro players with their verified Riot IDs
// Data sourced from trackingthepros.com and lolpros.gg
// Format: { name, team, role, region, riotId: { gameName, tagLine, region } }

export interface ProPlayerEntry {
  id: string;
  name: string;
  team: string;
  teamLogo?: string;
  role: 'Top' | 'Jungle' | 'Mid' | 'ADC' | 'Support';
  league: string;
  riotId: {
    gameName: string;
    tagLine: string;
    region: 'na1' | 'euw1' | 'kr' | 'eun1' | 'br1' | 'la1' | 'la2' | 'oc1' | 'tr1' | 'ru' | 'jp1' | 'ph2' | 'sg2' | 'th2' | 'tw2' | 'vn2';
  };
}

// LCS (North America) Pro Players - Verified accounts from trackingthepros.com
const LCS_PLAYERS: ProPlayerEntry[] = [
  // Cloud9
  { id: 'c9-fudge', name: 'Fudge', team: 'Cloud9', role: 'Top', league: 'LCS', riotId: { gameName: 'Fudge', tagLine: 'NA1', region: 'na1' } },
  { id: 'c9-blaber', name: 'Blaber', team: 'Cloud9', role: 'Jungle', league: 'LCS', riotId: { gameName: 'jgkingdom1', tagLine: 'NA1', region: 'na1' } },
  { id: 'c9-jojopyun', name: 'Jojopyun', team: 'Cloud9', role: 'Mid', league: 'LCS', riotId: { gameName: 'C9C9C9C9C9', tagLine: 'NA1', region: 'na1' } },
  { id: 'c9-berserker', name: 'Berserker', team: 'Cloud9', role: 'ADC', league: 'LCS', riotId: { gameName: 'C9 Berserker', tagLine: 'NA1', region: 'na1' } },
  { id: 'c9-vulcan', name: 'Vulcan', team: 'Cloud9', role: 'Support', league: 'LCS', riotId: { gameName: 'VULCAN', tagLine: '5125', region: 'na1' } },

  // Team Liquid
  { id: 'tl-impact', name: 'Impact', team: 'Team Liquid', role: 'Top', league: 'LCS', riotId: { gameName: 'IMPACT', tagLine: 'damu', region: 'na1' } },
  { id: 'tl-umti', name: 'UmTi', team: 'Team Liquid', role: 'Jungle', league: 'LCS', riotId: { gameName: 'TL UmTi', tagLine: 'NA1', region: 'na1' } },
  { id: 'tl-apa', name: 'APA', team: 'Team Liquid', role: 'Mid', league: 'LCS', riotId: { gameName: 'TL APA', tagLine: 'NA1', region: 'na1' } },
  { id: 'tl-yeon', name: 'Yeon', team: 'Team Liquid', role: 'ADC', league: 'LCS', riotId: { gameName: 'TL Yeon', tagLine: 'NA1', region: 'na1' } },
  { id: 'tl-corejj', name: 'CoreJJ', team: 'Team Liquid', role: 'Support', league: 'LCS', riotId: { gameName: 'From Iron', tagLine: '1123', region: 'na1' } },

  // FlyQuest
  { id: 'fly-bwipo', name: 'Bwipo', team: 'FlyQuest', role: 'Top', league: 'LCS', riotId: { gameName: 'FLY Bwipo', tagLine: 'NA1', region: 'na1' } },
  { id: 'fly-inspired', name: 'Inspired', team: 'FlyQuest', role: 'Jungle', league: 'LCS', riotId: { gameName: 'FLY Inspired', tagLine: 'NA1', region: 'na1' } },
  { id: 'fly-quad', name: 'Quad', team: 'FlyQuest', role: 'Mid', league: 'LCS', riotId: { gameName: 'FLY Quad', tagLine: 'NA1', region: 'na1' } },
  { id: 'fly-massu', name: 'Massu', team: 'FlyQuest', role: 'ADC', league: 'LCS', riotId: { gameName: 'FLY Massu', tagLine: 'NA1', region: 'na1' } },
  { id: 'fly-busio', name: 'Busio', team: 'FlyQuest', role: 'Support', league: 'LCS', riotId: { gameName: 'FLY Busio', tagLine: 'NA1', region: 'na1' } },
];

// LEC (Europe) Pro Players - Verified accounts from trackingthepros.com
const LEC_PLAYERS: ProPlayerEntry[] = [
  // G2 Esports
  { id: 'g2-broken-blade', name: 'BrokenBlade', team: 'G2 Esports', role: 'Top', league: 'LEC', riotId: { gameName: 'G2 BrokenBlade', tagLine: '1918', region: 'euw1' } },
  { id: 'g2-yike', name: 'Yike', team: 'G2 Esports', role: 'Jungle', league: 'LEC', riotId: { gameName: 'G2 Yike', tagLine: 'EUW', region: 'euw1' } },
  { id: 'g2-caps', name: 'Caps', team: 'G2 Esports', role: 'Mid', league: 'LEC', riotId: { gameName: 'G2 Caps', tagLine: '1323', region: 'euw1' } },
  { id: 'g2-hans-sama', name: 'Hans Sama', team: 'G2 Esports', role: 'ADC', league: 'LEC', riotId: { gameName: 'G2 Hans Sama', tagLine: 'EUW', region: 'euw1' } },
  { id: 'g2-mikyx', name: 'Mikyx', team: 'G2 Esports', role: 'Support', league: 'LEC', riotId: { gameName: 'G2 Mikyx', tagLine: 'EUW', region: 'euw1' } },

  // Fnatic
  { id: 'fnc-oscarinin', name: 'Oscarinin', team: 'Fnatic', role: 'Top', league: 'LEC', riotId: { gameName: 'FNC Oscarinin', tagLine: 'EUW', region: 'euw1' } },
  { id: 'fnc-razork', name: 'Razork', team: 'Fnatic', role: 'Jungle', league: 'LEC', riotId: { gameName: 'FNC Razork', tagLine: 'EUW', region: 'euw1' } },
  { id: 'fnc-humanoid', name: 'Humanoid', team: 'Fnatic', role: 'Mid', league: 'LEC', riotId: { gameName: 'Marek Brazda1', tagLine: 'DOG', region: 'euw1' } },
  { id: 'fnc-noah', name: 'Noah', team: 'Fnatic', role: 'ADC', league: 'LEC', riotId: { gameName: 'FNC Noah', tagLine: 'EUW', region: 'euw1' } },
  { id: 'fnc-jun', name: 'Jun', team: 'Fnatic', role: 'Support', league: 'LEC', riotId: { gameName: 'FNC Jun', tagLine: 'EUW', region: 'euw1' } },
];

// LCK (Korea) Pro Players - Verified accounts from trackingthepros.com
const LCK_PLAYERS: ProPlayerEntry[] = [
  // T1
  { id: 't1-zeus', name: 'Zeus', team: 'T1', role: 'Top', league: 'LCK', riotId: { gameName: '우제초이', tagLine: 'Kr2', region: 'kr' } },
  { id: 't1-oner', name: 'Oner', team: 'T1', role: 'Jungle', league: 'LCK', riotId: { gameName: '오 너', tagLine: '111', region: 'kr' } },
  { id: 't1-faker', name: 'Faker', team: 'T1', role: 'Mid', league: 'LCK', riotId: { gameName: 'Hide on bush', tagLine: 'KR1', region: 'kr' } },
  { id: 't1-gumayusi', name: 'Gumayusi', team: 'T1', role: 'ADC', league: 'LCK', riotId: { gameName: 'JXN1MVc6dAdqVY1I', tagLine: 'KR1', region: 'kr' } },
  { id: 't1-keria', name: 'Keria', team: 'T1', role: 'Support', league: 'LCK', riotId: { gameName: 'Keria', tagLine: '4111', region: 'kr' } },

  // Gen.G
  { id: 'geng-kiin', name: 'Kiin', team: 'Gen.G', role: 'Top', league: 'LCK', riotId: { gameName: 'GEN Kiin', tagLine: 'KR1', region: 'kr' } },
  { id: 'geng-canyon', name: 'Canyon', team: 'Gen.G', role: 'Jungle', league: 'LCK', riotId: { gameName: 'HUANG TONG DAYE', tagLine: 'KR1', region: 'kr' } },
  { id: 'geng-chovy', name: 'Chovy', team: 'Gen.G', role: 'Mid', league: 'LCK', riotId: { gameName: '허거덩', tagLine: '0303', region: 'kr' } },
  { id: 'geng-peyz', name: 'Peyz', team: 'Gen.G', role: 'ADC', league: 'LCK', riotId: { gameName: 'GEN Peyz', tagLine: 'KR1', region: 'kr' } },
  { id: 'geng-lehends', name: 'Lehends', team: 'Gen.G', role: 'Support', league: 'LCK', riotId: { gameName: 'GEN Lehends', tagLine: 'KR1', region: 'kr' } },

  // Hanwha Life Esports
  { id: 'hle-doran', name: 'Doran', team: 'Hanwha Life', role: 'Top', league: 'LCK', riotId: { gameName: 'HLE Doran', tagLine: 'KR1', region: 'kr' } },
  { id: 'hle-peanut', name: 'Peanut', team: 'Hanwha Life', role: 'Jungle', league: 'LCK', riotId: { gameName: 'HLE Peanut', tagLine: 'KR1', region: 'kr' } },
  { id: 'hle-zeka', name: 'Zeka', team: 'Hanwha Life', role: 'Mid', league: 'LCK', riotId: { gameName: 'HLE Zeka', tagLine: 'KR1', region: 'kr' } },
  { id: 'hle-viper', name: 'Viper', team: 'Hanwha Life', role: 'ADC', league: 'LCK', riotId: { gameName: 'HLE Viper', tagLine: 'KR1', region: 'kr' } },
  { id: 'hle-delight', name: 'Delight', team: 'Hanwha Life', role: 'Support', league: 'LCK', riotId: { gameName: 'HLE Delight', tagLine: 'KR1', region: 'kr' } },
];

// Combined list of all pro players
export const ALL_PRO_PLAYERS: ProPlayerEntry[] = [
  ...LCS_PLAYERS,
  ...LEC_PLAYERS,
  ...LCK_PLAYERS,
];

// Get all unique teams
export function getAllTeams(): { name: string; league: string; players: ProPlayerEntry[] }[] {
  const teamMap = new Map<string, { name: string; league: string; players: ProPlayerEntry[] }>();

  for (const player of ALL_PRO_PLAYERS) {
    if (!teamMap.has(player.team)) {
      teamMap.set(player.team, { name: player.team, league: player.league, players: [] });
    }
    teamMap.get(player.team)!.players.push(player);
  }

  return Array.from(teamMap.values());
}

// Get all unique leagues
export function getAllLeagues(): string[] {
  return [...new Set(ALL_PRO_PLAYERS.map(p => p.league))];
}

// Get players by league
export function getPlayersByLeague(league: string): ProPlayerEntry[] {
  return ALL_PRO_PLAYERS.filter(p => p.league === league);
}

// Get players by team
export function getPlayersByTeam(team: string): ProPlayerEntry[] {
  return ALL_PRO_PLAYERS.filter(p => p.team === team);
}

// Search players by name
export function searchPlayers(query: string): ProPlayerEntry[] {
  const lowerQuery = query.toLowerCase();
  return ALL_PRO_PLAYERS.filter(p =>
    p.name.toLowerCase().includes(lowerQuery) ||
    p.team.toLowerCase().includes(lowerQuery) ||
    p.riotId.gameName.toLowerCase().includes(lowerQuery)
  );
}

// Get a specific player by ID
export function getPlayerById(id: string): ProPlayerEntry | undefined {
  return ALL_PRO_PLAYERS.find(p => p.id === id);
}
