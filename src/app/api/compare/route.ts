import { NextRequest, NextResponse } from 'next/server';
import {
  getAccountByRiotId,
  getMatchHistory,
  getMatchDetails,
  RiotAPIError,
} from '@/lib/riot-api';
import { 
  compareAllChampions, 
  extractPersonalStats, 
  compareToProBenchmark,
  ComparisonResult 
} from '@/lib/personal-comparison';
import { analyzePlayerTendencies } from '@/lib/enemy-tendencies';
import { Region, Match } from '@/lib/types';

/**
 * Personal vs Pro Comparison API
 * 
 * Compares a player's stats to pro benchmarks and provides improvement tips.
 * 
 * GET /api/compare?gameName=X&tagLine=Y - Compare all champions
 * GET /api/compare?gameName=X&tagLine=Y&champion=Ahri - Compare specific champion
 */

interface CompareResponse {
  summoner: string;
  gamesAnalyzed: number;
  
  // Player tendencies
  tendencies: {
    playstyle: string;
    recentForm: string;
    championPoolSize: number;
    oneTricker: boolean;
  };
  
  // Overall assessment
  overallRating: 'below' | 'average' | 'above' | 'exceptional';
  overallTips: string[];
  
  // Per-champion comparisons
  championComparisons: Array<{
    champion: string;
    games: number;
    winRate: number;
    rating: string;
    yourStats: {
      kda: number;
      csPerMin: number;
      deathsPerGame: number;
    };
    proStats: {
      kda: number;
      csPerMin: number;
      deathsPerGame: number;
    } | null;
    keyDifferences: Array<{
      stat: string;
      yours: number;
      pro: number;
      rating: string;
    }>;
    tips: string[];
    strengths: string[];
  }>;
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const gameName = searchParams.get('gameName');
  const tagLine = searchParams.get('tagLine');
  const champion = searchParams.get('champion');
  const region = (searchParams.get('region') || 'euw1') as Region;
  const matchLimit = parseInt(searchParams.get('matches') || '20', 10);

  if (!gameName || !tagLine) {
    return NextResponse.json(
      { error: 'gameName and tagLine required' },
      { status: 400 }
    );
  }

  try {
    // Get account
    const account = await getAccountByRiotId(gameName, tagLine, region);
    
    // Fetch match history
    const matchIds = await getMatchHistory(account.puuid, region, matchLimit);
    
    // Fetch match details
    const matches: Match[] = [];
    for (const id of matchIds.slice(0, matchLimit)) {
      try {
        matches.push(await getMatchDetails(id, region));
      } catch {
        // Skip failed matches
      }
    }

    if (matches.length === 0) {
      return NextResponse.json(
        { error: 'No matches found for this player' },
        { status: 404 }
      );
    }

    // Analyze player tendencies
    const tendencies = analyzePlayerTendencies(matches, account.puuid);

    // If specific champion requested
    if (champion) {
      const personalStats = extractPersonalStats(matches, champion, account.puuid);
      
      if (!personalStats) {
        return NextResponse.json(
          { error: `No games found on ${champion}` },
          { status: 404 }
        );
      }

      const comparison = compareToProBenchmark(personalStats);
      
      return NextResponse.json({
        summoner: `${gameName}#${tagLine}`,
        champion,
        comparison,
        tendencies: tendencies ? {
          playstyle: tendencies.playstyle.aggression,
          recentForm: tendencies.performance.recentForm,
          championPoolSize: tendencies.championPoolSize,
          oneTricker: tendencies.oneTricker,
        } : null,
      });
    }

    // Compare all champions
    const allComparisons = compareAllChampions(matches, account.puuid, 2);

    if (allComparisons.length === 0) {
      return NextResponse.json(
        { error: 'Not enough games on any champion (min 2 games needed)' },
        { status: 404 }
      );
    }

    // Calculate overall rating
    const ratings = allComparisons.map(c => c.overallRating);
    const ratingScores: Record<string, number> = { 
      exceptional: 3, above: 2, average: 1, below: 0 
    };
    const avgScore = ratings.reduce((sum, r) => sum + ratingScores[r], 0) / ratings.length;
    
    let overallRating: CompareResponse['overallRating'] = 'average';
    if (avgScore >= 2.5) overallRating = 'exceptional';
    else if (avgScore >= 1.5) overallRating = 'above';
    else if (avgScore < 0.5) overallRating = 'below';

    // Collect all tips
    const allTips = allComparisons.flatMap(c => c.improvementTips);
    const uniqueTips = [...new Set(allTips)].slice(0, 5);

    // Format response
    const response: CompareResponse = {
      summoner: `${gameName}#${tagLine}`,
      gamesAnalyzed: matches.length,
      tendencies: tendencies ? {
        playstyle: tendencies.playstyle.aggression,
        recentForm: tendencies.performance.recentForm,
        championPoolSize: tendencies.championPoolSize,
        oneTricker: tendencies.oneTricker,
      } : {
        playstyle: 'unknown',
        recentForm: 'unknown',
        championPoolSize: 0,
        oneTricker: false,
      },
      overallRating,
      overallTips: uniqueTips,
      championComparisons: allComparisons.map(c => ({
        champion: c.champion,
        games: c.personalStats.games,
        winRate: c.personalStats.winRate,
        rating: c.overallRating,
        yourStats: {
          kda: c.personalStats.avgKda,
          csPerMin: c.personalStats.avgCsPerMin,
          deathsPerGame: c.personalStats.avgDeaths,
        },
        proStats: c.proBenchmark ? {
          kda: c.proBenchmark.proAvgKda,
          csPerMin: c.proBenchmark.proAvgCsPerMin,
          deathsPerGame: c.proBenchmark.proAvgDeaths,
        } : null,
        keyDifferences: c.comparison.map(cmp => ({
          stat: cmp.stat,
          yours: cmp.personal,
          pro: cmp.pro,
          rating: cmp.rating,
        })),
        tips: c.improvementTips,
        strengths: c.strengths,
      })),
    };

    return NextResponse.json(response);

  } catch (error) {
    if (error instanceof RiotAPIError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    console.error('Compare API error:', error);
    return NextResponse.json(
      { error: 'Failed to generate comparison' },
      { status: 500 }
    );
  }
}
