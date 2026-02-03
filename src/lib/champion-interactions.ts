/**
 * Champion Interactions Database
 * Context-driven strategy generation based on:
 * - Pro player patterns
 * - Ally synergies
 * - Enemy-specific counters
 * - Enemy player tendencies (from match history)
 */

import { getChampionStats } from './tournament-db';
import type { PlayerTendencies } from './enemy-tendencies';

// Key abilities that affect interactions
interface AbilityProfile {
  name: string;
  type: 'cc' | 'interrupt' | 'shield' | 'dash' | 'burst' | 'sustain' | 'engage' | 'disengage' | 'execute' | 'invuln' | 'knockback' | 'pull' | 'silence' | 'root' | 'displacement';
  description: string;
  cooldown?: string;
}

interface ChampionProfile {
  role: 'assassin' | 'mage' | 'marksman' | 'fighter' | 'tank' | 'support' | 'enchanter';
  abilities: AbilityProfile[];
  playstyle: string;  // How pros typically play this champ
  spikes: string[];
  teamfightRole: string;
  diveTarget: boolean;
  diveThreat: boolean;
  engager: boolean;
  peeler: boolean;
}

// Synergy definitions: what champs work well together and why
interface SynergyRule {
  ally: string;
  withChampion: string;
  synergy: string;
  tip: string;
}

// Counter definitions: specific ability interactions
interface CounterRule {
  enemy: string;
  ability: string;
  counters: string;  // What it counters
  tip: string;
}

