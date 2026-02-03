/**
 * Tournament Database Schema & Queries
 * 
 * Stores pro tournament data from GRID API in SQLite
 * for fast analytics and persistence across restarts.
 */

import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'data', 'tournament-meta.db');

let db: Database.Database | null = null;

function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    initSchema();
  }
  return db;
}

function initSchema() {
  const d = getDb();
  
  // Series (matches/series from tournaments)
  d.exec(`
    CREATE TABLE IF NOT EXISTS series (
      id TEXT PRIMARY KEY,
      tournament TEXT NOT NULL,
      date TEXT NOT NULL,
      team1 TEXT,
      team2 TEXT,
      indexed_at INTEGER DEFAULT (strftime('%s', 'now'))
    )
  `);

  // Games (individual games within a series)
  d.exec(`
    CREATE TABLE IF NOT EXISTS games (
      id TEXT PRIMARY KEY,
      series_id TEXT NOT NULL,
      game_number INTEGER,
      winner_team TEXT,
      duration INTEGER,
      patch TEXT,
      indexed_at INTEGER DEFAULT (strftime('%s', 'now')),
      FOREIGN KEY (series_id) REFERENCES series(id)
    )
  `);

  // Player performances (one row per player per game)
  d.exec(`
    CREATE TABLE IF NOT EXISTS player_games (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id TEXT NOT NULL,
      series_id TEXT NOT NULL,
      player_name TEXT NOT NULL,
      team_name TEXT NOT NULL,
      champion TEXT NOT NULL,
      role TEXT,
      win INTEGER NOT NULL,
      kills INTEGER DEFAULT 0,
      deaths INTEGER DEFAULT 0,
      assists INTEGER DEFAULT 0,
      kda_ratio REAL,
      damage_dealt INTEGER,
      damage_per_minute REAL,
      vision_score INTEGER,
      vision_per_minute REAL,
      kill_participation REAL,
      gold_earned INTEGER,
      gold_per_minute REAL,
      cs INTEGER,
      cs_per_minute REAL,
      first_blood INTEGER DEFAULT 0,
      towers_destroyed INTEGER DEFAULT 0,
      items TEXT,
      boots TEXT,
      tournament TEXT,
      game_date TEXT,
      indexed_at INTEGER DEFAULT (strftime('%s', 'now')),
      FOREIGN KEY (game_id) REFERENCES games(id),
      FOREIGN KEY (series_id) REFERENCES series(id)
    )
  `);

  // Champion aggregated stats (computed from player_games)
  d.exec(`
    CREATE TABLE IF NOT EXISTS champion_stats (
      champion TEXT PRIMARY KEY,
      games_played INTEGER DEFAULT 0,
      wins INTEGER DEFAULT 0,
      win_rate REAL,
      avg_kills REAL,
      avg_deaths REAL,
      avg_assists REAL,
      avg_kda REAL,
      avg_dpm REAL,
      avg_vision REAL,
      avg_kill_participation REAL,
      avg_cs_per_min REAL,
      first_blood_rate REAL,
      most_common_items TEXT,
      most_common_boots TEXT,
      top_players TEXT,
      last_updated INTEGER DEFAULT (strftime('%s', 'now'))
    )
  `);

  // Matchup stats (champion vs champion)
  d.exec(`
    CREATE TABLE IF NOT EXISTS matchup_stats (
      champion TEXT NOT NULL,
      opponent TEXT NOT NULL,
      games INTEGER DEFAULT 0,
      wins INTEGER DEFAULT 0,
      win_rate REAL,
      avg_kda_diff REAL,
      last_updated INTEGER DEFAULT (strftime('%s', 'now')),
      PRIMARY KEY (champion, opponent)
    )
  `);

  // Indexer state
  d.exec(`
    CREATE TABLE IF NOT EXISTS indexer_state (
      key TEXT PRIMARY KEY,
      value TEXT,
      updated_at INTEGER DEFAULT (strftime('%s', 'now'))
    )
  `);

  // Create indexes for fast queries
  d.exec(`
    CREATE INDEX IF NOT EXISTS idx_player_games_champion ON player_games(champion);
    CREATE INDEX IF NOT EXISTS idx_player_games_player ON player_games(player_name);
    CREATE INDEX IF NOT EXISTS idx_player_games_team ON player_games(team_name);
    CREATE INDEX IF NOT EXISTS idx_player_games_date ON player_games(game_date);
  `);
}

