'use client';

import Image from 'next/image';
import { ScoutingReport, DDRAGON_VERSION, CurrentGameParticipant } from '@/lib/types';
import { useMemo } from 'react';

interface TeamCompositionAnalysisProps {
  opponents: CurrentGameParticipant[];
  opponentReports: Map<string, ScoutingReport>;
  allies?: CurrentGameParticipant[];
}

// Champion role classifications
const CHAMPION_ROLES: Record<string, string[]> = {
  tank: ['Ornn', 'Malphite', 'Maokai', 'Sion', 'Chogath', 'Zac', 'Shen', 'Poppy', 'Leona', 'Nautilus', 'Alistar', 'Braum', 'TahmKench', 'Rell', 'Amumu', 'Rammus', 'Sejuani', 'DrMundo', 'Skarner', 'Gragas'],
  bruiser: ['Darius', 'Garen', 'Renekton', 'Aatrox', 'Camille', 'Fiora', 'Riven', 'Jax', 'Irelia', 'Mordekaiser', 'Sett', 'Urgot', 'Illaoi', 'Yorick', 'Nasus', 'Trundle', 'Volibear', 'Warwick', 'Vi', 'Hecarim', 'Olaf', 'Gwen', 'Yone'],
  assassin: ['Zed', 'Talon', 'Katarina', 'Akali', 'Fizz', 'Leblanc', 'Kassadin', 'Qiyana', 'Pyke', 'Khazix', 'Rengar', 'Evelynn', 'Shaco', 'Kayn', 'Naafiri', 'Ekko'],
  mage: ['Lux', 'Ahri', 'Syndra', 'Orianna', 'Viktor', 'Anivia', 'Veigar', 'Brand', 'Xerath', 'Ziggs', 'Velkoz', 'Malzahar', 'Cassiopeia', 'Azir', 'Ryze', 'TwistedFate', 'Annie', 'Neeko', 'Zoe', 'Vex', 'Hwei', 'Aurora', 'Taliyah', 'ASol'],
  marksman: ['Jinx', 'Caitlyn', 'Ezreal', 'Kaisa', 'Vayne', 'Lucian', 'Jhin', 'MissFortune', 'Draven', 'Tristana', 'Aphelios', 'Xayah', 'Ashe', 'Sivir', 'Twitch', 'Kogmaw', 'Varus', 'Samira', 'Zeri', 'Nilah', 'Smolder'],
  support: ['Thresh', 'Lulu', 'Janna', 'Nami', 'Soraka', 'Yuumi', 'Sona', 'Karma', 'Morgana', 'Bard', 'Rakan', 'Seraphine', 'Renata', 'Milio', 'Senna'],
  diver: ['LeeSin', 'Elise', 'Jarvan', 'Xin', 'Nocturne', 'Diana', 'Wukong', 'Pantheon', 'RekSai', 'Viego'],
  splitpusher: ['Tryndamere', 'Fiora', 'Jax', 'Camille', 'Shen', 'Yorick', 'Nasus', 'Gwen'],
};

// Champion threat patterns
const HIGH_CC_CHAMPIONS = ['Leona', 'Nautilus', 'Thresh', 'Morgana', 'Sejuani', 'Amumu', 'Malphite', 'Ornn', 'Ashe', 'Varus'];
const HIGH_BURST_CHAMPIONS = ['Zed', 'Talon', 'Syndra', 'Leblanc', 'Rengar', 'Khazix', 'Fizz', 'Akali', 'Katarina'];
const POKE_CHAMPIONS = ['Xerath', 'Ziggs', 'Jayce', 'Ezreal', 'Varus', 'Zoe', 'Velkoz', 'Lux'];
const ENGAGE_CHAMPIONS = ['Malphite', 'Leona', 'Rakan', 'Ornn', 'Sejuani', 'Jarvan', 'Hecarim', 'Nocturne', 'Diana'];
const SCALING_CHAMPIONS = ['Kayle', 'Kassadin', 'Vayne', 'Jinx', 'Kaisa', 'Kogmaw', 'Veigar', 'Nasus', 'Senna', 'Smolder'];

function getChampionIconUrl(championName: string): string {
  const normalized = championName.replace(/[^a-zA-Z]/g, '');
  return `https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VERSION}/img/champion/${normalized}.png`;
}

