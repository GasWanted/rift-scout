import { ALL_PRO_PLAYERS, ProPlayerEntry } from './pro-players-db';
import {
  insertProBuild,
  getProBuildsForChampion,
  getProBuildStats,
  shouldFetchProBuilds,
  updateFetchLog,
  getBuildCount,
  ProBuild,
  ProBuildStats,
} from './pro-builds-db';
import { Region, REGION_TO_ROUTE, DDRAGON_VERSION } from './types';

const RIOT_API_KEY = process.env.RIOT_API_KEY || '';

// Item ID to name mapping (cached)
let itemData: Record<string, { name: string; tags: string[] }> | null = null;
let runeData: Record<string, string> | null = null;
let summonerSpellData: Record<string, string> | null = null;

// Fetch DDragon data for item/rune names
async function loadDDragonData() {
  if (!itemData) {
    try {
      const res = await fetch(`https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VERSION}/data/en_US/item.json`);
      const data = await res.json();
      itemData = {};
      for (const [id, item] of Object.entries(data.data as Record<string, { name: string; tags: string[] }>)) {
        itemData[id] = { name: item.name, tags: item.tags || [] };
      }
    } catch (e) {
      console.error('Failed to load item data:', e);
      itemData = {};
    }
  }

  if (!runeData) {
    try {
      const res = await fetch(`https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VERSION}/data/en_US/runesReforged.json`);
      const data = await res.json();
      runeData = {};
      for (const tree of data as Array<{ id: number; name: string; slots: Array<{ runes: Array<{ id: number; name: string }> }> }>) {
        runeData[tree.id.toString()] = tree.name;
        for (const slot of tree.slots) {
          for (const rune of slot.runes) {
            runeData[rune.id.toString()] = rune.name;
          }
        }
      }
    } catch (e) {
      console.error('Failed to load rune data:', e);
      runeData = {};
    }
  }

  if (!summonerSpellData) {
    try {
      const res = await fetch(`https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VERSION}/data/en_US/summoner.json`);
      const data = await res.json();
      summonerSpellData = {};
      for (const [, spell] of Object.entries(data.data as Record<string, { key: string; name: string }>)) {
        summonerSpellData[spell.key] = spell.name;
      }
    } catch (e) {
      console.error('Failed to load summoner spell data:', e);
      summonerSpellData = {};
    }
  }
}

// Get item name from ID
function getItemName(itemId: number): string | null {
  if (!itemData || itemId === 0) return null;
  return itemData[itemId.toString()]?.name || null;
}

// Check if item is boots
function isBoots(itemId: number): boolean {
  if (!itemData || itemId === 0) return false;
  const item = itemData[itemId.toString()];
  return item?.tags?.includes('Boots') || false;
}

// Get rune tree name
function getRuneTreeName(runeId: number): string {
  if (!runeData) return 'Unknown';
  return runeData[runeId.toString()] || 'Unknown';
}

// Get summoner spell name
function getSummonerSpellName(spellId: number): string {
  if (!summonerSpellData) return 'Unknown';
  return summonerSpellData[spellId.toString()] || 'Unknown';
}