const CHAMPION_DATA: Record<string, ChampionProfile> = {
  'Diana': {
    role: 'assassin',
    abilities: [
      { name: 'E (Lunar Rush)', type: 'dash', description: 'Dash to marked target' },
      { name: 'R (Moonfall)', type: 'engage', description: 'AoE pull + damage' },
    ],
    playstyle: 'Wait for fight to start, then R onto grouped enemies for multi-man pull',
    spikes: ['Level 6', 'Rocketbelt', '2 items'],
    teamfightRole: 'Flank and dive backline, look for multi-man R',
    diveTarget: false,
    diveThreat: true,
    engager: true,
    peeler: false,
  },
  'Ahri': {
    role: 'mage',
    abilities: [
      { name: 'E (Charm)', type: 'cc', description: 'Skillshot charm', cooldown: '12s' },
      { name: 'R (Spirit Rush)', type: 'dash', description: '3 dashes' },
    ],
    playstyle: 'Poke with Q, look for charm picks, use R to reposition',
    spikes: ['Level 6', 'Malignance'],
    teamfightRole: 'Stay at range, look for charm on priority targets',
    diveTarget: true,
    diveThreat: false,
    engager: false,
    peeler: false,
  },
  'Kassadin': {
    role: 'assassin',
    abilities: [
      { name: 'Q (Null Sphere)', type: 'interrupt', description: 'Interrupt + magic shield' },
      { name: 'R (Riftwalk)', type: 'dash', description: 'Low CD blink' },
    ],
    playstyle: 'Farm safely until 16, then take over with R resets',
    spikes: ['Level 6', 'Level 11', 'Level 16', 'Rod of Ages stacked'],
    teamfightRole: 'Wait for cooldowns to be used, then clean up',
    diveTarget: true,
    diveThreat: true,
    engager: false,
    peeler: false,
  },
  'Rakan': {
    role: 'support',
    abilities: [
      { name: 'W (Grand Entrance)', type: 'engage', description: 'Dash + AoE knockup', cooldown: '18s' },
      { name: 'R (The Quickness)', type: 'engage', description: 'AoE charm' },
      { name: 'E (Battle Dance)', type: 'dash', description: 'Dash to ally' },
    ],
    playstyle: 'Look for Flash R+W engage on grouped enemies',
    spikes: ['Level 6', 'Boots'],
    teamfightRole: 'Engage with R+W, peel with E',
    diveTarget: false,
    diveThreat: false,
    engager: true,
    peeler: true,
  },
  'Alistar': {
    role: 'support',
    abilities: [
      { name: 'W (Headbutt)', type: 'knockback', description: 'Targeted knockback' },
      { name: 'Q (Pulverize)', type: 'cc', description: 'AoE knockup' },
      { name: 'R (Unbreakable Will)', type: 'invuln', description: '75% damage reduction' },
    ],
    playstyle: 'W+Q combo to engage, R to tank damage',
    spikes: ['Level 2', 'Level 6'],
    teamfightRole: 'Engage or peel, tank with R',
    diveTarget: false,
    diveThreat: false,
    engager: true,
    peeler: true,
  },
  'Aatrox': {
    role: 'fighter',
    abilities: [
      { name: 'Q (Darkin Blade)', type: 'cc', description: '3 knockups on sweet spots' },
      { name: 'W (Infernal Chains)', type: 'pull', description: 'Skillshot pull-back' },
      { name: 'R (World Ender)', type: 'sustain', description: 'Healing amp + MS' },
    ],
    playstyle: 'Land Q sweet spots for damage and healing, dive backline with R',
    spikes: ['Level 6', 'Eclipse', '2 items'],
    teamfightRole: 'Frontline drain tank, dive backline',
    diveTarget: false,
    diveThreat: true,
    engager: false,
    peeler: false,
  },
  'Renekton': {
    role: 'fighter',
    abilities: [
      { name: 'W (Ruthless Predator)', type: 'cc', description: 'Point-click stun' },
      { name: 'E (Slice and Dice)', type: 'dash', description: 'Double dash' },
    ],
    playstyle: 'Bully lane, dive backline with E+W combo',
    spikes: ['Level 3', 'Level 6', 'BORK'],
    teamfightRole: 'Dive and lock down carries',
    diveTarget: false,
    diveThreat: true,
    engager: false,
    peeler: false,
  },
  'Smolder': {
    role: 'marksman',
    abilities: [
      { name: 'Passive', type: 'burst', description: 'Infinite scaling' },
      { name: 'R', type: 'execute', description: 'Global execute' },
    ],
    playstyle: 'Farm stacks safely, scale to late game',
    spikes: ['25 stacks', '125 stacks', '225 stacks'],
    teamfightRole: 'Stay back, poke with Q, execute with R',
    diveTarget: true,
    diveThreat: false,
    engager: false,
    peeler: false,
  },
  'Kaisa': {
    role: 'marksman',
    abilities: [
      { name: 'R (Killer Instinct)', type: 'dash', description: 'Long dash to marked target + shield' },
      { name: 'E (Supercharge)', type: 'dash', description: 'MS + invis' },
    ],
    playstyle: 'Poke in fights, R to clean up marked targets',
    spikes: ['Q evolve', 'E evolve', '3 items'],
    teamfightRole: 'Wait for marks, R in to assassinate',
    diveTarget: true,
    diveThreat: false,
    engager: false,
    peeler: false,
  },
  'Neeko': {
    role: 'mage',
    abilities: [
      { name: 'R (Pop Blossom)', type: 'cc', description: 'AoE stun after channel' },
      { name: 'E (Tangle-Barbs)', type: 'root', description: 'Root through minions' },
    ],
    playstyle: 'Disguise for surprise R engages',
    spikes: ['Level 6', 'Rocketbelt'],
    teamfightRole: 'Flank for multi-man R',
    diveTarget: true,
    diveThreat: false,
    engager: true,
    peeler: true,
  },
  'Braum': {
    role: 'support',
    abilities: [
      { name: 'E (Unbreakable)', type: 'shield', description: 'Blocks projectiles' },
      { name: 'R (Glacial Fissure)', type: 'cc', description: 'Line knockup' },
      { name: 'Passive', type: 'cc', description: 'Stacks for stun' },
    ],
    playstyle: 'Block key abilities with E, peel for carries',
    spikes: ['Level 6'],
    teamfightRole: 'Peel carries, block projectiles',
    diveTarget: false,
    diveThreat: false,
    engager: false,
    peeler: true,
  },
  'Viktor': {
    role: 'mage',
    abilities: [
      { name: 'W (Gravity Field)', type: 'cc', description: 'Zone stun' },
      { name: 'R (Chaos Storm)', type: 'burst', description: 'Moving AoE damage' },
    ],
    playstyle: 'Zone with W, burst with E+R combo',
    spikes: ['First augment', 'E augment', '3 items'],
    teamfightRole: 'Zone control, burst grouped enemies',
    diveTarget: true,
    diveThreat: false,
    engager: false,
    peeler: true,
  },
  'Syndra': {
    role: 'mage',
    abilities: [
      { name: 'E (Scatter the Weak)', type: 'cc', description: 'Stun with ball push' },
      { name: 'R (Unleashed Power)', type: 'burst', description: 'Point-click burst' },
    ],
    playstyle: 'Poke with Q, look for E stun, oneshot with R',
    spikes: ['Level 6', 'Lost Chapter', '2 items'],
    teamfightRole: 'Stay back, burst priority targets',
    diveTarget: true,
    diveThreat: false,
    engager: false,
    peeler: true,
  },
  'Riven': {
    role: 'fighter',
    abilities: [
      { name: 'W (Ki Burst)', type: 'cc', description: 'AoE stun' },
      { name: 'E (Valor)', type: 'dash', description: 'Dash + shield' },
      { name: 'R (Blade of the Exile)', type: 'execute', description: 'AD steroid + execute' },
    ],
    playstyle: 'Animation cancel combos, all-in with R',
    spikes: ['Level 6', 'Eclipse', '2 items'],
    teamfightRole: 'Flank and burst carries',
    diveTarget: false,
    diveThreat: true,
    engager: false,
    peeler: false,
  },
  'Ambessa': {
    role: 'fighter',
    abilities: [
      { name: 'E', type: 'dash', description: 'Multi-dash' },
      { name: 'R', type: 'engage', description: 'Long range engage' },
    ],
    playstyle: 'Aggressive trades, dive with R',
    spikes: ['Level 6', 'Eclipse'],
    teamfightRole: 'Dive backline',
    diveTarget: false,
    diveThreat: true,
    engager: true,
    peeler: false,
  },
  'JarvanIV': {
    role: 'fighter',
    abilities: [
      { name: 'E+Q (Flag & Drag)', type: 'engage', description: 'Dash + knockup combo' },
      { name: 'R (Cataclysm)', type: 'cc', description: 'Terrain trap, locks down target' },
    ],
    playstyle: 'E+Q for engage, R to lock down priority targets',
    spikes: ['Level 2', 'Level 6', 'Eclipse'],
    teamfightRole: 'Engage with E+Q, trap carries with R',
    diveTarget: false,
    diveThreat: true,
    engager: true,
    peeler: false,
  },
  'Lulu': {
    role: 'enchanter',
    abilities: [
      { name: 'W (Whimsy)', type: 'cc', description: 'Polymorph enemy or buff ally' },
      { name: 'E (Help, Pix!)', type: 'shield', description: 'Shield ally' },
      { name: 'R (Wild Growth)', type: 'cc', description: 'HP + knockup' },
    ],
    playstyle: 'Buff carries, polymorph divers, R for saves',
    spikes: ['Level 6', 'Staff of Flowing Water'],
    teamfightRole: 'Protect carries, polymorph key threats',
    diveTarget: true,
    diveThreat: false,
    engager: false,
    peeler: true,
  },
  'Jayce': {
    role: 'fighter',
    abilities: [
      { name: 'Ranged Q+E', type: 'burst', description: 'Long range poke' },
      { name: 'Melee E', type: 'knockback', description: 'Knockback + damage' },
    ],
    playstyle: 'Poke with ranged Q+E, swap to melee for all-ins',
    spikes: ['Level 1-2', 'Muramana', '2 items'],
    teamfightRole: 'Poke from range, burst isolated targets',
    diveTarget: false,
    diveThreat: true,
    engager: false,
    peeler: false,
  },
  'Ryze': {
    role: 'mage',
    abilities: [
      { name: 'W (Rune Prison)', type: 'root', description: 'Point-click root' },
      { name: 'R (Realm Warp)', type: 'engage', description: 'Team teleport' },
    ],
    playstyle: 'Scale, combo with E+W root, flank with R',
    spikes: ['Rod of Ages', 'Seraph\'s', '3 items'],
    teamfightRole: 'DPS mage, root priority targets, R for flanks',
    diveTarget: true,
    diveThreat: false,
    engager: false,
    peeler: true,
  },
  'Gwen': {
    role: 'fighter',
    abilities: [
      { name: 'W (Hallowed Mist)', type: 'invuln', description: 'Untargetable to outside enemies' },
      { name: 'R (Needlework)', type: 'burst', description: '3-cast damage' },
    ],
    playstyle: 'W to ignore ranged, all-in with Q+R',
    spikes: ['Level 6', 'Nashor\'s Tooth', 'Riftmaker'],
    teamfightRole: 'Dive backline, W to tank cooldowns',
    diveTarget: false,
    diveThreat: true,
    engager: false,
    peeler: false,
  },
  'Jinx': {
    role: 'marksman',
    abilities: [
      { name: 'Passive (Get Excited!)', type: 'burst', description: 'Reset MS on kill' },
      { name: 'E (Flame Chompers)', type: 'cc', description: 'Zone traps' },
      { name: 'R (Super Mega Death Rocket)', type: 'execute', description: 'Global execute' },
    ],
    playstyle: 'Farm safely, get resets in teamfights',
    spikes: ['Level 6', 'IE', '3 items'],
    teamfightRole: 'Stay back, get reset for pentakill mode',
    diveTarget: true,
    diveThreat: false,
    engager: false,
    peeler: false,
  },
  'Thresh': {
    role: 'support',
    abilities: [
      { name: 'Q (Death Sentence)', type: 'cc', description: 'Hook + dash' },
      { name: 'E (Flay)', type: 'displacement', description: 'Knockback/pull' },
      { name: 'W (Dark Passage)', type: 'dash', description: 'Lantern for ally escape' },
    ],
    playstyle: 'Look for hooks, lantern for saves',
    spikes: ['Level 2', 'Level 6'],
    teamfightRole: 'Hook priority targets, peel with E and lantern',
    diveTarget: false,
    diveThreat: false,
    engager: true,
    peeler: true,
  },
  'Nautilus': {
    role: 'support',
    abilities: [
      { name: 'Q (Dredge Line)', type: 'cc', description: 'Hook' },
      { name: 'R (Depth Charge)', type: 'cc', description: 'Point-click knockup' },
      { name: 'Passive', type: 'cc', description: 'Root on AA' },
    ],
    playstyle: 'R for guaranteed engage, layer CC',
    spikes: ['Level 6'],
    teamfightRole: 'Lock down carries with R+Q+passive',
    diveTarget: false,
    diveThreat: false,
    engager: true,
    peeler: true,
  },
  'Leona': {
    role: 'support',
    abilities: [
      { name: 'E (Zenith Blade)', type: 'engage', description: 'Dash + root' },
      { name: 'Q (Shield of Daybreak)', type: 'cc', description: 'Stun' },
      { name: 'R (Solar Flare)', type: 'cc', description: 'AoE stun' },
    ],
    playstyle: 'Hard engage, chain CC',
    spikes: ['Level 2', 'Level 6'],
    teamfightRole: 'Engage and lock down, very tanky',
    diveTarget: false,
    diveThreat: false,
    engager: true,
    peeler: true,
  },
  'Zed': {
    role: 'assassin',
    abilities: [
      { name: 'W (Living Shadow)', type: 'dash', description: 'Shadow + swap' },
      { name: 'R (Death Mark)', type: 'burst', description: 'Untargetable + mark for burst' },
    ],
    playstyle: 'Poke with W+Q, all-in with R on squishy',
    spikes: ['Level 6', 'Youmuu\'s', 'Serylda\'s'],
    teamfightRole: 'Flank and assassinate carries',
    diveTarget: false,
    diveThreat: true,
    engager: false,
    peeler: false,
  },
  'Vi': {
    role: 'fighter',
    abilities: [
      { name: 'Q (Vault Breaker)', type: 'engage', description: 'Charged dash + knockback' },
      { name: 'R (Assault and Battery)', type: 'cc', description: 'Point-click knockup, unstoppable' },
    ],
    playstyle: 'R onto carry, Q follow-up, burst them down',
    spikes: ['Level 6', 'Trinity Force'],
    teamfightRole: 'Dive backline with R, lock down carry',
    diveTarget: false,
    diveThreat: true,
    engager: true,
    peeler: false,
  },
  'Bard': {
    role: 'support',
    abilities: [
      { name: 'Q (Cosmic Binding)', type: 'cc', description: 'Stun if hits 2 targets/wall' },
      { name: 'E (Magical Journey)', type: 'dash', description: 'Team portal through walls' },
      { name: 'R (Tempered Fate)', type: 'invuln', description: 'AoE stasis (friend or foe)' },
    ],
    playstyle: 'Roam for chimes, look for Q stuns, R for picks/saves',
    spikes: ['Level 6', 'Chime stacks'],
    teamfightRole: 'Look for multi-man Q, R to catch or disengage',
    diveTarget: true,
    diveThreat: false,
    engager: false,
    peeler: true,
  },
  'Twitch': {
    role: 'marksman',
    abilities: [
      { name: 'Q (Ambush)', type: 'dash', description: 'Stealth + AS' },
      { name: 'R (Spray and Pray)', type: 'burst', description: 'AoE autos, insane teamfight' },
    ],
    playstyle: 'Flank from stealth, R for AoE destruction',
    spikes: ['Level 6', 'IE', '3 items'],
    teamfightRole: 'Flank from stealth, R into grouped enemies',
    diveTarget: true,
    diveThreat: false,
    engager: false,
    peeler: false,
  },
  'Lee Sin': {
    role: 'fighter',
    abilities: [
      { name: 'Q (Sonic Wave)', type: 'dash', description: 'Skillshot + dash' },
      { name: 'R (Dragon\'s Rage)', type: 'knockback', description: 'Kick + AoE knockup' },
    ],
    playstyle: 'Early ganks, insec kick for picks',
    spikes: ['Level 2', 'Level 6'],
    teamfightRole: 'Kick priority target into team',
    diveTarget: false,
    diveThreat: true,
    engager: true,
    peeler: true,
  },
  'Ezreal': {
    role: 'marksman',
    abilities: [
      { name: 'E (Arcane Shift)', type: 'dash', description: 'Blink' },
      { name: 'R (Trueshot Barrage)', type: 'burst', description: 'Global skillshot' },
    ],
    playstyle: 'Poke with Q, E to safety, scale',
    spikes: ['Sheen', 'Muramana', '3 items'],
    teamfightRole: 'Poke from safety, E away from threats',
    diveTarget: true,
    diveThreat: false,
    engager: false,
    peeler: false,
  },
  'Orianna': {
    role: 'mage',
    abilities: [
      { name: 'R (Command: Shockwave)', type: 'cc', description: 'AoE pull + damage' },
      { name: 'E (Command: Protect)', type: 'shield', description: 'Shield + ball placement' },
    ],
    playstyle: 'Ball on engager, wait for clump, R',
    spikes: ['Level 6', 'Lost Chapter', '2 items'],
    teamfightRole: 'Ball on diver, R when they engage',
    diveTarget: true,
    diveThreat: false,
    engager: false,
    peeler: true,
  },
};

