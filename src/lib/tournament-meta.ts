/**
 * Tournament Meta Service
 * 
 * Uses GRID API to fetch actual pro tournament data:
 * - Champion pick/ban rates
 * - Pro builds from tournament games
 * - Win rates by champion
 * - Counter-pick data
 */

const GRID_API_KEY = process.env.GRID_API_KEY || '';
const GRID_CENTRAL_API_URL = 'https://api-op.grid.gg/central-data/graphql';
const GRID_SERIES_STATE_API_URL = 'https://api-op.grid.gg/live-data-feed/series-state/graphql';

// Cache for tournament data
interface TournamentCache {
  championStats: Map<string, ChampionTournamentStats>;
  lastUpdated: number;
  seriesProcessed: Set<string>;
}

export interface ChampionTournamentStats {
  championName: string;
  gamesPlayed: number;
  wins: number;
  winRate: number;
  // Item builds
  builds: TournamentBuild[];
  mostCommonBuild: string[];
  // Players who picked this champ
  playedBy: Array<{ player: string; team: string; wins: number; games: number }>;
  // Matchup data
  goodAgainst: Array<{ champion: string; winRate: number; games: number }>;
  badAgainst: Array<{ champion: string; winRate: number; games: number }>;
  // Recent games
  recentGames: Array<{
    player: string;
    team: string;
    opponent: string;
    win: boolean;
    kda: string;
    items: string[];
    tournament: string;
    date: string;
  }>;
}

export interface TournamentBuild {
  items: string[];
  boots: string | null;
  player: string;
  team: string;
  win: boolean;
  kda: { k: number; d: number; a: number };
}

const cache: TournamentCache = {
  championStats: new Map(),
  lastUpdated: 0,
  seriesProcessed: new Set(),
};

// GraphQL helper
async function graphql<T>(url: string, query: string, variables?: Record<string, unknown>): Promise<T | null> {
  if (!GRID_API_KEY) {
    console.warn('GRID API key not configured');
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
      cache: 'no-store',
    });

    if (!res.ok) {
      console.error('GRID API error:', res.status);
      return null;
    }

    const json = await res.json();
    if (json.errors?.length) {
      console.error('GraphQL errors:', json.errors);
    }
    return json.data || null;
  } catch (e) {
    console.error('GRID request failed:', e);
    return null;
  }
}

