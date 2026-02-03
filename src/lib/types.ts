// Riot API Types

export interface Summoner {
  id?: string;
  accountId?: string;
  puuid: string;
  name?: string;
  profileIconId: number;
  revisionDate: number;
  summonerLevel: number;
}

export interface Account {
  puuid: string;
  gameName: string;
  tagLine: string;
}

export interface LeagueEntry {
  leagueId: string;
  summonerId: string;
  summonerName: string;
  queueType: string;
  tier: string;
  rank: string;
  leaguePoints: number;
  wins: number;
  losses: number;
  hotStreak: boolean;
  veteran: boolean;
  freshBlood: boolean;
  inactive: boolean;
}

export interface CurrentGameInfo {
  gameId: number;
  gameType: string;
  gameStartTime: number;
  mapId: number;
  gameLength: number;
  platformId: string;
  gameMode: string;
  bannedChampions: BannedChampion[];
  gameQueueConfigId: number;
  observers: { encryptionKey: string };
  participants: CurrentGameParticipant[];
}

export interface BannedChampion {
  pickTurn: number;
  championId: number;
  teamId: number;
}

export interface CurrentGameParticipant {
  championId: number;
  perks: Perks;
  profileIconId: number;
  bot: boolean;
  teamId: number;
  summonerName: string;
  summonerId: string;
  puuid: string;
  spell1Id: number;
  spell2Id: number;
  gameCustomizationObjects: GameCustomizationObject[];
}

export interface Perks {
  perkIds: number[];
  perkStyle: number;
  perkSubStyle: number;
}

export interface GameCustomizationObject {
  category: string;
  content: string;
}

export interface Match {
  metadata: MatchMetadata;
  info: MatchInfo;
}

export interface MatchMetadata {
  dataVersion: string;
  matchId: string;
  participants: string[];
}

export interface MatchInfo {
  gameCreation: number;
  gameDuration: number;
  gameEndTimestamp: number;
  gameId: number;
  gameMode: string;
  gameName: string;
  gameStartTimestamp: number;
  gameType: string;
  gameVersion: string;
  mapId: number;
  participants: MatchParticipant[];
  platformId: string;
  queueId: number;
  teams: Team[];
  tournamentCode: string;
}

export interface MatchParticipant {
  puuid: string;
  summonerId: string;
  summonerName: string;
  riotIdGameName: string;
  riotIdTagline: string;
  championId: number;
  championName: string;
  teamId: number;
  teamPosition: string;
  lane: string;
  role: string;
  individualPosition: string;

  // Core stats
  kills: number;
  deaths: number;
  assists: number;

  // Farming
  totalMinionsKilled: number;
  neutralMinionsKilled: number;

  // Economy
  goldEarned: number;
  goldSpent: number;

  // Damage
  totalDamageDealtToChampions: number;
  physicalDamageDealtToChampions: number;
  magicDamageDealtToChampions: number;
  trueDamageDealtToChampions: number;
  totalDamageTaken: number;
  damageSelfMitigated: number;

  // Vision
  visionScore: number;
  wardsPlaced: number;
  wardsKilled: number;
  controlWardsPlaced: number;
  visionWardsBoughtInGame: number;
  sightWardsBoughtInGame: number;
  detectorWardsPlaced: number;

  // Combat
  timeCCingOthers: number;
  totalTimeCCDealt: number;
  largestKillingSpree: number;
  largestMultiKill: number;
  killingSprees: number;
  doubleKills: number;
  tripleKills: number;
  quadraKills: number;
  pentaKills: number;

  // Objectives
  turretKills: number;
  turretTakedowns: number;
  damageDealtToTurrets: number;
  damageDealtToBuildings: number;
  inhibitorKills: number;
  inhibitorTakedowns: number;
  dragonKills: number;
  baronKills: number;
  objectivesStolen: number;
  objectivesStolenAssists: number;

  // First objectives
  firstBloodKill: boolean;
  firstBloodAssist: boolean;
  firstTowerKill: boolean;
  firstTowerAssist: boolean;

  // Survival
  longestTimeSpentLiving: number;
  totalTimeSpentDead: number;

  // Healing/Shielding
  totalHeal: number;
  totalHealsOnTeammates: number;
  totalDamageShieldedOnTeammates: number;

  // Misc
  champLevel: number;
  champExperience: number;
  spell1Casts: number;
  spell2Casts: number;
  spell3Casts: number;
  spell4Casts: number;
  summoner1Casts: number;
  summoner2Casts: number;
  itemsPurchased: number;
  consumablesPurchased: number;
  item0: number;
  item1: number;
  item2: number;
  item3: number;
  item4: number;
  item5: number;
  item6: number;

