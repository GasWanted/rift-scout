import { NextRequest, NextResponse } from 'next/server';
import { getCurrentGame, getAccountByRiotId, RiotAPIError } from '@/lib/riot-api';
import { getChampionStats, getMatchups, getTopChampions } from '@/lib/tournament-db';
import { Region } from '@/lib/types';

// Champion ID to name mapping (loaded from Data Dragon)
let championIdToName: Record<number, string> = {};
let championDataLoaded = false;

async function loadChampionData() {
  if (championDataLoaded) return;
  
  try {
    const res = await fetch('https://ddragon.leagueoflegends.com/cdn/14.24.1/data/en_US/champion.json');
    const data = await res.json();
    
    for (const [name, info] of Object.entries(data.data)) {
      const champ = info as { key: string };
      championIdToName[parseInt(champ.key, 10)] = name;
    }
    championDataLoaded = true;
  } catch (e) {
    console.error('Failed to load champion data:', e);
  }
}

interface ProInsight {
  champion: string;
  proWinRate: number | null;
  proGames: number;
  proKda: number | null;
  proBuild: string[];
  proBoots: string | null;
  goodInto: string[];
  badInto: string[];
  topProPlayers: string[];
}

function getProInsight(championName: string): ProInsight {
  const stats = getChampionStats(championName);
  const matchups = getMatchups(championName);
  
  if (!stats) {
    return {
      champion: championName,
      proWinRate: null,
      proGames: 0,
      proKda: null,
      proBuild: [],
      proBoots: null,
      goodInto: [],
      badInto: [],
      topProPlayers: [],
    };
  }

  return {
    champion: stats.champion,
    proWinRate: stats.winRate,
    proGames: stats.gamesPlayed,
    proKda: stats.avgKda,
    proBuild: stats.mostCommonItems.slice(0, 4),
    proBoots: stats.mostCommonBoots || null,
    goodInto: matchups.goodMatchups.slice(0, 3).map(m => `${m.opponent} (${m.winRate}%)`),
    badInto: matchups.badMatchups.slice(0, 3).map(m => `${m.opponent} (${m.winRate}%)`),
    topProPlayers: stats.topPlayers.slice(0, 3).map(p => `${p.name} (${p.team})`),
  };
}

interface EnrichedParticipant {
  summonerName: string;
  puuid: string;
  championId: number;
  championName: string;
  teamId: number;
  spell1Id: number;
  spell2Id: number;
  proInsight: ProInsight;
  // Matchup analysis against enemy team
  matchupNotes: string[];
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const puuid = searchParams.get('puuid');
  const gameName = searchParams.get('gameName');
  const tagLine = searchParams.get('tagLine');
  const region = (searchParams.get('region') || 'euw1') as Region;

  await loadChampionData();

  let targetPuuid = puuid;

  // If no PUUID provided, try to get it from Riot ID
  if (!targetPuuid && gameName && tagLine) {
    try {
      const account = await getAccountByRiotId(gameName, tagLine, region);
      targetPuuid = account.puuid;
    } catch (error) {
      if (error instanceof RiotAPIError) {
        return NextResponse.json(
          { error: error.message },
          { status: error.status }
        );
      }
      throw error;
    }
  }

  if (!targetPuuid) {
    return NextResponse.json(
      { error: 'puuid or gameName+tagLine required' },
      { status: 400 }
    );
  }

