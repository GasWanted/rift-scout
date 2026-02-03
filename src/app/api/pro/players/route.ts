import { NextRequest, NextResponse } from 'next/server';
import {
  getProPlayerProfile,
  searchProPlayers,
  getTopProPlayers,
  getProPlayersByChampion,
} from '@/lib/pro-profiles';

/**
 * Pro Players API
 * 
 * GET /api/pro/players - List top pro players
 * GET /api/pro/players?name=Faker - Get specific player profile
 * GET /api/pro/players?search=Caps - Search players by name
 * GET /api/pro/players?team=T1 - Filter by team
 * GET /api/pro/players?champion=Ahri - Get best players on a champion
 */

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const name = searchParams.get('name');
  const search = searchParams.get('search');
  const team = searchParams.get('team');
  const champion = searchParams.get('champion');
  const limit = parseInt(searchParams.get('limit') || '50', 10);

  try {
    // Get specific player profile
    if (name) {
      const profile = getProPlayerProfile(name);
      
      if (!profile) {
        return NextResponse.json(
          { error: `Player not found: ${name}` },
          { status: 404 }
        );
      }

      return NextResponse.json({ player: profile });
    }

    // Get best players on a specific champion
    if (champion) {
      const players = getProPlayersByChampion(champion, limit);
      
      return NextResponse.json({
        champion,
        players,
        note: players.length > 0 
          ? `Top ${champion} player: ${players[0].name} (${players[0].winRate}% WR)`
          : `No pro data for ${champion}`,
      });
    }

    // Search or filter players
    if (search || team) {
      const players = searchProPlayers(search || undefined, team || undefined, limit);
      
      return NextResponse.json({
        query: { search, team },
        count: players.length,
        players,
      });
    }

    // Default: return top pro players
    const players = getTopProPlayers(limit);
    
    return NextResponse.json({
      count: players.length,
      players,
    });
  } catch (error) {
    console.error('Pro players API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch pro players' },
      { status: 500 }
    );
  }
}