// Synergies between champions
const SYNERGIES: SynergyRule[] = [
  // Engage + Follow-up
  { ally: 'Rakan', withChampion: 'Diana', synergy: 'engage_followup', tip: 'Rakan R+W groups enemies for your R - follow his engage' },
  { ally: 'Alistar', withChampion: 'Diana', synergy: 'engage_followup', tip: 'Alistar W+Q groups enemies - follow up with R' },
  { ally: 'Neeko', withChampion: 'Diana', synergy: 'engage_followup', tip: 'Neeko R stuns for your R follow-up' },
  { ally: 'JarvanIV', withChampion: 'Diana', synergy: 'engage_followup', tip: 'J4 R traps them for your R - follow his ult' },
  { ally: 'JarvanIV', withChampion: 'Ryze', synergy: 'engage_followup', tip: 'J4 R traps them - combo with your root' },
  
  // Peel for carries
  { ally: 'Braum', withChampion: 'Kaisa', synergy: 'peel', tip: 'Braum E blocks projectiles - stay behind him' },
  { ally: 'Braum', withChampion: 'Smolder', synergy: 'peel', tip: 'Braum E blocks projectiles - stay behind him' },
  { ally: 'Braum', withChampion: 'Jinx', synergy: 'peel', tip: 'Braum E blocks projectiles - stay behind him' },
  { ally: 'Alistar', withChampion: 'Kaisa', synergy: 'peel', tip: 'Alistar can W away divers - stay near him' },
  { ally: 'Lulu', withChampion: 'Kaisa', synergy: 'peel', tip: 'Lulu W polymorphs divers, R saves you - play aggressive with her' },
  { ally: 'Lulu', withChampion: 'Jinx', synergy: 'peel', tip: 'Lulu buffs your AS + polymorphs divers - you\'re the win condition' },
  { ally: 'Lulu', withChampion: 'Smolder', synergy: 'peel', tip: 'Lulu keeps you alive to stack - play for late' },
  
  // Dive buddies
  { ally: 'Diana', withChampion: 'Kassadin', synergy: 'dive_together', tip: 'Diana goes first, you clean up after' },
  { ally: 'Rakan', withChampion: 'Kaisa', synergy: 'engage_followup', tip: 'Rakan W marks for your R - follow his engage' },
  { ally: 'JarvanIV', withChampion: 'Gwen', synergy: 'dive_together', tip: 'J4 R traps them with you inside - W and kill' },
  
  // Shield synergies
  { ally: 'Braum', withChampion: 'Diana', synergy: 'shield', tip: 'Braum can E to block CC while you dive' },
  { ally: 'Lulu', withChampion: 'JarvanIV', synergy: 'buff', tip: 'Lulu W speeds you up + R saves you in their team' },
  
  // Zone control
  { ally: 'Viktor', withChampion: 'Diana', synergy: 'zone', tip: 'Viktor W zones enemies together for your R' },
  { ally: 'Viktor', withChampion: 'JarvanIV', synergy: 'zone', tip: 'Drop W in your R arena - guaranteed stun' },
  { ally: 'Ryze', withChampion: 'JarvanIV', synergy: 'combo', tip: 'Ryze R can TP team into your R arena' },
  
  // Jayce synergies
  { ally: 'Jayce', withChampion: 'JarvanIV', synergy: 'poke_engage', tip: 'Poke them down, then J4 engages on low targets' },
];

