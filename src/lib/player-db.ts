/**
 * Player Database - Local cache of player stats and match histories
 * 
 * Instead of hitting Riot API every time, we:
 * 1. Store player data locally
 * 2. Sync match history in background
 * 3. Pre-calculate aggregated stats
 * 4. Return cached data instantly
 */

import Database from 'better-sqlite3';
import path from 'path';

// Initialize database
const DB_PATH = path.join(process.cwd(), 'data', 'players.db');

let db: Database.Database | null = null;

function getDb(): Database.Database {
  if (!db) {
    // Ensure data directory exists
    const fs = require('fs');
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL'); // Better performance
    initSchema();
  }
  return db;
}

function initSchema() {
  const database = db!;
  
  // Players table
  database.exec(`
    CREATE TABLE IF NOT EXISTS players (
      puuid TEXT PRIMARY KEY,
      game_name TEXT,
      tag_line TEXT,
      region TEXT,
      summoner_id TEXT,
      profile_icon_id INTEGER,
      summoner_level INTEGER,
      last_match_sync TEXT,
      last_stats_calc TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  // Matches table - stores raw match data
  database.exec(`
    CREATE TABLE IF NOT EXISTS matches (
      match_id TEXT PRIMARY KEY,
      region TEXT,
      game_start_time INTEGER,
      game_duration INTEGER,
      game_mode TEXT,
      queue_id INTEGER,
      data TEXT,  -- JSON blob of full match data
      fetched_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  // Player-Match junction - which players were in which matches
  database.exec(`
    CREATE TABLE IF NOT EXISTS player_matches (
      puuid TEXT,
      match_id TEXT,
      champion_id INTEGER,
      champion_name TEXT,
      team_id INTEGER,
      win INTEGER,
      kills INTEGER,
      deaths INTEGER,
      assists INTEGER,
      cs INTEGER,
      vision_score INTEGER,
      damage_dealt INTEGER,
      gold_earned INTEGER,
      game_duration INTEGER,
      PRIMARY KEY (puuid, match_id),
      FOREIGN KEY (puuid) REFERENCES players(puuid),
      FOREIGN KEY (match_id) REFERENCES matches(match_id)
    )
  `);
  
  // Aggregated stats per player per champion
  database.exec(`
    CREATE TABLE IF NOT EXISTS player_champion_stats (
      puuid TEXT,
      champion_name TEXT,
      games INTEGER DEFAULT 0,
      wins INTEGER DEFAULT 0,
      total_kills INTEGER DEFAULT 0,
      total_deaths INTEGER DEFAULT 0,
      total_assists INTEGER DEFAULT 0,
      total_cs INTEGER DEFAULT 0,
      total_damage INTEGER DEFAULT 0,
      total_vision INTEGER DEFAULT 0,
      avg_game_duration INTEGER DEFAULT 0,
      last_played TEXT,
      calculated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (puuid, champion_name)
    )
  `);
  
  // Sync queue - players waiting to be synced
  database.exec(`
    CREATE TABLE IF NOT EXISTS sync_queue (
      puuid TEXT PRIMARY KEY,
      region TEXT,
      priority INTEGER DEFAULT 0,
      status TEXT DEFAULT 'pending',  -- pending, syncing, done, error
      error_message TEXT,
      retry_count INTEGER DEFAULT 0,
      retry_after TEXT,
      queued_at TEXT DEFAULT CURRENT_TIMESTAMP,
      started_at TEXT,
      completed_at TEXT
    )
  `);
  
  // Add retry columns if they don't exist (migration)
  try {
    database.exec(`ALTER TABLE sync_queue ADD COLUMN retry_count INTEGER DEFAULT 0`);
  } catch (e) { /* column exists */ }
  try {
    database.exec(`ALTER TABLE sync_queue ADD COLUMN retry_after TEXT`);
  } catch (e) { /* column exists */ }
  
  // Create indexes for performance
  database.exec(`
    CREATE INDEX IF NOT EXISTS idx_player_matches_puuid ON player_matches(puuid);
    CREATE INDEX IF NOT EXISTS idx_player_matches_champion ON player_matches(champion_name);
    CREATE INDEX IF NOT EXISTS idx_matches_game_start ON matches(game_start_time);
    CREATE INDEX IF NOT EXISTS idx_sync_queue_status ON sync_queue(status);
  `);
  
  console.log('[PlayerDB] Schema initialized');
}

// ============ PLAYER OPERATIONS ============

export interface Player {
  puuid: string;
  gameName: string;
  tagLine: string;
  region: string;
  summonerId?: string;
  profileIconId?: number;
  summonerLevel?: number;
  lastMatchSync?: string;
  lastStatsCalc?: string;
}

export function getPlayer(puuid: string): Player | null {
  const database = getDb();
  const row = database.prepare(`
    SELECT puuid, game_name, tag_line, region, summoner_id, profile_icon_id, 
           summoner_level, last_match_sync, last_stats_calc
    FROM players WHERE puuid = ?
  `).get(puuid) as any;
  
  if (!row) return null;
  
  return {
    puuid: row.puuid,
    gameName: row.game_name,
    tagLine: row.tag_line,
    region: row.region,
    summonerId: row.summoner_id,
    profileIconId: row.profile_icon_id,
    summonerLevel: row.summoner_level,
    lastMatchSync: row.last_match_sync,
    lastStatsCalc: row.last_stats_calc,
  };
}

export function upsertPlayer(player: Player): void {
  const database = getDb();
  database.prepare(`
    INSERT INTO players (puuid, game_name, tag_line, region, summoner_id, profile_icon_id, summoner_level, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(puuid) DO UPDATE SET
      game_name = excluded.game_name,
      tag_line = excluded.tag_line,
      region = excluded.region,
      summoner_id = excluded.summoner_id,
      profile_icon_id = excluded.profile_icon_id,
      summoner_level = excluded.summoner_level,
      updated_at = CURRENT_TIMESTAMP
  `).run(
    player.puuid,
    player.gameName,
    player.tagLine,
    player.region,
    player.summonerId || null,
    player.profileIconId || null,
    player.summonerLevel || null
  );
}

// ============ MATCH OPERATIONS ============

export function storeMatch(matchId: string, region: string, matchData: any): void {
  const database = getDb();
  const info = matchData.info;
  
  // Store match
  database.prepare(`
    INSERT OR REPLACE INTO matches (match_id, region, game_start_time, game_duration, game_mode, queue_id, data, fetched_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
  `).run(
    matchId,
    region,
    info.gameStartTimestamp,
    info.gameDuration,
    info.gameMode,
    info.queueId,
    JSON.stringify(matchData)
  );
  
  // Get all tracked player puuids to avoid FK violations
  const trackedPuuids = new Set(
    (database.prepare(`SELECT puuid FROM players`).all() as any[]).map(r => r.puuid)
  );
  
  // Store player-match data only for tracked players
  const insertPlayerMatch = database.prepare(`
    INSERT OR REPLACE INTO player_matches 
    (puuid, match_id, champion_id, champion_name, team_id, win, kills, deaths, assists, cs, vision_score, damage_dealt, gold_earned, game_duration)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  for (const p of info.participants) {
    if (!trackedPuuids.has(p.puuid)) continue; // Skip untracked players
    
    insertPlayerMatch.run(
      p.puuid,
      matchId,
      p.championId,
      p.championName,
      p.teamId,
      p.win ? 1 : 0,
      p.kills,
      p.deaths,
      p.assists,
      p.totalMinionsKilled + (p.neutralMinionsKilled || 0),
      p.visionScore,
      p.totalDamageDealtToChampions,
      p.goldEarned,
      info.gameDuration
    );
  }
}

export function getStoredMatchIds(puuid: string): string[] {
  const database = getDb();
  const rows = database.prepare(`
    SELECT match_id FROM player_matches WHERE puuid = ? ORDER BY match_id DESC
  `).all(puuid) as any[];
  return rows.map(r => r.match_id);
}

export function hasMatch(matchId: string): boolean {
  const database = getDb();
  const row = database.prepare(`SELECT 1 FROM matches WHERE match_id = ?`).get(matchId);
  return !!row;
}

// ============ STATS OPERATIONS ============

export interface PlayerChampionStats {
  championName: string;
  games: number;
  wins: number;
  winRate: number;
  avgKills: number;
  avgDeaths: number;
  avgAssists: number;
  avgKda: number;
  avgCs: number;
  avgDamage: number;
  avgVision: number;
  lastPlayed?: string;
}

export function calculatePlayerStats(puuid: string): void {
  const database = getDb();
  
  // Get all matches for this player grouped by champion
  const rows = database.prepare(`
    SELECT 
      champion_name,
      COUNT(*) as games,
      SUM(win) as wins,
      SUM(kills) as total_kills,
      SUM(deaths) as total_deaths,
      SUM(assists) as total_assists,
      SUM(cs) as total_cs,
      SUM(damage_dealt) as total_damage,
      SUM(vision_score) as total_vision,
      AVG(game_duration) as avg_duration,
      MAX(match_id) as last_match
    FROM player_matches
    WHERE puuid = ?
    GROUP BY champion_name
  `).all(puuid) as any[];
  
  const upsertStats = database.prepare(`
    INSERT INTO player_champion_stats 
    (puuid, champion_name, games, wins, total_kills, total_deaths, total_assists, total_cs, total_damage, total_vision, avg_game_duration, last_played, calculated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(puuid, champion_name) DO UPDATE SET
      games = excluded.games,
      wins = excluded.wins,
      total_kills = excluded.total_kills,
      total_deaths = excluded.total_deaths,
      total_assists = excluded.total_assists,
      total_cs = excluded.total_cs,
      total_damage = excluded.total_damage,
      total_vision = excluded.total_vision,
      avg_game_duration = excluded.avg_game_duration,
      last_played = excluded.last_played,
      calculated_at = CURRENT_TIMESTAMP
  `);
  
  for (const row of rows) {
    upsertStats.run(
      puuid,
      row.champion_name,
      row.games,
      row.wins,
      row.total_kills,
      row.total_deaths,
      row.total_assists,
      row.total_cs,
      row.total_damage,
      row.total_vision,
      Math.round(row.avg_duration),
      row.last_match
    );
  }
  
  // Update player's last stats calc time
  database.prepare(`
    UPDATE players SET last_stats_calc = CURRENT_TIMESTAMP WHERE puuid = ?
  `).run(puuid);
}

export function getPlayerChampionStats(puuid: string, championName?: string): PlayerChampionStats[] {
  const database = getDb();
  
  let query = `
    SELECT * FROM player_champion_stats WHERE puuid = ?
  `;
  const params: any[] = [puuid];
  
  if (championName) {
    query += ` AND champion_name = ?`;
    params.push(championName);
  }
  
  query += ` ORDER BY games DESC`;
  
  const rows = database.prepare(query).all(...params) as any[];
  
  return rows.map(row => {
    const deaths = row.total_deaths || 1;
    return {
      championName: row.champion_name,
      games: row.games,
      wins: row.wins,
      winRate: row.games > 0 ? (row.wins / row.games) * 100 : 0,
      avgKills: row.games > 0 ? row.total_kills / row.games : 0,
      avgDeaths: row.games > 0 ? row.total_deaths / row.games : 0,
      avgAssists: row.games > 0 ? row.total_assists / row.games : 0,
      avgKda: (row.total_kills + row.total_assists) / deaths,
      avgCs: row.games > 0 ? row.total_cs / row.games : 0,
      avgDamage: row.games > 0 ? row.total_damage / row.games : 0,
      avgVision: row.games > 0 ? row.total_vision / row.games : 0,
      lastPlayed: row.last_played,
    };
  });
}

// ============ SYNC QUEUE OPERATIONS ============

export function queuePlayerSync(puuid: string, region: string, priority: number = 0): void {
  const database = getDb();
  database.prepare(`
    INSERT INTO sync_queue (puuid, region, priority, status, queued_at)
    VALUES (?, ?, ?, 'pending', CURRENT_TIMESTAMP)
    ON CONFLICT(puuid) DO UPDATE SET
      priority = MAX(excluded.priority, sync_queue.priority),
      status = CASE WHEN sync_queue.status = 'error' THEN 'pending' ELSE sync_queue.status END,
      queued_at = CURRENT_TIMESTAMP
  `).run(puuid, region, priority);
}

export function getNextSyncJob(): { puuid: string; region: string } | null {
  const database = getDb();
  const row = database.prepare(`
    SELECT puuid, region FROM sync_queue 
    WHERE status = 'pending'
      AND (retry_after IS NULL OR retry_after <= datetime('now'))
    ORDER BY priority DESC, queued_at ASC
    LIMIT 1
  `).get() as any;
  
  if (!row) return null;
  
  // Mark as syncing
  database.prepare(`
    UPDATE sync_queue SET status = 'syncing', started_at = CURRENT_TIMESTAMP WHERE puuid = ?
  `).run(row.puuid);
  
  return { puuid: row.puuid, region: row.region };
}

const MAX_RETRIES = 3;
const RETRY_DELAYS = [30, 120, 300]; // seconds: 30s, 2min, 5min

export function completeSyncJob(puuid: string, success: boolean, errorMessage?: string): void {
  const database = getDb();
  
  if (success) {
    // Mark as done
    database.prepare(`
      UPDATE sync_queue SET 
        status = 'done',
        error_message = NULL,
        retry_count = 0,
        completed_at = CURRENT_TIMESTAMP
      WHERE puuid = ?
    `).run(puuid);
    
    // Update player's last sync time
    database.prepare(`
      UPDATE players SET last_match_sync = CURRENT_TIMESTAMP WHERE puuid = ?
    `).run(puuid);
  } else {
    // Check retry count
    const job = database.prepare(`SELECT retry_count FROM sync_queue WHERE puuid = ?`).get(puuid) as any;
    const retryCount = (job?.retry_count || 0) + 1;
    
    if (retryCount <= MAX_RETRIES) {
      // Schedule retry with exponential backoff
      const delaySeconds = RETRY_DELAYS[Math.min(retryCount - 1, RETRY_DELAYS.length - 1)];
      const retryAfter = new Date(Date.now() + delaySeconds * 1000).toISOString();
      
      console.log(`[Sync] Scheduling retry ${retryCount}/${MAX_RETRIES} for ${puuid} in ${delaySeconds}s`);
      
      database.prepare(`
        UPDATE sync_queue SET 
          status = 'pending',
          error_message = ?,
          retry_count = ?,
          retry_after = ?,
          completed_at = CURRENT_TIMESTAMP
        WHERE puuid = ?
      `).run(errorMessage || null, retryCount, retryAfter, puuid);
    } else {
      // Max retries exceeded, mark as error
      console.log(`[Sync] Max retries exceeded for ${puuid}`);
      database.prepare(`
        UPDATE sync_queue SET 
          status = 'error',
          error_message = ?,
          completed_at = CURRENT_TIMESTAMP
        WHERE puuid = ?
      `).run(`${errorMessage} (after ${MAX_RETRIES} retries)`, puuid);
    }
  }
}

export function getSyncQueueStats(): { pending: number; syncing: number; done: number; error: number } {
  const database = getDb();
  const rows = database.prepare(`
    SELECT status, COUNT(*) as count FROM sync_queue GROUP BY status
  `).all() as any[];
  
  const stats = { pending: 0, syncing: 0, done: 0, error: 0 };
  for (const row of rows) {
    stats[row.status as keyof typeof stats] = row.count;
  }
  return stats;
}

// ============ UTILITY ============

export function isPlayerFresh(puuid: string, maxAgeMinutes: number = 60): boolean {
  const player = getPlayer(puuid);
  if (!player?.lastMatchSync) return false;
  
  const lastSync = new Date(player.lastMatchSync);
  const now = new Date();
  const diffMs = now.getTime() - lastSync.getTime();
  const diffMinutes = diffMs / (1000 * 60);
  
  return diffMinutes < maxAgeMinutes;
}

export function getDbStats(): { players: number; matches: number; statsRecords: number } {
  const database = getDb();
  const players = (database.prepare(`SELECT COUNT(*) as c FROM players`).get() as any).c;
  const matches = (database.prepare(`SELECT COUNT(*) as c FROM matches`).get() as any).c;
  const statsRecords = (database.prepare(`SELECT COUNT(*) as c FROM player_champion_stats`).get() as any).c;
  return { players, matches, statsRecords };
}

export interface TrackedPlayerInfo {
  puuid: string;
  gameName: string;
  tagLine: string;
  region: string;
  status: 'pending' | 'syncing' | 'done' | 'error';
  gamesStored: number;
  winRate: number | null;
  lastSync: string | null;
}

export function getTrackedPlayers(): TrackedPlayerInfo[] {
  const database = getDb();
  
  // Get all players with their sync status and stats
  const rows = database.prepare(`
    SELECT 
      p.puuid,
      p.game_name as gameName,
      p.tag_line as tagLine,
      p.region,
      COALESCE(sq.status, 'done') as status,
      p.last_match_sync as lastSync,
      (SELECT COUNT(*) FROM player_matches pm WHERE pm.puuid = p.puuid) as gamesStored,
      (SELECT 
        CASE WHEN COUNT(*) > 0 
          THEN ROUND(100.0 * SUM(CASE WHEN pm2.win = 1 THEN 1 ELSE 0 END) / COUNT(*), 1)
          ELSE NULL 
        END
       FROM player_matches pm2 WHERE pm2.puuid = p.puuid
      ) as winRate
    FROM players p
    LEFT JOIN sync_queue sq ON p.puuid = sq.puuid
    ORDER BY 
      CASE sq.status 
        WHEN 'syncing' THEN 1 
        WHEN 'pending' THEN 2 
        WHEN 'error' THEN 3 
        ELSE 4 
      END,
      p.updated_at DESC
  `).all() as any[];
  
  return rows.map(r => ({
    puuid: r.puuid,
    gameName: r.gameName,
    tagLine: r.tagLine,
    region: r.region,
    status: r.status,
    gamesStored: r.gamesStored || 0,
    winRate: r.winRate,
    lastSync: r.lastSync,
  }));
}

// Initialize on import
getDb();
