import { NextRequest, NextResponse } from 'next/server';
import {
  calculateSynergy,
  getCounters,
  getBestCounterPick,
  getBestSynergyPick,
  getSynergyMatrix,
} from '@/lib/synergy-counter';

/**
 * Synergy & Counter API
 * 
 * GET /api/synergy?champion1=Yasuo&champion2=Malphite - Check synergy between two
 * GET /api/synergy?counters=Zed - Get counters for a champion
 * GET /api/synergy?counterPick=Zed,Leona - Get best counter picks against enemies
 * GET /api/synergy?synergyPick=Jinx,Thresh - Get best synergy picks with allies
 * GET /api/synergy?matrix=Yasuo,Malphite,Orianna - Get synergy matrix for team
 */

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  
  const champion1 = searchParams.get('champion1');
  const champion2 = searchParams.get('champion2');
  const countersFor = searchParams.get('counters');
  const counterPick = searchParams.get('counterPick');
  const synergyPick = searchParams.get('synergyPick');
  const matrix = searchParams.get('matrix');

  try {
    // Single synergy check
    if (champion1 && champion2) {
      const synergy = calculateSynergy(champion1, champion2);
      
      return NextResponse.json({
        ...synergy,
        verdict: synergy.synergyScore >= 10 ? 'Excellent synergy!' :
                 synergy.synergyScore >= 5 ? 'Good synergy' :
                 synergy.synergyScore >= 0 ? 'Neutral' :
                 'Poor synergy',
      });
    }

    // Get counters for a champion
    if (countersFor) {
      const counters = getCounters(countersFor, 10);
      
      return NextResponse.json({
        champion: countersFor,
        counters,
        tip: counters.length > 0 
          ? `Best counter: ${counters[0].counters} (${counters[0].reason})`
          : 'No strong counters found in pro data',
      });
    }

    // Best counter picks against enemy team
    if (counterPick) {
      const enemies = counterPick.split(',').map(c => c.trim()).filter(Boolean);
      
      if (enemies.length === 0) {
        return NextResponse.json(
          { error: 'Provide enemy champions separated by commas' },
          { status: 400 }
        );
      }

      const picks = getBestCounterPick(enemies);
      
      return NextResponse.json({
        against: enemies,
        recommendations: picks,
        topPick: picks[0] ? {
          champion: picks[0].champion,
          reason: `Counters ${picks[0].counters.length} enemies with total score ${picks[0].totalCounterScore}`,
        } : null,
      });
    }

    // Best synergy picks with ally team
    if (synergyPick) {
      const allies = synergyPick.split(',').map(c => c.trim()).filter(Boolean);
      
      if (allies.length === 0) {
        return NextResponse.json(
          { error: 'Provide ally champions separated by commas' },
          { status: 400 }
        );
      }

      const picks = getBestSynergyPick(allies);
      
      return NextResponse.json({
        withAllies: allies,
        recommendations: picks,
        topPick: picks[0] ? {
          champion: picks[0].champion,
          reason: `Synergizes with ${picks[0].synergies.length} allies, total score ${picks[0].totalSynergyScore}`,
          bestSynergy: picks[0].synergies[0],
        } : null,
      });
    }

    // Synergy matrix for a team
    if (matrix) {
      const team = matrix.split(',').map(c => c.trim()).filter(Boolean);
      
      if (team.length < 2) {
        return NextResponse.json(
          { error: 'Provide at least 2 champions for matrix' },
          { status: 400 }
        );
      }

      const result = getSynergyMatrix(team);
      
      return NextResponse.json({
        team,
        ...result,
        verdict: result.totalSynergyScore >= 30 ? 'Excellent team synergy!' :
                 result.totalSynergyScore >= 15 ? 'Good team synergy' :
                 result.totalSynergyScore >= 0 ? 'Average synergy' :
                 'Low synergy - consider different picks',
      });
    }

    // No valid query
    return NextResponse.json({
      error: 'Missing parameters',
      usage: {
        synergy: '/api/synergy?champion1=Yasuo&champion2=Malphite',
        counters: '/api/synergy?counters=Zed',
        counterPick: '/api/synergy?counterPick=Zed,Leona',
        synergyPick: '/api/synergy?synergyPick=Jinx,Thresh',
        matrix: '/api/synergy?matrix=Yasuo,Malphite,Orianna',
      },
    }, { status: 400 });

  } catch (error) {
    console.error('Synergy API error:', error);
    return NextResponse.json(
      { error: 'Failed to calculate synergy' },
      { status: 500 }
    );
  }
}