function normalizeChampionName(name: string): string {
  return name.replace(/[^a-zA-Z]/g, '').toLowerCase();
}

function getChampionRole(championName: string): string {
  const normalized = normalizeChampionName(championName);
  for (const [role, champions] of Object.entries(CHAMPION_ROLES)) {
    if (champions.some(c => normalizeChampionName(c) === normalized)) {
      return role;
    }
  }
  return 'unknown';
}

function hasChampion(champions: string[], championName: string): boolean {
  const normalized = normalizeChampionName(championName);
  return champions.some(c => normalizeChampionName(c) === normalized);
}

interface TeamAnalysis {
  composition: {
    tanks: number;
    bruisers: number;
    assassins: number;
    mages: number;
    marksmen: number;
    supports: number;
  };
  traits: string[];
  strengths: string[];
  weaknesses: string[];
  winConditions: string[];
  threats: string[];
  recommendations: string[];
  teamfightRating: number;
  earlyGameRating: number;
  lateGameRating: number;
  engageRating: number;
}

function analyzeTeamComposition(championNames: string[], reports: ScoutingReport[]): TeamAnalysis {
  const composition = {
    tanks: 0,
    bruisers: 0,
    assassins: 0,
    mages: 0,
    marksmen: 0,
    supports: 0,
  };

  const traits: string[] = [];
  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const winConditions: string[] = [];
  const threats: string[] = [];
  const recommendations: string[] = [];

  // Count roles
  for (const name of championNames) {
    const role = getChampionRole(name);
    switch (role) {
      case 'tank': composition.tanks++; break;
      case 'bruiser': composition.bruisers++; break;
      case 'assassin': composition.assassins++; break;
      case 'mage': composition.mages++; break;
      case 'marksman': composition.marksmen++; break;
      case 'support': composition.supports++; break;
      case 'diver': composition.bruisers++; break;
    }
  }

  // Analyze CC
  const ccCount = championNames.filter(c => hasChampion(HIGH_CC_CHAMPIONS, c)).length;
  if (ccCount >= 3) {
    traits.push('Heavy CC');
    strengths.push('Strong crowd control chain potential');
    recommendations.push('Build Tenacity items and QSS');
  }

  // Analyze burst
  const burstCount = championNames.filter(c => hasChampion(HIGH_BURST_CHAMPIONS, c)).length;
  if (burstCount >= 2) {
    traits.push('High Burst');
    threats.push('Watch out for assassination attempts on carries');
    recommendations.push('Position carefully in teamfights');
  }

  // Analyze poke
  const pokeCount = championNames.filter(c => hasChampion(POKE_CHAMPIONS, c)).length;
  if (pokeCount >= 2) {
    traits.push('Poke Comp');
    weaknesses.push('Weak if engaged upon directly');
    winConditions.push('Poke enemies before objectives');
    recommendations.push('Hard engage beats their poke - look for all-ins');
  }

  // Analyze engage
  const engageCount = championNames.filter(c => hasChampion(ENGAGE_CHAMPIONS, c)).length;
  if (engageCount >= 2) {
    traits.push('Strong Engage');
    threats.push('Be prepared for sudden engages');
    recommendations.push('Ward flanks and maintain distance');
  }

  // Analyze scaling
  const scalingCount = championNames.filter(c => hasChampion(SCALING_CHAMPIONS, c)).length;
  if (scalingCount >= 2) {
    traits.push('Scaling Comp');
    weaknesses.push('Weak early game - vulnerable to aggression');
    winConditions.push('Stall to late game');
    recommendations.push('Punish early - end before they scale');
  }

  // Analyze tank presence
  if (composition.tanks >= 2) {
    traits.push('Tanky');
    strengths.push('High frontline durability');
    recommendations.push('Build armor/magic pen to deal with tanks');
  } else if (composition.tanks === 0) {
    weaknesses.push('No true frontline');
    recommendations.push('Focus their damage dealers - no one to peel');
  }

  // Analyze damage type
  const apDamage = composition.mages + (championNames.filter(c =>
    ['Akali', 'Katarina', 'Diana', 'Ekko', 'Fizz', 'Kassadin', 'Evelynn'].some(ap =>
      normalizeChampionName(ap) === normalizeChampionName(c)
    )
  ).length);
  const adDamage = composition.marksmen + composition.assassins + composition.bruisers;

  if (apDamage >= 3) {
    traits.push('AP Heavy');
    recommendations.push('Stack Magic Resist');
  } else if (adDamage >= 4) {
    traits.push('AD Heavy');
    recommendations.push('Stack Armor');
  } else {
    traits.push('Mixed Damage');
  }

  // Analyze player tendencies from reports
  const aggressivePlayers = reports.filter(r => r.detailedAnalysis?.playstyle === 'aggressive').length;
  if (aggressivePlayers >= 3) {
    traits.push('Aggressive Players');
    threats.push('Expect early dives and invades');
    recommendations.push('Play safe early, punish overextensions');
  }

  const weakLaners = reports.filter(r => r.detailedAnalysis?.lanePhase === 'weak').length;
  if (weakLaners >= 2) {
    weaknesses.push('Multiple weak laners');
    recommendations.push('Pressure lanes early for advantages');
  }

  // Calculate ratings
  const teamfightRating = Math.min(100, (composition.tanks * 20) + (ccCount * 15) + (composition.mages * 10) + (composition.marksmen * 15));
  const earlyGameRating = Math.min(100, (burstCount * 15) + (engageCount * 10) - (scalingCount * 15) + 50);
  const lateGameRating = Math.min(100, (scalingCount * 20) + (composition.marksmen * 15) + (composition.tanks * 10));
  const engageRating = Math.min(100, (engageCount * 25) + (composition.tanks * 10));

  // Add general win conditions based on composition
  if (teamfightRating >= 70) {
    winConditions.push('Group for 5v5 teamfights');
  }
  if (composition.assassins >= 2) {
    winConditions.push('Pick off isolated targets');
  }
  if (championNames.some(c => hasChampion(CHAMPION_ROLES.splitpusher, c))) {
    winConditions.push('Split push side lanes');
  }

  return {
    composition,
    traits,
    strengths,
    weaknesses,
    winConditions,
    threats,
    recommendations,
    teamfightRating,
    earlyGameRating,
    lateGameRating,
    engageRating,
  };
}