// Counter interactions between champions
const COUNTERS: CounterRule[] = [
  // Knockbacks counter dashes
  { enemy: 'Alistar', ability: 'W (Headbutt)', counters: 'dashes', tip: 'Alistar W knocks you out mid-dash - bait it before going in' },
  { enemy: 'Rakan', ability: 'W (Grand Entrance)', counters: 'channels', tip: 'Rakan W interrupts channels - wait for him to use it' },
  { enemy: 'Jayce', ability: 'Melee E', counters: 'dashes', tip: 'Jayce E knocks you back - bait it before engaging' },
  
  // CC interrupts engages  
  { enemy: 'Ahri', ability: 'E (Charm)', counters: 'dashes', tip: 'Ahri charm stops you mid-dash - bait it or flank from fog' },
  { enemy: 'Syndra', ability: 'E (Scatter the Weak)', counters: 'dashes', tip: 'Syndra E stuns mid-dash - flank from the side' },
  { enemy: 'Viktor', ability: 'W (Gravity Field)', counters: 'engages', tip: 'Viktor W zones your engage - wait for it to expire' },
  { enemy: 'Neeko', ability: 'E (Tangle-Barbs)', counters: 'dashes', tip: 'Neeko E roots through minions - don\'t dash through wave' },
  { enemy: 'Lulu', ability: 'W (Whimsy)', counters: 'dashes', tip: 'Lulu W polymorphs you mid-engage - bait it or she shuts you down' },
  { enemy: 'Thresh', ability: 'E (Flay)', counters: 'dashes', tip: 'Thresh E interrupts dashes - bait it before going in' },
  { enemy: 'Nautilus', ability: 'R (Depth Charge)', counters: 'dashes', tip: 'Nautilus R is point-click knockup - you cannot dodge it' },
  { enemy: 'Leona', ability: 'E+Q', counters: 'squishies', tip: 'Leona chain CC locks you down - don\'t get hit by E' },
  { enemy: 'Ryze', ability: 'W (Rune Prison)', counters: 'dashes', tip: 'Ryze W is point-click root - you cannot dash through it' },
  
  // Sustain needs grievous
  { enemy: 'Aatrox', ability: 'R (World Ender)', counters: 'burst', tip: 'Aatrox R heals through your burst - get Grievous Wounds' },
  { enemy: 'Gwen', ability: 'Passive', counters: 'burst', tip: 'Gwen heals a lot - consider Grievous Wounds' },
  
  // Invuln/shields
  { enemy: 'Kaisa', ability: 'R (Killer Instinct)', counters: 'burst', tip: 'Kai\'Sa R gives shield - bait it before committing cooldowns' },
  { enemy: 'Gwen', ability: 'W (Hallowed Mist)', counters: 'ranged', tip: 'Gwen W makes her untargetable from outside - walk into it to hit her' },
  { enemy: 'Lulu', ability: 'R (Wild Growth)', counters: 'burst', tip: 'Lulu R saves her carry + knocks you up - burst before she reacts' },
  
  // Point-click threats
  { enemy: 'Renekton', ability: 'W (Ruthless Predator)', counters: 'squishies', tip: 'Renekton W is point-click stun - stay out of his E range' },
  { enemy: 'Syndra', ability: 'R (Unleashed Power)', counters: 'squishies', tip: 'Syndra R is point-click burst - respect her range when low' },
  
  // Engage threats
  { enemy: 'JarvanIV', ability: 'R (Cataclysm)', counters: 'squishies', tip: 'J4 R traps you - save flash or have Galeforce to escape' },
  { enemy: 'JarvanIV', ability: 'E+Q (Flag & Drag)', counters: 'squishies', tip: 'J4 E+Q is fast engage - respect his flash range' },
  { enemy: 'Vi', ability: 'R (Assault and Battery)', counters: 'squishies', tip: 'Vi R is point-click unstoppable - you CANNOT stop it, position safe' },
  { enemy: 'Zed', ability: 'R (Death Mark)', counters: 'squishies', tip: 'Zed R dives you - Zhonya\'s or exhaust when he lands' },
  { enemy: 'Lee Sin', ability: 'R (Dragon\'s Rage)', counters: 'squishies', tip: 'Lee can insec you into his team - stay away from walls' },
  { enemy: 'Bard', ability: 'R (Tempered Fate)', counters: 'engages', tip: 'Bard R can stasis your engage - bait it or wait for CD' },
  { enemy: 'Orianna', ability: 'R (Command: Shockwave)', counters: 'engages', tip: 'Ori ball on their diver - don\'t clump when they engage' },
];

