import { NextRequest, NextResponse } from 'next/server';
import { getRecentProMatches } from '@/lib/grid-api';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const limit = parseInt(searchParams.get('limit') || '20', 10);

  try {
    const matches = await getRecentProMatches(limit);
    return NextResponse.json({ matches });
  } catch (error) {
    console.error('Pro matches API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch pro matches' },
      { status: 500 }
    );
  }
}