// ============ INSERT FUNCTIONS ============

export function insertSeries(series: {
  id: string;
  tournament: string;
  date: string;
  team1?: string;
  team2?: string;
}): boolean {
  const d = getDb();
  try {
    d.prepare(`
      INSERT OR IGNORE INTO series (id, tournament, date, team1, team2)
      VALUES (?, ?, ?, ?, ?)
    `).run(series.id, series.tournament, series.date, series.team1, series.team2);
    return true;
  } catch (e) {
    console.error('Failed to insert series:', e);
    return false;
  }
}

export function insertGame(game: {
  id: string;
  seriesId: string;
  gameNumber?: number;
  winnerTeam?: string;
  duration?: number;
}): boolean {
  const d = getDb();
  try {
    d.prepare(`
      INSERT OR IGNORE INTO games (id, series_id, game_number, winner_team, duration)
      VALUES (?, ?, ?, ?, ?)
    `).run(game.id, game.seriesId, game.gameNumber, game.winnerTeam, game.duration);
    return true;
  } catch (e) {
    console.error('Failed to insert game:', e);
    return false;
  }
}

export function insertPlayerGame(pg: {
  gameId: string;
  seriesId: string;
  playerName: string;
  teamName: string;
  champion: string;
  role?: string;
  win: boolean;
  kills: number;
  deaths: number;
  assists: number;
  damageDealt?: number;
  damagePerMinute?: number;
  visionScore?: number;
  visionPerMinute?: number;
  killParticipation?: number;
  goldEarned?: number;
  goldPerMinute?: number;
  cs?: number;
  csPerMinute?: number;
  firstBlood?: boolean;
  towersDestroyed?: number;
  items: string[];
  boots?: string;
  tournament: string;
  gameDate: string;
}): boolean {
  const d = getDb();
  const kda = pg.deaths > 0 ? (pg.kills + pg.assists) / pg.deaths : pg.kills + pg.assists;
  
  try {
    d.prepare(`
      INSERT INTO player_games (
        game_id, series_id, player_name, team_name, champion, role, win,
        kills, deaths, assists, kda_ratio,
        damage_dealt, damage_per_minute, vision_score, vision_per_minute,
        kill_participation, gold_earned, gold_per_minute, cs, cs_per_minute,
        first_blood, towers_destroyed, items, boots, tournament, game_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      pg.gameId, pg.seriesId, pg.playerName, pg.teamName, pg.champion, pg.role, pg.win ? 1 : 0,
      pg.kills, pg.deaths, pg.assists, kda,
      pg.damageDealt, pg.damagePerMinute, pg.visionScore, pg.visionPerMinute,
      pg.killParticipation, pg.goldEarned, pg.goldPerMinute, pg.cs, pg.csPerMinute,
      pg.firstBlood ? 1 : 0, pg.towersDestroyed, JSON.stringify(pg.items), pg.boots,
      pg.tournament, pg.gameDate
    );
    return true;
  } catch (e) {
    console.error('Failed to insert player game:', e);
    return false;
  }
}

// ============ QUERY FUNCTIONS ============

export function isSeriesIndexed(seriesId: string): boolean {
  const d = getDb();
  const row = d.prepare('SELECT 1 FROM series WHERE id = ?').get(seriesId);
  return !!row;
}

export function getChampionStats(champion: string): {
  champion: string;
  gamesPlayed: number;
  wins: number;
  winRate: number;
  avgKills: number;
  avgDeaths: number;
  avgAssists: number;
  avgKda: number;
  avgDpm: number;
  avgVision: number;
  avgKillParticipation: number;
  avgCsPerMin: number;
  firstBloodRate: number;
  mostCommonItems: string[];
  mostCommonBoots: string;
  topPlayers: Array<{ name: string; team: string; games: number; winRate: number }>;
  recentGames: Array<{
    player: string;
    team: string;
    win: boolean;
    kda: string;
    kills: number;
    deaths: number;
    assists: number;
    items: string[];
    tournament: string;
    date: string;
  }>;
} | null {
  const d = getDb();
  
  // Get aggregate stats
  const stats = d.prepare(`
    SELECT 
      champion,
      COUNT(*) as games_played,
      SUM(win) as wins,
      AVG(kills) as avg_kills,
      AVG(deaths) as avg_deaths,
      AVG(assists) as avg_assists,
      AVG(kda_ratio) as avg_kda,
      AVG(damage_per_minute) as avg_dpm,
      AVG(vision_score) as avg_vision,
      AVG(kill_participation) as avg_kp,
      AVG(cs_per_minute) as avg_cs,
      AVG(first_blood) as fb_rate
    FROM player_games
    WHERE LOWER(champion) = LOWER(?)
    GROUP BY champion
  `).get(champion) as {
    champion: string;
    games_played: number;
    wins: number;
    avg_kills: number;
    avg_deaths: number;
    avg_assists: number;
    avg_kda: number;
    avg_dpm: number;
    avg_vision: number;
    avg_kp: number;
    avg_cs: number;
    fb_rate: number;
  } | undefined;

  if (!stats || stats.games_played === 0) return null;

  // Get most common items
  const itemsRows = d.prepare(`
    SELECT items, COUNT(*) as cnt
    FROM player_games
    WHERE LOWER(champion) = LOWER(?) AND items IS NOT NULL
    GROUP BY items
    ORDER BY cnt DESC
    LIMIT 10
  `).all(champion) as Array<{ items: string; cnt: number }>;

  const itemCounts: Record<string, number> = {};
  const bootsCounts: Record<string, number> = {};
  
  for (const row of itemsRows) {
    try {
      const items = JSON.parse(row.items) as string[];
      for (const item of items) {
        if (isBoots(item)) {
          bootsCounts[item] = (bootsCounts[item] || 0) + row.cnt;
        } else {
          itemCounts[item] = (itemCounts[item] || 0) + row.cnt;
        }
      }
    } catch {}
  }

  const mostCommonItems = Object.entries(itemCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([item]) => item);

  const mostCommonBoots = Object.entries(bootsCounts)
    .sort((a, b) => b[1] - a[1])[0]?.[0] || '';

  // Get top players
  const topPlayersRows = d.prepare(`
    SELECT 
      player_name,
      team_name,
      COUNT(*) as games,
      SUM(win) as wins
    FROM player_games
    WHERE LOWER(champion) = LOWER(?)
    GROUP BY player_name, team_name
    ORDER BY games DESC
    LIMIT 5
  `).all(champion) as Array<{ player_name: string; team_name: string; games: number; wins: number }>;

  const topPlayers = topPlayersRows.map(p => ({
    name: p.player_name,
    team: p.team_name,
    games: p.games,
    winRate: Math.round((p.wins / p.games) * 100),
  }));

  // Get recent games
  const recentGamesRows = d.prepare(`
    SELECT 
      player_name, team_name, win, kills, deaths, assists,
      items, tournament, game_date
    FROM player_games
    WHERE LOWER(champion) = LOWER(?)
    ORDER BY game_date DESC
    LIMIT 10
  `).all(champion) as Array<{
    player_name: string;
    team_name: string;
    win: number;
    kills: number;
    deaths: number;
    assists: number;
    items: string;
    tournament: string;
    game_date: string;
  }>;

  const recentGames = recentGamesRows.map(g => ({
    player: g.player_name,
    team: g.team_name,
    win: g.win === 1,
    kda: `${g.kills}/${g.deaths}/${g.assists}`,
    kills: g.kills,
    deaths: g.deaths,
    assists: g.assists,
    items: JSON.parse(g.items || '[]'),
    tournament: g.tournament,
    date: g.game_date,
  }));

  return {
    champion: stats.champion,
    gamesPlayed: stats.games_played,
    wins: stats.wins,
    winRate: Math.round((stats.wins / stats.games_played) * 100 * 10) / 10,
    avgKills: Math.round(stats.avg_kills * 10) / 10,
    avgDeaths: Math.round(stats.avg_deaths * 10) / 10,
    avgAssists: Math.round(stats.avg_assists * 10) / 10,
    avgKda: Math.round(stats.avg_kda * 100) / 100,
    avgDpm: Math.round(stats.avg_dpm || 0),
    avgVision: Math.round(stats.avg_vision || 0),
    avgKillParticipation: Math.round((stats.avg_kp || 0) * 100),
    avgCsPerMin: Math.round((stats.avg_cs || 0) * 10) / 10,
    firstBloodRate: Math.round((stats.fb_rate || 0) * 100),
    mostCommonItems,
    mostCommonBoots,
    topPlayers,
    recentGames,
  };
}

export function getTopChampions(limit: number = 20): Array<{
  champion: string;
  games: number;
  winRate: number;
  avgKda: number;
  topPlayers: string[];
}> {
  const d = getDb();
  
  const rows = d.prepare(`
    SELECT 
      champion,
      COUNT(*) as games,
      SUM(win) as wins,
      AVG(kda_ratio) as avg_kda,
      GROUP_CONCAT(DISTINCT player_name) as players
    FROM player_games
    GROUP BY champion
    ORDER BY games DESC
    LIMIT ?
  `).all(limit) as Array<{
    champion: string;
    games: number;
    wins: number;
    avg_kda: number;
    players: string;
  }>;

  return rows.map(r => ({
    champion: r.champion,
    games: r.games,
    winRate: Math.round((r.wins / r.games) * 100 * 10) / 10,
    avgKda: Math.round(r.avg_kda * 100) / 100,
    topPlayers: (r.players || '').split(',').slice(0, 3),
  }));
}

export function getMatchups(champion: string): {
  goodMatchups: Array<{ opponent: string; games: number; winRate: number }>;
  badMatchups: Array<{ opponent: string; games: number; winRate: number }>;
} {
  const d = getDb();
  
  // Get all games for this champion with opponent champions
  const rows = d.prepare(`
    SELECT 
      pg1.champion,
      pg2.champion as opponent,
      pg1.win,
      pg1.game_id
    FROM player_games pg1
    JOIN player_games pg2 ON pg1.game_id = pg2.game_id 
      AND pg1.team_name != pg2.team_name
    WHERE LOWER(pg1.champion) = LOWER(?)
  `).all(champion) as Array<{
    champion: string;
    opponent: string;
    win: number;
    game_id: string;
  }>;

  // Aggregate matchups
  const matchups: Record<string, { games: number; wins: number }> = {};
  const seenGames: Set<string> = new Set();
  
  for (const row of rows) {
    const key = `${row.game_id}-${row.opponent}`;
    if (seenGames.has(key)) continue;
    seenGames.add(key);
    
    if (!matchups[row.opponent]) {
      matchups[row.opponent] = { games: 0, wins: 0 };
    }
    matchups[row.opponent].games++;
    if (row.win) matchups[row.opponent].wins++;
  }

  const allMatchups = Object.entries(matchups)
    .filter(([, v]) => v.games >= 1) // Show even with 1 game for low-data champs
    .map(([opponent, v]) => ({
      opponent,
      games: v.games,
      winRate: Math.round((v.wins / v.games) * 100),
    }));

  return {
    goodMatchups: allMatchups.filter(m => m.winRate >= 50).sort((a, b) => b.winRate - a.winRate).slice(0, 5),
    badMatchups: allMatchups.filter(m => m.winRate < 50).sort((a, b) => a.winRate - b.winRate).slice(0, 5),
  };
}

export function getDbStats(): {
  totalGames: number;
  totalSeries: number;
  uniqueChampions: number;
  uniquePlayers: number;
  lastIndexed: string | null;
} {
  const d = getDb();
  
  const games = d.prepare('SELECT COUNT(*) as c FROM games').get() as { c: number };
  const series = d.prepare('SELECT COUNT(*) as c FROM series').get() as { c: number };
  const champions = d.prepare('SELECT COUNT(DISTINCT champion) as c FROM player_games').get() as { c: number };
  const players = d.prepare('SELECT COUNT(DISTINCT player_name) as c FROM player_games').get() as { c: number };
  const lastIndexed = d.prepare("SELECT value FROM indexer_state WHERE key = 'last_indexed'").get() as { value: string } | undefined;

  return {
    totalGames: games.c,
    totalSeries: series.c,
    uniqueChampions: champions.c,
    uniquePlayers: players.c,
    lastIndexed: lastIndexed?.value || null,
  };
}

export function setIndexerState(key: string, value: string): void {
  const d = getDb();
  d.prepare(`
    INSERT OR REPLACE INTO indexer_state (key, value, updated_at)
    VALUES (?, ?, strftime('%s', 'now'))
  `).run(key, value);
}

function isBoots(itemName: string): boolean {
  return itemName.includes('Boots') || itemName.includes('Treads') || 
         itemName.includes('Greaves') || itemName.includes('Shoes');
}

export function closeDb(): void {
  if (db) {
    db.close();
    db = null;
  }
}
