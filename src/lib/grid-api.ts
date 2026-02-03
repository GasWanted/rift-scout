import { GridPlayerData, GridMatch, GridCareerStats } from './types';

const GRID_API_KEY = process.env.GRID_API_KEY || '';
const GRID_CENTRAL_API_URL = 'https://api-op.grid.gg/central-data/graphql';
const GRID_SERIES_STATE_API_URL = 'https://api-op.grid.gg/live-data-feed/series-state/graphql';

interface GraphQLResponse<T> {
  data?: T;
  errors?: Array<{ message: string; path?: string[] }>;
}

async function executeGraphQL<T>(
  url: string,
  query: string,
  variables?: Record<string, unknown>
): Promise<T | null> {
  if (!GRID_API_KEY) {
    console.warn('GRID API key not configured');
    return null;
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': GRID_API_KEY,
      },
      body: JSON.stringify({
        query,
        variables,
      }),
      cache: 'no-store',
    });

    if (!response.ok) {
      console.error('GRID API HTTP error:', response.status);
      return null;
    }

    const result: GraphQLResponse<T> = await response.json();

    if (result.errors && result.errors.length > 0) {
      // Check if it's a permission error
      const hasPermissionError = result.errors.some(e =>
        e.message?.includes('forbidden') || e.message?.includes('PERMISSION_DENIED')
      );
      if (hasPermissionError) {
        console.warn('GRID API permission denied for some fields');
      } else {
        console.error('GRID GraphQL errors:', result.errors);
      }
      // Return data even if there are partial errors
      if (result.data) {
        return result.data;
      }
      return null;
    }

    return result.data || null;
  } catch (error) {
    console.error('GRID API request failed:', error);
    return null;
  }
}

// Search for a pro player by name using Central Data API
export async function searchProPlayer(playerName: string): Promise<GridPlayerData | null> {
  // First, search for the player in Central Data API
  const searchQuery = `
    query SearchPlayer($name: String!) {
      players(filter: { nickname: { contains: $name } }, first: 5) {
        edges {
          node {
            id
            nickname
            team {
              id
              name
              logoUrl
            }
            title {
              id
              name
            }
          }
        }
      }
    }
  `;

  interface PlayerSearchResult {
    players: {
      edges: Array<{
        node: {
          id: string;
          nickname: string;
          team: {
            id: string;
            name: string;
            logoUrl: string;
          } | null;
          title: {
            id: string;
            name: string;
          };
        };
      }>;
    };
  }

  const data = await executeGraphQL<PlayerSearchResult>(
    GRID_CENTRAL_API_URL,
    searchQuery,
    { name: playerName }
  );

  if (!data?.players?.edges?.length) {
    return null;
  }

  // Find LoL player (title id 3 is League of Legends)
  const lolPlayer = data.players.edges.find(e => e.node.title?.id === '3' || e.node.title?.name === 'League of Legends');
  const player = lolPlayer?.node || data.players.edges[0].node;

  // Get recent series data for this player (need team ID to filter series)
  const recentMatches = await getPlayerRecentMatches(player.id, player.team?.id);

  // Calculate stats from recent matches
  const wins = recentMatches.filter(m => m.result === 'win').length;
  const totalGames = recentMatches.length;
  const totalKills = recentMatches.reduce((sum, m) => sum + m.kills, 0);
  const totalDeaths = recentMatches.reduce((sum, m) => sum + m.deaths, 0);
  const totalAssists = recentMatches.reduce((sum, m) => sum + m.assists, 0);

  // Get signature champions
  const championCounts: Record<string, number> = {};
  recentMatches.forEach(m => {
    championCounts[m.champion] = (championCounts[m.champion] || 0) + 1;
  });
  const signatureChampions = Object.entries(championCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name]) => name);

  const careerStats: GridCareerStats = {
    totalGames,
    winRate: totalGames > 0 ? (wins / totalGames) * 100 : 0,
    avgKDA: totalDeaths > 0 ? (totalKills + totalAssists) / totalDeaths : totalKills + totalAssists,
    signatureChampions,
  };

  return {
    playerId: player.id,
    playerName: player.nickname,
    teamName: player.team?.name || 'Unknown',
    teamLogo: player.team?.logoUrl,
    role: 'Unknown',
    recentMatches: recentMatches.slice(0, 10),
    careerStats,
  };
}

