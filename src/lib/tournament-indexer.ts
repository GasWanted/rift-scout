/**
 * Tournament Indexer
 * 
 * Fetches pro tournament data from GRID API and stores in SQLite.
 * Can run as a cron job or on-demand.
 */

import {
  insertSeries,
  insertGame,
  insertPlayerGame,
  isSeriesIndexed,
  setIndexerState,
  getDbStats,
} from './tournament-db';

const GRID_API_KEY = process.env.GRID_API_KEY || '';
const GRID_CENTRAL_API_URL = 'https://api-op.grid.gg/central-data/graphql';
const GRID_SERIES_STATE_API_URL = 'https://api-op.grid.gg/live-data-feed/series-state/graphql';

async function graphql<T>(url: string, query: string, variables?: Record<string, unknown>): Promise<T | null> {
  if (!GRID_API_KEY) {
    console.error('GRID_API_KEY not configured');
    return null;
  }

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': GRID_API_KEY,
      },
      body: JSON.stringify({ query, variables }),
    });

    if (!res.ok) {
      console.error('GRID API error:', res.status);
      return null;
    }

    const json = await res.json();
    if (json.errors?.length) {
      console.error('GraphQL errors:', json.errors.map((e: { message: string }) => e.message));
    }
    return json.data || null;
  } catch (e) {
    console.error('GRID request failed:', e);
    return null;
  }
}

// Fetch recent LoL series from GRID (with pagination)
async function fetchRecentSeries(limit: number): Promise<Array<{
  id: string;
  tournament: string;
  date: string;
  teams: string[];
}>> {
  const PAGE_SIZE = 50; // GRID API max
  const results: Array<{ id: string; tournament: string; date: string; teams: string[] }> = [];
  let cursor: string | null = null;
  
  while (results.length < limit) {
    const query = `
      query RecentLoLSeries($first: Int!, $after: String) {
        allSeries(filter: { titleId: 3 }, first: $first, after: $after, orderBy: StartTimeScheduled, orderDirection: DESC) {
          pageInfo {
            hasNextPage
            endCursor
          }
          edges {
            node {
              id
              startTimeScheduled
              tournament { name }
              teams { baseInfo { name } }
            }
          }
        }
      }
    `;

    interface Result {
      allSeries: {
        pageInfo: {
          hasNextPage: boolean;
          endCursor: string | null;
        };
        edges: Array<{
          node: {
            id: string;
            startTimeScheduled: string;
            tournament: { name: string };
            teams: Array<{ baseInfo: { name: string } }>;
          };
        }>;
      };
    }

    const remaining = limit - results.length;
    const pageSize = Math.min(PAGE_SIZE, remaining);
    
    const data: Result | null = await graphql<Result>(GRID_CENTRAL_API_URL, query, { 
      first: pageSize, 
      after: cursor 
    });
    
    if (!data?.allSeries?.edges) break;

    for (const e of data.allSeries.edges) {
      results.push({
        id: e.node.id,
        tournament: e.node.tournament?.name || 'Unknown',
        date: e.node.startTimeScheduled,
        teams: e.node.teams.map((t: { baseInfo: { name: string } }) => t.baseInfo?.name || 'Unknown'),
      });
    }

    if (!data.allSeries.pageInfo.hasNextPage) break;
    cursor = data.allSeries.pageInfo.endCursor;
    
    // Rate limit
    await new Promise(r => setTimeout(r, 100));
  }

  return results;
}

// Fetch detailed game data for a series
async function fetchSeriesGames(seriesId: string): Promise<Array<{
  gameId: string;
  gameNumber: number;
  teams: Array<{
    name: string;
    won: boolean;
    players: Array<{
      name: string;
      champion: string;
      kills: number;
      deaths: number;
      assists: number;
      items: string[];
    }>;
  }>;
}>> {
  // Use base fields that work across all game types
  const query = `
    query SeriesGames($seriesId: ID!) {
      seriesState(id: $seriesId) {
        games {
          id
          finished
          teams {
            name
            won
            players {
              name
              character { name }
              kills
              deaths
              killAssistsReceived
              inventory {
                items { name }
              }
            }
          }
        }
      }
    }
  `;

  interface Result {
    seriesState: {
      games: Array<{
        id: string;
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
            inventory?: {
              items: Array<{ name: string }>;
            };
          }>;
        }>;
      }>;
    };
  }

  const data = await graphql<Result>(GRID_SERIES_STATE_API_URL, query, { seriesId });
  if (!data?.seriesState?.games) return [];

  return data.seriesState.games
    .filter(g => g.finished)
    .map((g, idx) => ({
      gameId: g.id,
      gameNumber: idx + 1,
      teams: g.teams.map(t => ({
        name: t.name,
        won: t.won,
        players: t.players.map(p => ({
          name: p.name,
          champion: p.character?.name || 'Unknown',
          kills: p.kills || 0,
          deaths: p.deaths || 0,
          assists: p.killAssistsReceived || 0,
          items: p.inventory?.items
            ?.map(i => i.name)
            ?.filter(n => !isConsumable(n)) || [],
        })),
      })),
    }));
}

