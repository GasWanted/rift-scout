import Database from 'better-sqlite3';
import path from 'path';

// Database file location
const DB_PATH = path.join(process.cwd(), 'data', 'pro-builds.db');

// Ensure data directory exists
import fs from 'fs';
const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initialize database
const db = new Database(DB_PATH);

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS pro_builds (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    champion_name TEXT NOT NULL,
    pro_player_name TEXT NOT NULL,
    pro_player_team TEXT,
    pro_player_role TEXT,
    match_id TEXT UNIQUE NOT NULL,
    game_date INTEGER NOT NULL,
    win INTEGER NOT NULL,
    kills INTEGER NOT NULL,
    deaths INTEGER NOT NULL,
    assists INTEGER NOT NULL,
    items TEXT NOT NULL,
    boots TEXT,
    starting_items TEXT,
    runes_primary TEXT,
    runes_secondary TEXT,
    summoner_spells TEXT,
    skill_order TEXT,
    game_duration INTEGER,
    region TEXT NOT NULL,
    created_at INTEGER DEFAULT (strftime('%s', 'now')),
    UNIQUE(match_id, pro_player_name)
  );

  CREATE INDEX IF NOT EXISTS idx_champion ON pro_builds(champion_name);
  CREATE INDEX IF NOT EXISTS idx_player ON pro_builds(pro_player_name);
  CREATE INDEX IF NOT EXISTS idx_date ON pro_builds(game_date DESC);

  CREATE TABLE IF NOT EXISTS pro_build_stats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    champion_name TEXT NOT NULL UNIQUE,
    total_games INTEGER DEFAULT 0,
    wins INTEGER DEFAULT 0,
    avg_kda REAL DEFAULT 0,
    most_common_build TEXT,
    most_common_runes TEXT,
    most_common_boots TEXT,
    top_players TEXT,
    last_updated INTEGER DEFAULT (strftime('%s', 'now'))
  );

  CREATE TABLE IF NOT EXISTS fetch_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pro_player_id TEXT NOT NULL,
    champion_name TEXT,
    last_fetch INTEGER DEFAULT (strftime('%s', 'now')),
    UNIQUE(pro_player_id, champion_name)
  );
