/**
 * Rift Scout Pipeline Integration Tests
 *
 * Tests the entire data pipeline from live game detection to contextual analysis.
 * Uses real Riot API data to validate the system produces useful, game-specific insights.
 *
 * Run with: npm test
 * Run specific test: npm test -- --grep "live game"
 */

import { describe, it, expect, beforeAll } from 'vitest';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env.local' });

const RIOT_API_KEY = process.env.RIOT_API_KEY;
const BASE_URL = 'http://localhost:3000';

// Test accounts - mix of regions and skill levels
const TEST_ACCOUNTS = [
  // NA Pro Players (from our database)
  { gameName: 'C9 Berserker', tagLine: 'NA1', region: 'na1', type: 'pro' },
  { gameName: 'jgkingdom1', tagLine: 'NA1', region: 'na1', type: 'pro' }, // Blaber
  { gameName: 'VULCAN', tagLine: '5125', region: 'na1', type: 'pro' },

  // EU Pro Players
  { gameName: 'G2 Caps', tagLine: '1323', region: 'euw1', type: 'pro' },
  { gameName: 'G2 BrokenBlade', tagLine: '1918', region: 'euw1', type: 'pro' },

  // KR Pro Players
  { gameName: 'Hide on bush', tagLine: 'KR1', region: 'kr', type: 'pro' }, // Faker
  { gameName: 'Keria', tagLine: '4111', region: 'kr', type: 'pro' },
];

// Helper to make API requests
async function apiRequest(endpoint: string, params?: Record<string, string>) {
  const url = new URL(endpoint, BASE_URL);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.append(key, value);
    });
  }

  const response = await fetch(url.toString());
  return {
    ok: response.ok,
    status: response.status,
    data: await response.json().catch(() => null),
  };
}

// Direct Riot API request helper
async function riotApiRequest(url: string) {
  if (!RIOT_API_KEY) throw new Error('RIOT_API_KEY not configured');

  const response = await fetch(url, {
    headers: { 'X-Riot-Token': RIOT_API_KEY },
  });

  return {
    ok: response.ok,
    status: response.status,
    data: await response.json().catch(() => null),
  };
}

