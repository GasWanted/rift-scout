#!/usr/bin/env npx tsx
/**
 * Tournament Indexer CLI
 * 
 * Usage:
 *   npx tsx scripts/index-tournaments.ts           # Index 100 series
 *   npx tsx scripts/index-tournaments.ts --limit 500  # Index 500 series
 *   npx tsx scripts/index-tournaments.ts --stats   # Show DB stats
 *   npx tsx scripts/index-tournaments.ts --champion Ahri  # Query champion
 */

import { config } from 'dotenv';
config({ path: '.env.local' });

import { runIndexer, getDbStats } from '../src/lib/tournament-indexer';
import { getChampionStats, getTopChampions, getMatchups } from '../src/lib/tournament-db';

async function main() {
  const args = process.argv.slice(2);
  
  // Show stats
  if (args.includes('--stats')) {
    const stats = getDbStats();
    console.log('\n📊 Database Stats:');
    console.log(`  Series indexed: ${stats.totalSeries}`);
    console.log(`  Games indexed: ${stats.totalGames}`);
    console.log(`  Unique champions: ${stats.uniqueChampions}`);
    console.log(`  Unique players: ${stats.uniquePlayers}`);
    console.log(`  Last indexed: ${stats.lastIndexed || 'never'}`);
    return;
  }

  // Query champion
  const champIdx = args.indexOf('--champion');
  if (champIdx !== -1 && args[champIdx + 1]) {
    const champName = args[champIdx + 1];
    console.log(`\n🔍 Looking up ${champName}...`);
    
    const stats = getChampionStats(champName);
    if (!stats) {
      console.log(`No data found for ${champName}`);
      return;
    }

    console.log(`\n📊 ${stats.champion} Tournament Stats:`);
    console.log(`  Games: ${stats.gamesPlayed} | Win Rate: ${stats.winRate}%`);
    console.log(`  Avg KDA: ${stats.avgKills}/${stats.avgDeaths}/${stats.avgAssists} (${stats.avgKda})`);
    console.log(`  Avg DPM: ${stats.avgDpm} | Vision: ${stats.avgVision}`);
    console.log(`  Kill Participation: ${stats.avgKillParticipation}%`);
    console.log(`  First Blood Rate: ${stats.firstBloodRate}%`);
    
    console.log(`\n🛠️ Most Common Build:`);
    console.log(`  ${stats.mostCommonItems.slice(0, 3).join(' → ')}`);
    console.log(`  Boots: ${stats.mostCommonBoots}`);
    
    console.log(`\n👥 Top Players:`);
    for (const p of stats.topPlayers.slice(0, 5)) {
      console.log(`  ${p.name} (${p.team}): ${p.games} games, ${p.winRate}% WR`);
    }

    const matchups = getMatchups(champName);
    if (matchups.goodMatchups.length > 0) {
      console.log(`\n✅ Good Matchups:`);
      for (const m of matchups.goodMatchups) {
        console.log(`  vs ${m.opponent}: ${m.winRate}% WR (${m.games} games)`);
      }
    }
    if (matchups.badMatchups.length > 0) {
      console.log(`\n❌ Bad Matchups:`);
      for (const m of matchups.badMatchups) {
        console.log(`  vs ${m.opponent}: ${m.winRate}% WR (${m.games} games)`);
      }
    }

    console.log(`\n🎮 Recent Games:`);
    for (const g of stats.recentGames.slice(0, 5)) {
      const result = g.win ? '✅' : '❌';
      console.log(`  ${result} ${g.player} (${g.team}) - ${g.kda}`);
      console.log(`     ${g.items.slice(0, 4).join(', ')}`);
    }
    return;
  }

  // Run indexer
  const limitIdx = args.indexOf('--limit');
  const limit = limitIdx !== -1 ? parseInt(args[limitIdx + 1], 10) : 100;

  console.log(`\n🔄 Running tournament indexer (limit: ${limit})...\n`);
  
  const result = await runIndexer({
    seriesLimit: limit,
    skipExisting: !args.includes('--force'),
    verbose: true,
  });

  if (result.errors.length > 0) {
    console.log(`\n⚠️ Errors:`);
    for (const e of result.errors) {
      console.log(`  - ${e}`);
    }
  }

  // Show top champions
  console.log(`\n📈 Top 10 Champions in Pro Play:`);
  const top = getTopChampions(10);
  for (const c of top) {
    console.log(`  ${c.champion}: ${c.games} games, ${c.winRate}% WR, KDA ${c.avgKda}`);
  }
}

main().catch(console.error);