`);

// Types
export interface ProBuild {
  id?: number;
  championName: string;
  proPlayerName: string;
  proPlayerTeam?: string;
  proPlayerRole?: string;
  matchId: string;
  gameDate: number;
  win: boolean;
  kills: number;
  deaths: number;
  assists: number;
  items: string[]; // Final build item names
  boots?: string;
  startingItems?: string[];
  runesPrimary?: string;
  runesSecondary?: string;
  summonerSpells?: string[];
  skillOrder?: string; // e.g., "Q>E>W"
  gameDuration?: number;
  region: string;
}

export interface ProBuildStats {
  championName: string;
  totalGames: number;
  wins: number;
  winRate: number;
  avgKDA: number;
  mostCommonBuild: string[];
  mostCommonRunes: { primary: string; secondary: string };
  mostCommonBoots: string;
  topPlayers: Array<{ name: string; team: string; games: number; winRate: number }>;
  lastUpdated: number;
}

// Insert a pro build
export function insertProBuild(build: ProBuild): boolean {
  try {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO pro_builds (
        champion_name, pro_player_name, pro_player_team, pro_player_role,
        match_id, game_date, win, kills, deaths, assists,
        items, boots, starting_items, runes_primary, runes_secondary,
        summoner_spells, skill_order, game_duration, region
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      build.championName,
      build.proPlayerName,
      build.proPlayerTeam || null,
      build.proPlayerRole || null,
      build.matchId,
      build.gameDate,
      build.win ? 1 : 0,
      build.kills,
      build.deaths,
      build.assists,
      JSON.stringify(build.items),
      build.boots || null,
      build.startingItems ? JSON.stringify(build.startingItems) : null,
      build.runesPrimary || null,
      build.runesSecondary || null,
      build.summonerSpells ? JSON.stringify(build.summonerSpells) : null,
      build.skillOrder || null,
      build.gameDuration || null,
      build.region
    );

    return true;
  } catch (error) {
    console.error('Failed to insert pro build:', error);
    return false;
  }
}

// Get pro builds for a champion
export function getProBuildsForChampion(championName: string, limit: number = 50): ProBuild[] {
  const stmt = db.prepare(`
    SELECT * FROM pro_builds
    WHERE LOWER(champion_name) = LOWER(?)
    ORDER BY game_date DESC
    LIMIT ?
  `);

  const rows = stmt.all(championName, limit) as Array<{
    champion_name: string;
    pro_player_name: string;
    pro_player_team: string;
    pro_player_role: string;
    match_id: string;
    game_date: number;
    win: number;
    kills: number;
    deaths: number;
    assists: number;
    items: string;
    boots: string;
    starting_items: string;
    runes_primary: string;
    runes_secondary: string;
    summoner_spells: string;
    skill_order: string;
    game_duration: number;
    region: string;
  }>;

  return rows.map(row => ({
    championName: row.champion_name,
    proPlayerName: row.pro_player_name,
    proPlayerTeam: row.pro_player_team,
    proPlayerRole: row.pro_player_role,
    matchId: row.match_id,
    gameDate: row.game_date,
    win: row.win === 1,
    kills: row.kills,
    deaths: row.deaths,
    assists: row.assists,
    items: JSON.parse(row.items || '[]'),
    boots: row.boots,
    startingItems: row.starting_items ? JSON.parse(row.starting_items) : undefined,
    runesPrimary: row.runes_primary,
    runesSecondary: row.runes_secondary,
    summonerSpells: row.summoner_spells ? JSON.parse(row.summoner_spells) : undefined,
    skillOrder: row.skill_order,
    gameDuration: row.game_duration,
    region: row.region,
  }));
}

// Calculate and get aggregated stats for a champion
export function getProBuildStats(championName: string): ProBuildStats | null {
  const builds = getProBuildsForChampion(championName, 100);

  if (builds.length === 0) {
    return null;
  }

  const totalGames = builds.length;
  const wins = builds.filter(b => b.win).length;
  const totalKDA = builds.reduce((sum, b) => {
    const kda = b.deaths === 0 ? b.kills + b.assists : (b.kills + b.assists) / b.deaths;
    return sum + kda;
  }, 0);

  // Count item frequencies
  const itemCounts: Record<string, number> = {};
  const bootsCounts: Record<string, number> = {};
  const playerStats: Record<string, { games: number; wins: number; team: string }> = {};

  for (const build of builds) {
    // Count items (excluding boots)
    for (const item of build.items) {
      if (item && !item.toLowerCase().includes('boots')) {
        itemCounts[item] = (itemCounts[item] || 0) + 1;
      }
    }

    // Count boots
    if (build.boots) {
      bootsCounts[build.boots] = (bootsCounts[build.boots] || 0) + 1;
    }

    // Track player stats
    if (!playerStats[build.proPlayerName]) {
      playerStats[build.proPlayerName] = { games: 0, wins: 0, team: build.proPlayerTeam || 'Unknown' };
    }
    playerStats[build.proPlayerName].games++;
    if (build.win) playerStats[build.proPlayerName].wins++;
  }

  // Get most common build (top 6 items)
  const mostCommonBuild = Object.entries(itemCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([item]) => item);

  // Get most common boots
  const mostCommonBoots = Object.entries(bootsCounts)
    .sort((a, b) => b[1] - a[1])[0]?.[0] || 'Unknown';

  // Get top players
  const topPlayers = Object.entries(playerStats)
    .map(([name, stats]) => ({
      name,
      team: stats.team,
      games: stats.games,
      winRate: (stats.wins / stats.games) * 100,
    }))
    .sort((a, b) => b.games - a.games)
    .slice(0, 5);

  // Get most common runes (simplified - just count primary trees)
  const runePrimaryCounts: Record<string, number> = {};
  const runeSecondaryCounts: Record<string, number> = {};
  for (const build of builds) {
    if (build.runesPrimary) {
      runePrimaryCounts[build.runesPrimary] = (runePrimaryCounts[build.runesPrimary] || 0) + 1;
    }
    if (build.runesSecondary) {
      runeSecondaryCounts[build.runesSecondary] = (runeSecondaryCounts[build.runesSecondary] || 0) + 1;
    }
  }

  const mostCommonRunesPrimary = Object.entries(runePrimaryCounts)
    .sort((a, b) => b[1] - a[1])[0]?.[0] || 'Unknown';
  const mostCommonRunesSecondary = Object.entries(runeSecondaryCounts)
    .sort((a, b) => b[1] - a[1])[0]?.[0] || 'Unknown';

  return {
    championName,
    totalGames,
    wins,
    winRate: (wins / totalGames) * 100,
    avgKDA: totalKDA / totalGames,
    mostCommonBuild,
    mostCommonRunes: { primary: mostCommonRunesPrimary, secondary: mostCommonRunesSecondary },
    mostCommonBoots,
    topPlayers,
    lastUpdated: Date.now(),
  };
}

// Check if we need to fetch new data for a player/champion
export function shouldFetchProBuilds(proPlayerId: string, championName?: string): boolean {
  const CACHE_DURATION = 24 * 60 * 60; // 24 hours in seconds

  const stmt = db.prepare(`
    SELECT last_fetch FROM fetch_log
    WHERE pro_player_id = ? AND (champion_name = ? OR champion_name IS NULL)
  `);

  const row = stmt.get(proPlayerId, championName || null) as { last_fetch: number } | undefined;

  if (!row) return true;

  const now = Math.floor(Date.now() / 1000);
  return (now - row.last_fetch) > CACHE_DURATION;
}

// Update fetch log
export function updateFetchLog(proPlayerId: string, championName?: string): void {
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO fetch_log (pro_player_id, champion_name, last_fetch)
    VALUES (?, ?, strftime('%s', 'now'))
  `);

  stmt.run(proPlayerId, championName || null);
}

// Get count of builds for a champion
export function getBuildCount(championName: string): number {
  const stmt = db.prepare(`
    SELECT COUNT(*) as count FROM pro_builds
    WHERE LOWER(champion_name) = LOWER(?)
  `);

  const row = stmt.get(championName) as { count: number };
  return row.count;
}

// Get all champions with pro build data
export function getChampionsWithBuilds(): Array<{ name: string; count: number }> {
  const stmt = db.prepare(`
    SELECT champion_name, COUNT(*) as count
    FROM pro_builds
    GROUP BY LOWER(champion_name)
    ORDER BY count DESC
  `);

  const rows = stmt.all() as Array<{ champion_name: string; count: number }>;
  return rows.map(r => ({ name: r.champion_name, count: r.count }));
}

// Close database (for cleanup)
export function closeDatabase(): void {
  db.close();
}

export default db;