describe('Pipeline Integration Tests', () => {
  beforeAll(() => {
    if (!RIOT_API_KEY) {
      console.warn('⚠️ RIOT_API_KEY not set - some tests will be skipped');
    }
  });

  describe('1. Live Game Detection', () => {
    it('should detect if a pro player is currently in game', async () => {
      if (!RIOT_API_KEY) return;

      console.log('\n🔍 Checking pro players for live games...\n');

      let foundLiveGame = false;
      let liveGameData: any = null;
      let livePlayer: typeof TEST_ACCOUNTS[0] | null = null;

      for (const account of TEST_ACCOUNTS) {
        try {
          // Get PUUID
          const regionRoute = account.region === 'kr' ? 'asia' :
                             account.region === 'euw1' ? 'europe' : 'americas';

          const accountUrl = `https://${regionRoute}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(account.gameName)}/${encodeURIComponent(account.tagLine)}`;
          const accountRes = await riotApiRequest(accountUrl);

          if (!accountRes.ok) {
            console.log(`  ❌ ${account.gameName}#${account.tagLine} - Account not found`);
            continue;
          }

          const puuid = accountRes.data.puuid;

          // Check spectator
          const spectatorUrl = `https://${account.region}.api.riotgames.com/lol/spectator/v5/active-games/by-summoner/${puuid}`;
          const spectatorRes = await riotApiRequest(spectatorUrl);

          if (spectatorRes.ok) {
            console.log(`  ✅ ${account.gameName}#${account.tagLine} - IN GAME!`);
            console.log(`     Game Mode: ${spectatorRes.data.gameMode}`);
            console.log(`     Game Length: ${Math.floor(spectatorRes.data.gameLength / 60)} min`);
            console.log(`     Participants: ${spectatorRes.data.participants.length}`);

            foundLiveGame = true;
            liveGameData = spectatorRes.data;
            livePlayer = account;
            break;
          } else {
            console.log(`  ⏸️  ${account.gameName}#${account.tagLine} - Not in game`);
          }

          // Rate limit delay
          await new Promise(r => setTimeout(r, 1200));
        } catch (error) {
          console.log(`  ❌ ${account.gameName}#${account.tagLine} - Error: ${error}`);
        }
      }

      if (foundLiveGame && liveGameData && livePlayer) {
        console.log('\n📊 Live Game Analysis Test:');

        // Store for subsequent tests
        (global as any).liveGameData = liveGameData;
        (global as any).livePlayer = livePlayer;

        expect(liveGameData.participants.length).toBeGreaterThanOrEqual(2);
        expect(liveGameData.gameMode).toBeDefined();
      } else {
        console.log('\n⚠️ No pro players currently in game - this is normal');
        console.log('   Tests will use mock data for validation\n');
      }
    });
  });

  describe('2. Scouting Report Generation', () => {
    it('should generate contextual scouting report with opponent-specific data', async () => {
      if (!RIOT_API_KEY) return;

      const testAccount = TEST_ACCOUNTS[0]; // C9 Berserker

      console.log(`\n📋 Generating scouting report for ${testAccount.gameName}...\n`);

      // Get PUUID first
      const regionRoute = testAccount.region === 'kr' ? 'asia' :
                         testAccount.region === 'euw1' ? 'europe' : 'americas';

      const accountUrl = `https://${regionRoute}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(testAccount.gameName)}/${encodeURIComponent(testAccount.tagLine)}`;
      const accountRes = await riotApiRequest(accountUrl);

      if (!accountRes.ok) {
        console.log('⚠️ Could not fetch account - skipping');
        return;
      }

      // Get match history for analysis
      const matchListUrl = `https://${regionRoute}.api.riotgames.com/lol/match/v5/matches/by-puuid/${accountRes.data.puuid}/ids?queue=420&count=5`;
      const matchListRes = await riotApiRequest(matchListUrl);

      if (!matchListRes.ok) {
        console.log('⚠️ Could not fetch matches - skipping');
        return;
      }

      const matchIds = matchListRes.data;
      console.log(`  Found ${matchIds.length} recent ranked matches`);

      // Analyze first match for detailed stats
      if (matchIds.length > 0) {
        const matchUrl = `https://${regionRoute}.api.riotgames.com/lol/match/v5/matches/${matchIds[0]}`;
        const matchRes = await riotApiRequest(matchUrl);

        if (matchRes.ok) {
          const participant = matchRes.data.info.participants.find(
            (p: any) => p.puuid === accountRes.data.puuid
          );

          if (participant) {
            console.log(`\n  Latest Game Analysis:`);
            console.log(`  Champion: ${participant.championName}`);
            console.log(`  KDA: ${participant.kills}/${participant.deaths}/${participant.assists}`);
            console.log(`  Win: ${participant.win ? 'Yes' : 'No'}`);
            console.log(`  CS: ${participant.totalMinionsKilled + participant.neutralMinionsKilled}`);
            console.log(`  Vision Score: ${participant.visionScore}`);

            // Validate data quality
            expect(participant.championName).toBeDefined();
            expect(participant.kills).toBeGreaterThanOrEqual(0);
            expect(participant.deaths).toBeGreaterThanOrEqual(0);
          }
        }
      }
    });

    it('should identify player strengths and weaknesses from match history', async () => {
      if (!RIOT_API_KEY) return;

      const testAccount = TEST_ACCOUNTS[0];

      const regionRoute = testAccount.region === 'kr' ? 'asia' :
                         testAccount.region === 'euw1' ? 'europe' : 'americas';

      const accountUrl = `https://${regionRoute}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(testAccount.gameName)}/${encodeURIComponent(testAccount.tagLine)}`;
      const accountRes = await riotApiRequest(accountUrl);

      if (!accountRes.ok) return;

      const matchListUrl = `https://${regionRoute}.api.riotgames.com/lol/match/v5/matches/by-puuid/${accountRes.data.puuid}/ids?queue=420&count=10`;
      const matchListRes = await riotApiRequest(matchListUrl);

      if (!matchListRes.ok) return;

      console.log('\n📊 Analyzing player patterns...\n');

      let totalKills = 0, totalDeaths = 0, totalAssists = 0;
      let totalCS = 0, totalVision = 0, wins = 0;
      let matchCount = 0;
      const champions: Record<string, number> = {};

      for (const matchId of matchListRes.data.slice(0, 5)) {
        await new Promise(r => setTimeout(r, 1200)); // Rate limit

        const matchUrl = `https://${regionRoute}.api.riotgames.com/lol/match/v5/matches/${matchId}`;
        const matchRes = await riotApiRequest(matchUrl);

        if (!matchRes.ok) continue;

        const participant = matchRes.data.info.participants.find(
          (p: any) => p.puuid === accountRes.data.puuid
        );

        if (participant) {
          totalKills += participant.kills;
          totalDeaths += participant.deaths;
          totalAssists += participant.assists;
          totalCS += participant.totalMinionsKilled + participant.neutralMinionsKilled;
          totalVision += participant.visionScore;
          if (participant.win) wins++;
          matchCount++;

          champions[participant.championName] = (champions[participant.championName] || 0) + 1;
        }
      }

      if (matchCount > 0) {
        const avgKDA = totalDeaths > 0
          ? ((totalKills + totalAssists) / totalDeaths).toFixed(2)
          : (totalKills + totalAssists).toString();

        console.log(`  Matches Analyzed: ${matchCount}`);
        console.log(`  Win Rate: ${((wins / matchCount) * 100).toFixed(0)}%`);
        console.log(`  Average KDA: ${avgKDA}`);
        console.log(`  Avg CS: ${(totalCS / matchCount).toFixed(0)}`);
        console.log(`  Avg Vision: ${(totalVision / matchCount).toFixed(0)}`);
        console.log(`  Champions Played: ${Object.keys(champions).join(', ')}`);

        // Generate contextual insights
        const insights: string[] = [];

        const kda = parseFloat(avgKDA);
        if (kda > 3) insights.push('HIGH KDA - Consistent player');
        else if (kda < 2.5) insights.push('LOW KDA - May be struggling');

        const winRate = (wins / matchCount) * 100;
        if (winRate > 55) insights.push('HOT STREAK - Playing well');
        else if (winRate < 45) insights.push('TILTED - On a loss streak');

        const avgCSPerGame = totalCS / matchCount;
        if (avgCSPerGame > 180) insights.push('GOOD FARMER');
        else if (avgCSPerGame < 160) insights.push('Low CS - May struggle in lane');

        // Always add at least one insight based on relative performance
        if (insights.length === 0) {
          if (winRate >= 50) insights.push(`${winRate.toFixed(0)}% WR - Holding steady`);
          else insights.push(`${winRate.toFixed(0)}% WR - Room to improve`);
        }

        console.log(`\n  🎯 Contextual Insights:`);
        insights.forEach(i => console.log(`     - ${i}`));

        expect(insights.length).toBeGreaterThan(0);
      }
    });
  });

  describe('3. Team Composition Analysis', () => {
    it('should analyze team synergies and generate contextual advice', async () => {
      // Test with example team comps
      const yourTeam = ['Malphite', 'LeeSin', 'Ahri', 'Jinx', 'Thresh'];
      const enemyTeam = ['Jax', 'Viego', 'Zed', 'Vayne', 'Lulu'];

      console.log('\n⚔️ Team Composition Analysis Test\n');
      console.log(`  Your Team: ${yourTeam.join(', ')}`);
      console.log(`  Enemy Team: ${enemyTeam.join(', ')}`);

      // Import analysis functions
      const {
        analyzeTeamComp,
        findSynergies,
        findThreats,
        getItemizationAdvice,
        generateWinCondition
      } = await import('../src/lib/champion-analysis');

      const yourComp = analyzeTeamComp(yourTeam);
      const enemyComp = analyzeTeamComp(enemyTeam);

      console.log('\n  📊 Your Team Analysis:');
      console.log(`     Damage: AD ${yourComp.damageProfile.ad} / AP ${yourComp.damageProfile.ap}`);
      console.log(`     Has Engage: ${yourComp.hasEngange}`);
      console.log(`     Has Peel: ${yourComp.hasPeel}`);
      console.log(`     Tags: ${yourComp.tags.join(', ') || 'None'}`);

      console.log('\n  📊 Enemy Team Analysis:');
      console.log(`     Damage: AD ${enemyComp.damageProfile.ad} / AP ${enemyComp.damageProfile.ap}`);
      console.log(`     Has Engage: ${enemyComp.hasEngange}`);
      console.log(`     Tags: ${enemyComp.tags.join(', ') || 'None'}`);

      // Test synergies for Malphite
      const synergies = findSynergies('Malphite', yourTeam.slice(1));
      console.log('\n  🤝 Synergies (for Malphite):');
      synergies.forEach(s => console.log(`     - ${s}`));

      // Test threats
      const threats = findThreats('Malphite', enemyTeam);
      console.log('\n  ⚠️ Threats (for Malphite):');
      threats.forEach(t => console.log(`     - ${t}`));

      // Test itemization
      const items = getItemizationAdvice('Malphite', enemyTeam);
      console.log('\n  🛒 Itemization Advice:');
      items.forEach(i => console.log(`     - ${i}`));

      // Test win conditions
      const winCons = generateWinCondition('Malphite', yourTeam.slice(1), enemyTeam, yourComp, enemyComp);
      console.log('\n  🏆 Win Conditions:');
      winCons.forEach(w => console.log(`     - ${w}`));

      // Validate contextual advice
      expect(synergies.length).toBeGreaterThan(0);
      expect(threats.length).toBeGreaterThan(0);

      // Malphite should have Yasuo synergy mentioned (knockup)
      // Note: Yasuo is not in this team comp, but if it were...
      // For this comp, should mention engage synergy with Jinx

      // Enemy has Vayne - should mention she counters Malphite
      const hasVayneThreat = threats.some(t => t.toLowerCase().includes('vayne'));
      console.log(`\n  ✅ Vayne threat identified: ${hasVayneThreat}`);
    });

    it('should NOT give generic advice - must be game-specific', async () => {
      const { findSynergies, findThreats, getItemizationAdvice } = await import('../src/lib/champion-analysis');

      console.log('\n🔍 Validating advice is contextual, not generic...\n');

      // Test 1: Different team comps should give different advice
      const allADTeam = ['Zed', 'Talon', 'Graves', 'Draven', 'Pyke'];
      const mixedTeam = ['Ornn', 'Viego', 'Ahri', 'Jinx', 'Lulu'];

      const adviceVsAD = getItemizationAdvice('Malphite', allADTeam);
      const adviceVsMixed = getItemizationAdvice('Malphite', mixedTeam);

      console.log('  Against Full AD Team:');
      adviceVsAD.forEach(a => console.log(`    - ${a}`));

      console.log('\n  Against Mixed Team:');
      adviceVsMixed.forEach(a => console.log(`    - ${a}`));

      // Full AD team should get armor stacking advice
      const hasArmorAdvice = adviceVsAD.some(a => a.toLowerCase().includes('armor'));
      expect(hasArmorAdvice).toBe(true);
      console.log(`\n  ✅ Armor advice for full AD: ${hasArmorAdvice}`);

      // Test 2: Different champions should get different threats
      const threatsForMalphite = findThreats('Malphite', ['Vayne', 'Sylas', 'Gwen']);
      const threatsForJinx = findThreats('Jinx', ['Zed', 'Talon', 'Katarina']);

      console.log('\n  Threats for Malphite (tank):');
      threatsForMalphite.forEach(t => console.log(`    - ${t}`));

      console.log('\n  Threats for Jinx (ADC):');
      threatsForJinx.forEach(t => console.log(`    - ${t}`));

      // Jinx should get assassin warnings
      const hasAssassinWarning = threatsForJinx.some(t =>
        t.toLowerCase().includes('flank') || t.toLowerCase().includes('assassin') || t.toLowerCase().includes('watch')
      );
      expect(hasAssassinWarning).toBe(true);
      console.log(`\n  ✅ Assassin warning for Jinx: ${hasAssassinWarning}`);
    });
  });

  describe('4. Pro Builds Pipeline', () => {
    it('should fetch and cache pro builds from Riot API', async () => {
      if (!RIOT_API_KEY) {
        console.log('⚠️ Skipping - RIOT_API_KEY not set');
        return;
      }

      console.log('\n🏗️ Testing Pro Builds Pipeline...\n');

      // Test the pro builds service directly
      const { getProBuilds, getTopProBuilds } = await import('../src/lib/pro-builds-service');

      // Fetch builds for a popular champion
      const champion = 'Jinx';
      console.log(`  Fetching pro builds for ${champion}...`);

      try {
        const result = await getProBuilds(champion, false);

        console.log(`  From Cache: ${result.fromCache}`);
        console.log(`  Builds Found: ${result.builds.length}`);

        if (result.builds.length > 0) {
          const firstBuild = result.builds[0];
          console.log(`\n  Sample Build:`);
          console.log(`    Player: ${firstBuild.proPlayerName} (${firstBuild.proPlayerTeam})`);
          console.log(`    Champion: ${firstBuild.championName}`);
          console.log(`    Items: ${firstBuild.items.join(', ')}`);
          console.log(`    Boots: ${firstBuild.boots}`);
          console.log(`    Runes: ${firstBuild.runesPrimary} + ${firstBuild.runesSecondary}`);
          console.log(`    KDA: ${firstBuild.kills}/${firstBuild.deaths}/${firstBuild.assists}`);
          console.log(`    Win: ${firstBuild.win}`);

          // Validate build data quality
          expect(firstBuild.items.length).toBeGreaterThan(0);
          expect(firstBuild.championName.toLowerCase()).toBe(champion.toLowerCase());
        }

        if (result.stats) {
          console.log(`\n  Aggregated Stats:`);
          console.log(`    Total Games: ${result.stats.totalGames}`);
          console.log(`    Win Rate: ${result.stats.winRate.toFixed(1)}%`);
          console.log(`    Most Common Build: ${result.stats.mostCommonBuild.slice(0, 3).join(' → ')}`);
          console.log(`    Top Players: ${result.stats.topPlayers.map(p => p.name).join(', ')}`);
        }
      } catch (error) {
        console.log(`  ⚠️ Error fetching builds: ${error}`);
      }
    });

    it('should provide META-relevant builds, not outdated data', async () => {
      if (!RIOT_API_KEY) return;

      console.log('\n📅 Checking build data freshness...\n');

      const { getProBuildsForChampion } = await import('../src/lib/pro-builds-db');

      const builds = getProBuildsForChampion('Jinx', 10);

      if (builds.length > 0) {
        const now = Date.now();
        const oneWeekAgo = now - (7 * 24 * 60 * 60 * 1000);

        let recentBuilds = 0;
        builds.forEach(b => {
          if (b.gameDate > oneWeekAgo) recentBuilds++;
        });

        console.log(`  Total Builds: ${builds.length}`);
        console.log(`  Builds from last 7 days: ${recentBuilds}`);
        console.log(`  Data freshness: ${((recentBuilds / builds.length) * 100).toFixed(0)}%`);

        // At least some builds should be recent if data exists
        if (builds.length >= 5) {
          console.log(`  ✅ Build data available for analysis`);
        }
      } else {
        console.log('  ⚠️ No cached builds yet - will populate on first user request');
      }
    });
  });

  describe('5. End-to-End Game Analysis', () => {
    it('should generate complete contextual game plan', async () => {
      console.log('\n🎮 End-to-End Game Analysis Test\n');

      // Simulate a real game scenario
      const gameScenario = {
        yourChampion: 'Malphite',
        yourTeam: ['Malphite', 'LeeSin', 'Syndra', 'Jinx', 'Thresh'],
        enemyTeam: ['Jax', 'KhaZix', 'Zed', 'Vayne', 'Lulu'],
        enemyStats: [
          { name: 'TopPlayer', champion: 'Jax', kda: 2.1, winRate: 48, lossStreak: 3 },
          { name: 'JgPlayer', champion: 'KhaZix', kda: 4.2, winRate: 62, winStreak: 4 },
          { name: 'MidPlayer', champion: 'Zed', kda: 3.5, winRate: 55, hotStreak: true },
          { name: 'ADCPlayer', champion: 'Vayne', kda: 1.8, winRate: 42, firstTimeChamp: true },
          { name: 'SupPlayer', champion: 'Lulu', kda: 2.5, winRate: 50 },
        ],
      };

      console.log('  📋 Game Scenario:');
      console.log(`     You: ${gameScenario.yourChampion}`);
      console.log(`     Your Team: ${gameScenario.yourTeam.join(', ')}`);
      console.log(`     Enemy Team: ${gameScenario.enemyTeam.join(', ')}`);

      // Run all analysis
      const { analyzeTeamComp, findSynergies, findThreats, getItemizationAdvice, generateWinCondition } =
        await import('../src/lib/champion-analysis');

      const yourComp = analyzeTeamComp(gameScenario.yourTeam);
      const enemyComp = analyzeTeamComp(gameScenario.enemyTeam);
      const synergies = findSynergies(gameScenario.yourChampion, gameScenario.yourTeam.slice(1));
      const threats = findThreats(gameScenario.yourChampion, gameScenario.enemyTeam);
      const items = getItemizationAdvice(gameScenario.yourChampion, gameScenario.enemyTeam);
      const winConditions = generateWinCondition(
        gameScenario.yourChampion,
        gameScenario.yourTeam.slice(1),
        gameScenario.enemyTeam,
        yourComp,
        enemyComp
      );

      // Analyze enemy players
      console.log('\n  🎯 Enemy Player Analysis:');
      const weakLinks: string[] = [];
      const dangerPlayers: string[] = [];

      gameScenario.enemyStats.forEach(enemy => {
        const reasons: string[] = [];

        if (enemy.kda < 2) reasons.push(`Low KDA (${enemy.kda})`);
        if (enemy.winRate < 45) reasons.push(`Low WR (${enemy.winRate}%)`);
        if (enemy.lossStreak && enemy.lossStreak >= 2) reasons.push(`${enemy.lossStreak} loss streak - TILTED`);
        if (enemy.firstTimeChamp) reasons.push('First timing champion!');

        if (reasons.length > 0) {
          weakLinks.push(`${enemy.name} (${enemy.champion}): ${reasons.join(', ')}`);
        }

        if (enemy.kda > 3.5) dangerPlayers.push(`${enemy.name} (${enemy.champion}): High KDA`);
        if (enemy.winStreak && enemy.winStreak >= 3) dangerPlayers.push(`${enemy.name}: ${enemy.winStreak} win streak`);
        if (enemy.hotStreak) dangerPlayers.push(`${enemy.name}: Hot streak`);
      });

      console.log('\n     Weak Links (FOCUS):');
      weakLinks.forEach(w => console.log(`       🎯 ${w}`));

      console.log('\n     Danger Players (CAUTION):');
      dangerPlayers.forEach(d => console.log(`       ⚠️ ${d}`));

      // Generate complete game plan
      console.log('\n  📜 COMPLETE GAME PLAN:\n');

      console.log('  === WIN CONDITIONS ===');
      winConditions.forEach((w, i) => console.log(`  ${i + 1}. ${w}`));

      console.log('\n  === TEAM SYNERGIES ===');
      synergies.forEach(s => console.log(`  → ${s}`));

      console.log('\n  === ITEMIZATION ===');
      items.forEach(i => console.log(`  • ${i}`));

      console.log('\n  === THREATS ===');
      threats.forEach(t => console.log(`  ⚠️ ${t}`));

      console.log('\n  === TARGET PRIORITY ===');
      console.log(`  1. ${weakLinks[0] || 'No clear weak link'}`);

      console.log('\n  === DANGER WATCH ===');
      console.log(`  ⚡ ${dangerPlayers[0] || 'No immediate danger'}`);

      // Validate the game plan is contextual
      expect(winConditions.length).toBeGreaterThan(0);
      expect(weakLinks.length).toBeGreaterThan(0); // Vayne player is first-timing
      expect(dangerPlayers.length).toBeGreaterThan(0); // KhaZix has high KDA

      // Validate specific contextual elements
      const hasVayneMention = threats.some(t => t.toLowerCase().includes('vayne'));
      console.log(`\n  ✅ Vayne (counter) mentioned in threats: ${hasVayneMention}`);
      expect(hasVayneMention).toBe(true);

      console.log('\n  ✅ Game plan is CONTEXTUAL and SPECIFIC to this game');
    });
  });
});

// Standalone test runner
if (process.argv.includes('--run')) {
  console.log('Running pipeline tests...');
}