// Enemy info with tendencies
export interface EnemyInfo {
  champion: string;
  tendencies?: PlayerTendencies | null;
}

// Generate context-driven strategy
export function generateContextualStrategy(
  playerChampion: string,
  allyChampions: string[],
  enemyChampions: string[],
  enemyInfos?: EnemyInfo[]  // Optional: includes player tendencies
): {
  proPlaystyle: string;
  keyThreatsToPlayAround: string[];
  allySynergies: string[];
  teamfightPlan: string[];
  winCondition: string;
  avoidThese: string[];
  powerSpikes: string[];
  playerSpecificWarnings: string[];  // NEW: player-specific insights
} {
  const player = CHAMPION_DATA[playerChampion];
  const proStats = getChampionStats(playerChampion);
  
  const result = {
    proPlaystyle: '',
    keyThreatsToPlayAround: [] as string[],
    allySynergies: [] as string[],
    teamfightPlan: [] as string[],
    winCondition: '',
    avoidThese: [] as string[],
    powerSpikes: [] as string[],
    playerSpecificWarnings: [] as string[],
  };

  if (!player) {
    return {
      ...result,
      proPlaystyle: 'Play to your champion\'s strengths',
      winCondition: 'Execute your team\'s win condition',
    };
  }

  // Pro playstyle from data + top players
  if (proStats?.topPlayers && proStats.topPlayers.length > 0) {
    const topPlayer = proStats.topPlayers[0];
    result.proPlaystyle = `${topPlayer.name} (${topPlayer.winRate}% WR on ${playerChampion}): ${player.playstyle}`;
  } else {
    result.proPlaystyle = `Pro pattern: ${player.playstyle}`;
  }

  // Power spikes
  result.powerSpikes = player.spikes;

  // Find ally synergies
  for (const ally of allyChampions) {
    if (ally === playerChampion) continue;
    
    const synergy = SYNERGIES.find(s => 
      s.ally === ally && s.withChampion === playerChampion
    );
    if (synergy) {
      result.allySynergies.push(synergy.tip);
    }

    // Also check reverse
    const reverseSynergy = SYNERGIES.find(s => 
      s.ally === playerChampion && s.withChampion === ally
    );
    if (reverseSynergy) {
      result.allySynergies.push(reverseSynergy.tip);
    }

    // Generic synergies based on roles
    const allyData = CHAMPION_DATA[ally];
    if (allyData) {
      if (player.diveThreat && allyData.engager && !result.allySynergies.some(s => s.includes(ally))) {
        result.allySynergies.push(`${ally} can engage for you - follow their initiation`);
      }
      if (player.diveTarget && allyData.peeler && !result.allySynergies.some(s => s.includes(ally))) {
        result.allySynergies.push(`${ally} can peel for you - stay in their range`);
      }
    }
  }

  // Find enemy counters
  for (const enemy of enemyChampions) {
    const counters = COUNTERS.filter(c => c.enemy === enemy);
    
    for (const counter of counters) {
      // Check if this counter is relevant to player's champion
      const isRelevant = 
        (counter.counters === 'dashes' && player.abilities.some(a => a.type === 'dash' || a.type === 'engage')) ||
        (counter.counters === 'channels' && player.abilities.some(a => a.type === 'engage')) ||
        (counter.counters === 'engages' && (player.diveThreat || player.engager)) ||
        (counter.counters === 'burst' && player.role === 'assassin') ||
        (counter.counters === 'squishies' && player.diveTarget);
      
      if (isRelevant) {
        result.keyThreatsToPlayAround.push(`${enemy} ${counter.ability}: ${counter.tip}`);
      }
    }

    // Generic threats based on enemy type
    const enemyData = CHAMPION_DATA[enemy];
    if (enemyData) {
      if (player.diveTarget && enemyData.diveThreat && !result.avoidThese.some(s => s.includes(enemy))) {
        result.avoidThese.push(`${enemy} wants to dive you - track their position`);
      }
    }
  }

  // Teamfight plan based on allies and enemies
  result.teamfightPlan.push(player.teamfightRole);
  
  // Add context based on team comps (exclude player from ally list)
  const otherAllies = allyChampions.filter(a => a !== playerChampion);
  const allyEngagers = otherAllies.filter(a => CHAMPION_DATA[a]?.engager);
  const enemyPeelers = enemyChampions.filter(e => CHAMPION_DATA[e]?.peeler);
  
  if (player.diveThreat && !player.engager && allyEngagers.length > 0) {
    const engager = allyEngagers[0];
    result.teamfightPlan.push(`Wait for ${engager} to engage before diving`);
  } else if (player.engager && otherAllies.some(a => CHAMPION_DATA[a]?.diveThreat)) {
    const diver = otherAllies.find(a => CHAMPION_DATA[a]?.diveThreat);
    result.teamfightPlan.push(`You engage first - ${diver} follows up`);
  }
  
  if (player.diveThreat && enemyPeelers.length > 0) {
    result.teamfightPlan.push(`Enemy has peel (${enemyPeelers.join(', ')}) - flank to avoid it`);
  }

  // Win condition based on scaling
  const enemyScalers = enemyChampions.filter(e => {
    const data = CHAMPION_DATA[e];
    return data?.spikes.some(s => s.toLowerCase().includes('level 16') || s.toLowerCase().includes('225') || s.toLowerCase().includes('3 item'));
  });
  
  const allyScalers = allyChampions.filter(a => {
    const data = CHAMPION_DATA[a];
    return data?.spikes.some(s => s.toLowerCase().includes('level 16') || s.toLowerCase().includes('225') || s.toLowerCase().includes('3 item'));
  });

  if (enemyScalers.length > allyScalers.length) {
    result.winCondition = `Enemy outscales (${enemyScalers.join(', ')}) - force fights before 25 min`;
  } else if (allyScalers.length > enemyScalers.length) {
    result.winCondition = `You outscale (${allyScalers.join(', ')}) - play safe, scale to win`;
  } else {
    result.winCondition = 'Even scaling - win through better teamfight execution';
  }

  // Player-specific warnings from tendencies
  if (enemyInfos && enemyInfos.length > 0) {
    for (const enemy of enemyInfos) {
      const t = enemy.tendencies;
      if (!t) continue;
      
      // Aggression warnings
      if (t.playstyle.aggression === 'hyper-aggressive') {
        result.playerSpecificWarnings.push(
          `⚠️ ${enemy.champion} player is HYPER-AGGRESSIVE (${t.playstyle.aggressionScore}/100) - expect early all-ins`
        );
      } else if (t.playstyle.aggression === 'aggressive' && t.playstyle.earlyGameOriented) {
        result.playerSpecificWarnings.push(
          `⚠️ ${enemy.champion} player plays aggressive early - respect their level 2-3`
        );
      }
      
      // One-trick warning
      if (t.oneTricker) {
        result.playerSpecificWarnings.push(
          `🎯 ${enemy.champion} is a ONE-TRICK (${t.championPool[0]?.games || '?'} games, ${t.championPool[0]?.winRate || '?'}% WR) - they know all the matchups`
        );
      }
      
      // Recent form
      if (t.performance.recentForm === 'on-fire') {
        result.playerSpecificWarnings.push(
          `🔥 ${enemy.champion} player ON FIRE - ${t.performance.winStreak} game win streak`
        );
      } else if (t.performance.tilted) {
        result.playerSpecificWarnings.push(
          `😤 ${enemy.champion} player might be TILTED - ${t.performance.lossStreak} losses, high deaths`
        );
      }
      
      // Specific patterns
      for (const warning of t.warnings.slice(0, 2)) {
        result.playerSpecificWarnings.push(`${enemy.champion}: ${warning}`);
      }
    }
  }

  // Dedupe and limit
  result.keyThreatsToPlayAround = [...new Set(result.keyThreatsToPlayAround)].slice(0, 4);
  result.allySynergies = [...new Set(result.allySynergies)].slice(0, 3);
  result.teamfightPlan = [...new Set(result.teamfightPlan)].slice(0, 3);
  result.avoidThese = [...new Set(result.avoidThese)].slice(0, 3);
  result.playerSpecificWarnings = [...new Set(result.playerSpecificWarnings)].slice(0, 5);

  return result;
}

export function getChampionProfile(champion: string): ChampionProfile | null {
  return CHAMPION_DATA[champion] || null;
}

export function hasChampionData(champion: string): boolean {
  return champion in CHAMPION_DATA;
}
