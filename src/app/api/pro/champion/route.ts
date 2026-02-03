import { NextRequest, NextResponse } from 'next/server';
import { getChampionStats, getMatchups, getTopChampions } from '@/lib/tournament-db';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const champion = searchParams.get('champion');

  // If no champion specified, return top champions
  if (!champion) {
    try {
      const topChampions = getTopChampions(50);
      return NextResponse.json({ champions: topChampions });
    } catch (error) {
      console.error('Pro champion API error:', error);
      return NextResponse.json(
        { error: 'Failed to fetch champion list' },
        { status: 500 }
      );
    }
  }

  try {
    const stats = getChampionStats(champion);
    
    if (!stats) {
      return NextResponse.json(
        { error: `No data found for champion: ${champion}` },
        { status: 404 }
      );
    }

    const matchups = getMatchups(champion);

    return NextResponse.json({
      ...stats,
      matchups,
    });
  } catch (error) {
    console.error('Pro champion API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch pro champion data' },
      { status: 500 }
    );
  }
}