// Get recent matches for a player from Series State API
async function getPlayerRecentMatches(playerId: string, teamId?: string): Promise<GridMatch[]> {
  // Can't filter series by player ID directly - need to use team ID instead
  if (!teamId) {
    return [];
  }

  // Get recent series for the player's team
  const seriesQuery = `
    query TeamSeries($teamId: ID!) {
      allSeries(
        filter: { titleId: 3, teamId: $teamId },
        first: 10
      ) {
        edges {
          node {
            id
            startTimeScheduled
            tournament {
              name
            }
          }
        }
      }
    }
  `;

  interface SeriesSearchResult {
    allSeries: {
      edges: Array<{
        node: {
          id: string;
          startTimeScheduled: string;
          tournament: {
            name: string;
          };
        };
      }>;
    };
  }

  const seriesData = await executeGraphQL<SeriesSearchResult>(
    GRID_CENTRAL_API_URL,
    seriesQuery,
    { teamId }
  );

  if (!seriesData?.allSeries?.edges?.length) {
    return [];
  }

  const matches: GridMatch[] = [];

  // Get detailed game stats from each series
  for (const series of seriesData.allSeries.edges.slice(0, 5)) {
    const gameStats = await getSeriesGameStats(series.node.id, playerId);
    for (const game of gameStats) {
      matches.push({
        matchId: game.gameId,
        tournament: series.node.tournament?.name || 'Unknown Tournament',
        opponent: game.opponent,
        result: game.won ? 'win' : 'loss',
        champion: game.champion,
        kills: game.kills,
        deaths: game.deaths,
        assists: game.assists,
        cs: game.cs,
        date: series.node.startTimeScheduled,
      });
    }
  }

  return matches;
}

// Get game stats from a series for a specific player
async function getSeriesGameStats(
  seriesId: string,
  playerId: string
): Promise<Array<{
  gameId: string;
  won: boolean;
  champion: string;
  kills: number;
  deaths: number;
  assists: number;
  cs: number;
  opponent: string;
}>> {
  const query = `
    query SeriesState($seriesId: ID!) {
      seriesState(id: $seriesId) {
        id
        games {
          id
          finished
          teams {
            name
            won
            players {
              id
              name
              character {
                name
              }
              kills
              deaths
              killAssistsReceived
            }
          }
        }
      }
    }
  `;

  interface SeriesStateResult {
    seriesState: {
      id: string;
      games: Array<{
        id: string;
        finished: boolean;
        teams: Array<{
          name: string;
          won: boolean;
          players: Array<{
            id: string;
            name: string;
            character: {
              name: string;
            };
            kills: number;
            deaths: number;
            killAssistsReceived: number;
          }>;
        }>;
      }>;
    };
  }

  const data = await executeGraphQL<SeriesStateResult>(
    GRID_SERIES_STATE_API_URL,
    query,
    { seriesId }
  );

  if (!data?.seriesState?.games) {
    return [];
  }

  const results: Array<{
    gameId: string;
    won: boolean;
    champion: string;
    kills: number;
    deaths: number;
    assists: number;
    cs: number;
    opponent: string;
  }> = [];

  for (const game of data.seriesState.games) {
    if (!game.finished) continue;

    for (const team of game.teams) {
      const player = team.players.find(p => p.id === playerId);
      if (player) {
        const opponentTeam = game.teams.find(t => t !== team);
        results.push({
          gameId: game.id,
          won: team.won,
          champion: player.character?.name || 'Unknown',
          kills: player.kills,
          deaths: player.deaths,
          assists: player.killAssistsReceived,
          cs: 0, // CS not available in basic query
          opponent: opponentTeam?.name || 'Unknown',
        });
        break;
      }
    }
  }

  return results;
}

// Get team statistics
export async function getTeamStats(teamName: string): Promise<{
  teamId: string;
  teamName: string;
  logoUrl: string;
  players: string[];
  recentResults: Array<{ opponent: string; result: 'win' | 'loss' }>;
} | null> {
  const query = `
    query TeamSearch($name: String!) {
      teams(filter: { name: { contains: $name } }, first: 1) {
        edges {
          node {
            id
            name
            logoUrl
          }
        }
      }
    }
  `;

  interface TeamSearchResult {
    teams: {
      edges: Array<{
        node: {
          id: string;
          name: string;
          logoUrl: string;
        };
      }>;
    };
  }

  const data = await executeGraphQL<TeamSearchResult>(
    GRID_CENTRAL_API_URL,
    query,
    { name: teamName }
  );

  if (!data?.teams?.edges?.length) {
    return null;
  }

  const team = data.teams.edges[0].node;

  return {
    teamId: team.id,
    teamName: team.name,
    logoUrl: team.logoUrl,
    players: [],
    recentResults: [],
  };
}

// Check if a player name matches a known pro player
export async function isProPlayer(playerName: string): Promise<boolean> {
  const player = await searchProPlayer(playerName);
  return player !== null;
}

