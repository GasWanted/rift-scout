import {
  Summoner,
  Account,
  LeagueEntry,
  CurrentGameInfo,
  Match,
  Region,
  RegionalRoute,
  REGION_TO_ROUTE,
} from './types';

const RIOT_API_KEY = process.env.RIOT_API_KEY || '';

class RiotAPIError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'RiotAPIError';
  }
}

async function fetchRiotAPI<T>(url: string): Promise<T> {
  if (!RIOT_API_KEY) {
    throw new RiotAPIError(401, 'Riot API key not configured');
  }

  const response = await fetch(url, {
    headers: {
      'X-Riot-Token': RIOT_API_KEY,
    },
    cache: 'no-store', // Don't cache API responses
  });

  if (!response.ok) {
    // Try to parse error message from Riot API
    let errorMessage = `API error: ${response.status}`;
    try {
      const errorData = await response.json();
      if (errorData?.status?.message) {
        errorMessage = errorData.status.message;
      }
    } catch {
      // Ignore JSON parsing errors
    }

    if (response.status === 401) {
      throw new RiotAPIError(401, 'API key expired or invalid - get a new one at developer.riotgames.com');
    }
    if (response.status === 403) {
      throw new RiotAPIError(403, 'API key forbidden - check your key permissions');
    }
    if (response.status === 404) {
      throw new RiotAPIError(404, 'Summoner not found');
    }
    if (response.status === 429) {
      throw new RiotAPIError(429, 'Rate limited - please try again in a moment');
    }
    throw new RiotAPIError(response.status, errorMessage);
  }

  return response.json();
}

function getRegionalRoute(region: Region): RegionalRoute {
  return REGION_TO_ROUTE[region] || 'americas';
}

// Account-V1: Get account by PUUID
export async function getAccountByPuuid(
  puuid: string,
  region: Region
): Promise<Account> {
  const route = getRegionalRoute(region);
  const url = `https://${route}.api.riotgames.com/riot/account/v1/accounts/by-puuid/${puuid}`;
  return fetchRiotAPI<Account>(url);
}

// Account-V1: Get account by Riot ID (gameName#tagLine)
export async function getAccountByRiotId(
  gameName: string,
  tagLine: string,
  region: Region
): Promise<Account> {
  const route = getRegionalRoute(region);
  const url = `https://${route}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`;
  return fetchRiotAPI<Account>(url);
}

// Summoner-V4: Get summoner by PUUID
export async function getSummonerByPuuid(
  puuid: string,
  region: Region
): Promise<Summoner> {
  const url = `https://${region}.api.riotgames.com/lol/summoner/v4/summoners/by-puuid/${puuid}`;
  return fetchRiotAPI<Summoner>(url);
}

// Summoner-V4: Get summoner by name (deprecated, but still works)
export async function getSummonerByName(
  name: string,
  region: Region
): Promise<Summoner> {
  const url = `https://${region}.api.riotgames.com/lol/summoner/v4/summoners/by-name/${encodeURIComponent(name)}`;
  return fetchRiotAPI<Summoner>(url);
}

// League-V4: Get ranked stats by PUUID (newer endpoint)
export async function getLeagueEntriesByPuuid(
  puuid: string,
  region: Region
): Promise<LeagueEntry[]> {
  const url = `https://${region}.api.riotgames.com/lol/league/v4/entries/by-puuid/${puuid}`;
  return fetchRiotAPI<LeagueEntry[]>(url);
}

// League-V4: Get ranked stats by summoner ID (legacy)
export async function getLeagueEntries(
  summonerId: string,
  region: Region
): Promise<LeagueEntry[]> {
  const url = `https://${region}.api.riotgames.com/lol/league/v4/entries/by-summoner/${summonerId}`;
  return fetchRiotAPI<LeagueEntry[]>(url);
}

// Spectator-V5: Get current game
export async function getCurrentGame(
  puuid: string,
  region: Region
): Promise<CurrentGameInfo | null> {
  try {
    const url = `https://${region}.api.riotgames.com/lol/spectator/v5/active-games/by-summoner/${puuid}`;
    return await fetchRiotAPI<CurrentGameInfo>(url);
  } catch (error) {
    if (error instanceof RiotAPIError && error.status === 404) {
      return null; // Not in game
    }
    throw error;
  }
}

// Match-V5: Get match history
export async function getMatchHistory(
  puuid: string,
  region: Region,
  count: number = 20,
  queueId?: number
): Promise<string[]> {
  const route = getRegionalRoute(region);
  let url = `https://${route}.api.riotgames.com/lol/match/v5/matches/by-puuid/${puuid}/ids?count=${count}`;
  if (queueId) {
    url += `&queue=${queueId}`;
  }
  return fetchRiotAPI<string[]>(url);
}

// Match-V5: Get match details
export async function getMatchDetails(
  matchId: string,
  region: Region
): Promise<Match> {
  const route = getRegionalRoute(region);
  const url = `https://${route}.api.riotgames.com/lol/match/v5/matches/${matchId}`;
  return fetchRiotAPI<Match>(url);
}

// Combined helper: Get full summoner info from Riot ID
export async function getFullSummonerInfo(
  gameName: string,
  tagLine: string,
  region: Region
): Promise<{ account: Account; summoner: Summoner; leagues: LeagueEntry[] }> {
  const account = await getAccountByRiotId(gameName, tagLine, region);
  const summoner = await getSummonerByPuuid(account.puuid, region);
  const leagues = await getLeagueEntriesByPuuid(account.puuid, region);

  return { account, summoner, leagues };
}

// Get all participants' info from a live game
export async function getLiveGameParticipantsInfo(
  gameInfo: CurrentGameInfo,
  region: Region,
  excludePuuid?: string
): Promise<Array<{
  participant: CurrentGameInfo['participants'][0];
  leagues: LeagueEntry[];
}>> {
  const opponents = gameInfo.participants.filter(p => {
    // If excludePuuid provided, get opponents (other team)
    if (excludePuuid) {
      const userParticipant = gameInfo.participants.find(u => u.puuid === excludePuuid);
      return userParticipant ? p.teamId !== userParticipant.teamId : true;
    }
    return true;
  });

  const results = await Promise.all(
    opponents.map(async (participant) => {
      try {
        const leagues = await getLeagueEntries(participant.summonerId, region);
        return { participant, leagues };
      } catch {
        return { participant, leagues: [] };
      }
    })
  );

  return results;
}

// Get match timeline for detailed event analysis
export async function getMatchTimeline(
  matchId: string,
  region: Region
): Promise<import('./types').MatchTimeline | null> {
  const route = REGION_TO_ROUTE[region];
  const url = `https://${route}.api.riotgames.com/lol/match/v5/matches/${matchId}/timeline`;
  
  try {
    return await fetchRiotAPI<import('./types').MatchTimeline>(url);
  } catch (error) {
    // Timeline might not be available for all matches
    console.warn(`Failed to fetch timeline for ${matchId}:`, error);
    return null;
  }
}

// Export error class for handling
export { RiotAPIError };
