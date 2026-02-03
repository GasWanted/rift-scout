import { NextRequest, NextResponse } from 'next/server';
import { getProBuilds, getTopProBuilds } from '@/lib/pro-builds-service';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const champion = searchParams.get('champion');
  const refresh = searchParams.get('refresh') === 'true';
  const summary = searchParams.get('summary') === 'true';

  if (!champion) {
    return NextResponse.json(
      { error: 'Champion name is required' },
      { status: 400 }
    );
  }

  try {
    // If just want summary (for display in game plan)
    if (summary) {
      const topBuilds = getTopProBuilds(champion);

      if (!topBuilds) {
        // Try to fetch some data first
        await getProBuilds(champion, false);
        const newTopBuilds = getTopProBuilds(champion);

        if (!newTopBuilds) {
          return NextResponse.json({
            found: false,
            message: 'No pro build data available for this champion yet',
          });
        }

        return NextResponse.json({
          found: true,
          ...newTopBuilds,
        });
      }

      return NextResponse.json({
        found: true,
        ...topBuilds,
      });
    }

    // Full data fetch
    const data = await getProBuilds(champion, refresh);

    return NextResponse.json({
      champion,
      builds: data.builds,
      stats: data.stats,
      fromCache: data.fromCache,
      totalBuilds: data.builds.length,
    });
  } catch (error) {
    console.error('Pro builds API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch pro builds data' },
      { status: 500 }
    );
  }
}
