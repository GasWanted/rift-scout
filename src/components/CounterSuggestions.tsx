'use client';

import Image from 'next/image';
import { DDRAGON_VERSION } from '@/lib/types';

interface CounterSuggestionsProps {
  opponentChampion: string;
  opponentRole?: string;
}

// Counter data - maps champions to their counters with reasons
const COUNTER_DATA: Record<string, { counters: Array<{ champion: string; reason: string; winRate?: number }> }> = {
  // Top Lane
  'Darius': {
    counters: [
      { champion: 'Vayne', reason: 'Kites him easily, % max HP true damage shreds him', winRate: 54 },
      { champion: 'Quinn', reason: 'Strong poke, can disengage his all-ins', winRate: 53 },
      { champion: 'Kayle', reason: 'Outscales hard, can survive with R', winRate: 52 },
    ]
  },
  'Garen': {
    counters: [
      { champion: 'Vayne', reason: 'Kites easily, true damage ignores his W', winRate: 55 },
      { champion: 'Teemo', reason: 'Blinds his key ability, constant poke', winRate: 53 },
      { champion: 'Kayle', reason: 'Outscales massively, can survive ult with R', winRate: 52 },
    ]
  },
  'Mordekaiser': {
    counters: [
      { champion: 'Fiora', reason: 'Can parry his abilities, % HP true damage', winRate: 54 },
      { champion: 'Vayne', reason: 'Condemn interrupts, kites in Death Realm', winRate: 53 },
      { champion: 'Gangplank', reason: 'W removes his passive, poke from range', winRate: 52 },
    ]
  },
  // Mid Lane
  'Zed': {
    counters: [
      { champion: 'Malzahar', reason: 'R suppresses during his ult, passive blocks burst', winRate: 54 },
      { champion: 'Lissandra', reason: 'Self-R when he ults, roots him in place', winRate: 53 },
      { champion: 'Neeko', reason: 'Clone confuses combos, strong CC', winRate: 51 },
    ]
  },
  'Yasuo': {
    counters: [
      { champion: 'Renekton', reason: 'Strong early trades, W breaks shield', winRate: 55 },
      { champion: 'Malzahar', reason: 'R goes through windwall, suppresses', winRate: 53 },
      { champion: 'Annie', reason: 'Point-click stun, burst through shield', winRate: 52 },
    ]
  },
  'Ahri': {
    counters: [
      { champion: 'Kassadin', reason: 'Magic shield, outscales hard', winRate: 54 },
      { champion: 'Fizz', reason: 'Dodges charm with E, high burst', winRate: 53 },
      { champion: 'Annie', reason: 'Point-click stun before she can ult', winRate: 51 },
    ]
  },
  // ADC
  'Jinx': {
    counters: [
      { champion: 'Draven', reason: 'Wins early trades hard, snowballs', winRate: 54 },
      { champion: 'Lucian', reason: 'Strong early pressure, mobile', winRate: 53 },
      { champion: 'Tristana', reason: 'All-in potential, jump resets', winRate: 52 },
    ]
  },
  'Kaisa': {
    counters: [
      { champion: 'Caitlyn', reason: 'Outranges, denies farm early', winRate: 53 },
      { champion: 'Draven', reason: 'Wins trades before she scales', winRate: 52 },
      { champion: 'MissFortune', reason: 'Strong laning, ult zones her', winRate: 51 },
    ]
  },
  // Support
  'Thresh': {
    counters: [
      { champion: 'Morgana', reason: 'Black Shield blocks hook', winRate: 54 },
      { champion: 'Lulu', reason: 'Polymorph cancels engage, shields', winRate: 52 },
      { champion: 'Karma', reason: 'Pokes from range, speed boost to dodge', winRate: 51 },
    ]
  },
  'Leona': {
    counters: [
      { champion: 'Morgana', reason: 'Black Shield negates all CC', winRate: 56 },
      { champion: 'Janna', reason: 'Disengage with Q and R', winRate: 53 },
      { champion: 'Braum', reason: 'Shield blocks stun, can match engage', winRate: 52 },
    ]
  },
  // Jungle
  'LeeSin': {
    counters: [
      { champion: 'Warwick', reason: 'Sustain, damage reduction, suppresses', winRate: 53 },
      { champion: 'Rammus', reason: 'Thornmail effect, taunts during combo', winRate: 52 },
      { champion: 'Volibear', reason: 'Strong dueling, tower dives', winRate: 51 },
    ]
  },
  'Khazix': {
    counters: [
      { champion: 'Warwick', reason: 'Senses low HP, strong 1v1', winRate: 54 },
      { champion: 'Rammus', reason: 'Taunts during leap, returns damage', winRate: 53 },
      { champion: 'Elise', reason: 'Rappel dodges isolation, cocoon', winRate: 51 },
    ]
  },
};