// Fetch match history for a pro player
async function fetchProPlayerMatches(
  player: ProPlayerEntry,
  championName?: string,
  count: number = 10
): Promise<ProBuild[]> {
  const builds: ProBuild[] = [];

  if (!RIOT_API_KEY) {
    console.warn('Riot API key not configured');
    return builds;
  }

  await loadDDragonData();

  try {
    // Get PUUID from Riot ID
    const route = REGION_TO_ROUTE[player.riotId.region];
    const accountUrl = `https://${route}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(player.riotId.gameName)}/${encodeURIComponent(player.riotId.tagLine)}`;

    const accountRes = await fetch(accountUrl, {
      headers: { 'X-Riot-Token': RIOT_API_KEY },
    });

    if (!accountRes.ok) {
      console.error(`Failed to get account for ${player.name}: ${accountRes.status}`);
      return builds;
    }

    const accountData = await accountRes.json();
    const puuid = accountData.puuid;

    // Get match history
    const matchListUrl = `https://${route}.api.riotgames.com/lol/match/v5/matches/by-puuid/${puuid}/ids?queue=420&count=${count}`;

    const matchListRes = await fetch(matchListUrl, {
      headers: { 'X-Riot-Token': RIOT_API_KEY },
    });

    if (!matchListRes.ok) {
      console.error(`Failed to get matches for ${player.name}: ${matchListRes.status}`);
      return builds;
    }

    const matchIds = await matchListRes.json();

    // Fetch each match (with rate limiting)
    for (const matchId of matchIds.slice(0, 5)) { // Limit to 5 to avoid rate limits
      try {
        const matchUrl = `https://${route}.api.riotgames.com/lol/match/v5/matches/${matchId}`;
        const matchRes = await fetch(matchUrl, {
          headers: { 'X-Riot-Token': RIOT_API_KEY },
        });

        if (!matchRes.ok) continue;

        const matchData = await matchRes.json();
        const participant = matchData.info.participants.find((p: { puuid: string }) => p.puuid === puuid);

        if (!participant) continue;

        // Filter by champion if specified
        if (championName && participant.championName.toLowerCase() !== championName.toLowerCase()) {
          continue;
        }

        // Extract items (excluding boots)
        const items: string[] = [];
        let boots: string | undefined;

        for (let i = 0; i <= 6; i++) {
          const itemId = participant[`item${i}`];
          if (itemId && itemId !== 0) {
            const itemName = getItemName(itemId);
            if (itemName) {
              if (isBoots(itemId)) {
                boots = itemName;
              } else {
                items.push(itemName);
              }
            }
          }
        }

        // Extract runes
        const perks = participant.perks;
        const runesPrimary = perks?.styles?.[0]?.style ? getRuneTreeName(perks.styles[0].style) : undefined;
        const runesSecondary = perks?.styles?.[1]?.style ? getRuneTreeName(perks.styles[1].style) : undefined;

        // Extract summoner spells
        const summonerSpells = [
          getSummonerSpellName(participant.summoner1Id),
          getSummonerSpellName(participant.summoner2Id),
        ];

        const build: ProBuild = {
          championName: participant.championName,
          proPlayerName: player.name,
          proPlayerTeam: player.team,
          proPlayerRole: player.role,
          matchId: matchId,
          gameDate: matchData.info.gameStartTimestamp,
          win: participant.win,
          kills: participant.kills,
          deaths: participant.deaths,
          assists: participant.assists,
          items: items.filter(Boolean),
          boots,
          runesPrimary,
          runesSecondary,
          summonerSpells,
          gameDuration: matchData.info.gameDuration,
          region: player.riotId.region,
        };

        builds.push(build);

        // Small delay to avoid rate limits
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (e) {
        console.error(`Error processing match ${matchId}:`, e);
      }
    }
  } catch (error) {
    console.error(`Error fetching matches for ${player.name}:`, error);
  }

  return builds;
}

// Get pro builds for a champion (with caching)
export async function getProBuilds(championName: string, forceRefresh: boolean = false): Promise<{
  builds: ProBuild[];
  stats: ProBuildStats | null;
  fromCache: boolean;
}> {
  // Check cache first
  const cachedCount = getBuildCount(championName);
  const cachedBuilds = getProBuildsForChampion(championName, 50);

  // If we have enough cached data and not forcing refresh, return cached
  if (cachedCount >= 10 && !forceRefresh) {
    return {
      builds: cachedBuilds,
      stats: getProBuildStats(championName),
      fromCache: true,
    };
  }

  // Find pro players who might play this champion based on role
  // For now, fetch from a subset of pros to avoid rate limits
  const prosToCheck = ALL_PRO_PLAYERS.slice(0, 15); // Limit to avoid rate limits

  let newBuildsAdded = 0;

  for (const player of prosToCheck) {
    // Check if we should fetch for this player
    if (!forceRefresh && !shouldFetchProBuilds(player.id, championName)) {
      continue;
    }

    // Fetch matches
    const builds = await fetchProPlayerMatches(player, championName, 10);

    // Store in database
    for (const build of builds) {
      if (insertProBuild(build)) {
        newBuildsAdded++;
      }
    }

    // Update fetch log
    updateFetchLog(player.id, championName);

    // Delay between players to avoid rate limits
    await new Promise(resolve => setTimeout(resolve, 500));

    // Stop if we have enough builds
    if (newBuildsAdded >= 20) break;
  }

  // Return updated data
  const allBuilds = getProBuildsForChampion(championName, 50);
  return {
    builds: allBuilds,
    stats: getProBuildStats(championName),
    fromCache: false,
  };
}

// Background job to fetch pro builds for popular champions
export async function fetchProBuildsForPopularChampions(): Promise<void> {
  const popularChampions = [
    'Ahri', 'Jinx', 'Thresh', 'LeeSin', 'Lux', 'Ezreal', 'Vayne',
    'Zed', 'Yasuo', 'Kaisa', 'Lucian', 'Nautilus', 'Leona'
  ];

  for (const champ of popularChampions) {
    console.log(`Fetching pro builds for ${champ}...`);
    await getProBuilds(champ, false);
    // Longer delay between champions
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
}

// Get top builds for display
export function getTopProBuilds(championName: string): {
  coreBuild: string[];
  boots: string;
  runes: { primary: string; secondary: string };
  winRate: number;
  gamesAnalyzed: number;
  topPlayers: Array<{ name: string; team: string; games: number; winRate: number }>;
  recentGames: Array<{
    player: string;
    team: string;
    win: boolean;
    kda: string;
    items: string[];
    date: number;
  }>;
} | null {
  const stats = getProBuildStats(championName);
  if (!stats || stats.totalGames === 0) {
    return null;
  }

  const builds = getProBuildsForChampion(championName, 10);

  return {
    coreBuild: stats.mostCommonBuild.slice(0, 3), // Core 3 items
    boots: stats.mostCommonBoots,
    runes: stats.mostCommonRunes,
    winRate: stats.winRate,
    gamesAnalyzed: stats.totalGames,
    topPlayers: stats.topPlayers,
    recentGames: builds.slice(0, 5).map(b => ({
      player: b.proPlayerName,
      team: b.proPlayerTeam || 'Unknown',
      win: b.win,
      kda: `${b.kills}/${b.deaths}/${b.assists}`,
      items: b.items,
      date: b.gameDate,
    })),
  };
}
