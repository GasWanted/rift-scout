import { NextRequest, NextResponse } from 'next/server';
import {
  takePatchSnapshot,
  getChampionPatchDelta,
  getPatchOverview,
  getPatchWinners,
  getPatchLosers,
} from '@/lib/patch-tracking';

/**
 * Patch Tracking API
 * 
 * Tracks champion performance across patches:
 * - GET /api/patch - Get current patch overview
 * - GET /api/patch?champion=Ahri - Get specific champion's patch delta
 * - GET /api/patch?action=snapshot - Take a snapshot of current data
 * - GET /api/patch?winners=true - Get patch winners
 * - GET /api/patch?losers=true - Get patch losers
 */

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const champion = searchParams.get('champion');
  const action = searchParams.get('action');
  const winners = searchParams.get('winners') === 'true';
  const losers = searchParams.get('losers') === 'true';
  const currentPatch = searchParams.get('patch') || '14.24';
  const previousPatch = searchParams.get('prevPatch') || '14.23';

  try {
    // Take snapshot action
    if (action === 'snapshot') {
      takePatchSnapshot(currentPatch);
      return NextResponse.json({
        success: true,
        message: `Snapshot taken for patch ${currentPatch}`,
      });
    }

    // Single champion delta
    if (champion) {
      const delta = getChampionPatchDelta(champion, currentPatch, previousPatch);
      
      if (!delta.current && !delta.previous) {
        return NextResponse.json(
          { error: `No data found for ${champion}` },
          { status: 404 }
        );
      }

      return NextResponse.json({
        champion,
        delta,
        analysis: {
          trend: delta.trend,
          reason: delta.trendReason,
          recommendation: getTrendRecommendation(delta.trend, delta.winRateDelta),
        },
      });
    }

    // Patch winners
    if (winners) {
      const patchWinners = getPatchWinners(currentPatch, previousPatch, 10);
      return NextResponse.json({
        patch: currentPatch,
        comparedTo: previousPatch,
        winners: patchWinners.map(d => ({
          champion: d.champion,
          winRateDelta: d.winRateDelta,
          currentWinRate: d.current?.winRate,
          trend: d.trend,
          reason: d.trendReason,
        })),
      });
    }

    // Patch losers
    if (losers) {
      const patchLosers = getPatchLosers(currentPatch, previousPatch, 10);
      return NextResponse.json({
        patch: currentPatch,
        comparedTo: previousPatch,
        losers: patchLosers.map(d => ({
          champion: d.champion,
          winRateDelta: d.winRateDelta,
          currentWinRate: d.current?.winRate,
          trend: d.trend,
          reason: d.trendReason,
        })),
      });
    }

    // Default: full patch overview
    const overview = getPatchOverview(currentPatch, previousPatch);
    
    return NextResponse.json({
      currentPatch,
      previousPatch,
      summary: {
        championsTracked: overview.totalChampionsTracked,
        hasData: overview.totalChampionsTracked > 0,
      },
      topWinners: overview.patchWinners.map(d => ({
        champion: d.champion,
        winRateDelta: d.winRateDelta,
        currentWinRate: d.current?.winRate,
        reason: d.trendReason,
      })),
      topLosers: overview.patchLosers.map(d => ({
        champion: d.champion,
        winRateDelta: d.winRateDelta,
        currentWinRate: d.current?.winRate,
        reason: d.trendReason,
      })),
      risingPicks: overview.risingPicks.map(d => ({
        champion: d.champion,
        pickRateDelta: d.pickRateDelta,
        currentPickRate: d.current?.pickRate,
      })),
      newToMeta: overview.newToMeta.map(d => ({
        champion: d.champion,
        winRate: d.current?.winRate,
        games: d.current?.games,
      })),
      tip: getPatchTip(overview),
    });
  } catch (error) {
    console.error('Patch API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch patch data' },
      { status: 500 }
    );
  }
}

function getTrendRecommendation(
  trend: string,
  winRateDelta: number | null
): string {
  if (trend === 'rising' && winRateDelta && winRateDelta >= 3) {
    return 'Consider picking or banning - significantly buffed this patch';
  }
  if (trend === 'falling' && winRateDelta && winRateDelta <= -3) {
    return 'Less priority - nerfed this patch';
  }
  if (trend === 'new') {
    return 'New to pro meta - watch for emerging strategies';
  }
  if (trend === 'stable') {
    return 'Consistent performer - reliable pick';
  }
  return 'Monitor for changes';
}

function getPatchTip(overview: {
  patchWinners: Array<{ champion: string; winRateDelta: number | null }>;
  patchLosers: Array<{ champion: string; winRateDelta: number | null }>;
}): string {
  const bigWinner = overview.patchWinners[0];
  const bigLoser = overview.patchLosers[0];
  
  if (bigWinner && bigWinner.winRateDelta && bigWinner.winRateDelta >= 5) {
    return `${bigWinner.champion} is dominating this patch (+${bigWinner.winRateDelta}% WR) - high priority pick/ban`;
  }
  if (bigLoser && bigLoser.winRateDelta && bigLoser.winRateDelta <= -5) {
    return `${bigLoser.champion} fell off hard (${bigLoser.winRateDelta}% WR) - avoid unless comfort pick`;
  }
  return 'Meta is relatively stable - play what you know';
}

// POST endpoint to trigger snapshot
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const patch = body.patch || '14.24';
    
    takePatchSnapshot(patch);
    
    return NextResponse.json({
      success: true,
      message: `Snapshot taken for patch ${patch}`,
    });
  } catch (error) {
    console.error('Patch snapshot error:', error);
    return NextResponse.json(
      { error: 'Failed to take snapshot' },
      { status: 500 }
    );
  }
}
