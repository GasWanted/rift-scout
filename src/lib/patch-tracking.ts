/**
 * Patch Delta Tracking
 * 
 * Tracks champion performance across patches and identifies
 * winners/losers from patch changes.
 */

import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'data', 'tournament-meta.db');

let db: Database.Database | null = null;

function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    initPatchSchema();
  }
  return db;
}

function initPatchSchema() {
  const d = getDb();
  
  // Patch snapshots - stores champion stats per patch
  d.exec(`
    CREATE TABLE IF NOT EXISTS patch_snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patch TEXT NOT NULL,
      champion TEXT NOT NULL,
      games INTEGER DEFAULT 0,
      wins INTEGER DEFAULT 0,
      win_rate REAL,
      avg_kda REAL,
      pick_rate REAL,
      ban_rate REAL,
      snapshot_date TEXT DEFAULT (date('now')),
      UNIQUE(patch, champion)
    )
  `);
  
  d.exec(`
    CREATE INDEX IF NOT EXISTS idx_patch_snapshots_champion ON patch_snapshots(champion);
    CREATE INDEX IF NOT EXISTS idx_patch_snapshots_patch ON patch_snapshots(patch);
  `);
}

export interface PatchSnapshot {
  patch: string;
  champion: string;
  games: number;
  wins: number;
  winRate: number;
  avgKda: number;
  pickRate: number;
  banRate: number;
  snapshotDate: string;
}

export interface PatchDelta {
  champion: string;
  currentPatch: string;
  previousPatch: string;
  current: PatchSnapshot | null;
  previous: PatchSnapshot | null;
  winRateDelta: number | null;
  pickRateDelta: number | null;
  gamesDelta: number | null;
  trend: 'rising' | 'falling' | 'stable' | 'new' | 'unknown';
  trendReason: string;
}

// Current patch (would be fetched dynamically in production)
const CURRENT_PATCH = '14.24';
const PREVIOUS_PATCH = '14.23';

export function takePatchSnapshot(patch: string = CURRENT_PATCH): void {
  const d = getDb();
  
  // Get aggregated champion stats from player_games
  const stats = d.prepare(`
    SELECT 
      champion,
      COUNT(*) as games,
      SUM(win) as wins,
      AVG(kda_ratio) as avg_kda
    FROM player_games
    GROUP BY champion
    HAVING games >= 5
  `).all() as Array<{
    champion: string;
    games: number;
    wins: number;
    avg_kda: number;
  }>;
  
  // Calculate total games for pick rate
  const totalGames = stats.reduce((sum, s) => sum + s.games, 0) / 10; // Div by 10 (5 per team * 2)
  
  const insert = d.prepare(`
    INSERT OR REPLACE INTO patch_snapshots 
    (patch, champion, games, wins, win_rate, avg_kda, pick_rate, ban_rate, snapshot_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, date('now'))
  `);
  
  const insertMany = d.transaction((records: typeof stats) => {
    for (const s of records) {
      const winRate = s.games > 0 ? (s.wins / s.games) * 100 : 0;
      const pickRate = totalGames > 0 ? (s.games / totalGames) * 100 : 0;
      insert.run(patch, s.champion, s.games, s.wins, winRate, s.avg_kda, pickRate, 0);
    }
  });
  
  insertMany(stats);
}

export function getPatchSnapshot(
  champion: string,
  patch: string = CURRENT_PATCH
): PatchSnapshot | null {
  const d = getDb();
  
  const row = d.prepare(`
    SELECT * FROM patch_snapshots 
    WHERE LOWER(champion) = LOWER(?) AND patch = ?
  `).get(champion, patch) as {
    patch: string;
    champion: string;
    games: number;
    wins: number;
    win_rate: number;
    avg_kda: number;
    pick_rate: number;
    ban_rate: number;
    snapshot_date: string;
  } | undefined;
  
  if (!row) return null;
  
  return {
    patch: row.patch,
    champion: row.champion,
    games: row.games,
    wins: row.wins,
    winRate: Math.round(row.win_rate * 10) / 10,
    avgKda: Math.round(row.avg_kda * 100) / 100,
    pickRate: Math.round(row.pick_rate * 10) / 10,
    banRate: Math.round(row.ban_rate * 10) / 10,
    snapshotDate: row.snapshot_date,
  };
}

export function getChampionPatchDelta(
  champion: string,
  currentPatch: string = CURRENT_PATCH,
  previousPatch: string = PREVIOUS_PATCH
): PatchDelta {
  const current = getPatchSnapshot(champion, currentPatch);
  const previous = getPatchSnapshot(champion, previousPatch);
  
  let winRateDelta: number | null = null;
  let pickRateDelta: number | null = null;
  let gamesDelta: number | null = null;
  let trend: PatchDelta['trend'] = 'unknown';
  let trendReason = 'Insufficient data';
  
  if (current && previous) {
    winRateDelta = Math.round((current.winRate - previous.winRate) * 10) / 10;
    pickRateDelta = Math.round((current.pickRate - previous.pickRate) * 10) / 10;
    gamesDelta = current.games - previous.games;
    
    // Determine trend
    if (winRateDelta >= 3) {
      trend = 'rising';
      trendReason = `Win rate up ${winRateDelta}% - likely buffed or meta shift`;
    } else if (winRateDelta <= -3) {
      trend = 'falling';
      trendReason = `Win rate down ${Math.abs(winRateDelta)}% - likely nerfed or countered`;
    } else if (pickRateDelta >= 5) {
      trend = 'rising';
      trendReason = `Pick rate surging (+${pickRateDelta}%) - becoming meta`;
    } else if (pickRateDelta <= -5) {
      trend = 'falling';
      trendReason = `Pick rate dropping (${pickRateDelta}%) - falling out of meta`;
    } else {
      trend = 'stable';
      trendReason = 'No significant changes';
    }
  } else if (current && !previous) {
    trend = 'new';
    trendReason = 'New to pro play this patch';
  }
  
  return {
    champion,
    currentPatch,
    previousPatch,
    current,
    previous,
    winRateDelta,
    pickRateDelta,
    gamesDelta,
    trend,
    trendReason,
  };
}

