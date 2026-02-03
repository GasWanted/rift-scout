/**
 * Player Sync API - Check sync status and trigger syncs
 */

import { NextRequest, NextResponse } from 'next/server';
import { getAccountByRiotId, RiotAPIError } from '@/lib/riot-api';
import { 
  getPlayer, 
  getPlayerChampionStats, 
  isPlayerFresh, 
  getDbStats,
  getSyncQueueStats,
  getTrackedPlayers,
} from '@/lib/player-db';
import { 
  ensurePlayerSynced, 
  getSyncStatus, 
  syncPlayerNow, 
  startSyncWorker 
} from '@/lib/player-sync';
import { Region } from '@/lib/types';

// Start sync worker on first request
let workerStarted = false;

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const action = searchParams.get('action') || 'status';
  const gameName = searchParams.get('gameName');
  const tagLine = searchParams.get('tagLine');
  const region = (searchParams.get('region') || 'euw1') as Region;
  const puuid = searchParams.get('puuid');

  // Start worker if not running
  if (!workerStarted) {
    startSyncWorker();
    workerStarted = true;
  }

  // Action: Get overall sync status
  if (action === 'status') {
    const syncStatus = getSyncStatus();
    const dbStats = getDbStats();
    return NextResponse.json({
      sync: syncStatus,
      database: dbStats,
    });
  }

  // Action: List all tracked players with their sync status
  if (action === 'list') {
    const players = getTrackedPlayers();
    return NextResponse.json({ players });
  }

  // Action: Get player stats from cache
  if (action === 'stats') {
    if (!puuid && !gameName) {
      return NextResponse.json({ error: 'puuid or gameName required' }, { status: 400 });
    }

    let targetPuuid = puuid;
    
    // Look up puuid from Riot ID if needed
    if (!targetPuuid && gameName && tagLine) {
      try {
        const account = await getAccountByRiotId(gameName, tagLine, region);
        targetPuuid = account.puuid;
      } catch (error) {
        if (error instanceof RiotAPIError) {
          return NextResponse.json({ error: error.message }, { status: error.status });
        }
        throw error;
      }
    }

    if (!targetPuuid) {
      return NextResponse.json({ error: 'Could not resolve player' }, { status: 400 });
    }

    const player = getPlayer(targetPuuid);
    const stats = getPlayerChampionStats(targetPuuid);
    const isFresh = isPlayerFresh(targetPuuid, 30);

    return NextResponse.json({
      player,
      stats,
      isFresh,
      message: player 
        ? (isFresh ? 'Data is fresh' : 'Data may be stale, sync in progress')
        : 'Player not in database yet, sync queued',
    });
  }

  // Action: Queue a player for sync
  if (action === 'queue') {
    if (!gameName || !tagLine) {
      return NextResponse.json({ error: 'gameName and tagLine required' }, { status: 400 });
    }

    try {
      const account = await getAccountByRiotId(gameName, tagLine, region);
      
      ensurePlayerSynced(account.puuid, region, {
        gameName: account.gameName,
        tagLine: account.tagLine,
      }, true); // Force sync
      
      return NextResponse.json({
        success: true,
        puuid: account.puuid,
        message: 'Player queued for sync',
      });
    } catch (error) {
      if (error instanceof RiotAPIError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      throw error;
    }
  }

  // Action: Sync a player immediately (blocking)
  if (action === 'sync-now') {
    if (!gameName || !tagLine) {
      return NextResponse.json({ error: 'gameName and tagLine required' }, { status: 400 });
    }

    try {
      const account = await getAccountByRiotId(gameName, tagLine, region);
      
      // Store player info
      ensurePlayerSynced(account.puuid, region, {
        gameName: account.gameName,
        tagLine: account.tagLine,
      });
      
      // Sync immediately
      const result = await syncPlayerNow(account.puuid, region);
      
      // Get updated stats
      const stats = getPlayerChampionStats(account.puuid);
      
      return NextResponse.json({
        success: result.success,
        newMatches: result.newMatches,
        error: result.error,
        stats,
      });
    } catch (error) {
      if (error instanceof RiotAPIError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      throw error;
    }
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}