// General tips based on champion class
const CLASS_TIPS: Record<string, string[]> = {
  assassin: [
    'Group with teammates to prevent isolation picks',
    'Ward jungle paths and flanks',
    'Consider Zhonyas or GA for carry protection',
    'Save CC abilities to interrupt their combo',
  ],
  tank: [
    'Build armor/magic pen to deal with their durability',
    'Focus on kiting rather than burst damage',
    'Consider Blade of the Ruined King or Liandries',
    'Avoid extended fights if they have sustain',
  ],
  mage: [
    'Respect their burst range',
    'Build Magic Resist items',
    'Look for flanks when their abilities are on cooldown',
    'Consider Hexdrinker or Banshees Veil',
  ],
  marksman: [
    'Dive them in teamfights when possible',
    'Zone them from objectives',
    'Punish their weak early game',
    'Watch for their support peeling',
  ],
  support: [
    'Target them or their ADC in fights',
    'Track their key cooldowns (hooks, shields)',
    'Ward against roams',
    'Punish when their abilities miss',
  ],
};

function getChampionIconUrl(championName: string): string {
  const normalized = championName.replace(/[^a-zA-Z]/g, '');
  return `https://ddragon.leagueoflegends.com/cdn/${DDRAGON_VERSION}/img/champion/${normalized}.png`;
}

function normalizeChampionName(name: string): string {
  return name.replace(/[^a-zA-Z]/g, '');
}

function getCountersForChampion(championName: string): Array<{ champion: string; reason: string; winRate?: number }> {
  const normalized = normalizeChampionName(championName);
  for (const [key, data] of Object.entries(COUNTER_DATA)) {
    if (normalizeChampionName(key) === normalized) {
      return data.counters;
    }
  }
  return [];
}

export default function CounterSuggestions({ opponentChampion, opponentRole }: CounterSuggestionsProps) {
  const counters = getCountersForChampion(opponentChampion);
  const classTips = opponentRole ? CLASS_TIPS[opponentRole.toLowerCase()] || [] : [];

  if (counters.length === 0 && classTips.length === 0) {
    return null;
  }

  return (
    <div className="bg-rift-card border border-rift-border rounded-lg p-4 animate-fade-in">
      <h4 className="text-sm font-semibold text-rift-accent mb-3 flex items-center gap-2">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
        </svg>
        Counter Picks for {opponentChampion}
      </h4>

      {counters.length > 0 && (
        <div className="space-y-2 mb-4">
          {counters.map((counter, idx) => (
            <div
              key={counter.champion}
              className="flex items-center gap-3 p-2 bg-rift-darker rounded-lg hover:bg-rift-darker/80 transition-colors"
            >
              <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-rift-border">
                <Image
                  src={getChampionIconUrl(counter.champion)}
                  alt={counter.champion}
                  width={40}
                  height={40}
                  className="object-cover"
                  unoptimized
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-white font-medium">{counter.champion}</span>
                  {counter.winRate && (
                    <span className="text-xs text-rift-green">{counter.winRate}% WR</span>
                  )}
                </div>
                <p className="text-xs text-gray-400 line-clamp-1">{counter.reason}</p>
              </div>
              <div className="text-rift-green text-xs font-medium">
                #{idx + 1}
              </div>
            </div>
          ))}
        </div>
      )}

      {classTips.length > 0 && (
        <div className="pt-3 border-t border-rift-border">
          <h5 className="text-xs text-gray-400 mb-2">General Tips vs {opponentRole}</h5>
          <ul className="space-y-1">
            {classTips.slice(0, 3).map((tip, idx) => (
              <li key={idx} className="text-xs text-gray-300 flex items-start gap-2">
                <span className="text-rift-accent">•</span>
                {tip}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
