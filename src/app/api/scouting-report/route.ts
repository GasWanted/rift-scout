import { NextRequest, NextResponse } from 'next/server';
import {
  getAccountByRiotId,
  getAccountByPuuid,
  getSummonerByPuuid,
  getLeagueEntriesByPuuid,
  getMatchHistory,
  getMatchDetails,
  RiotAPIError,
} from '@/lib/riot-api';
// GRID API now used for dedicated pro player features, not scouting reports
import { buildScoutingReport, initChampionData } from '@/lib/analysis';
import { Region, Match } from '@/lib/types';

// Initialize champion data on first request
let championDataLoaded = false;

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const puuid = searchParams.get('puuid');
  const gameName = searchParams.get('gameName');
  const tagLine = searchParams.get('tagLine');
  const region = (searchParams.get('region') || 'na1') as Region;
  const currentChampionId = searchParams.get('championId')
    ? parseInt(searchParams.get('championId')!, 10)
    : undefined;

  // Load champion data if not already loaded
  if (!championDataLoaded) {
    await initChampionData();
    championDataLoaded = true;
  }

  try {
    let account;
    let targetPuuid = puuid;

    // Get account by Riot ID if provided
    if (gameName && tagLine) {
      account = await getAccountByRiotId(gameName, tagLine, region);
      targetPuuid = account.puuid;
    } else if (puuid) {
      // Get account info from PUUID
      account = await getAccountByPuuid(puuid, region);
      targetPuuid = puuid;
    } else {
      return NextResponse.json(
        { error: 'puuid or gameName+tagLine required' },
        { status: 400 }
      );
    }

    if (!targetPuuid) {
      return NextResponse.json(
        { error: 'Could not determine player PUUID' },
        { status: 400 }
      );
    }

    // Fetch summoner and league info
    const summoner = await getSummonerByPuuid(targetPuuid, region);
    const leagues = await getLeagueEntriesByPuuid(targetPuuid, region);

    // Fetch match history (ranked games prioritized, limit to 10 for faster loading)
    let matchIds: string[] = [];
    try {
      // Try ranked solo/duo first (420)
      matchIds = await getMatchHistory(targetPuuid, region, 10, 420);
      if (matchIds.length < 5) {
        // Supplement with all queues if not enough ranked games
        const allMatches = await getMatchHistory(targetPuuid, region, 10);
        matchIds = [...new Set([...matchIds, ...allMatches])].slice(0, 10);
      }
    } catch {
      // Fall back to all matches
      matchIds = await getMatchHistory(targetPuuid, region, 10);
    }

    // Fetch match details sequentially to avoid rate limiting
    const matches: Match[] = [];
    for (const matchId of matchIds.slice(0, 10)) {
      try {
        const match = await getMatchDetails(matchId, region);
        matches.push(match);
      } catch (error) {
        // Skip failed matches but continue
        console.error(`Failed to fetch match ${matchId}:`, error);
      }
    }

    // Build the scouting report (removed unreliable pro player check by name)
    const report = buildScoutingReport(
      account,
      summoner,
      leagues,
      matches,
      currentChampionId,
      false,
      undefined
    );

    return NextResponse.json(report);
  } catch (error) {
    if (error instanceof RiotAPIError) {
      if (error.status === 404) {
        return NextResponse.json(
          { error: 'Player not found' },
          { status: 404 }
        );
      }
      if (error.status === 403) {
        return NextResponse.json(
          { error: 'Invalid API key - check your RIOT_API_KEY' },
          { status: 403 }
        );
      }
      if (error.status === 429) {
        return NextResponse.json(
          { error: 'Rate limited - please try again in a moment' },
          { status: 429 }
        );
      }
    }

    console.error('Scouting report API error:', error);
    return NextResponse.json(
      { error: 'Failed to generate scouting report' },
      { status: 500 }
    );
  }
}