// Fetch recent LoL tournament series
async function fetchRecentSeries(limit: number = 100): Promise<Array<{ id: string; tournament: string; date: string; teams: string[] }>> {
  const query = `
    query RecentLoLSeries($first: Int!) {
      allSeries(filter: { titleId: 3 }, first: $first, orderBy: StartTimeScheduled, orderDirection: DESC) {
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

  const data = await graphql<Result>(GRID_CENTRAL_API_URL, query, { first: limit });
  if (!data?.allSeries?.edges) return [];

  return data.allSeries.edges.map(e => ({
    id: e.node.id,
    tournament: e.node.tournament?.name || 'Unknown',
    date: e.node.startTimeScheduled,
    teams: e.node.teams.map(t => t.baseInfo?.name || 'Unknown'),
  }));
}

// Fetch game details from a series
async function fetchSeriesGames(seriesId: string): Promise<Array<{
  gameId: string;
  finished: boolean;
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
                items { name quantity }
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
            inventory: {
              items: Array<{ name: string; quantity: number }>;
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
    .map(g => ({
      gameId: g.id,
      finished: g.finished,
      teams: g.teams.map(t => ({
        name: t.name,
        won: t.won,
        players: t.players.map(p => ({
          name: p.name,
          champion: p.character?.name || 'Unknown',
          kills: p.kills,
          deaths: p.deaths,
          assists: p.killAssistsReceived,
          items: p.inventory?.items
            ?.filter(i => !isConsumable(i.name))
            ?.map(i => i.name) || [],
        })),
      })),
    }));
}

// Filter out consumables and wards
function isConsumable(itemName: string): boolean {
  const consumables = [
    'Control Ward', 'Health Potion', 'Refillable Potion', 'Corrupting Potion',
    'Oracle Lens', 'Stealth Ward', 'Farsight Alteration', 'Elixir',
    "Doran's Ring", "Doran's Blade", "Doran's Shield", 'Long Sword', 'Amplifying Tome',
  ];
  return consumables.some(c => itemName.includes(c));
}

// Check if item is boots
function isBoots(itemName: string): boolean {
  return itemName.includes('Boots') || itemName.includes('Treads') || 
         itemName.includes('Greaves') || itemName.includes('Shoes');
}

// Update cache with series data
async function processSeriesData(seriesId: string, tournament: string, date: string): Promise<void> {
  if (cache.seriesProcessed.has(seriesId)) return;

  const games = await fetchSeriesGames(seriesId);
  
  for (const game of games) {
    for (const team of game.teams) {
      const opponent = game.teams.find(t => t.name !== team.name);
      
      for (const player of team.players) {
        const champName = player.champion;
        if (!champName || champName === 'Unknown') continue;

        // Get or create stats
        let stats = cache.championStats.get(champName.toLowerCase());
        if (!stats) {
          stats = {
            championName: champName,
            gamesPlayed: 0,
            wins: 0,
            winRate: 0,
            builds: [],
            mostCommonBuild: [],
            playedBy: [],
            goodAgainst: [],
            badAgainst: [],
            recentGames: [],
          };
          cache.championStats.set(champName.toLowerCase(), stats);
        }

        // Update stats
        stats.gamesPlayed++;
        if (team.won) stats.wins++;
        stats.winRate = (stats.wins / stats.gamesPlayed) * 100;

        // Extract build
        const items = player.items.filter(i => !isBoots(i));
        const boots = player.items.find(i => isBoots(i)) || null;

        stats.builds.push({
          items,
          boots,
          player: player.name,
          team: team.name,
          win: team.won,
          kda: { k: player.kills, d: player.deaths, a: player.assists },
        });

        // Track player
        const existingPlayer = stats.playedBy.find(p => p.player === player.name);
        if (existingPlayer) {
          existingPlayer.games++;
          if (team.won) existingPlayer.wins++;
        } else {
          stats.playedBy.push({
            player: player.name,
            team: team.name,
            games: 1,
            wins: team.won ? 1 : 0,
          });
        }

        // Track matchups (vs enemy team's champions)
        if (opponent) {
          for (const enemyPlayer of opponent.players) {
            const enemyChamp = enemyPlayer.champion;
            if (!enemyChamp || enemyChamp === 'Unknown') continue;

            // This champ vs enemy champ
            const existingMatchup = (team.won ? stats.goodAgainst : stats.badAgainst)
              .find(m => m.champion.toLowerCase() === enemyChamp.toLowerCase());
            
            if (existingMatchup) {
              existingMatchup.games++;
              if (team.won) existingMatchup.winRate = (existingMatchup.winRate * (existingMatchup.games - 1) + 100) / existingMatchup.games;
            } else {
              const matchup = { champion: enemyChamp, winRate: team.won ? 100 : 0, games: 1 };
              if (team.won) {
                stats.goodAgainst.push(matchup);
              } else {
                stats.badAgainst.push(matchup);
              }
            }
          }
        }

        // Add recent game
        stats.recentGames.unshift({
          player: player.name,
          team: team.name,
          opponent: opponent?.name || 'Unknown',
          win: team.won,
          kda: `${player.kills}/${player.deaths}/${player.assists}`,
          items: player.items,
          tournament,
          date,
        });

        // Keep only 20 recent games
        if (stats.recentGames.length > 20) {
          stats.recentGames.pop();
        }
      }
    }
  }

  cache.seriesProcessed.add(seriesId);
}

// Compute most common build for a champion
function computeMostCommonBuild(stats: ChampionTournamentStats): string[] {
  const itemCounts: Record<string, number> = {};
  
  for (const build of stats.builds) {
    for (const item of build.items) {
      itemCounts[item] = (itemCounts[item] || 0) + 1;
    }
  }

  return Object.entries(itemCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([item]) => item);
}

/**
 * Refresh tournament meta data
 * Fetches recent series and updates champion stats
 */
export async function refreshTournamentMeta(seriesLimit: number = 50): Promise<{
  seriesProcessed: number;
  championsTracked: number;
}> {
  console.log('Refreshing tournament meta data...');
  
  const series = await fetchRecentSeries(seriesLimit);
  console.log(`Found ${series.length} recent series`);

  let processed = 0;
  for (const s of series) {
    if (!cache.seriesProcessed.has(s.id)) {
      await processSeriesData(s.id, s.tournament, s.date);
      processed++;
      // Small delay to avoid rate limits
      await new Promise(r => setTimeout(r, 200));
    }
  }

  // Compute most common builds
  for (const stats of cache.championStats.values()) {
    stats.mostCommonBuild = computeMostCommonBuild(stats);
    // Sort matchups by games
    stats.goodAgainst.sort((a, b) => b.games - a.games);
    stats.badAgainst.sort((a, b) => b.games - a.games);
    stats.playedBy.sort((a, b) => b.games - a.games);
  }

  cache.lastUpdated = Date.now();
  
  return {
    seriesProcessed: processed,
    championsTracked: cache.championStats.size,
  };
}

/**
 * Get tournament meta for a specific champion
 */
export async function getChampionTournamentMeta(championName: string): Promise<ChampionTournamentStats | null> {
  // Refresh if cache is empty or stale (>1 hour)
  if (cache.championStats.size === 0 || Date.now() - cache.lastUpdated > 3600000) {
    await refreshTournamentMeta();
  }

  return cache.championStats.get(championName.toLowerCase()) || null;
}

/**
 * Get top picked champions in tournament play
 */
export async function getTopTournamentChampions(limit: number = 20): Promise<Array<{
  champion: string;
  games: number;
  winRate: number;
  topPlayers: string[];
}>> {
  if (cache.championStats.size === 0 || Date.now() - cache.lastUpdated > 3600000) {
    await refreshTournamentMeta();
  }

  return Array.from(cache.championStats.values())
    .sort((a, b) => b.gamesPlayed - a.gamesPlayed)
    .slice(0, limit)
    .map(s => ({
      champion: s.championName,
      games: s.gamesPlayed,
      winRate: Math.round(s.winRate * 10) / 10,
      topPlayers: s.playedBy.slice(0, 3).map(p => p.player),
    }));
}

/**
 * Get tournament build advice for playing a champion
 */
export async function getTournamentBuildAdvice(championName: string): Promise<{
  found: boolean;
  championName?: string;
  proTip?: string;
  coreBuild?: string[];
  boots?: string;
  winRate?: number;
  gamesAnalyzed?: number;
  topPlayers?: Array<{ name: string; team: string; winRate: number }>;
  recentGames?: Array<{ player: string; team: string; win: boolean; kda: string; items: string[] }>;
  goodMatchups?: Array<{ champion: string; winRate: number }>;
  badMatchups?: Array<{ champion: string; winRate: number }>;
} | null> {
  const stats = await getChampionTournamentMeta(championName);
  
  if (!stats || stats.gamesPlayed < 3) {
    return { found: false };
  }

  // Find most common boots
  const bootCounts: Record<string, number> = {};
  for (const build of stats.builds) {
    if (build.boots) {
      bootCounts[build.boots] = (bootCounts[build.boots] || 0) + 1;
    }
  }
  const mostCommonBoots = Object.entries(bootCounts)
    .sort((a, b) => b[1] - a[1])[0]?.[0];

  // Generate pro tip based on data
  const topPlayer = stats.playedBy[0];
  const proTip = topPlayer 
    ? `${topPlayer.player} (${topPlayer.team}) has played ${stats.championName} ${topPlayer.games} times with ${Math.round((topPlayer.wins / topPlayer.games) * 100)}% WR`
    : `${stats.championName} has ${Math.round(stats.winRate)}% win rate in pro play`;

  return {
    found: true,
    championName: stats.championName,
    proTip,
    coreBuild: stats.mostCommonBuild.slice(0, 3),
    boots: mostCommonBoots,
    winRate: Math.round(stats.winRate * 10) / 10,
    gamesAnalyzed: stats.gamesPlayed,
    topPlayers: stats.playedBy.slice(0, 5).map(p => ({
      name: p.player,
      team: p.team,
      winRate: Math.round((p.wins / p.games) * 100),
    })),
    recentGames: stats.recentGames.slice(0, 5).map(g => ({
      player: g.player,
      team: g.team,
      win: g.win,
      kda: g.kda,
      items: g.items.slice(0, 6),
    })),
    goodMatchups: stats.goodAgainst.slice(0, 3).map(m => ({
      champion: m.champion,
      winRate: Math.round(m.winRate),
    })),
    badMatchups: stats.badAgainst.slice(0, 3).map(m => ({
      champion: m.champion,
      winRate: Math.round(100 - m.winRate),
    })),
  };
}

// Export cache status
export function getCacheStatus(): { lastUpdated: number; championsTracked: number; seriesProcessed: number } {
  return {
    lastUpdated: cache.lastUpdated,
    championsTracked: cache.championStats.size,
    seriesProcessed: cache.seriesProcessed.size,
  };
}
