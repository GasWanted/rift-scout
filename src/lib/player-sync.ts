/**
 * Player Sync Service - Background worker that fetches and stores player data
 * 
 * Processes the sync queue, fetches match histories, stores data in DB
 */

import {
  getMatchHistory,
  getMatchDetails,
  RiotAPIError,
} from './riot-api';
import {
  getPlayer,
  upsertPlayer,
  storeMatch,
  hasMatch,
  getStoredMatchIds,
  calculatePlayerStats,
  queuePlayerSync,
  getNextSyncJob,
  completeSyncJob,
  getSyncQueueStats,
  isPlayerFresh,
  Player,
} from './player-db';
import { Region } from './types';

// Sync configuration
const MATCHES_PER_SYNC = 20;       // How many matches to fetch per sync
const DELAY_BETWEEN_REQUESTS = 100; // ms between API calls
const DELAY_AFTER_RATE_LIMIT = 5000; // ms to wait after rate limit

let isSyncing = false;
let syncInterval: NodeJS.Timeout | null = null;

/**
 * Sync a single player's match history
 */
export async function syncPlayer(puuid: string, region: Region): Promise<{
  success: boolean;
  newMatches: number;
  error?: string;
}> {
  console.log(`[Sync] Starting sync for ${puuid}`);
  
  try {
    // Get existing match IDs to avoid re-fetching
    const existingMatchIds = new Set(getStoredMatchIds(puuid));
    
    // Fetch recent match IDs from Riot API
    const matchIds = await getMatchHistory(puuid, region, MATCHES_PER_SYNC);
    
    // Filter to only new matches
    const newMatchIds = matchIds.filter(id => !existingMatchIds.has(id) && !hasMatch(id));
    
    console.log(`[Sync] Found ${newMatchIds.length} new matches for ${puuid}`);
    
    let fetchedCount = 0;
    
    // Fetch each new match sequentially to avoid rate limits
    for (const matchId of newMatchIds) {
      try {
        await new Promise(r => setTimeout(r, DELAY_BETWEEN_REQUESTS));
        
        const matchData = await getMatchDetails(matchId, region);
        storeMatch(matchId, region, matchData);
        fetchedCount++;
        
        console.log(`[Sync] Stored match ${matchId} (${fetchedCount}/${newMatchIds.length})`);
      } catch (error) {
        if (error instanceof RiotAPIError && error.status === 429) {
          console.log(`[Sync] Rate limited, waiting ${DELAY_AFTER_RATE_LIMIT}ms...`);
          await new Promise(r => setTimeout(r, DELAY_AFTER_RATE_LIMIT));
          // Retry this match
          try {
            const matchData = await getMatchDetails(matchId, region);
            storeMatch(matchId, region, matchData);
            fetchedCount++;
          } catch {
            console.warn(`[Sync] Failed to fetch match ${matchId} after retry`);
          }
        } else {
          console.warn(`[Sync] Failed to fetch match ${matchId}:`, error);
        }
      }
    }
    
    // Recalculate player stats
    if (fetchedCount > 0) {
      calculatePlayerStats(puuid);
      console.log(`[Sync] Recalculated stats for ${puuid}`);
    }
    
    return { success: true, newMatches: fetchedCount };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error(`[Sync] Failed to sync ${puuid}:`, error);
    return { success: false, newMatches: 0, error: message };
  }
}

/**
 * Process the next job in the sync queue
 */
async function processNextJob(): Promise<boolean> {
  const job = getNextSyncJob();
  if (!job) return false;
  
  const result = await syncPlayer(job.puuid, job.region as Region);
  completeSyncJob(job.puuid, result.success, result.error);
  
  return true;
}

/**
 * Start the background sync worker
 */
export function startSyncWorker(intervalMs: number = 2000): void {
  if (syncInterval) {
    console.log('[Sync] Worker already running');
    return;
  }
  
  console.log('[Sync] Starting background sync worker');
  
  syncInterval = setInterval(async () => {
    if (isSyncing) return;
    
    isSyncing = true;
    try {
      await processNextJob();
    } finally {
      isSyncing = false;
    }
  }, intervalMs);
}

/**
 * Stop the background sync worker
 */
export function stopSyncWorker(): void {
  if (syncInterval) {
    clearInterval(syncInterval);
    syncInterval = null;
    console.log('[Sync] Stopped background sync worker');
  }
}

/**
 * Queue a player for sync (call this when someone searches for a player)
 */
export function ensurePlayerSynced(
  puuid: string,
  region: string,
  player?: Partial<Player>,
  forceSync: boolean = false
): void {
  // Store/update player info
  if (player) {
    upsertPlayer({
      puuid,
      gameName: player.gameName || 'Unknown',
      tagLine: player.tagLine || '',
      region,
      summonerId: player.summonerId,
      profileIconId: player.profileIconId,
      summonerLevel: player.summonerLevel,
    });
  }
  
  // Check if sync is needed
  if (!forceSync && isPlayerFresh(puuid, 30)) {
    console.log(`[Sync] Player ${puuid} is fresh, skipping sync`);
    return;
  }
  
  // Queue for sync with high priority (0 = normal, 10 = high)
  queuePlayerSync(puuid, region, forceSync ? 10 : 5);
  console.log(`[Sync] Queued ${puuid} for sync`);
}

/**
 * Get sync status
 */
export function getSyncStatus(): {
  isRunning: boolean;
  queue: { pending: number; syncing: number; done: number; error: number };
} {
  return {
    isRunning: syncInterval !== null,
    queue: getSyncQueueStats(),
  };
}

/**
 * Immediately sync a player (blocking, use sparingly)
 */
export async function syncPlayerNow(puuid: string, region: Region): Promise<{
  success: boolean;
  newMatches: number;
  error?: string;
}> {
  return syncPlayer(puuid, region);
}
