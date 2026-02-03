import { NextRequest, NextResponse } from 'next/server';
import { getCurrentGame, getAccountByRiotId, RiotAPIError } from '@/lib/riot-api';
import { Region } from '@/lib/types';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const puuid = searchParams.get('puuid');
  const gameName = searchParams.get('gameName');
  const tagLine = searchParams.get('tagLine');
  const region = (searchParams.get('region') || 'na1') as Region;

  let targetPuuid = puuid;

  // If no PUUID provided, try to get it from Riot ID
  if (!targetPuuid && gameName && tagLine) {
    try {
      const account = await getAccountByRiotId(gameName, tagLine, region);
      targetPuuid = account.puuid;
    } catch (error) {
      if (error instanceof RiotAPIError) {
        return NextResponse.json(
          { error: error.message },
          { status: error.status }
        );
      }
      throw error;
    }
  }

  if (!targetPuuid) {
    return NextResponse.json(
      { error: 'puuid or gameName+tagLine required' },
      { status: 400 }
    );
  }

  try {
    const gameInfo = await getCurrentGame(targetPuuid, region);

    if (!gameInfo) {
      return NextResponse.json({
        inGame: false,
        message: 'Summoner is not currently in a game',
      });
    }

    // Find the user's team
    const userParticipant = gameInfo.participants.find(p => p.puuid === targetPuuid);
    const userTeamId = userParticipant?.teamId;

    // Separate allies and opponents
    const allies = gameInfo.participants.filter(p => p.teamId === userTeamId);
    const opponents = gameInfo.participants.filter(p => p.teamId !== userTeamId);

    return NextResponse.json({
      inGame: true,
      gameInfo: {
        gameId: gameInfo.gameId,
        gameMode: gameInfo.gameMode,
        gameType: gameInfo.gameType,
        gameStartTime: gameInfo.gameStartTime,
        gameLength: gameInfo.gameLength,
        mapId: gameInfo.mapId,
        queueId: gameInfo.gameQueueConfigId,
      },
      userPuuid: targetPuuid,
      userTeamId,
      userParticipant,
      allies,
      opponents,
      bannedChampions: gameInfo.bannedChampions,
    });
  } catch (error) {
    if (error instanceof RiotAPIError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }

    console.error('Spectator API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch game data' },
      { status: 500 }
    );
  }
}