// Export helper to check GRID API availability
export function isGridAPIConfigured(): boolean {
  return !!GRID_API_KEY;
}

// Get recent pro matches featuring a specific champion
export async function getProMatchesForChampion(championName: string, limit: number = 20): Promise<{
  matches: Array<{
    playerName: string;
    teamName: string;
    opponent: string;
    result: 'win' | 'loss';
    kills: number;
    deaths: number;
    assists: number;
    tournament: string;
    date: string;
  }>;
  stats: {
    totalGames: number;
    wins: number;
    winRate: number;
    avgKDA: number;
    topPlayers: Array<{ name: string; games: number; winRate: number }>;
  };
}> {
  // Get recent LoL series
  const seriesQuery = `
    query RecentSeries {
      allSeries(
        filter: { titleId: 3 },
        first: 50
      ) {
        edges {
          node {
            id
            startTimeScheduled
            tournament {
              name
            }
          }
        }
      }
    }
  `;

  interface SeriesResult {
    allSeries: {
      edges: Array<{
        node: {
          id: string;
          startTimeScheduled: string;
          tournament: { name: string };
        };
      }>;
    };
  }

  const seriesData = await executeGraphQL<SeriesResult>(
    GRID_CENTRAL_API_URL,
    seriesQuery,
    {}
  );

  if (!seriesData?.allSeries?.edges?.length) {
    return { matches: [], stats: { totalGames: 0, wins: 0, winRate: 0, avgKDA: 0, topPlayers: [] } };
  }

  const matches: Array<{
    playerName: string;
    teamName: string;
    opponent: string;
    result: 'win' | 'loss';
    kills: number;
    deaths: number;
    assists: number;
    tournament: string;
    date: string;
  }> = [];

  const playerStats: Record<string, { games: number; wins: number }> = {};

  // Check each series for the champion
  for (const series of seriesData.allSeries.edges.slice(0, 20)) {
    const gameStats = await getSeriesChampionMatches(series.node.id, championName);

    for (const game of gameStats) {
      matches.push({
        playerName: game.playerName,
        teamName: game.teamName,
        opponent: game.opponent,
        result: game.won ? 'win' : 'loss',
        kills: game.kills,
        deaths: game.deaths,
        assists: game.assists,
        tournament: series.node.tournament?.name || 'Unknown',
        date: series.node.startTimeScheduled,
      });

      // Track player stats
      if (!playerStats[game.playerName]) {
        playerStats[game.playerName] = { games: 0, wins: 0 };
      }
      playerStats[game.playerName].games++;
      if (game.won) playerStats[game.playerName].wins++;
    }

    if (matches.length >= limit) break;
  }

  // Calculate aggregate stats
  const totalGames = matches.length;
  const wins = matches.filter(m => m.result === 'win').length;
  const totalKills = matches.reduce((sum, m) => sum + m.kills, 0);
  const totalDeaths = matches.reduce((sum, m) => sum + m.deaths, 0);
  const totalAssists = matches.reduce((sum, m) => sum + m.assists, 0);

  const topPlayers = Object.entries(playerStats)
    .map(([name, stats]) => ({
      name,
      games: stats.games,
      winRate: stats.games > 0 ? (stats.wins / stats.games) * 100 : 0,
    }))
    .sort((a, b) => b.games - a.games)
    .slice(0, 5);

  return {
    matches: matches.slice(0, limit),
    stats: {
      totalGames,
      wins,
      winRate: totalGames > 0 ? (wins / totalGames) * 100 : 0,
      avgKDA: totalDeaths > 0 ? (totalKills + totalAssists) / totalDeaths : totalKills + totalAssists,
      topPlayers,
    },
  };
}

// Helper to get matches for a specific champion from a series
async function getSeriesChampionMatches(
  seriesId: string,
  championName: string
): Promise<Array<{
  playerName: string;
  teamName: string;
  opponent: string;
  won: boolean;
  kills: number;
  deaths: number;
  assists: number;
}>> {
  const query = `
    query SeriesState($seriesId: ID!) {
      seriesState(id: $seriesId) {
        games {
          finished
          teams {
            name
            won
            players {
              name
              character {
                name
              }
              kills
              deaths
              killAssistsReceived
            }
          }
        }
      }
    }
  `;

  interface SeriesStateResult {
    seriesState: {
      games: Array<{
        finished: boolean;
        teams: Array<{
          name: string;
          won: boolean;
          players: Array<{
            name: string;
            character: { name: string };
            kills: number;
            deaths: number;
            killAssistsReceived: number;
          }>;
        }>;
      }>;
    };
  }

  const data = await executeGraphQL<SeriesStateResult>(
    GRID_SERIES_STATE_API_URL,
    query,
    { seriesId }
  );

  if (!data?.seriesState?.games) {
    return [];
  }

  const results: Array<{
    playerName: string;
    teamName: string;
    opponent: string;
    won: boolean;
    kills: number;
    deaths: number;
    assists: number;
  }> = [];

  for (const game of data.seriesState.games) {
    if (!game.finished) continue;

    for (const team of game.teams) {
      for (const player of team.players) {
        // Check if this player is playing the target champion
        if (player.character?.name?.toLowerCase() === championName.toLowerCase()) {
          const opponentTeam = game.teams.find(t => t !== team);
          results.push({
            playerName: player.name,
            teamName: team.name,
            opponent: opponentTeam?.name || 'Unknown',
            won: team.won,
            kills: player.kills,
            deaths: player.deaths,
            assists: player.killAssistsReceived,
          });
        }
      }
    }
  }

  return results;
}