export function getPatchWinners(
  currentPatch: string = CURRENT_PATCH,
  previousPatch: string = PREVIOUS_PATCH,
  limit: number = 10
): PatchDelta[] {
  const d = getDb();
  
  // Get all champions with data in both patches
  const champions = d.prepare(`
    SELECT DISTINCT p1.champion
    FROM patch_snapshots p1
    JOIN patch_snapshots p2 ON p1.champion = p2.champion
    WHERE p1.patch = ? AND p2.patch = ?
    AND p1.games >= 10 AND p2.games >= 10
  `).all(currentPatch, previousPatch) as Array<{ champion: string }>;
  
  const deltas = champions
    .map(c => getChampionPatchDelta(c.champion, currentPatch, previousPatch))
    .filter(d => d.winRateDelta !== null)
    .sort((a, b) => (b.winRateDelta || 0) - (a.winRateDelta || 0));
  
  return deltas.slice(0, limit);
}

export function getPatchLosers(
  currentPatch: string = CURRENT_PATCH,
  previousPatch: string = PREVIOUS_PATCH,
  limit: number = 10
): PatchDelta[] {
  const d = getDb();
  
  const champions = d.prepare(`
    SELECT DISTINCT p1.champion
    FROM patch_snapshots p1
    JOIN patch_snapshots p2 ON p1.champion = p2.champion
    WHERE p1.patch = ? AND p2.patch = ?
    AND p1.games >= 10 AND p2.games >= 10
  `).all(currentPatch, previousPatch) as Array<{ champion: string }>;
  
  const deltas = champions
    .map(c => getChampionPatchDelta(c.champion, currentPatch, previousPatch))
    .filter(d => d.winRateDelta !== null)
    .sort((a, b) => (a.winRateDelta || 0) - (b.winRateDelta || 0));
  
  return deltas.slice(0, limit);
}

export function getRisingChampions(
  currentPatch: string = CURRENT_PATCH,
  previousPatch: string = PREVIOUS_PATCH,
  limit: number = 10
): PatchDelta[] {
  const d = getDb();
  
  const champions = d.prepare(`
    SELECT DISTINCT p1.champion
    FROM patch_snapshots p1
    JOIN patch_snapshots p2 ON p1.champion = p2.champion
    WHERE p1.patch = ? AND p2.patch = ?
    AND p1.games >= 10
  `).all(currentPatch, previousPatch) as Array<{ champion: string }>;
  
  const deltas = champions
    .map(c => getChampionPatchDelta(c.champion, currentPatch, previousPatch))
    .filter(d => d.pickRateDelta !== null)
    .sort((a, b) => (b.pickRateDelta || 0) - (a.pickRateDelta || 0));
  
  return deltas.slice(0, limit);
}

export interface PatchOverview {
  currentPatch: string;
  previousPatch: string;
  totalChampionsTracked: number;
  patchWinners: PatchDelta[];
  patchLosers: PatchDelta[];
  risingPicks: PatchDelta[];
  newToMeta: PatchDelta[];
}

export function getPatchOverview(
  currentPatch: string = CURRENT_PATCH,
  previousPatch: string = PREVIOUS_PATCH
): PatchOverview {
  const d = getDb();
  
  const count = d.prepare(`
    SELECT COUNT(DISTINCT champion) as c FROM patch_snapshots WHERE patch = ?
  `).get(currentPatch) as { c: number };
  
  // Get champions only in current patch (new to meta)
  const newChamps = d.prepare(`
    SELECT p1.champion
    FROM patch_snapshots p1
    LEFT JOIN patch_snapshots p2 ON p1.champion = p2.champion AND p2.patch = ?
    WHERE p1.patch = ? AND p2.champion IS NULL AND p1.games >= 5
    ORDER BY p1.games DESC
    LIMIT 5
  `).all(previousPatch, currentPatch) as Array<{ champion: string }>;
  
  const newToMeta = newChamps.map(c => getChampionPatchDelta(c.champion, currentPatch, previousPatch));
  
  return {
    currentPatch,
    previousPatch,
    totalChampionsTracked: count.c,
    patchWinners: getPatchWinners(currentPatch, previousPatch, 5),
    patchLosers: getPatchLosers(currentPatch, previousPatch, 5),
    risingPicks: getRisingChampions(currentPatch, previousPatch, 5),
    newToMeta,
  };
}

export function closeDb(): void {
  if (db) {
    db.close();
    db = null;
  }
}