function isConsumable(itemName: string): boolean {
  const consumables = [
    'Control Ward', 'Health Potion', 'Refillable Potion', 'Corrupting Potion',
    'Oracle Lens', 'Stealth Ward', 'Farsight Alteration', 'Elixir',
  ];
  return consumables.some(c => itemName.includes(c));
}

function isBoots(itemName: string): boolean {
  return itemName.includes('Boots') || itemName.includes('Treads') || 
         itemName.includes('Greaves') || itemName.includes('Shoes');
}

export interface IndexerResult {
  seriesFetched: number;
  seriesIndexed: number;
  gamesIndexed: number;
  playerGamesIndexed: number;
  errors: string[];
  duration: number;
}

/**
 * Run the indexer to fetch and store tournament data
 */
export async function runIndexer(options: {
  seriesLimit?: number;
  skipExisting?: boolean;
  verbose?: boolean;
} = {}): Promise<IndexerResult> {
  const startTime = Date.now();
  const { seriesLimit = 100, skipExisting = true, verbose = false } = options;
  
  const result: IndexerResult = {
    seriesFetched: 0,
    seriesIndexed: 0,
    gamesIndexed: 0,
    playerGamesIndexed: 0,
    errors: [],
    duration: 0,
  };

  if (!GRID_API_KEY) {
    result.errors.push('GRID_API_KEY not configured');
    return result;
  }

  if (verbose) console.log(`Fetching up to ${seriesLimit} recent series...`);
  
  const seriesList = await fetchRecentSeries(seriesLimit);
  result.seriesFetched = seriesList.length;
  
  if (verbose) console.log(`Found ${seriesList.length} series`);

  for (const series of seriesList) {
    // Skip if already indexed
    if (skipExisting && isSeriesIndexed(series.id)) {
      if (verbose) console.log(`Skipping already indexed series: ${series.id}`);
      continue;
    }

    if (verbose) console.log(`Indexing series: ${series.tournament} (${series.id})`);

    // Insert series
    insertSeries({
      id: series.id,
      tournament: series.tournament,
      date: series.date,
      team1: series.teams[0],
      team2: series.teams[1],
    });
    result.seriesIndexed++;

    // Fetch and insert games
    const games = await fetchSeriesGames(series.id);
    
    for (const game of games) {
      // Insert game
      const winnerTeam = game.teams.find(t => t.won)?.name;
      insertGame({
        id: game.gameId,
        seriesId: series.id,
        gameNumber: game.gameNumber,
        winnerTeam,
      });
      result.gamesIndexed++;

      // Insert player performances
      for (const team of game.teams) {
        for (const player of team.players) {
          if (!player.champion || player.champion === 'Unknown') continue;

          const boots = player.items.find(i => isBoots(i));
          const items = player.items.filter(i => !isBoots(i));

          insertPlayerGame({
            gameId: game.gameId,
            seriesId: series.id,
            playerName: player.name,
            teamName: team.name,
            champion: player.champion,
            win: team.won,
            kills: player.kills,
            deaths: player.deaths,
            assists: player.assists,
            items,
            boots,
            tournament: series.tournament,
            gameDate: series.date,
          });
          result.playerGamesIndexed++;
        }
      }
    }

    // Rate limiting
    await new Promise(r => setTimeout(r, 200));
  }

  // Update indexer state
  setIndexerState('last_indexed', new Date().toISOString());
  setIndexerState('last_result', JSON.stringify(result));

  result.duration = Date.now() - startTime;
  
  if (verbose) {
    console.log(`\nIndexing complete:`);
    console.log(`  Series: ${result.seriesIndexed} indexed (${result.seriesFetched} fetched)`);
    console.log(`  Games: ${result.gamesIndexed}`);
    console.log(`  Player games: ${result.playerGamesIndexed}`);
    console.log(`  Duration: ${result.duration}ms`);
  }

  return result;
}

// Export DB stats function
export { getDbStats };
