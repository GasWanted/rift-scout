import { NextRequest, NextResponse } from 'next/server';
import { getProTeams } from '@/lib/grid-api';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const limit = parseInt(searchParams.get('limit') || '50', 10);

  try {
    const teams = await getProTeams(limit);
    return NextResponse.json({ teams });
  } catch (error) {
    console.error('Pro teams API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch pro teams' },
      { status: 500 }
    );
  }
}
