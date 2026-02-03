import { NextRequest, NextResponse } from 'next/server';
import { getAccountByRiotId, getSummonerByPuuid, getLeagueEntriesByPuuid, RiotAPIError } from '@/lib/riot-api';
import { Region } from '@/lib/types';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const gameName = searchParams.get('gameName');
  const tagLine = searchParams.get('tagLine');
  const region = (searchParams.get('region') || 'na1') as Region;

  if (!gameName || !tagLine) {
    return NextResponse.json(
      { error: 'gameName and tagLine are required' },
      { status: 400 }
    );
  }

  try {
    // Get account info from Riot ID
    const account = await getAccountByRiotId(gameName, tagLine, region);

    // Get summoner details
    const summoner = await getSummonerByPuuid(account.puuid, region);

    // Get ranked info using PUUID
    const leagues = await getLeagueEntriesByPuuid(account.puuid, region);

    return NextResponse.json({
      account,
      summoner,
      leagues,
    });
  } catch (error) {
    if (error instanceof RiotAPIError) {
      if (error.status === 404) {
        return NextResponse.json(
          { error: 'Summoner not found' },
          { status: 404 }
        );
      }
      if (error.status === 403) {
        return NextResponse.json(
          { error: 'Invalid API key' },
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

    console.error('Summoner API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch summoner data' },
      { status: 500 }
    );
  }
}
