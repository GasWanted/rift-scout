import { NextRequest, NextResponse } from 'next/server';
import { ALL_PRO_PLAYERS, ProPlayerEntry, getPlayersByLeague, getPlayersByTeam } from '@/lib/pro-players-db';
import { getAccountByRiotId, getCurrentGame, RiotAPIError } from '@/lib/riot-api';
import { CurrentGameParticipant } from '@/lib/types';

interface LiveProPlayer extends ProPlayerEntry {
  inGame: true;
  gameInfo: {
    gameMode: string;
    gameLength: number;
    championId: number;
    championName?: string;
  };
}

interface OfflineProPlayer extends ProPlayerEntry {
  inGame: false;
}

type ProPlayerStatus = LiveProPlayer | OfflineProPlayer;

// Check if a single player is in game
async function checkPlayerLive(player: ProPlayerEntry): Promise<ProPlayerStatus> {
  try {
    // Get PUUID first
    const account = await getAccountByRiotId(
      player.riotId.gameName,
      player.riotId.tagLine,
      player.riotId.region
    );

    if (!account?.puuid) {
      return { ...player, inGame: false };
    }

    // Check if in game
    const gameInfo = await getCurrentGame(account.puuid, player.riotId.region);

    if (!gameInfo) {
      return { ...player, inGame: false };
    }

    // Find the player in the game to get their champion
    const participant = gameInfo.participants.find(
      (p: CurrentGameParticipant) => p.puuid === account.puuid
    );

    return {
      ...player,
      inGame: true,
      gameInfo: {
        gameMode: gameInfo.gameMode,
        gameLength: gameInfo.gameLength,
        championId: participant?.championId || 0,
      },
    };
  } catch (error) {
    // Player not found or API error - treat as not in game
    if (error instanceof RiotAPIError && error.status !== 404) {
      console.error(`Error checking player ${player.name}:`, error.message);
    }
    return { ...player, inGame: false };
  }
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const league = searchParams.get('league');
  const team = searchParams.get('team');
  const checkLive = searchParams.get('checkLive') !== 'false'; // Default to true
  const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100);

  // Get the list of players to check
  let players: ProPlayerEntry[];

  if (league) {
    players = getPlayersByLeague(league);
  } else if (team) {
    players = getPlayersByTeam(team);
  } else {
    players = ALL_PRO_PLAYERS.slice(0, limit);
  }

  // If not checking live status, just return the player list
  if (!checkLive) {
    return NextResponse.json({
      players: players.map(p => ({ ...p, inGame: false })),
      livePlayers: [],
      checkedAt: new Date().toISOString(),
    });
  }

  // Check live status for each player (in parallel, but with rate limiting consideration)
  // Riot API has rate limits, so we'll batch the requests
  const batchSize = 10;
  const results: ProPlayerStatus[] = [];
  const livePlayers: LiveProPlayer[] = [];

  for (let i = 0; i < players.length; i += batchSize) {
    const batch = players.slice(i, i + batchSize);
    const batchResults = await Promise.all(batch.map(checkPlayerLive));

    for (const result of batchResults) {
      results.push(result);
      if (result.inGame) {
        livePlayers.push(result as LiveProPlayer);
      }
    }

    // Small delay between batches to respect rate limits
    if (i + batchSize < players.length) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  return NextResponse.json({
    players: results,
    livePlayers,
    totalChecked: results.length,
    liveCount: livePlayers.length,
    checkedAt: new Date().toISOString(),
  });
}