// Get list of pro teams
export async function getProTeams(limit: number = 50): Promise<Array<{
  id: string;
  name: string;
  logoUrl: string;
}>> {
  const query = `
    query ProTeams($first: Int!) {
      teams(first: $first) {
        edges {
          node {
            id
            name
            logoUrl
          }
        }
      }
    }
  `;

  interface TeamsResult {
    teams: {
      edges: Array<{
        node: {
          id: string;
          name: string;
          logoUrl: string;
        };
      }>;
    };
  }

  const data = await executeGraphQL<TeamsResult>(
    GRID_CENTRAL_API_URL,
    query,
    { first: limit }
  );

  if (!data?.teams?.edges) {
    return [];
  }

  return data.teams.edges.map(e => ({
    id: e.node.id,
    name: e.node.name,
    logoUrl: e.node.logoUrl,
  }));
}

// Get pro players, optionally filtered by team
export async function getProPlayers(options?: {
  teamId?: string;
  limit?: number;
}): Promise<Array<{
  id: string;
  nickname: string;
  team: { id: string; name: string; logoUrl: string } | null;
  title: string;
}>> {
  const limit = options?.limit || 50;

  let filterClause = '';
  if (options?.teamId) {
    filterClause = `filter: { team: { id: { equals: "${options.teamId}" } } },`;
  }

  const query = `
    query ProPlayers($first: Int!) {
      players(${filterClause} first: $first) {
        edges {
          node {
            id
            nickname
            team {
              id
              name
              logoUrl
            }
            title {
              name
            }
          }
        }
      }
    }
  `;

  interface PlayersResult {
    players: {
      edges: Array<{
        node: {
          id: string;
          nickname: string;
          team: { id: string; name: string; logoUrl: string } | null;
          title: { name: string };
        };
      }>;
    };
  }

  const data = await executeGraphQL<PlayersResult>(
    GRID_CENTRAL_API_URL,
    query,
    { first: limit }
  );

  if (!data?.players?.edges) {
    return [];
  }

  return data.players.edges.map(e => ({
    id: e.node.id,
    nickname: e.node.nickname,
    team: e.node.team,
    title: e.node.title?.name || 'Unknown',
  }));
}

// Get recent pro series/matches
export async function getRecentProMatches(limit: number = 20): Promise<Array<{
  id: string;
  teams: Array<{ name: string; score: number }>;
  tournament: string;
  date: string;
  finished: boolean;
}>> {
  const seriesQuery = `
    query RecentSeries($first: Int!) {
      allSeries(
        filter: { titleId: 3 },
        first: $first
      ) {
        edges {
          node {
            id
            startTimeScheduled
            tournament {
              name
            }
            teams {
              baseInfo {
                name
              }
              scoreAdvantage
            }
          }
        }
      }
    }
  `;

  interface SeriesResult {
    allSeries: {
      edges: Array<{
        node: {
          id: string;
          startTimeScheduled: string;
          tournament: { name: string };
          teams: Array<{
            baseInfo: { name: string };
            scoreAdvantage: number;
          }>;
        };
      }>;
    };
  }

  const data = await executeGraphQL<SeriesResult>(
    GRID_CENTRAL_API_URL,
    seriesQuery,
    { first: limit }
  );

  if (!data?.allSeries?.edges) {
    return [];
  }

  return data.allSeries.edges.map(e => ({
    id: e.node.id,
    teams: e.node.teams.map(t => ({
      name: t.baseInfo?.name || 'Unknown',
      score: t.scoreAdvantage || 0,
    })),
    tournament: e.node.tournament?.name || 'Unknown',
    date: e.node.startTimeScheduled,
    finished: true, // Would need series state to confirm
  }));
}
