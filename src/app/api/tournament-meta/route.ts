import { NextRequest, NextResponse } from 'next/server';
import {
  getTournamentBuildAdvice,
  getTopTournamentChampions,
  refreshTournamentMeta,
  getCacheStatus,
} from '@/lib/tournament-meta';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const champion = searchParams.get('champion');
  const action = searchParams.get('action');

  try {
    // Refresh cache
    if (action === 'refresh') {
      const result = await refreshTournamentMeta(100);
      return NextResponse.json({
        success: true,
        ...result,
      });
    }

    // Get cache status
    if (action === 'status') {
      return NextResponse.json(getCacheStatus());
    }

    // Get top champions
    if (action === 'top') {
      const limit = parseInt(searchParams.get('limit') || '20', 10);
      const champions = await getTopTournamentChampions(limit);
      return NextResponse.json({ champions });
    }

    // Get specific champion advice
    if (champion) {
      const advice = await getTournamentBuildAdvice(champion);
      return NextResponse.json(advice);
    }

    // Default: return top champions
    const champions = await getTopTournamentChampions(20);
    return NextResponse.json({ champions });

  } catch (error) {
    console.error('Tournament meta API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch tournament meta' },
      { status: 500 }
    );
  }
}
