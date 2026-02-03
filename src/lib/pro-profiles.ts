/**
 * Pro Player Profiles
 * 
 * Aggregates stats for professional players from tournament data.
 */

import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = path.join(process.cwd(), 'data', 'tournament-meta.db');

let db: Database.Database | null = null;

function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
  }
  return db;
}

export interface ProPlayerProfile {
  name: string;
  team: string;
  gamesPlayed: number;
  wins: number;
  winRate: number;
  avgKda: number;
  avgKills: number;
  avgDeaths: number;
  avgAssists: number;
  championPool: Array<{
    champion: string;
    games: number;
    wins: number;
    winRate: number;
    avgKda: number;
  }>;
  signatureChampion: string;
  recentForm: Array<{
    champion: string;
    result: 'W' | 'L';
    kda: string;
    tournament: string;
  }>;
  stats: {
    firstBloodRate: number;
    avgCs: number;
    tournaments: string[];
  };
}

export interface ProPlayerSummary {
  name: string;
  team: string;
  games: number;
  winRate: number;
  avgKda: number;
  signatureChampion: string;
}

export function getProPlayerProfile(playerName: string): ProPlayerProfile | null {
  const d = getDb();
  
  // Get aggregate stats
  const stats = d.prepare(`
    SELECT 
      player_name,
      team_name,
      COUNT(*) as games,
      SUM(win) as wins,
      AVG(kills) as avg_kills,
      AVG(deaths) as avg_deaths,
      AVG(assists) as avg_assists,
      AVG(kda_ratio) as avg_kda,
      AVG(first_blood) as fb_rate,
      AVG(cs) as avg_cs,
      GROUP_CONCAT(DISTINCT tournament) as tournaments
    FROM player_games
    WHERE LOWER(player_name) = LOWER(?)
    GROUP BY player_name
  `).get(playerName) as {
    player_name: string;
    team_name: string;
    games: number;
    wins: number;
    avg_kills: number;
    avg_deaths: number;
    avg_assists: number;
    avg_kda: number;
    fb_rate: number;
    avg_cs: number;
    tournaments: string;
  } | undefined;

  if (!stats || stats.games === 0) return null;

  // Get champion pool
  const champStats = d.prepare(`
    SELECT 
      champion,
      COUNT(*) as games,
      SUM(win) as wins,
      AVG(kda_ratio) as avg_kda
    FROM player_games
    WHERE LOWER(player_name) = LOWER(?)
    GROUP BY champion
    ORDER BY games DESC
    LIMIT 10
  `).all(playerName) as Array<{
    champion: string;
    games: number;
    wins: number;
    avg_kda: number;
  }>;

  const championPool = champStats.map(c => ({
    champion: c.champion,
    games: c.games,
    wins: c.wins,
    winRate: Math.round((c.wins / c.games) * 100),
    avgKda: Math.round(c.avg_kda * 100) / 100,
  }));

  // Get recent games
  const recentGames = d.prepare(`
    SELECT 
      champion,
      win,
      kills,
      deaths,
      assists,
      tournament
    FROM player_games
    WHERE LOWER(player_name) = LOWER(?)
    ORDER BY game_date DESC
    LIMIT 10
  `).all(playerName) as Array<{
    champion: string;
    win: number;
    kills: number;
    deaths: number;
    assists: number;
    tournament: string;
  }>;

  const recentForm = recentGames.map(g => ({
    champion: g.champion,
    result: g.win === 1 ? 'W' as const : 'L' as const,
    kda: `${g.kills}/${g.deaths}/${g.assists}`,
    tournament: g.tournament,
  }));

  // Parse tournaments
  const tournaments = [...new Set((stats.tournaments || '').split(',').filter(Boolean))].slice(0, 5);

  return {
    name: stats.player_name,
    team: stats.team_name,
    gamesPlayed: stats.games,
    wins: stats.wins,
    winRate: Math.round((stats.wins / stats.games) * 100 * 10) / 10,
    avgKda: Math.round(stats.avg_kda * 100) / 100,
    avgKills: Math.round(stats.avg_kills * 10) / 10,
    avgDeaths: Math.round(stats.avg_deaths * 10) / 10,
    avgAssists: Math.round(stats.avg_assists * 10) / 10,
    championPool,
    signatureChampion: championPool[0]?.champion || 'Unknown',
    recentForm,
    stats: {
      firstBloodRate: Math.round((stats.fb_rate || 0) * 100),
      avgCs: Math.round(stats.avg_cs || 0),
      tournaments,
    },
  };
}