  try {
    const gameInfo = await getCurrentGame(targetPuuid, region);

    if (!gameInfo) {
      return NextResponse.json({
        inGame: false,
        message: 'Summoner is not currently in a game',
        // Still return top meta picks for reference
        topMetaPicks: getTopChampions(10).map(c => ({
          champion: c.champion,
          games: c.games,
          winRate: c.winRate,
        })),
      });
    }

    // Find the user's team
    const userParticipant = gameInfo.participants.find(p => p.puuid === targetPuuid);
    const userTeamId = userParticipant?.teamId;

    // Enrich all participants with pro data
    const enrichParticipant = (p: typeof gameInfo.participants[0]): EnrichedParticipant => {
      const champName = championIdToName[p.championId] || `Champion${p.championId}`;
      const proInsight = getProInsight(champName);
      
      // Find matchup notes against enemy champions
      const enemyTeam = gameInfo.participants.filter(ep => ep.teamId !== p.teamId);
      const matchupNotes: string[] = [];
      
      const matchups = getMatchups(champName);
      for (const enemy of enemyTeam) {
        const enemyChampName = championIdToName[enemy.championId] || '';
        
        // Check if this is a good or bad matchup
        const goodMatchup = matchups.goodMatchups.find(m => 
          m.opponent.toLowerCase() === enemyChampName.toLowerCase()
        );
        const badMatchup = matchups.badMatchups.find(m => 
          m.opponent.toLowerCase() === enemyChampName.toLowerCase()
        );
        
        if (goodMatchup && goodMatchup.games >= 3) {
          matchupNotes.push(`✅ Good into ${enemyChampName} (${goodMatchup.winRate}% WR in pro)`);
        } else if (badMatchup && badMatchup.games >= 3) {
          matchupNotes.push(`⚠️ Struggles vs ${enemyChampName} (${badMatchup.winRate}% WR in pro)`);
        }
      }

      return {
        summonerName: p.summonerId, // Note: actual name might need separate lookup
        puuid: p.puuid,
        championId: p.championId,
        championName: champName,
        teamId: p.teamId,
        spell1Id: p.spell1Id,
        spell2Id: p.spell2Id,
        proInsight,
        matchupNotes,
      };
    };

    const allies = gameInfo.participants
      .filter(p => p.teamId === userTeamId)
      .map(enrichParticipant);
    
    const enemies = gameInfo.participants
      .filter(p => p.teamId !== userTeamId)
      .map(enrichParticipant);

    // Generate team-level insights
    const allyWinRates = allies
      .filter(a => a.proInsight.proWinRate !== null)
      .map(a => a.proInsight.proWinRate!);
    const enemyWinRates = enemies
      .filter(e => e.proInsight.proWinRate !== null)
      .map(e => e.proInsight.proWinRate!);

    const avgAllyProWR = allyWinRates.length > 0 
      ? Math.round(allyWinRates.reduce((a, b) => a + b, 0) / allyWinRates.length * 10) / 10
      : null;
    const avgEnemyProWR = enemyWinRates.length > 0
      ? Math.round(enemyWinRates.reduce((a, b) => a + b, 0) / enemyWinRates.length * 10) / 10
      : null;

    // Key threats (enemies with high pro win rates)
    const keyThreats = enemies
      .filter(e => e.proInsight.proWinRate && e.proInsight.proWinRate >= 52)
      .sort((a, b) => (b.proInsight.proWinRate || 0) - (a.proInsight.proWinRate || 0))
      .slice(0, 3)
      .map(e => ({
        champion: e.championName,
        winRate: e.proInsight.proWinRate,
        note: `${e.proInsight.proGames} pro games, ${e.proInsight.proKda} KDA`,
      }));

    // Build recommendations for user's champion
    const userChamp = allies.find(a => a.puuid === targetPuuid);
    const buildRecommendation = userChamp?.proInsight.proBuild.length 
      ? {
          champion: userChamp.championName,
          items: userChamp.proInsight.proBuild,
          boots: userChamp.proInsight.proBoots,
          note: `Based on ${userChamp.proInsight.proGames} pro games (${userChamp.proInsight.proWinRate}% WR)`,
        }
      : null;

    return NextResponse.json({
      inGame: true,
      gameInfo: {
        gameId: gameInfo.gameId,
        gameMode: gameInfo.gameMode,
        gameType: gameInfo.gameType,
        gameStartTime: gameInfo.gameStartTime,
        mapId: gameInfo.mapId,
        queueId: gameInfo.gameQueueConfigId,
      },
      
      // Quick summary
      summary: {
        avgAllyProWinRate: avgAllyProWR,
        avgEnemyProWinRate: avgEnemyProWR,
        draftAdvantage: avgAllyProWR && avgEnemyProWR 
          ? (avgAllyProWR > avgEnemyProWR ? 'Ally' : avgEnemyProWR > avgAllyProWR ? 'Enemy' : 'Even')
          : 'Unknown',
      },

      // Your team
      allies,
      
      // Enemy team  
      enemies,
      
      // Key insights
      keyThreats,
      buildRecommendation,
      
      // Bans with pro context
      bans: gameInfo.bannedChampions?.map(b => ({
        championId: b.championId,
        championName: championIdToName[b.championId] || `Champion${b.championId}`,
        teamId: b.teamId,
        proStats: b.championId > 0 ? getProInsight(championIdToName[b.championId] || '') : null,
      })),
    });
  } catch (error) {
    if (error instanceof RiotAPIError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }

    console.error('Live scout API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch live game data' },
      { status: 500 }
    );
  }
}