  // Game outcome
  win: boolean;
  gameEndedInEarlySurrender: boolean;
  gameEndedInSurrender: boolean;
  timePlayed: number;

  // Pings (newer fields)
  allInPings?: number;
  assistMePings?: number;
  commandPings?: number;
  enemyMissingPings?: number;
  enemyVisionPings?: number;
  getBackPings?: number;
  holdPings?: number;
  needVisionPings?: number;
  onMyWayPings?: number;
  pushPings?: number;
  visionClearedPings?: number;

  // Challenges (newer detailed stats)
  challenges?: {
    kda?: number;
    killParticipation?: number;
    soloKills?: number;
    laneMinionsFirst10Minutes?: number;
    jungleCsBefore10Minutes?: number;
    turretPlatesTaken?: number;
    teamDamagePercentage?: number;
    damageTakenOnTeamPercentage?: number;
    goldPerMinute?: number;
    damagePerMinute?: number;
    earliestDragonTakedown?: number;
    earliestBaron?: number;
    firstTurretKilled?: number;
    skillshotsDodged?: number;
    skillshotsHit?: number;
    enemyChampionImmobilizations?: number;
    effectiveHealAndShielding?: number;
    saveAllyFromDeath?: number;
    controlWardsPlaced?: number;
    wardTakedowns?: number;
    visionScorePerMinute?: number;
    perfectDragonSoulsTaken?: number;
    perfectGame?: number;
    flawlessAces?: number;
    abilityUses?: number;
    dodgeSkillShotsSmallWindow?: number;
    bountyGold?: number;
    immobilizeAndKillWithAlly?: number;
    knockEnemyIntoTeamAndKill?: number;
    landSkillShotsEarlyGame?: number;
    outnumberedKills?: number;
    takedownsFirstXMinutes?: number;
    turretsTakenWithRiftHerald?: number;
  };
}

export interface Team {
  teamId: number;
  win: boolean;
  bans: BannedChampion[];
  objectives: Objectives;
}

export interface Objectives {
  baron: ObjectiveStats;
  champion: ObjectiveStats;
  dragon: ObjectiveStats;
  inhibitor: ObjectiveStats;
  riftHerald: ObjectiveStats;
  tower: ObjectiveStats;
}

export interface ObjectiveStats {
  first: boolean;
  kills: number;
}

// Analysis Types

export interface ChampionStats {
  championId: number;
  championName: string;
  games: number;
  wins: number;
  losses: number;
  winRate: number;
  avgKills: number;
  avgDeaths: number;
  avgAssists: number;
  avgCS: number;
  avgCSPerMin: number;
  avgVisionScore: number;
  avgDamage: number;
  avgGold: number;
}

export interface PlayerStats {
  // Core
  avgKDA: number;
  avgKills: number;
  avgDeaths: number;
  avgAssists: number;
  winRate: number;
  totalGames: number;

  // Farming
  avgCSPerMin: number;
  avgCS: number;

  // Economy
  avgGoldPerMin: number;
  avgGold: number;

  // Damage
  avgDamagePerMin: number;
  avgDamage: number;
  avgDamageShare: number;
  avgDamageTaken: number;

  // Vision
  avgVisionScore: number;
  avgVisionScorePerMin: number;
  avgWardsPlaced: number;
  avgWardsKilled: number;
  avgControlWards: number;

  // Combat
  avgKillParticipation: number;
  avgSoloKills: number;
  avgMultiKills: number;
  avgCCTime: number;

  // Objectives
  avgTurretDamage: number;
  avgObjectiveParticipation: number;

  // Survival
  avgDeathTime: number;
  avgLongestLife: number;

  // Early game
  avgFirst10CS: number;
  firstBloodRate: number;
  firstTowerRate: number;

  // Support specific
  avgHealing: number;
  avgShielding: number;
}

export interface DetailedAnalysis {
  playstyle: 'aggressive' | 'passive' | 'balanced';
  lanePhase: 'strong' | 'weak' | 'average';
  teamfighting: 'strong' | 'weak' | 'average';
  objective_focus: 'high' | 'low' | 'average';
  consistency: 'consistent' | 'inconsistent' | 'average';
}