export default function TeamCompositionAnalysis({
  opponents,
  opponentReports,
}: TeamCompositionAnalysisProps) {
  const analysis = useMemo(() => {
    const championNames = opponents
      .map(o => {
        const report = opponentReports.get(o.puuid);
        return report?.currentChampion?.championName;
      })
      .filter((name): name is string => !!name);

    const reports = Array.from(opponentReports.values());
    return analyzeTeamComposition(championNames, reports);
  }, [opponents, opponentReports]);

  const traitColors: Record<string, string> = {
    'Heavy CC': 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    'High Burst': 'bg-red-500/20 text-red-400 border-red-500/30',
    'Poke Comp': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    'Strong Engage': 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    'Scaling Comp': 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    'Tanky': 'bg-green-500/20 text-green-400 border-green-500/30',
    'AP Heavy': 'bg-violet-500/20 text-violet-400 border-violet-500/30',
    'AD Heavy': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    'Mixed Damage': 'bg-gray-500/20 text-gray-400 border-gray-500/30',
    'Aggressive Players': 'bg-red-500/20 text-red-400 border-red-500/30',
  };

  return (
    <div className="bg-rift-card border border-rift-border rounded-xl p-6 animate-slide-in-up">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-gradient-to-br from-rift-accent to-rift-purple rounded-lg flex items-center justify-center">
          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
        </div>
        <div>
          <h3 className="text-xl font-bold text-white">Enemy Team Analysis</h3>
          <p className="text-sm text-gray-400">Composition breakdown and strategy</p>
        </div>
      </div>

      {/* Champion Icons */}
      <div className="flex justify-center gap-2 sm:gap-3 mb-6 flex-wrap">
        {opponents.map((opponent, idx) => {
          const report = opponentReports.get(opponent.puuid);
          const championName = report?.currentChampion?.championName;

          return (
            <div
              key={opponent.puuid}
              className={`relative animate-scale-in stagger-${idx + 1}`}
              style={{ animationFillMode: 'both' }}
            >
              {championName ? (
                <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-lg overflow-hidden border-2 border-rift-border hover:border-rift-accent transition-colors">
                  <Image
                    src={getChampionIconUrl(championName)}
                    alt={championName}
                    width={64}
                    height={64}
                    className="object-cover"
                    unoptimized
                  />
                </div>
              ) : (
                <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-lg bg-rift-darker border-2 border-rift-border flex items-center justify-center">
                  <span className="text-gray-500 text-xs">?</span>
                </div>
              )}
              <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-1.5 sm:px-2 py-0.5 bg-rift-darker text-[10px] sm:text-xs text-gray-400 rounded whitespace-nowrap">
                {championName ? getChampionRole(championName) : '?'}
              </div>
            </div>
          );
        })}
      </div>

      {/* Traits */}
      {analysis.traits.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2 mb-6">
          {analysis.traits.map((trait) => (
            <span
              key={trait}
              className={`px-3 py-1 text-sm rounded-full border ${traitColors[trait] || 'bg-gray-500/20 text-gray-400 border-gray-500/30'}`}
            >
              {trait}
            </span>
          ))}
        </div>
      )}

      {/* Ratings */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mb-6">
        <RatingBar label="Teamfight" value={analysis.teamfightRating} color="rift-accent" />
        <RatingBar label="Early Game" value={analysis.earlyGameRating} color="rift-green" />
        <RatingBar label="Late Game" value={analysis.lateGameRating} color="rift-purple" />
        <RatingBar label="Engage" value={analysis.engageRating} color="rift-red" />
      </div>

      {/* Analysis Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Win Conditions */}
        {analysis.winConditions.length > 0 && (
          <div className="p-4 bg-rift-darker rounded-lg">
            <h4 className="text-sm font-semibold text-rift-gold mb-2 flex items-center gap-2">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.707l-3-3a1 1 0 00-1.414 1.414L10.586 9H7a1 1 0 100 2h3.586l-1.293 1.293a1 1 0 101.414 1.414l3-3a1 1 0 000-1.414z" clipRule="evenodd" />
              </svg>
              Their Win Conditions
            </h4>
            <ul className="space-y-1">
              {analysis.winConditions.map((condition, idx) => (
                <li key={idx} className="text-sm text-gray-300 flex items-start gap-2">
                  <span className="text-rift-gold">•</span>
                  {condition}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Threats */}
        {analysis.threats.length > 0 && (
          <div className="p-4 bg-rift-darker rounded-lg">
            <h4 className="text-sm font-semibold text-rift-red mb-2 flex items-center gap-2">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              Watch Out For
            </h4>
            <ul className="space-y-1">
              {analysis.threats.map((threat, idx) => (
                <li key={idx} className="text-sm text-gray-300 flex items-start gap-2">
                  <span className="text-rift-red">•</span>
                  {threat}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Weaknesses */}
        {analysis.weaknesses.length > 0 && (
          <div className="p-4 bg-rift-darker rounded-lg">
            <h4 className="text-sm font-semibold text-rift-green mb-2 flex items-center gap-2">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              Their Weaknesses
            </h4>
            <ul className="space-y-1">
              {analysis.weaknesses.map((weakness, idx) => (
                <li key={idx} className="text-sm text-gray-300 flex items-start gap-2">
                  <span className="text-rift-green">•</span>
                  {weakness}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Recommendations */}
        {analysis.recommendations.length > 0 && (
          <div className="p-4 bg-gradient-to-br from-rift-accent/10 to-rift-blue/10 border border-rift-accent/20 rounded-lg">
            <h4 className="text-sm font-semibold text-rift-accent mb-2 flex items-center gap-2">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              Recommendations
            </h4>
            <ul className="space-y-1">
              {analysis.recommendations.map((rec, idx) => (
                <li key={idx} className="text-sm text-gray-300 flex items-start gap-2">
                  <span className="text-rift-accent">•</span>
                  {rec}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function RatingBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="text-center">
      <div className="h-2 bg-rift-darker rounded-full overflow-hidden mb-1">
        <div
          className={`h-full bg-${color} transition-all duration-500`}
          style={{ width: `${value}%` }}
        />
      </div>
      <div className="text-xs text-gray-400">{label}</div>
      <div className={`text-sm font-semibold text-${color}`}>{value}%</div>
    </div>
  );
}