export function searchProPlayers(
  query?: string,
  team?: string,
  limit: number = 50
): ProPlayerSummary[] {
  const d = getDb();
  
  let sql = `
    SELECT 
      player_name,
      team_name,
      COUNT(*) as games,
      SUM(win) as wins,
      AVG(kda_ratio) as avg_kda,
      (SELECT champion FROM player_games pg2 
       WHERE pg2.player_name = pg.player_name 
       GROUP BY champion ORDER BY COUNT(*) DESC LIMIT 1) as sig_champ
    FROM player_games pg
    WHERE 1=1
  `;
  
  const params: string[] = [];
  
  if (query) {
    sql += ` AND LOWER(player_name) LIKE LOWER(?)`;
    params.push(`%${query}%`);
  }
  
  if (team) {
    sql += ` AND LOWER(team_name) LIKE LOWER(?)`;
    params.push(`%${team}%`);
  }
  
  sql += ` GROUP BY player_name ORDER BY games DESC LIMIT ?`;
  params.push(limit.toString());
  
  const results = d.prepare(sql).all(...params) as Array<{
    player_name: string;
    team_name: string;
    games: number;
    wins: number;
    avg_kda: number;
    sig_champ: string;
  }>;

  return results.map(r => ({
    name: r.player_name,
    team: r.team_name,
    games: r.games,
    winRate: Math.round((r.wins / r.games) * 100 * 10) / 10,
    avgKda: Math.round(r.avg_kda * 100) / 100,
    signatureChampion: r.sig_champ || 'Unknown',
  }));
}

export function getTopProPlayers(limit: number = 20): ProPlayerSummary[] {
  const d = getDb();
  
  const results = d.prepare(`
    SELECT 
      player_name,
      team_name,
      COUNT(*) as games,
      SUM(win) as wins,
      AVG(kda_ratio) as avg_kda
    FROM player_games
    GROUP BY player_name
    HAVING games >= 10
    ORDER BY (wins * 1.0 / games) DESC, games DESC
    LIMIT ?
  `).all(limit) as Array<{
    player_name: string;
    team_name: string;
    games: number;
    wins: number;
    avg_kda: number;
  }>;

  return results.map(r => ({
    name: r.player_name,
    team: r.team_name,
    games: r.games,
    winRate: Math.round((r.wins / r.games) * 100 * 10) / 10,
    avgKda: Math.round(r.avg_kda * 100) / 100,
    signatureChampion: '',
  }));
}

export function getProPlayersByChampion(champion: string, limit: number = 10): ProPlayerSummary[] {
  const d = getDb();
  
  const results = d.prepare(`
    SELECT 
      player_name,
      team_name,
      COUNT(*) as games,
      SUM(win) as wins,
      AVG(kda_ratio) as avg_kda
    FROM player_games
    WHERE LOWER(champion) = LOWER(?)
    GROUP BY player_name
    HAVING games >= 3
    ORDER BY (wins * 1.0 / games) DESC, games DESC
    LIMIT ?
  `).all(champion, limit) as Array<{
    player_name: string;
    team_name: string;
    games: number;
    wins: number;
    avg_kda: number;
  }>;

  return results.map(r => ({
    name: r.player_name,
    team: r.team_name,
    games: r.games,
    winRate: Math.round((r.wins / r.games) * 100 * 10) / 10,
    avgKda: Math.round(r.avg_kda * 100) / 100,
    signatureChampion: champion,
  }));
}