export interface ScoutingReport {
  summoner: {
    puuid: string;
    gameName: string;
    tagLine: string;
    profileIconId: number;
    summonerLevel: number;
  };
  rank: {
    tier: string;
    division: string;
    lp: number;
    wins: number;
    losses: number;
    winRate: number;
    hotStreak?: boolean;
  } | null;
  championPool: ChampionStats[];
  stats: PlayerStats;
  recentForm: {
    last5Games: { win: boolean; champion: string; kda: number }[];
    winStreak: number;
    lossStreak: number;
    trend: 'improving' | 'declining' | 'stable';
  };
  strengths: string[];
  weaknesses: string[];
  tendencies: string[];
  tips: string[];
  detailedAnalysis: DetailedAnalysis;
  isProPlayer: boolean;
  gridData?: GridPlayerData;
  currentChampion?: {
    championId: number;
    championName: string;
  };
}

// GRID API Types

export interface GridPlayerData {
  playerId: string;
  playerName: string;
  teamName: string;
  teamLogo?: string;
  role: string;
  recentMatches: GridMatch[];
  careerStats: GridCareerStats;
}

export interface GridMatch {
  matchId: string;
  tournament: string;
  opponent: string;
  result: 'win' | 'loss';
  champion: string;
  kills: number;
  deaths: number;
  assists: number;
  cs: number;
  date: string;
}

export interface GridCareerStats {
  totalGames: number;
  winRate: number;
  avgKDA: number;
  signatureChampions: string[];
}

// Region Types
export type Region = 'na1' | 'euw1' | 'eun1' | 'kr' | 'br1' | 'la1' | 'la2' | 'oc1' | 'tr1' | 'ru' | 'jp1' | 'ph2' | 'sg2' | 'th2' | 'tw2' | 'vn2';

export type RegionalRoute = 'americas' | 'europe' | 'asia' | 'sea';

export const REGION_TO_ROUTE: Record<Region, RegionalRoute> = {
  'na1': 'americas',
  'br1': 'americas',
  'la1': 'americas',
  'la2': 'americas',
  'euw1': 'europe',
  'eun1': 'europe',
  'tr1': 'europe',
  'ru': 'europe',
  'kr': 'asia',
  'jp1': 'asia',
  'oc1': 'sea',
  'ph2': 'sea',
  'sg2': 'sea',
  'th2': 'sea',
  'tw2': 'sea',
  'vn2': 'sea',
};

export const REGION_NAMES: Record<Region, string> = {
  'na1': 'North America',
  'euw1': 'Europe West',
  'eun1': 'Europe Nordic & East',
  'kr': 'Korea',
  'br1': 'Brazil',
  'la1': 'Latin America North',
  'la2': 'Latin America South',
  'oc1': 'Oceania',
  'tr1': 'Turkey',
  'ru': 'Russia',
  'jp1': 'Japan',
  'ph2': 'Philippines',
  'sg2': 'Singapore',
  'th2': 'Thailand',
  'tw2': 'Taiwan',
  'vn2': 'Vietnam',
};

// Champion Data (we'll use DDragon for icons)
export const DDRAGON_VERSION = '14.24.1';
export const DDRAGON_BASE = `https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VERSION}`;

// Queue IDs
export const QUEUE_IDS = {
  RANKED_SOLO: 420,
  RANKED_FLEX: 440,
  NORMAL_DRAFT: 400,
  NORMAL_BLIND: 430,
  ARAM: 450,
  URF: 900,
  CLASH: 700,
} as const;

// Match Timeline Types
export interface MatchTimeline {
  metadata: MatchMetadata;
  info: {
    frameInterval: number;
    frames: TimelineFrame[];
    participants: Array<{
      participantId: number;
      puuid: string;
    }>;
  };
}

export interface TimelineFrame {
  timestamp: number;
  participantFrames: Record<string, ParticipantFrame>;
  events: TimelineEvent[];
}

export interface ParticipantFrame {
  participantId: number;
  level: number;
  currentGold: number;
  totalGold: number;
  xp: number;
  minionsKilled: number;
  jungleMinionsKilled: number;
  position: { x: number; y: number };
  damageStats: {
    totalDamageDone: number;
    totalDamageDoneToChampions: number;
    totalDamageTaken: number;
  };
}

export interface TimelineEvent {
  type: string;
  timestamp: number;
  participantId?: number;
  killerId?: number;
  victimId?: number;
  assistingParticipantIds?: number[];
  position?: { x: number; y: number };
  itemId?: number;
  skillSlot?: number;
  levelUpType?: string;
  wardType?: string;
  creatorId?: number;
  buildingType?: string;
  teamId?: number;
  laneType?: string;
  towerType?: string;
  monsterType?: string;
  monsterSubType?: string;
}
