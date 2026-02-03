import { NextRequest, NextResponse } from 'next/server';
import { generateTierList, getAllTierLists, getChampionTier, Role, TierList } from '@/lib/tier-list';

/**
 * Tier List API
 * 
 * GET /api/tier-list - Get all tier lists
 * GET /api/tier-list?role=MID - Get tier list for specific role
 * GET /api/tier-list?champion=Ahri - Get champion's tier across roles
 */

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const role = searchParams.get('role')?.toUpperCase() as Role | null;
  const champion = searchParams.get('champion');

  try {
    // Single champion lookup
    if (champion) {
      const tierInfo = getChampionTier(champion, role || undefined);
      
      if (!tierInfo) {
        return NextResponse.json(
          { error: `No data for champion: ${champion}` },
          { status: 404 }
        );
      }

      return NextResponse.json({
        champion,
        tier: tierInfo.tier,
        score: tierInfo.score,
        roles: tierInfo.roles,
      });
    }

    // Single role tier list
    if (role && ['TOP', 'JUNGLE', 'MID', 'ADC', 'SUPPORT'].includes(role)) {
      const tierList = generateTierList(role);
      return NextResponse.json(tierList);
    }

    // All tier lists
    const allLists = getAllTierLists();
    
    // Also return a summary
    const summary = {
      patch: '14.24',
      topPicks: {
        TOP: allLists.TOP.tiers.S[0]?.champion || allLists.TOP.tiers.A[0]?.champion,
        JUNGLE: allLists.JUNGLE.tiers.S[0]?.champion || allLists.JUNGLE.tiers.A[0]?.champion,
        MID: allLists.MID.tiers.S[0]?.champion || allLists.MID.tiers.A[0]?.champion,
        ADC: allLists.ADC.tiers.S[0]?.champion || allLists.ADC.tiers.A[0]?.champion,
        SUPPORT: allLists.SUPPORT.tiers.S[0]?.champion || allLists.SUPPORT.tiers.A[0]?.champion,
      },
      sTierCount: {
        TOP: allLists.TOP.tiers.S.length,
        JUNGLE: allLists.JUNGLE.tiers.S.length,
        MID: allLists.MID.tiers.S.length,
        ADC: allLists.ADC.tiers.S.length,
        SUPPORT: allLists.SUPPORT.tiers.S.length,
      },
    };

    return NextResponse.json({
      summary,
      tierLists: allLists,
    });
  } catch (error) {
    console.error('Tier list API error:', error);
    return NextResponse.json(
      { error: 'Failed to generate tier list' },
      { status: 500 }
    );
  }
}
