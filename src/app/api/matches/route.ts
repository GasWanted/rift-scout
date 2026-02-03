import { NextRequest, NextResponse } from 'next/server';
import { getMatchHistory, getMatchDetails, RiotAPIError } from '@/lib/riot-api';
import { Region } from '@/lib/types';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const puuid = searchParams.get('puuid');
  const region = (searchParams.get('region') || 'na1') as Region;
  const count = parseInt(searchParams.get('count') || '20', 10);
  const queueId = searchParams.get('queueId') ? parseInt(searchParams.get('queueId')!, 10) : undefined;

  if (!puuid) {
    return NextResponse.json(
      { error: 'puuid is required' },
      { status: 400 }
    );
  }

  try {
    // Get match IDs
    const matchIds = await getMatchHistory(puuid, region, Math.min(count, 20), queueId);

    // Fetch match details in parallel (limit to prevent rate limiting)
    const matches = await Promise.all(
      matchIds.slice(0, 20).map(async (matchId) => {
        try {
          return await getMatchDetails(matchId, region);
        } catch (error) {
          console.error(`Failed to fetch match ${matchId}:`, error);
          return null;
        }
      })
    );

    // Filter out failed fetches
    const validMatches = matches.filter(m => m !== null);

    return NextResponse.json({
      matchIds,
      matches: validMatches,
      total: matchIds.length,
      fetched: validMatches.length,
    });
  } catch (error) {
    if (error instanceof RiotAPIError) {
      if (error.status === 404) {
        return NextResponse.json(
          { error: 'No matches found' },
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

    console.error('Matches API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch match data' },
      { status: 500 }
    );
  }
}
