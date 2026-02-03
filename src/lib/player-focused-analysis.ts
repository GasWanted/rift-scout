/**
 * Player-Focused Analysis v2
 * Generates SPECIFIC, ACTIONABLE advice based on actual data
 * No generic bullshit like "play for picks" or "don't die"
 */

import { getChampionStats, getMatchups } from './tournament-db';
import { PlayerTendencies } from './enemy-tendencies';
import { PlayerChampionProfile } from './player-champion-profile';

interface ChampionData {
  role: 'assassin' | 'mage' | 'marksman' | 'fighter' | 'tank' | 'support' | 'unknown';
  damageType: 'physical' | 'magic' | 'hybrid' | 'true';
  mobility: 'immobile' | 'low' | 'medium' | 'high';
  cc: string[];
  keyAbility: string;
  spikes: string[];
  teamfightJob: string;
  weaknesses: string[];
  counterplay: string;
}

// Extensive champion database - enough to cover most games
const CHAMPION_DATA: Record<string, ChampionData> = {
  // ASSASSINS
  'Khazix': { role: 'assassin', damageType: 'physical', mobility: 'high', cc: ['Slow (W)'], keyAbility: 'Isolated Q', spikes: ['Level 6', 'Duskblade'], teamfightJob: 'Delete isolated targets', weaknesses: ['Grouped enemies', 'Pink wards', 'Early invades'], counterplay: 'Group up, never be isolated' },
  'Zed': { role: 'assassin', damageType: 'physical', mobility: 'high', cc: [], keyAbility: 'W shadow swap', spikes: ['Level 6', 'Duskblade'], teamfightJob: 'Oneshot ADC', weaknesses: ['Zhonyas', 'Exhaust', 'CC when ulting'], counterplay: 'Zhonyas his R, exhaust after he lands' },
  'Talon': { role: 'assassin', damageType: 'physical', mobility: 'high', cc: [], keyAbility: 'Wall hop roams', spikes: ['Level 2', 'Tiamat'], teamfightJob: 'Flank and burst', weaknesses: ['Early dueling', 'Vision on walls'], counterplay: 'Ward his wall paths, fight him early' },
  'Akali': { role: 'assassin', damageType: 'magic', mobility: 'high', cc: [], keyAbility: 'Shroud (W)', spikes: ['Level 6', 'Rocketbelt'], teamfightJob: 'Dive backline', weaknesses: ['True sight', 'CC chains', 'Pre-6'], counterplay: 'Pink ward shroud, chain CC her' },
  'Katarina': { role: 'assassin', damageType: 'magic', mobility: 'high', cc: [], keyAbility: 'Dagger resets', spikes: ['Level 6', 'Nashor'], teamfightJob: 'Reset teamfight', weaknesses: ['Hard CC', 'Displacement', 'Focus fire'], counterplay: 'Save one CC for her R, she dies instantly' },
  'Fizz': { role: 'assassin', damageType: 'magic', mobility: 'high', cc: ['Knockup (R)'], keyAbility: 'E untargetable', spikes: ['Level 6', 'Rocketbelt'], teamfightJob: 'Fish and burst', weaknesses: ['Long E cooldown', 'Pre-3'], counterplay: 'Punish when E is down (16s CD early)' },
  'Leblanc': { role: 'assassin', damageType: 'magic', mobility: 'high', cc: ['Root (E)'], keyAbility: 'W dash burst', spikes: ['Level 3', 'Lost Chapter'], teamfightJob: 'Pick squishies', weaknesses: ['Magic resist', 'W is her escape too'], counterplay: 'Rush MR, she cant kill AND escape' },
  'Evelynn': { role: 'assassin', damageType: 'magic', mobility: 'medium', cc: ['Charm (W)'], keyAbility: 'Perma stealth post-6', spikes: ['Level 6', 'Rocketbelt'], teamfightJob: 'Flank from stealth', weaknesses: ['Pink wards', 'Pre-6 useless', 'No frontline access'], counterplay: 'Pink wards everywhere, invade pre-6' },
  'Rengar': { role: 'assassin', damageType: 'physical', mobility: 'medium', cc: ['Root (empowered E)'], keyAbility: 'Bush leap', spikes: ['Level 6', 'Duskblade'], teamfightJob: 'Oneshot from R', weaknesses: ['No bushes', 'Grouped team', 'Exhaust'], counterplay: 'Group when you hear R, exhaust him' },
  'Qiyana': { role: 'assassin', damageType: 'physical', mobility: 'high', cc: ['Stun (R)'], keyAbility: 'Element swap burst', spikes: ['Level 3', 'Duskblade'], teamfightJob: 'R into wall for AOE', weaknesses: ['Extended fights', 'No grass element'], counterplay: 'Dont fight near walls, extend trades' },
  'Diana': { role: 'assassin', damageType: 'magic', mobility: 'medium', cc: ['Pull (R)'], keyAbility: 'R pull into team', spikes: ['Level 6', 'Rocketbelt'], teamfightJob: 'Dive and Zhonyas', weaknesses: ['Spread out', 'Burst before Zhonyas'], counterplay: 'Dont clump, burst her before Zhonyas' },
  
  // MAGES
  'Syndra': { role: 'mage', damageType: 'magic', mobility: 'immobile', cc: ['Stun (E)'], keyAbility: 'Point-click R burst', spikes: ['Level 6', 'Lost Chapter'], teamfightJob: 'Delete priority target', weaknesses: ['Mobile assassins', 'All-in'], counterplay: 'Dive her, she cant escape' },
  'Ahri': { role: 'mage', damageType: 'magic', mobility: 'high', cc: ['Charm (E)'], keyAbility: 'Charm picks', spikes: ['Level 6', 'Malignance'], teamfightJob: 'Pick with charm', weaknesses: ['Tanks block charm', 'Useless without E'], counterplay: 'Frontline blocks charm, she does nothing' },
  'Orianna': { role: 'mage', damageType: 'magic', mobility: 'immobile', cc: ['Pull/Slow (R)'], keyAbility: 'Ball control R', spikes: ['Level 6', 'Lost Chapter'], teamfightJob: 'Multi-person R', weaknesses: ['Assassin dive', 'Ball is visible'], counterplay: 'Dive her, track ball position' },
  'Viktor': { role: 'mage', damageType: 'magic', mobility: 'immobile', cc: ['Stun (W)'], keyAbility: 'E laser poke', spikes: ['First augment', '2 items'], teamfightJob: 'Zone with W, laser everything', weaknesses: ['Pre-augment weak', 'Immobile'], counterplay: 'Punish before first augment, hes useless' },
  'Veigar': { role: 'mage', damageType: 'magic', mobility: 'immobile', cc: ['Cage stun (E)'], keyAbility: 'Infinite scaling R', spikes: ['Level 6', 'Rabadons'], teamfightJob: 'Cage + oneshot', weaknesses: ['Mobile champs', 'Long CD cage', 'Pre-scaling'], counterplay: 'Dash through cage, punish early' },
  'Lux': { role: 'mage', damageType: 'magic', mobility: 'immobile', cc: ['Root (Q)'], keyAbility: 'Q root into combo', spikes: ['Level 6', 'Lost Chapter'], teamfightJob: 'Catch with Q, burst', weaknesses: ['Q is slow', 'Easy to dodge', 'No mobility'], counterplay: 'Sidestep Q, run her down' },
  'Xerath': { role: 'mage', damageType: 'magic', mobility: 'immobile', cc: ['Stun (E)'], keyAbility: 'Long range poke', spikes: ['Lost Chapter', '2 items'], teamfightJob: 'Poke from distance', weaknesses: ['Gap closers', 'All skillshots'], counterplay: 'Gap close on him, he cant escape' },
  'Azir': { role: 'mage', damageType: 'magic', mobility: 'medium', cc: ['Knockback (R)'], keyAbility: 'Soldier DPS', spikes: ['Nashor', '3 items'], teamfightJob: 'Sustained DPS, shuffle engage', weaknesses: ['Early game trash', 'Hard to play'], counterplay: 'Punish early, he needs 3 items' },
  'Cassiopeia': { role: 'mage', damageType: 'magic', mobility: 'low', cc: ['Stun if facing (R)'], keyAbility: 'E spam DPS', spikes: ['Tear stacked', '2 items'], teamfightJob: 'Melt frontline, R for disengage', weaknesses: ['Turn around for R', 'Kite-reliant'], counterplay: 'Turn away from R, burst her down' },
  'Anivia': { role: 'mage', damageType: 'magic', mobility: 'immobile', cc: ['Stun (Q)', 'Wall (W)'], keyAbility: 'Egg passive', spikes: ['Level 6', 'Tear stacked'], teamfightJob: 'Zone with R, wall off escapes', weaknesses: ['Pre-6', 'Kill egg fast'], counterplay: 'Kill egg immediately, she respawns' },
  'Malzahar': { role: 'mage', damageType: 'magic', mobility: 'immobile', cc: ['Suppress (R)'], keyAbility: 'Point-click R suppress', spikes: ['Level 6', 'Rylai'], teamfightJob: 'R priority target', weaknesses: ['QSS', 'Can only R one person'], counterplay: 'QSS his R, hes useless after' },
  
  // MARKSMEN
  'Jinx': { role: 'marksman', damageType: 'physical', mobility: 'immobile', cc: ['Root (E)', 'Slow (W)'], keyAbility: 'Reset passive', spikes: ['IE', '3 items'], teamfightJob: 'Get one kill, chain resets', weaknesses: ['No mobility', 'Weak early', 'Dive her'], counterplay: 'Dive her early, she cant escape' },
  'Kaisa': { role: 'marksman', damageType: 'hybrid', mobility: 'medium', cc: [], keyAbility: 'R to isolated target', spikes: ['Q evolve', 'E evolve'], teamfightJob: 'Clean up with R', weaknesses: ['Pre-evolve weak', 'Short range'], counterplay: 'Punish before Q evolve, shes weak' },
  'Vayne': { role: 'marksman', damageType: 'true', mobility: 'medium', cc: ['Stun (E into wall)'], keyAbility: 'W true damage', spikes: ['Bork', '2 items'], teamfightJob: 'Melt tanks, kite', weaknesses: ['Short range', 'Weak lane', 'CC'], counterplay: 'Abuse her weak lane, CC her in fights' },
  'Caitlyn': { role: 'marksman', damageType: 'physical', mobility: 'low', cc: ['Root (W)'], keyAbility: 'Trap control, long range', spikes: ['IE', '3 items'], teamfightJob: 'Siege, headshot poke', weaknesses: ['Mid-game dip', 'Mobile divers'], counterplay: 'All-in mid game when shes weakest' },
  'Ezreal': { role: 'marksman', damageType: 'physical', mobility: 'high', cc: [], keyAbility: 'E blink safety', spikes: ['Sheen', 'Muramana'], teamfightJob: 'Safe poke, kite', weaknesses: ['Skillshot reliant', 'Less DPS than crit ADCs'], counterplay: 'Dodge Q, out-DPS him late' },
  'Draven': { role: 'marksman', damageType: 'physical', mobility: 'low', cc: ['Displacement (E)'], keyAbility: 'Axe catching = damage', spikes: ['BF sword', 'Passive stacks'], teamfightJob: 'Early stomp, cash passive', weaknesses: ['Punish axe catches', 'Falls off'], counterplay: 'Target where axes land, he loses DPS' },
  'Jhin': { role: 'marksman', damageType: 'physical', mobility: 'medium', cc: ['Root (W)'], keyAbility: '4th shot execute', spikes: ['IE', '3 items'], teamfightJob: 'R for picks, 4th shot crits', weaknesses: ['Reload timing', 'Immobile while R'], counterplay: 'Engage during reload or when hes R-ing' },
  'Aphelios': { role: 'marksman', damageType: 'physical', mobility: 'immobile', cc: ['Root (Gravitum Q)'], keyAbility: 'Weapon combos', spikes: ['IE', '3 items'], teamfightJob: 'AOE with Infernum R', weaknesses: ['Complex kit', 'Weapon dependent'], counterplay: 'Fight when he has bad weapons (white/purple)' },
  'Lucian': { role: 'marksman', damageType: 'physical', mobility: 'high', cc: [], keyAbility: 'Dash passive burst', spikes: ['Level 2', 'Essence Reaver'], teamfightJob: 'Short trades, burst squishies', weaknesses: ['Short range', 'Falls off hard'], counterplay: 'Outscale him, hes useless late' },
  'Samira': { role: 'marksman', damageType: 'physical', mobility: 'high', cc: [], keyAbility: 'S-rank R', spikes: ['Level 6', 'Collector'], teamfightJob: 'Stack S, R pentakill', weaknesses: ['Hard CC stops R', 'Needs resets'], counterplay: 'Save CC for her R, she needs it to deal damage' },
  'Tristana': { role: 'marksman', damageType: 'physical', mobility: 'medium', cc: ['Knockback (R)'], keyAbility: 'W reset on kill', spikes: ['Level 2', 'IE'], teamfightJob: 'Jump resets, melt towers', weaknesses: ['W is escape AND damage'], counterplay: 'Bait W aggro, she has no escape then' },
  'Ashe': { role: 'marksman', damageType: 'physical', mobility: 'immobile', cc: ['Slow (passive)', 'Stun (R)'], keyAbility: 'Global R engage', spikes: ['Level 6', 'Kraken'], teamfightJob: 'R engage, permaslow', weaknesses: ['Zero mobility', 'Easy to dive'], counterplay: 'Dive her, she literally cannot escape' },
  'MissFortune': { role: 'marksman', damageType: 'physical', mobility: 'immobile', cc: ['Slow (E)'], keyAbility: 'R channel damage', spikes: ['Level 6', 'Collector'], teamfightJob: 'R into clumped enemies', weaknesses: ['R is interruptible', 'Immobile'], counterplay: 'Interrupt her R, dive her' },
  'Xayah': { role: 'marksman', damageType: 'physical', mobility: 'low', cc: ['Root (E)'], keyAbility: 'R untargetable', spikes: ['Level 6', 'Navori'], teamfightJob: 'Feather root, R safety', weaknesses: ['Feather positioning', 'Short range'], counterplay: 'Dont stand in feather line, bait R then engage' },
  'Kalista': { role: 'marksman', damageType: 'physical', mobility: 'high', cc: ['Knockup (R)'], keyAbility: 'Hop kiting', spikes: ['Bork', 'Level 6'], teamfightJob: 'Rend execute, R engage', weaknesses: ['Needs support nearby', 'Grounded = dead'], counterplay: 'Ground effects kill her (Cass W, Singed W)' },
  'Zeri': { role: 'marksman', damageType: 'physical', mobility: 'high', cc: ['Slow (W)'], keyAbility: 'E through walls', spikes: ['Trinity', '3 items'], teamfightJob: 'Kite forever with R MS', weaknesses: ['Low damage early', 'R needs stacks'], counterplay: 'Burst her before R stacks, shes squishy' },
  'Varus': { role: 'marksman', damageType: 'hybrid', mobility: 'immobile', cc: ['Root (R)'], keyAbility: 'R catches, Q poke', spikes: ['Level 6', 'Lethality items'], teamfightJob: 'R engage, Q snipe', weaknesses: ['Immobile', 'R spreads so dont clump'], counterplay: 'Spread out vs R, dive him' },
  'Kogmaw': { role: 'marksman', damageType: 'hybrid', mobility: 'immobile', cc: ['Slow (E)'], keyAbility: 'W melts tanks', spikes: ['Guinsoo', '3 items'], teamfightJob: 'Shred everything with W', weaknesses: ['Zero mobility', 'W has downtime'], counterplay: 'All-in when W is down, hes paper' },
  'Twitch': { role: 'marksman', damageType: 'physical', mobility: 'low', cc: [], keyAbility: 'Stealth flank', spikes: ['Level 6', 'IE'], teamfightJob: 'Flank, R through whole team', weaknesses: ['Pink wards', 'Squishy', 'Short range without R'], counterplay: 'Pink ward flanks, burst him' },
  
  // FIGHTERS
  'Aatrox': { role: 'fighter', damageType: 'physical', mobility: 'medium', cc: ['Knockup (Q)'], keyAbility: 'Q sweetspots', spikes: ['Level 3', 'Eclipse'], teamfightJob: 'Drain tank, dive backline', weaknesses: ['Grievous wounds', 'Miss sweetspots = no damage'], counterplay: 'Grievous wounds, sidestep Qs' },
  'Mordekaiser': { role: 'fighter', damageType: 'magic', mobility: 'immobile', cc: ['Pull (E)', 'R isolation'], keyAbility: 'R stat-check', spikes: ['Level 6', 'Riftmaker'], teamfightJob: 'R their carry', weaknesses: ['QSS breaks R', 'Kited easily'], counterplay: 'QSS his R, kite him' },
  'Darius': { role: 'fighter', damageType: 'physical', mobility: 'low', cc: ['Pull (E)'], keyAbility: '5 stack R execute', spikes: ['Level 6', 'Trinity'], teamfightJob: 'Get 5 stacks, R resets', weaknesses: ['Kited', 'Needs 5 stacks'], counterplay: 'Kite him, never let him stack passive' },
  'Garen': { role: 'fighter', damageType: 'hybrid', mobility: 'low', cc: ['Silence (Q)'], keyAbility: 'Villain R execute', spikes: ['Level 6', 'Stridebreaker'], teamfightJob: 'Run at villain, R execute', weaknesses: ['Kited', 'Predictable'], counterplay: 'Kite him, hes simple' },
  'Sett': { role: 'fighter', damageType: 'physical', mobility: 'low', cc: ['Stun (E)', 'Suppress (R)'], keyAbility: 'W true damage', spikes: ['Level 6', 'Bork'], teamfightJob: 'R carry into team, W nuke', weaknesses: ['W is telegraphed', 'Kited'], counterplay: 'Sidestep W center, kite him' },
  'Camille': { role: 'fighter', damageType: 'true', mobility: 'high', cc: ['Stun (E)', 'R trap'], keyAbility: 'E engage, R lockdown', spikes: ['Level 6', 'Trinity'], teamfightJob: 'R isolate carry', weaknesses: ['E is only escape', 'Squishy for fighter'], counterplay: 'Bait E, she cant escape after' },
  'Fiora': { role: 'fighter', damageType: 'true', mobility: 'medium', cc: ['Stun (W riposte)'], keyAbility: 'W blocks EVERYTHING', spikes: ['Level 6', 'Trinity'], teamfightJob: 'Split push, duel anyone', weaknesses: ['Teamfights bad', 'Bait W then CC'], counterplay: 'Bait W, then CC her. Dont let her split' },
  'Irelia': { role: 'fighter', damageType: 'physical', mobility: 'high', cc: ['Stun (E)'], keyAbility: 'Q reset dashes', spikes: ['Bork', 'Level 9'], teamfightJob: 'Dive backline, Q resets', weaknesses: ['Needs minions for Q', 'CC chains'], counterplay: 'Fight her away from minions, chain CC' },
  'Jax': { role: 'fighter', damageType: 'hybrid', mobility: 'medium', cc: ['Stun (E)'], keyAbility: 'E dodges all autos', spikes: ['Level 6', 'Trinity'], teamfightJob: 'Dive, E blocks ADC', weaknesses: ['E has long CD', 'Weak early'], counterplay: 'Ability damage ignores E, punish early' },
  'Riven': { role: 'fighter', damageType: 'physical', mobility: 'high', cc: ['Stun (W)', 'Knockup (Q3)'], keyAbility: 'Animation cancels', spikes: ['Level 6', 'Eclipse'], teamfightJob: 'Flash engage, burst squishies', weaknesses: ['High skill cap', 'Falls behind = useless'], counterplay: 'Punish early, respect flash R range' },
  'Renekton': { role: 'fighter', damageType: 'physical', mobility: 'medium', cc: ['Stun (W)'], keyAbility: 'Empowered W stun', spikes: ['Level 3', 'Level 6'], teamfightJob: 'Dive, stun priority', weaknesses: ['Falls off hard', 'Fury dependent'], counterplay: 'Survive early, outscale him' },
  'Tryndamere': { role: 'fighter', damageType: 'physical', mobility: 'medium', cc: ['Slow (W)'], keyAbility: 'R cant die for 5s', spikes: ['Level 6', 'Navori'], teamfightJob: 'Split push, R to dive', weaknesses: ['Kited', 'CC during R = wasted R'], counterplay: 'Kite and CC during R, he does nothing' },
  'Yasuo': { role: 'fighter', damageType: 'physical', mobility: 'high', cc: ['Knockup (Q3)'], keyAbility: 'Windwall blocks projectiles', spikes: ['Level 6', 'IE'], teamfightJob: 'R off ally knockup', weaknesses: ['Windwall has CD', 'Targeted CC'], counterplay: 'Point-click CC ignores windwall' },
  'Yone': { role: 'fighter', damageType: 'hybrid', mobility: 'high', cc: ['Knockup (Q3, R)'], keyAbility: 'E return = free escape', spikes: ['Level 6', 'IE'], teamfightJob: 'E in, burst, E out', weaknesses: ['E return is predictable', 'Weak early'], counterplay: 'Punish early, CC his E return point' },
  'Gwen': { role: 'fighter', damageType: 'magic', mobility: 'low', cc: [], keyAbility: 'W untargetable zone', spikes: ['Level 6', 'Riftmaker'], teamfightJob: 'W zone, shred with Q', weaknesses: ['No CC', 'Melee only damage'], counterplay: 'Walk out of W, reengage when it ends' },
  'Wukong': { role: 'fighter', damageType: 'physical', mobility: 'medium', cc: ['Knockup (R)'], keyAbility: 'Clone bait, double R', spikes: ['Level 6', 'Trinity'], teamfightJob: 'Multi-person R knockup', weaknesses: ['Clone is obvious if you watch'], counterplay: 'Real Wukong moves slightly when cloning' },
  'JarvanIV': { role: 'fighter', damageType: 'physical', mobility: 'medium', cc: ['Knockup (EQ)', 'Terrain (R)'], keyAbility: 'EQ engage, R trap', spikes: ['Level 2', 'Eclipse'], teamfightJob: 'EQ knockup, R their carry', weaknesses: ['R traps allies too', 'Predictable'], counterplay: 'Dash out of R, or flash EQ' },
  'Olaf': { role: 'fighter', damageType: 'true', mobility: 'low', cc: [], keyAbility: 'R immune to CC', spikes: ['Level 6', 'Goredrinker'], teamfightJob: 'R and run at carries', weaknesses: ['Kited when R down', 'No gap close'], counterplay: 'Kite when R down, he cant touch you' },
  'Volibear': { role: 'fighter', damageType: 'hybrid', mobility: 'medium', cc: ['Stun (Q)'], keyAbility: 'R tower disable', spikes: ['Level 6', 'Riftmaker'], teamfightJob: 'R dive, stun carry', weaknesses: ['Kited', 'R is only big threat'], counterplay: 'Kite him, respect tower dives' },
  'Hecarim': { role: 'fighter', damageType: 'physical', mobility: 'high', cc: ['Fear (R)'], keyAbility: 'R fear engage', spikes: ['Level 6', 'Trinity'], teamfightJob: 'R fear backline, run them down', weaknesses: ['Falls off', 'Burst before heal'], counterplay: 'Burst him down, dont let him heal with Q' },
  'Viego': { role: 'fighter', damageType: 'physical', mobility: 'medium', cc: ['Stun (W)'], keyAbility: 'Possess dead enemies', spikes: ['Bork', 'Level 6'], teamfightJob: 'Get reset, possess for another kit', weaknesses: ['Squishy', 'Needs kills'], counterplay: 'Focus him first, no resets = no threat' },
  'Belveth': { role: 'fighter', damageType: 'physical', mobility: 'high', cc: ['Knockup (W)'], keyAbility: 'Infinite stacking', spikes: ['Level 6', 'Bork'], teamfightJob: 'Get resets, scale infinitely', weaknesses: ['Early game weak', 'Needs void coral'], counterplay: 'Invade early, deny void coral' },
  
  // TANKS
  'Leona': { role: 'tank', damageType: 'magic', mobility: 'low', cc: ['Stun (Q)', 'Root (E)', 'Stun (R)'], keyAbility: 'CC chain', spikes: ['Level 2', 'Level 6'], teamfightJob: 'Engage, layer CC', weaknesses: ['All-in only', 'Useless if behind'], counterplay: 'Poke her down, she cant engage if low' },
  'Nautilus': { role: 'tank', damageType: 'magic', mobility: 'low', cc: ['Hook (Q)', 'Root (passive)', 'Knockup (R)'], keyAbility: 'Point-click R knockup', spikes: ['Level 6', 'Boots'], teamfightJob: 'R priority, hook follow', weaknesses: ['Immobile', 'Hook is slow'], counterplay: 'Dodge hook, R is only threat then' },
  'Thresh': { role: 'tank', damageType: 'magic', mobility: 'low', cc: ['Hook (Q)', 'Flay (E)', 'Slow (R)'], keyAbility: 'Lantern saves', spikes: ['Level 2', 'Level 6'], teamfightJob: 'Hook engage, lantern ally', weaknesses: ['Hook is slow', 'Squishy for tank'], counterplay: 'Kill him, hes not that tanky' },
  'Alistar': { role: 'tank', damageType: 'magic', mobility: 'low', cc: ['Knockup (WQ)', 'Stun (E)'], keyAbility: 'WQ combo engage', spikes: ['Level 2', 'Level 6'], teamfightJob: 'WQ engage, R to tank', weaknesses: ['WQ is telegraphed', 'Useless if combo missed'], counterplay: 'Sidestep WQ, hes useless after' },
  'Braum': { role: 'tank', damageType: 'magic', mobility: 'low', cc: ['Stun (passive)', 'Knockup (R)'], keyAbility: 'E blocks all projectiles', spikes: ['Level 1', 'Level 6'], teamfightJob: 'E for team, R engage', weaknesses: ['E only blocks one direction'], counterplay: 'Attack from side/behind E shield' },
  'TahmKench': { role: 'tank', damageType: 'magic', mobility: 'low', cc: ['Stun (Q)', 'Devour (R)'], keyAbility: 'W ally save', spikes: ['Level 6', 'Heartsteel'], teamfightJob: 'W save ally, R enemy', weaknesses: ['Kited', 'W saves have CD'], counterplay: 'Kite him, bait W then engage' },
  'Ornn': { role: 'tank', damageType: 'magic', mobility: 'low', cc: ['Knockup (Q pillar)', 'Knockup (R)'], keyAbility: 'R long-range engage', spikes: ['Level 13 upgrades', 'Level 6'], teamfightJob: 'R engage, upgrade items', weaknesses: ['Immobile', 'R is dodgeable'], counterplay: 'Sidestep R1, engage after' },
  'Malphite': { role: 'tank', damageType: 'magic', mobility: 'low', cc: ['Knockup (R)'], keyAbility: 'R unstoppable engage', spikes: ['Level 6', 'Armor items'], teamfightJob: 'R their clump', weaknesses: ['R has long CD', 'Bad vs AP'], counterplay: 'Spread out, AP comps wreck him' },
  'Maokai': { role: 'tank', damageType: 'magic', mobility: 'low', cc: ['Root (W)', 'Knockback (Q)', 'Root (R)'], keyAbility: 'W point-click root', spikes: ['Level 6', '2 items'], teamfightJob: 'W carry, R zone', weaknesses: ['Damage is low', 'Just a CC bot'], counterplay: 'Ignore him, kill his team' },
  'Sejuani': { role: 'tank', damageType: 'magic', mobility: 'medium', cc: ['Stun (passive)', 'Stun (R)'], keyAbility: 'R stun + AOE', spikes: ['Level 6', 'Bami'], teamfightJob: 'R engage, stack passive', weaknesses: ['Needs melee ally for passive', 'Slow clear'], counterplay: 'Invade her, shes weak early' },
  'Zac': { role: 'tank', damageType: 'magic', mobility: 'high', cc: ['Knockup (E)', 'Knockback (R)'], keyAbility: 'E long range engage', spikes: ['Level 6', 'Warmogs'], teamfightJob: 'E slingshot engage', weaknesses: ['E is telegraphed', 'Kill blobs'], counterplay: 'Step on passive blobs, he cant revive' },
  'Rammus': { role: 'tank', damageType: 'magic', mobility: 'high', cc: ['Taunt (E)', 'Knockup (R)'], keyAbility: 'OK taunt', spikes: ['Level 6', 'Thornmail'], teamfightJob: 'Taunt ADC, they kill themselves', weaknesses: ['AP ignores armor', 'Kited if Q down'], counterplay: 'AP champs destroy him' },
  'Amumu': { role: 'tank', damageType: 'magic', mobility: 'medium', cc: ['Stun (Q)', 'Stun (R)'], keyAbility: 'R AOE stun', spikes: ['Level 6', 'Bami'], teamfightJob: 'Q in, R everyone', weaknesses: ['Weak pre-6', 'Q is only gap close'], counterplay: 'Invade pre-6, dodge Q and hes stuck' },
  'Sion': { role: 'tank', damageType: 'physical', mobility: 'low', cc: ['Knockup (Q)', 'Slow (E)', 'Knockup (R)'], keyAbility: 'R cross-map engage', spikes: ['Level 6', 'Heartsteel'], teamfightJob: 'R engage, infinite HP scaling', weaknesses: ['Q is interruptible', 'R is dodgeable'], counterplay: 'Interrupt Q, sidestep R' },
  'Chogath': { role: 'tank', damageType: 'magic', mobility: 'immobile', cc: ['Knockup (Q)', 'Silence (W)'], keyAbility: 'R true damage execute', spikes: ['Level 6', 'Stacks'], teamfightJob: 'R execute, soak damage', weaknesses: ['Immobile', 'Q is slow'], counterplay: 'Kite him, dodge Q' },
  
  // SUPPORTS
  'Rakan': { role: 'support', damageType: 'magic', mobility: 'high', cc: ['Knockup (W)', 'Charm (R)'], keyAbility: 'R flash engage', spikes: ['Level 6', 'Boots'], teamfightJob: 'R flash W multi-knockup', weaknesses: ['Squishy', 'W alone is slow'], counterplay: 'CC him during R dash' },
  'Lulu': { role: 'support', damageType: 'magic', mobility: 'low', cc: ['Polymorph (W)', 'Knockup (R)'], keyAbility: 'W polymorph assassins', spikes: ['Level 6', 'Redemption'], teamfightJob: 'R and W protect carry', weaknesses: ['Squishy', 'Cant protect two people'], counterplay: 'Split damage on two targets' },
  'Yuumi': { role: 'support', damageType: 'magic', mobility: 'high', cc: ['Root (R)'], keyAbility: 'Untargetable on ally', spikes: ['Level 6', 'Items scale forever'], teamfightJob: 'Buff carry, never die', weaknesses: ['Host dies = she dies', 'No damage alone'], counterplay: 'Focus her host, shes useless alone' },
  'Soraka': { role: 'support', damageType: 'magic', mobility: 'immobile', cc: ['Root (E)', 'Silence (E)'], keyAbility: 'Global R heal', spikes: ['Level 6', 'Warmogs'], teamfightJob: 'Spam heals, global R', weaknesses: ['Squishy', 'Kill her first'], counterplay: 'Focus her first, team stops healing' },
  'Nami': { role: 'support', damageType: 'magic', mobility: 'low', cc: ['Bubble (Q)', 'Knockup (R)'], keyAbility: 'Bubble catch', spikes: ['Level 6', 'Mandate'], teamfightJob: 'R engage, bubble follow', weaknesses: ['Q is slow', 'Squishy'], counterplay: 'Dodge bubble, shes just a healbot' },
  'Janna': { role: 'support', damageType: 'magic', mobility: 'medium', cc: ['Knockup (Q)', 'Knockback (R)'], keyAbility: 'R disengage', spikes: ['Level 6', 'Redemption'], teamfightJob: 'Peel with Q and R', weaknesses: ['R can knock enemies to safety', 'Low damage'], counterplay: 'Bait R, reengage after' },
  'Karma': { role: 'support', damageType: 'magic', mobility: 'low', cc: ['Root (W)'], keyAbility: 'Mantra empowers abilities', spikes: ['Level 1', 'Lost Chapter'], teamfightJob: 'RE speed boost, RQ poke', weaknesses: ['Falls off hard', 'Shield has CD'], counterplay: 'Scale, shes useless late' },
  'Senna': { role: 'support', damageType: 'physical', mobility: 'low', cc: ['Root (W)'], keyAbility: 'Infinite soul scaling', spikes: ['Level 6', 'Souls'], teamfightJob: 'Global R, scale infinitely', weaknesses: ['Squishy', 'W is slow'], counterplay: 'Dive her, shes paper' },
  'Pyke': { role: 'support', damageType: 'physical', mobility: 'high', cc: ['Stun (E)', 'Hook (Q)'], keyAbility: 'R execute shares gold', spikes: ['Level 6', 'Duskblade'], teamfightJob: 'Hook, R execute chain', weaknesses: ['Cant build HP', 'Squishy'], counterplay: 'Hes squishy as hell, burst him' },
  'Bard': { role: 'support', damageType: 'magic', mobility: 'medium', cc: ['Stun (Q)', 'Stasis (R)'], keyAbility: 'E tunnel roams', spikes: ['Chimes', 'Level 6'], teamfightJob: 'R setup, Q stun', weaknesses: ['R can grief team', 'Roams = ADC alone'], counterplay: 'Punish ADC when Bard roams' },
  'Blitzcrank': { role: 'support', damageType: 'magic', mobility: 'low', cc: ['Hook (Q)', 'Knockup (E)', 'Silence (R)'], keyAbility: 'Q hook', spikes: ['Level 2', 'Level 6'], teamfightJob: 'Hook priority target', weaknesses: ['Miss hook = useless', 'Stand behind minions'], counterplay: 'Stand behind minions' },
  'Morgana': { role: 'support', damageType: 'magic', mobility: 'immobile', cc: ['Root (Q)', 'Stun (R)'], keyAbility: 'E spell shield', spikes: ['Level 6', 'Zhonya'], teamfightJob: 'E shield ally, Q catch', weaknesses: ['E only blocks magic CC', 'Q is slow'], counterplay: 'Physical CC goes through E' },
  'Zyra': { role: 'support', damageType: 'magic', mobility: 'immobile', cc: ['Root (E)', 'Knockup (R)'], keyAbility: 'Plant damage adds up', spikes: ['Level 6', 'Liandry'], teamfightJob: 'R knockup, plant DPS', weaknesses: ['Immobile', 'Plants are squishy'], counterplay: 'Dive her, kill plants' },
  'Velkoz': { role: 'support', damageType: 'magic', mobility: 'immobile', cc: ['Knockup (E)'], keyAbility: 'R melt', spikes: ['Level 6', 'Lost Chapter'], teamfightJob: 'E knockup, R channel', weaknesses: ['R is interruptible', 'Immobile'], counterplay: 'Interrupt R, dive him' },
  'Renata': { role: 'support', damageType: 'magic', mobility: 'low', cc: ['Root (Q)', 'Berserk (R)'], keyAbility: 'W zombie revive', spikes: ['Level 6', 'Level 2'], teamfightJob: 'R enemy team, W save ally', weaknesses: ['W is only one person', 'R is slow'], counterplay: 'Spread out vs R, burst through W' },
  'Milio': { role: 'support', damageType: 'magic', mobility: 'low', cc: ['Knockback (Q)'], keyAbility: 'R cleanses + heals', spikes: ['Level 6', 'Redemption'], teamfightJob: 'R cleanse CC, buff ally', weaknesses: ['Squishy', 'R has long CD'], counterplay: 'Bait R, then engage with CC' },
  
  // === ADDITIONAL CHAMPIONS ===
  'Akshan': { role: 'marksman', damageType: 'physical', mobility: 'high', cc: [], keyAbility: 'E swing + revive passive', spikes: ['Level 6', 'Kraken'], teamfightJob: 'Flank, revive teammates', weaknesses: ['Squishy', 'E is predictable'], counterplay: 'CC him during E swing, hes locked in animation' },
  'Ambessa': { role: 'fighter', damageType: 'physical', mobility: 'high', cc: ['Stun (R)'], keyAbility: 'Dash resets on abilities', spikes: ['Level 6', 'Trinity'], teamfightJob: 'Dive backline, reset dashes', weaknesses: ['Needs to combo correctly', 'Squishy for fighter'], counterplay: 'Interrupt her combo, shes squishy if she cant dash' },
  'Annie': { role: 'mage', damageType: 'magic', mobility: 'immobile', cc: ['Stun (passive)'], keyAbility: 'Flash Tibbers stun', spikes: ['Level 6', 'Lost Chapter'], teamfightJob: 'Flash R stun multiple', weaknesses: ['Short range', 'Stun has counter', 'Immobile'], counterplay: 'Track her stun stacks, stay spread vs Tibbers' },
  'AurelionSol': { role: 'mage', damageType: 'magic', mobility: 'medium', cc: ['Stun (Q)', 'Knockback (R)'], keyAbility: 'Stardust scaling', spikes: ['Level 6', '2 items', 'Late game'], teamfightJob: 'Zone with E, execute with R', weaknesses: ['Weak early', 'Needs stacks', 'Immobile in fights'], counterplay: 'Punish early, dive him, dont let him scale' },
  'Aurora': { role: 'mage', damageType: 'magic', mobility: 'high', cc: ['Root (E)', 'Slow (R)'], keyAbility: 'Spirit realm hop', spikes: ['Level 6', 'Rocketbelt'], teamfightJob: 'Reposition with R, burst', weaknesses: ['Squishy', 'R has delay'], counterplay: 'Burst her before she can hop, shes paper' },
  'Brand': { role: 'mage', damageType: 'magic', mobility: 'immobile', cc: ['Stun (Q on ablaze)'], keyAbility: 'Passive burn + R bounce', spikes: ['Level 6', 'Liandry'], teamfightJob: 'R into clumped enemies', weaknesses: ['Immobile', 'Q stun needs setup'], counterplay: 'Spread out, dive him, hes free kill' },
  'Briar': { role: 'fighter', damageType: 'physical', mobility: 'high', cc: ['Stun (R)'], keyAbility: 'W frenzy mode', spikes: ['Level 6', 'Bork'], teamfightJob: 'Dive with R, lifesteal tank', weaknesses: ['Cant cancel W', 'Predictable R'], counterplay: 'CC her during W, she cant stop attacking' },
  'Corki': { role: 'marksman', damageType: 'hybrid', mobility: 'medium', cc: [], keyAbility: 'Package roams', spikes: ['Package', 'Trinity', '3 items'], teamfightJob: 'Poke with R, burst with package', weaknesses: ['Weak without package', 'Falls off late'], counterplay: 'Track package timer, fight when its down' },
  'DrMundo': { role: 'tank', damageType: 'magic', mobility: 'low', cc: [], keyAbility: 'R massive regen', spikes: ['Level 6', 'Heartsteel'], teamfightJob: 'Run at carries, soak damage', weaknesses: ['Kited easily', 'Grievous wounds'], counterplay: 'Kite him, grievous wounds, he does nothing' },
  'Ekko': { role: 'assassin', damageType: 'magic', mobility: 'high', cc: ['Stun (W)'], keyAbility: 'R rewind escape', spikes: ['Level 6', 'Rocketbelt'], teamfightJob: 'Dive, burst, R out', weaknesses: ['W is telegraphed', 'R has set location'], counterplay: 'Track his R shadow, burst before he can R' },
  'Elise': { role: 'assassin', damageType: 'magic', mobility: 'medium', cc: ['Stun (cocoon)'], keyAbility: 'E cocoon ganks', spikes: ['Level 3', 'Level 6'], teamfightJob: 'Pick with cocoon, execute', weaknesses: ['Falls off hard', 'Cocoon is thin'], counterplay: 'Dodge cocoon, outscale her' },
  'Fiddlesticks': { role: 'mage', damageType: 'magic', mobility: 'low', cc: ['Fear (Q)', 'Silence (E)'], keyAbility: 'R channel from fog', spikes: ['Level 6', 'Zhonya'], teamfightJob: 'Surprise R from fog, Zhonya', weaknesses: ['R is telegraphed if seen', 'Squishy'], counterplay: 'Ward flanks, interrupt R channel, hes useless' },
  'Galio': { role: 'tank', damageType: 'magic', mobility: 'medium', cc: ['Taunt (W)', 'Knockup (E, R)'], keyAbility: 'R global follow', spikes: ['Level 6', 'Rocketbelt'], teamfightJob: 'Follow ally with R, taunt', weaknesses: ['W is obvious', 'R needs ally'], counterplay: 'Dont clump, disengage when he Rs' },
  'Gangplank': { role: 'fighter', damageType: 'physical', mobility: 'low', cc: ['Slow (R)'], keyAbility: 'Barrel combos', spikes: ['Trinity', '2 items', 'Level 13'], teamfightJob: 'Barrel oneshot backline', weaknesses: ['Kill barrels', 'Weak early', 'Hard to play'], counterplay: 'Step on barrels, abuse early, most GPs are bad' },
  'Gnar': { role: 'fighter', damageType: 'physical', mobility: 'medium', cc: ['Stun (Mega R)', 'Slow (Q)'], keyAbility: 'Mega Gnar R into wall', spikes: ['Level 6', 'Trinity'], teamfightJob: 'R multiple into wall', weaknesses: ['Rage bar visible', 'Mini Gnar squishy'], counterplay: 'Fight when rage is low, kite Mega Gnar' },
  'Gragas': { role: 'fighter', damageType: 'magic', mobility: 'medium', cc: ['Stun (E)', 'Knockback (R)'], keyAbility: 'E flash engage, R disengage', spikes: ['Level 6', 'Rocketbelt'], teamfightJob: 'E engage or R to split team', weaknesses: ['E is only engage', 'R can save enemies'], counterplay: 'Flash his E, his R often griefs his team' },
  'Graves': { role: 'marksman', damageType: 'physical', mobility: 'medium', cc: ['Slow (W)'], keyAbility: 'Auto armor stacking', spikes: ['Level 6', 'Eclipse'], teamfightJob: 'Frontline ADC, burst squishies', weaknesses: ['Short range', 'Reload mechanic'], counterplay: 'Kite between reloads, outrange him' },
  'Heimerdinger': { role: 'mage', damageType: 'magic', mobility: 'immobile', cc: ['Stun (E)'], keyAbility: 'Turret zone control', spikes: ['Level 6', 'Zhonya'], teamfightJob: 'Zone with turrets, R turret burst', weaknesses: ['Kill turrets', 'Immobile', 'Gankable'], counterplay: 'Kill turrets first, gank him, he cant escape' },
  'Hwei': { role: 'mage', damageType: 'magic', mobility: 'low', cc: ['Root (EE)', 'Fear (EW)'], keyAbility: '10 abilities swiss army', spikes: ['Level 6', 'Lost Chapter'], teamfightJob: 'Poke, zone, utility', weaknesses: ['Complex kit', 'Immobile', 'Squishy'], counterplay: 'Dive him, most Hweis fumble under pressure' },
  'Illaoi': { role: 'fighter', damageType: 'physical', mobility: 'immobile', cc: [], keyAbility: 'E spirit pull + R', spikes: ['Level 6', 'Black Cleaver'], teamfightJob: 'R in teamfight, heal through damage', weaknesses: ['Walk out of R', 'Miss E = useless', 'Immobile'], counterplay: 'WALK OUT OF HER R, dont fight in tentacles' },
  'Ivern': { role: 'support', damageType: 'magic', mobility: 'medium', cc: ['Root (Q)'], keyAbility: 'Daisy pet + bush creation', spikes: ['Level 6', 'Redemption'], teamfightJob: 'Shield, root, Daisy disruption', weaknesses: ['Daisy is dumb AI', 'Low damage'], counterplay: 'Kill Daisy, ignore Ivern, hes a support jungle' },
  'Jayce': { role: 'fighter', damageType: 'physical', mobility: 'medium', cc: ['Knockback (hammer E)'], keyAbility: 'Ranged poke + melee burst', spikes: ['Level 1-3', 'Muramana'], teamfightJob: 'Poke then dive', weaknesses: ['Falls off late', 'Squishy'], counterplay: 'Survive lane, outscale, hes useless late' },
  'KSante': { role: 'tank', damageType: 'physical', mobility: 'medium', cc: ['Stun (W)', 'Knockback (R)'], keyAbility: 'R all out mode', spikes: ['Level 6', '2 items'], teamfightJob: 'R carry into wall, 1v1 in All Out', weaknesses: ['R removes tank stats', 'Complex'], counterplay: 'Peel when he Rs, hes squishy in All Out mode' },
  'Karthus': { role: 'mage', damageType: 'magic', mobility: 'immobile', cc: ['Slow (W)'], keyAbility: 'R global execute', spikes: ['Level 6', 'Liandry', '3 items'], teamfightJob: 'Die in middle, R to finish', weaknesses: ['Immobile', 'R is interruptible'], counterplay: 'Build MR, stopwatch his R, invade him early' },
  'Kassadin': { role: 'assassin', damageType: 'magic', mobility: 'high', cc: ['Silence (Q)'], keyAbility: 'R blink spam at 16', spikes: ['Level 6', 'Level 11', 'Level 16'], teamfightJob: 'Blink in, burst, blink out', weaknesses: ['Useless pre-6', 'Weak early'], counterplay: 'ABUSE HIM EARLY, end before 16, hes free kills pre-6' },
  'Kayle': { role: 'marksman', damageType: 'magic', mobility: 'low', cc: ['Slow (Q)'], keyAbility: 'Level 16 ranged hypercarry', spikes: ['Level 6', 'Level 11', 'Level 16'], teamfightJob: 'R to survive burst, DPS everything', weaknesses: ['Useless pre-6', 'No range until 11'], counterplay: 'DIVE HER REPEATEDLY pre-11, never let her scale' },
  'Kayn': { role: 'assassin', damageType: 'physical', mobility: 'high', cc: ['Knockup (Rhaast W)'], keyAbility: 'Form transform + wall walk', spikes: ['Form unlock', 'Goredrinker/Duskblade'], teamfightJob: 'Blue: assassinate. Red: drain tank', weaknesses: ['Pre-form is weak', 'Predictable pathing'], counterplay: 'Track form progress, invade pre-form, ward walls' },
  'Kennen': { role: 'mage', damageType: 'magic', mobility: 'medium', cc: ['Stun (passive marks)'], keyAbility: 'R flash engage', spikes: ['Level 6', 'Rocketbelt'], teamfightJob: 'R flash into team, Zhonya', weaknesses: ['R has long CD', 'Squishy'], counterplay: 'Spread out, flash away from R, burst after Zhonya' },
  'Kindred': { role: 'marksman', damageType: 'physical', mobility: 'medium', cc: ['Slow (E)'], keyAbility: 'R prevents all deaths in zone', spikes: ['Mark stacks', 'Kraken'], teamfightJob: 'DPS, R to save team', weaknesses: ['Needs marks', 'R saves enemies too'], counterplay: 'Deny marks, her R often saves you too' },
  'Kled': { role: 'fighter', damageType: 'physical', mobility: 'high', cc: ['Pull (Q)', 'Knockup (R)'], keyAbility: 'Remount = second life', spikes: ['Level 6', 'Black Cleaver'], teamfightJob: 'R engage, never dismount', weaknesses: ['Dismounted = useless', 'R is dodgeable'], counterplay: 'Burst to dismount, walk away, he cant remount without hitting you' },
  'KogMaw': { role: 'marksman', damageType: 'hybrid', mobility: 'immobile', cc: ['Slow (E)'], keyAbility: 'W melts tanks', spikes: ['Guinsoo', '3 items'], teamfightJob: 'Melt everything with W', weaknesses: ['Zero mobility', 'Needs peel'], counterplay: 'Dive him, he literally cannot move, free kill' },
  'LeeSin': { role: 'fighter', damageType: 'physical', mobility: 'high', cc: ['Knockback (R)'], keyAbility: 'Insec kick', spikes: ['Level 6', 'Eclipse'], teamfightJob: 'Kick carry into team', weaknesses: ['Falls off late', 'Skill dependent'], counterplay: 'Outscale, most Lee players cant Insec properly late' },
  'Lillia': { role: 'mage', damageType: 'magic', mobility: 'high', cc: ['Sleep (R)'], keyAbility: 'R sleep into team burst', spikes: ['Level 6', 'Liandry'], teamfightJob: 'Poke, hit R, team follows up', weaknesses: ['Squishy', 'Needs to land Q first'], counterplay: 'Hard engage her, she dies instantly, dont get poked' },
  'Lissandra': { role: 'mage', damageType: 'magic', mobility: 'medium', cc: ['Root (W)', 'Stun (R)'], keyAbility: 'R self-cast = invuln + AOE', spikes: ['Level 6', 'Zhonya'], teamfightJob: 'Engage, self-R, Zhonya', weaknesses: ['Low damage', 'One combo then useless'], counterplay: 'Burst after Zhonya ends, shes just CC no damage' },
  'MasterYi': { role: 'assassin', damageType: 'physical', mobility: 'high', cc: [], keyAbility: 'Q untargetable + R resets', spikes: ['Level 6', 'Bork', 'Guinsoo'], teamfightJob: 'Clean up with resets', weaknesses: ['Hard CC destroys him', 'Weak if behind'], counterplay: 'SAVE CC FOR HIM, one stun and hes dead' },
  'MonkeyKing': { role: 'fighter', damageType: 'physical', mobility: 'medium', cc: ['Knockup (R)'], keyAbility: 'Clone bait + double R knockup', spikes: ['Level 6', 'Trinity'], teamfightJob: 'R multiple people twice', weaknesses: ['Clone is obvious', 'Squishy'], counterplay: 'Real Wukong moves slightly when cloning, watch carefully' },
  'Naafiri': { role: 'assassin', damageType: 'physical', mobility: 'high', cc: [], keyAbility: 'Dog pack burst', spikes: ['Level 6', 'Duskblade'], teamfightJob: 'All-in squishy with dogs', weaknesses: ['Kill dogs = no damage', 'Simple kit'], counterplay: 'AOE kills her dogs, shes useless without them' },
  'Nasus': { role: 'fighter', damageType: 'physical', mobility: 'low', cc: ['Slow (W)'], keyAbility: 'Q infinite stacking', spikes: ['Level 6', '200+ stacks', 'Trinity'], teamfightJob: 'Run at carries, Q bonk', weaknesses: ['Kited forever', 'Useless early'], counterplay: 'Kite him, never let him free stack, end early' },
  'Neeko': { role: 'mage', damageType: 'magic', mobility: 'low', cc: ['Root (E)', 'Stun (R)'], keyAbility: 'Disguise + R engage', spikes: ['Level 6', 'Rocketbelt'], teamfightJob: 'Disguise, flash R stun', weaknesses: ['R is interruptible', 'Squishy'], counterplay: 'Interrupt R channel, track which one is real Neeko' },
  'Nidalee': { role: 'assassin', damageType: 'magic', mobility: 'high', cc: ['Root (trap)'], keyAbility: 'Spear poke into cougar burst', spikes: ['Level 6', 'Night Harvester'], teamfightJob: 'Poke then execute', weaknesses: ['Useless if spear misses', 'Falls off'], counterplay: 'Dodge spear, she does nothing, outscale her' },
  'Nilah': { role: 'marksman', damageType: 'physical', mobility: 'medium', cc: [], keyAbility: 'W dodges autos', spikes: ['Level 6', 'Collector'], teamfightJob: 'Short range AOE DPS', weaknesses: ['Short range', 'Needs to melee'], counterplay: 'Abilities go through W, kite her out' },
  'Nocturne': { role: 'assassin', damageType: 'physical', mobility: 'high', cc: ['Fear (E)', 'Blind (R)'], keyAbility: 'R global dive', spikes: ['Level 6', 'Duskblade'], teamfightJob: 'R to dive isolated target', weaknesses: ['Useless without R', 'One target only'], counterplay: 'Group when R is up, hes useless vs grouped teams' },
  'Nunu': { role: 'tank', damageType: 'magic', mobility: 'medium', cc: ['Root (E)', 'Knockup (W)', 'Slow (R)'], keyAbility: 'W snowball ganks', spikes: ['Level 3', 'Level 6'], teamfightJob: 'W engage, R channel', weaknesses: ['R is interruptible', 'Falls off'], counterplay: 'Sidestep W, interrupt R, outscale him' },
  'Pantheon': { role: 'fighter', damageType: 'physical', mobility: 'medium', cc: ['Stun (W)'], keyAbility: 'Point-click stun + R roam', spikes: ['Level 3', 'Level 6'], teamfightJob: 'R flank, stun carry', weaknesses: ['Falls off HARD', 'Useless late'], counterplay: 'Survive early, outscale, hes a minion after 25min' },
  'Poppy': { role: 'tank', damageType: 'physical', mobility: 'medium', cc: ['Stun (E into wall)', 'Knockup (R)'], keyAbility: 'W blocks dashes', spikes: ['Level 6', 'Sunfire'], teamfightJob: 'E carries into walls, block dashes', weaknesses: ['Needs walls', 'W has CD'], counterplay: 'Fight away from walls, bait W then dash' },
  'Quinn': { role: 'marksman', damageType: 'physical', mobility: 'high', cc: ['Blind (Q)', 'Knockback (E)'], keyAbility: 'R roaming bird form', spikes: ['Level 6', 'Collector'], teamfightJob: 'Flank, assassinate, roam', weaknesses: ['Squishy', 'Short range for ADC'], counterplay: 'Group, shes an assassin not an ADC, pink wards' },
  'RekSai': { role: 'fighter', damageType: 'physical', mobility: 'medium', cc: ['Knockup (W)'], keyAbility: 'R point-click dive', spikes: ['Level 6', 'Eclipse'], teamfightJob: 'R to execute, tunnel ganks', weaknesses: ['Falls off', 'R needs setup'], counterplay: 'Outscale, track tunnels, destroy them' },
  'Rell': { role: 'tank', damageType: 'magic', mobility: 'low', cc: ['Stun (W)', 'Pull (R)'], keyAbility: 'W engage + R pull', spikes: ['Level 6', 'Level 2'], teamfightJob: 'W engage, R group enemies', weaknesses: ['Slow as hell mounted', 'One engage then useless'], counterplay: 'Disengage after W, shes so slow she cant follow' },
  'Rumble': { role: 'mage', damageType: 'magic', mobility: 'low', cc: ['Slow (E)'], keyAbility: 'R zone control', spikes: ['Level 6', 'Rocketbelt'], teamfightJob: 'R choke points, overheat burst', weaknesses: ['R is dodgeable', 'Overheat = silenced'], counterplay: 'Dont fight in Equalizer, walk out of it' },
  'Ryze': { role: 'mage', damageType: 'magic', mobility: 'low', cc: ['Root (W)'], keyAbility: 'EQ spam + R teleport', spikes: ['Level 6', 'Rod of Ages', '3 items'], teamfightJob: 'Kite with EQ, R team into fight', weaknesses: ['Short range', 'R can grief'], counterplay: 'Gap close on him, hes short range, dive him' },
  'Seraphine': { role: 'support', damageType: 'magic', mobility: 'immobile', cc: ['Root/Stun (E)', 'Charm (R)'], keyAbility: 'R extends through champs', spikes: ['Level 6', 'Mandate'], teamfightJob: 'R through team, follow up CC', weaknesses: ['Immobile', 'Squishy', 'R needs lineup'], counterplay: 'Dont line up for R, dive her' },
  'Shaco': { role: 'assassin', damageType: 'physical', mobility: 'high', cc: ['Fear (box)'], keyAbility: 'Stealth backstab + clone', spikes: ['Level 6', 'Duskblade'], teamfightJob: 'Assassinate, clone confusion', weaknesses: ['Pink wards', 'Falls off', 'Clone is obvious'], counterplay: 'Pink wards, clone has no items, focus real one' },
  'Shen': { role: 'tank', damageType: 'magic', mobility: 'medium', cc: ['Taunt (E)'], keyAbility: 'R global shield', spikes: ['Level 6', 'Sunfire'], teamfightJob: 'R to save carry, taunt divers', weaknesses: ['Weak waveclear', 'R leaves lane open'], counterplay: 'Push when he Rs, take his tower' },
  'Shyvana': { role: 'fighter', damageType: 'hybrid', mobility: 'medium', cc: ['Knockback (R)'], keyAbility: 'Dragon form burst', spikes: ['Level 6', 'Riftmaker'], teamfightJob: 'R in, E nuke, dragon DPS', weaknesses: ['No R = no threat', 'Kited'], counterplay: 'Fight when R is down, kite her, shes useless' },
  'Singed': { role: 'tank', damageType: 'magic', mobility: 'medium', cc: ['Root (W)', 'Fling (E)'], keyAbility: 'Proxy farm + poison trail', spikes: ['Level 6', 'Rylai'], teamfightJob: 'Run through team, fling carry', weaknesses: ['DONT CHASE', 'Kited if not ahead'], counterplay: 'DO NOT CHASE SINGED, let him run away' },
  'Sivir': { role: 'marksman', damageType: 'physical', mobility: 'medium', cc: [], keyAbility: 'E spell shield', spikes: ['Level 6', 'Navori', '3 items'], teamfightJob: 'Waveclear, R speed boost, ricochet', weaknesses: ['Short range', 'E has CD'], counterplay: 'Bait E, then engage, shes short range' },
  'Skarner': { role: 'tank', damageType: 'hybrid', mobility: 'medium', cc: ['Stun (E)', 'Suppress (R)'], keyAbility: 'R suppressing drag', spikes: ['Level 6', 'Trinity'], teamfightJob: 'R carry into team', weaknesses: ['QSS breaks R', 'Kited'], counterplay: 'QSS his R, kite him, hes useless' },
  'Smolder': { role: 'marksman', damageType: 'magic', mobility: 'medium', cc: ['Slow (W)'], keyAbility: 'Q stacking scales forever', spikes: ['25 stacks', '125 stacks', '225 stacks'], teamfightJob: 'Poke with Q, execute with R', weaknesses: ['Weak early', 'Needs stacks'], counterplay: 'Punish him hard early, dont let him stack for free' },
  'Sona': { role: 'support', damageType: 'magic', mobility: 'low', cc: ['Stun (R)'], keyAbility: 'Aura spam + R stun', spikes: ['Level 6', 'Staff of Flowing Water'], teamfightJob: 'R stun, spam auras', weaknesses: ['Squishy', 'No escape'], counterplay: 'Dive her, shes paper, one combo kills' },
  'Swain': { role: 'mage', damageType: 'magic', mobility: 'immobile', cc: ['Root (E)', 'Pull (passive)'], keyAbility: 'R drain tank form', spikes: ['Level 6', 'Liandry'], teamfightJob: 'R and stand in enemy team', weaknesses: ['Grievous wounds', 'Kited without R'], counterplay: 'Grievous wounds, kite when R ends' },
  'Sylas': { role: 'mage', damageType: 'magic', mobility: 'medium', cc: ['Stun (E)'], keyAbility: 'R steals enemy ults', spikes: ['Level 6', 'Everfrost'], teamfightJob: 'Steal best ult, burst squishies', weaknesses: ['Depends on enemy ults', 'Melee mage'], counterplay: 'His R depends on your team - some ults are bad on him' },
  'Taliyah': { role: 'mage', damageType: 'magic', mobility: 'medium', cc: ['Knockup (W)', 'Slow (E)'], keyAbility: 'W combo + R wall', spikes: ['Level 6', 'Luden'], teamfightJob: 'W knockup, R to split team', weaknesses: ['Worked ground limits Q', 'R is slow'], counterplay: 'Fight on worked ground, her Q does nothing' },
  'Taric': { role: 'support', damageType: 'magic', mobility: 'low', cc: ['Stun (E)'], keyAbility: 'R team invulnerability', spikes: ['Level 6', 'Level 2'], teamfightJob: 'R to make team invuln', weaknesses: ['R has delay', 'Melee support'], counterplay: 'Disengage when R is cast, wait it out, reengage' },
  'Teemo': { role: 'mage', damageType: 'magic', mobility: 'low', cc: ['Blind (Q)'], keyAbility: 'Shroom map control', spikes: ['Level 6', 'Liandry'], teamfightJob: 'Blind ADC, shroom traps', weaknesses: ['Squishy', 'Sweeper clears shrooms'], counterplay: 'Sweeper his shrooms, dive him, hes squishy' },
  'Trundle': { role: 'fighter', damageType: 'physical', mobility: 'low', cc: ['Slow (E pillar)'], keyAbility: 'R steals tank stats', spikes: ['Level 6', 'Bork'], teamfightJob: 'R enemy tank, become unkillable', weaknesses: ['Kited', 'Needs tanky target for R'], counterplay: 'Kite him, dont have a tank for him to R' },
  'TwistedFate': { role: 'mage', damageType: 'magic', mobility: 'low', cc: ['Stun (gold card)'], keyAbility: 'R global gank', spikes: ['Level 6', 'Lich Bane'], teamfightJob: 'R to sidelane, gold card carry', weaknesses: ['Squishy', 'Immobile in fights'], counterplay: 'Push when he Rs, track R cooldown, dive him' },
  'Udyr': { role: 'fighter', damageType: 'hybrid', mobility: 'medium', cc: ['Stun (E)'], keyAbility: 'Stance swap speed', spikes: ['Level 6', 'Trinity'], teamfightJob: 'Run at carries, stun lock', weaknesses: ['Kited', 'No gap close'], counterplay: 'Kite him, he cant reach you without flash' },
  'Urgot': { role: 'fighter', damageType: 'physical', mobility: 'low', cc: ['Flip (E)', 'Suppress (R)'], keyAbility: 'R execute from range', spikes: ['Level 9', 'Black Cleaver'], teamfightJob: 'R execute, front-to-back', weaknesses: ['Immobile', 'R execute is dodgeable'], counterplay: 'Kite him, flash his R execute pull' },
  'Vex': { role: 'mage', damageType: 'magic', mobility: 'medium', cc: ['Fear (passive)'], keyAbility: 'R reset on kill', spikes: ['Level 6', 'Luden'], teamfightJob: 'R into backline, fear resets', weaknesses: ['Passive has CD', 'Squishy'], counterplay: 'Bait fear passive, dash is safe after' },
  'Vi': { role: 'fighter', damageType: 'physical', mobility: 'medium', cc: ['Knockup (Q)', 'Suppress (R)'], keyAbility: 'R point-click lockdown', spikes: ['Level 6', 'Trinity'], teamfightJob: 'R carry, team follows', weaknesses: ['R is suicidal', 'Falls off'], counterplay: 'Peel for her R target, she goes in and dies' },
  'Vladimir': { role: 'mage', damageType: 'magic', mobility: 'low', cc: [], keyAbility: 'Pool untargetable + healing', spikes: ['Level 9', 'Rabadons', '3 items'], teamfightJob: 'Flash R E oneshot backline', weaknesses: ['Weak early', 'Pool has long CD'], counterplay: 'Punish early, grievous wounds, bait pool then all-in' },
  'Warwick': { role: 'fighter', damageType: 'hybrid', mobility: 'medium', cc: ['Fear (E)', 'Suppress (R)'], keyAbility: 'R suppress leap', spikes: ['Level 6', 'Bork'], teamfightJob: 'R carry, fear around', weaknesses: ['R is blockable', 'Needs to be low HP'], counterplay: 'Block R with body, burst him before he heals' },
  'XinZhao': { role: 'fighter', damageType: 'physical', mobility: 'medium', cc: ['Knockup (Q3)', 'Knockback (R)'], keyAbility: 'R blocks outside damage', spikes: ['Level 6', 'Eclipse'], teamfightJob: 'Dive carry, R to block peel', weaknesses: ['Falls off', 'R only blocks outside'], counterplay: 'Get inside his R circle, outscale him' },
  'Yorick': { role: 'fighter', damageType: 'physical', mobility: 'low', cc: ['Slow (W wall)'], keyAbility: 'Maiden + ghouls push', spikes: ['Level 6', 'Trinity'], teamfightJob: 'Split push with Maiden', weaknesses: ['Terrible teamfighter', 'Kill ghouls'], counterplay: 'Force teamfights, hes useless without ghouls/maiden' },
  'Ziggs': { role: 'mage', damageType: 'magic', mobility: 'low', cc: ['Knockback (W)'], keyAbility: 'R long range nuke + tower execute', spikes: ['Level 6', 'Luden'], teamfightJob: 'Poke, R into teamfight, take towers', weaknesses: ['Immobile', 'All skillshots'], counterplay: 'Dive him, he cant escape, dodge poke' },
  'Zilean': { role: 'support', damageType: 'magic', mobility: 'medium', cc: ['Stun (double Q)'], keyAbility: 'R revive ally', spikes: ['Level 6', 'Level 2'], teamfightJob: 'R carry, double bomb stun', weaknesses: ['R has long CD', 'Squishy'], counterplay: 'Bait R then disengage, reengage when its down' },
  'Zoe': { role: 'mage', damageType: 'magic', mobility: 'medium', cc: ['Sleep (E)'], keyAbility: 'E sleep into Q oneshot', spikes: ['Level 6', 'Luden'], teamfightJob: 'Pick with sleep, poke', weaknesses: ['E is slow', 'Falls off vs tanks'], counterplay: 'Cleanse/QSS sleep, stand behind minions, build MR' },
};

interface EnemyProfile {
  champion: string;
  proWinRate: number | null;
  proGames: number;
  role: ChampionData['role'];
  isWeak: boolean;           // Low win rate or bad matchup
  weaknessReason: string;
  isThreat: boolean;         // High win rate or good player
  threatReason: string;
  counterplay: string;
  cc: string[];
  mobility: ChampionData['mobility'];
  teamfightJob: string;
}

interface PlayerFocusedAnalysis {
  myChampion: {
    job: string;
    powerSpike: string[];
    skillOrder: string;
    proBuild: string[];
    proPattern: string;
    fightVsFarm: string;
    vsThisComp: string;
  };
  
  laneOpponent: {
    doIWin: string;
    theirSpike: string;
    dodgeThis: string;
    baitThis: string;
    killPressure: string;
    playStyle: string;
    proMatchup: string;
  };
  
  enemyTeam: {
    biggestThreat: string;
    focusInFight: string;
    avoid: string;
    ccToWatch: string[];
    doTheyOutscale: string;
    theirWinCondition: string;
    dangerousPlayers: string[];
  };
  
  myTeam: {
    bestAlly: string;
    synergy: string;
    protect: string;
    setsUpMe: string;
    carryToPlayAround: string;
    engager: string;
    needsHelp: string;
  };
  
  gamePlan: {
    winCondition: string;
    fightWhen: string;
    dontFightWhen: string;
    playThroughLane: string;
    objectivePriority: string;
    splitOrGroup: string;
    howToClose: string;
  };
  
  gutChecks: {
    favored: boolean;
    winProbability: number;
    playable: string;
    oneThingToWin: string;
    oneThingToLose: string;
  };
  
  overview: {
    yourTeam: {
      strongest: { champion: string; stats: string[] } | null;
      weakest: { champion: string; stats: string[] } | null;
    };
    enemyTeam: {
      strongest: { champion: string; stats: string[] } | null;
      weakest: { champion: string; stats: string[] } | null;
    };
    strategyTips: string[];
  };
}

function analyzeEnemy(
  champion: string, 
  allyChampions: string[],
  tendencies?: PlayerTendencies
): EnemyProfile {
  const data = CHAMPION_DATA[champion] || {
    role: 'unknown' as const,
    damageType: 'physical' as const,
    mobility: 'medium' as const,
    cc: [],
    keyAbility: 'Unknown',
    spikes: [],
    teamfightJob: 'Unknown role',
    weaknesses: [],
    counterplay: 'Focus them in fights',
  };
  
  const proStats = getChampionStats(champion);
  const matchups = getMatchups(champion);
  
  // Check if they're weak against our team
  let isWeak = false;
  let weaknessReason = '';
  
  // Low pro win rate = weak champion
  if (proStats && proStats.winRate < 48) {
    isWeak = true;
    weaknessReason = `${proStats.winRate}% pro win rate - weak pick`;
  }
  
  // Check bad matchups against our team
  for (const ally of allyChampions) {
    const badMatchup = matchups?.badMatchups.find(m => 
      m.opponent.toLowerCase() === ally.toLowerCase() && m.games >= 3
    );
    if (badMatchup && badMatchup.winRate < 45) {
      isWeak = true;
      weaknessReason = `${badMatchup.winRate}% WR vs ${ally} - hard countered`;
      break;
    }
  }
  
  // Player tendencies
  if (tendencies) {
    if (tendencies.performance.tilted || tendencies.performance.recentForm === 'cold') {
      isWeak = true;
      weaknessReason = 'Player on losing streak - tilted';
    }
    if (tendencies.playstyle.aggression === 'passive' && tendencies.championPool[0]?.winRate && tendencies.championPool[0].winRate < 45) {
      isWeak = true;
      weaknessReason = `${tendencies.championPool[0].winRate}% on ${champion} - bad player`;
    }
  }
  
  // Check if they're a threat
  let isThreat = false;
  let threatReason = '';
  
  if (proStats && proStats.winRate >= 52) {
    isThreat = true;
    threatReason = `${proStats.winRate}% pro WR - meta pick`;
  }
  
  if (tendencies) {
    if (tendencies.oneTricker) {
      isThreat = true;
      threatReason = 'ONE-TRICK - knows every matchup';
    }
    if (tendencies.performance.recentForm === 'on-fire') {
      isThreat = true;
      threatReason = `${tendencies.performance.winStreak} game win streak`;
    }
    if (tendencies.championPool[0]?.winRate && tendencies.championPool[0].winRate >= 60) {
      isThreat = true;
      threatReason = `${tendencies.championPool[0].winRate}% WR on this champ`;
    }
  }
  
  return {
    champion,
    proWinRate: proStats?.winRate || null,
    proGames: proStats?.gamesPlayed || 0,
    role: data.role,
    isWeak,
    weaknessReason,
    isThreat,
    threatReason,
    counterplay: data.counterplay,
    cc: data.cc,
    mobility: data.mobility,
    teamfightJob: data.teamfightJob,
  };
}

export function generatePlayerFocusedAnalysis(
  userChampion: string,
  userRole: string,
  allyChampions: string[],
  enemyChampions: string[],
  laneOpponent: string,
  enemyTendencies?: Map<string, PlayerTendencies>,
  enemyPlayerProfiles?: Map<string, PlayerChampionProfile>,
  allyPlayerProfiles?: Map<string, PlayerChampionProfile>
): PlayerFocusedAnalysis {
  
  const myData = CHAMPION_DATA[userChampion] || {
    role: 'fighter' as const,
    damageType: 'physical' as const,
    mobility: 'medium' as const,
    cc: [],
    keyAbility: 'Main combo',
    spikes: ['Level 6', '2 items'],
    teamfightJob: 'Deal damage and survive',
    weaknesses: [],
    counterplay: '',
  };
  
  const proStats = getChampionStats(userChampion);
  const matchups = getMatchups(userChampion);
  
  // Analyze all enemies
  const enemyProfiles = enemyChampions.map(c => 
    analyzeEnemy(c, allyChampions, enemyTendencies?.get(c) || undefined)
  );
  
  // Find the weakest enemy (our primary target)
  const weakestEnemy = enemyProfiles
    .filter(e => e.isWeak)
    .sort((a, b) => {
      // Prioritize hard counters, then low WR, then tilted
      if (a.weaknessReason.includes('countered')) return -1;
      if (b.weaknessReason.includes('countered')) return 1;
      return (a.proWinRate || 50) - (b.proWinRate || 50);
    })[0];
  
  // Find biggest threat
  const biggestThreat = enemyProfiles
    .filter(e => e.isThreat)
    .sort((a, b) => (b.proWinRate || 50) - (a.proWinRate || 50))[0];
  
  // Find squishiest enemy (focus target)
  const squishyTargets = enemyProfiles.filter(e => 
    e.role === 'marksman' || e.role === 'mage' || e.role === 'assassin'
  );
  const focusTarget = squishyTargets.sort((a, b) => {
    // Prefer immobile squishies
    const mobilityScore = { immobile: 0, low: 1, medium: 2, high: 3 };
    return mobilityScore[a.mobility] - mobilityScore[b.mobility];
  })[0];
  
  // Find tank to avoid
  const avoidTarget = enemyProfiles.find(e => e.role === 'tank' || e.role === 'fighter');
  
  // Collect all enemy CC
  const allCC = enemyProfiles.flatMap(e => 
    e.cc.map(cc => `${e.champion} ${cc}`)
  );
  
  // Dangerous players (one-tricks, smurfs, hot streak)
  const dangerousPlayers = enemyProfiles
    .filter(e => e.isThreat)
    .map(e => `${e.champion}: ${e.threatReason}`);
  
  // Lane opponent analysis
  const laneOpponentData = CHAMPION_DATA[laneOpponent];
  const vsOpponent = matchups?.goodMatchups.find(m => 
    m.opponent.toLowerCase() === laneOpponent.toLowerCase()
  ) || matchups?.badMatchups.find(m => 
    m.opponent.toLowerCase() === laneOpponent.toLowerCase()
  );
  
  // Ally analysis
  const allyData = allyChampions.map(c => ({
    champion: c,
    data: CHAMPION_DATA[c],
    stats: getChampionStats(c),
  }));
  
  const engagers = allyData.filter(a => a.data?.cc && a.data.cc.length >= 2);
  const carries = allyData.filter(a => a.data?.role === 'marksman' || a.data?.role === 'mage');
  
  // Scaling analysis
  const lateGameChamps = ['Jinx', 'Vayne', 'Kaisa', 'Kogmaw', 'Twitch', 'Kassadin', 'Azir', 'Viktor', 'Cassiopeia', 'Veigar', 'Kayle', 'Senna'];
  const allyLateGame = allyChampions.filter(c => lateGameChamps.includes(c));
  const enemyLateGame = enemyChampions.filter(c => lateGameChamps.includes(c));
  const weOutscale = allyLateGame.length > enemyLateGame.length;
  const theyOutscale = enemyLateGame.length > allyLateGame.length;

  // Generate SPECIFIC advice using player-champion profiles
  const generateOneThingToWin = (): string => {
    const parts: string[] = [];
    
    // Analyze ally champions for team synergy
    const allyData = allyChampions.map(c => ({ champion: c, data: CHAMPION_DATA[c] }));
    const allyAdc = allyData.find(a => a.data?.role === 'marksman');
    
    // PART 1: Team synergy / who to play around
    if (engagers.length > 0) {
      parts.push(`Play around ${engagers[0].champion}'s engage`);
    } else if (allyAdc) {
      parts.push(`Peel for ${allyAdc.champion}`);
    }
    
    // PART 2: Target priority - player data or champion analysis
    let targetAdded = false;
    if (enemyPlayerProfiles && enemyPlayerProfiles.size > 0) {
      for (const [champ, profile] of enemyPlayerProfiles) {
        if (profile.earlyGame.firstBloodVictim >= 20) {
          parts.push(`punish ${champ} early`);
          targetAdded = true;
          break;
        }
        if (profile.stats.avgDeaths >= 5) {
          parts.push(`camp ${champ}`);
          targetAdded = true;
          break;
        }
      }
    }
    
    // If no player data, use champion analysis
    if (!targetAdded && weakestEnemy) {
      parts.push(`target ${weakestEnemy.champion} (${weakestEnemy.weaknessReason.split(' - ')[0]})`);
    } else if (!targetAdded && focusTarget) {
      parts.push(`focus ${focusTarget.champion} in fights`);
    }
    
    // PART 3: Win condition / timing
    if (weOutscale) {
      parts.push('scale to 3 items then force');
    } else if (theyOutscale) {
      parts.push('end before 30 min');
    }
    
    // Join with commas, limit to 2-3 parts for readability
    if (parts.length === 0) {
      return `Group as 5, focus ${focusTarget?.champion || enemyChampions[0]} in teamfights`;
    }
    
    return parts.slice(0, 3).join(', ');
  };
  
  function formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.round(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }
  
  const generateOneThingToLose = (): string => {
    const dangers: string[] = [];
    
    // PART 1: Player-specific dangers (if we have data)
    if (enemyPlayerProfiles && enemyPlayerProfiles.size > 0) {
      for (const [champ, profile] of enemyPlayerProfiles) {
        if (profile.stats.winRate >= 55) {
          dangers.push(`${champ} (${Math.round(profile.stats.winRate)}% WR player)`);
        } else if (profile.stats.avgKda >= 3.5) {
          dangers.push(`${champ} (${profile.stats.avgKda.toFixed(1)} KDA player)`);
        }
      }
    }
    
    // PART 2: Champion-level threats (from pro data / tendencies)
    if (biggestThreat && !dangers.some(d => d.includes(biggestThreat!.champion))) {
      if (biggestThreat.threatReason.includes('ONE-TRICK')) {
        dangers.push(`${biggestThreat.champion} (one-trick)`);
      } else {
        dangers.push(`${biggestThreat.champion} (${biggestThreat.threatReason})`);
      }
    }
    
    // PART 3: Enemy carries based on champion role
    const enemyCarries = enemyProfiles
      .filter(e => e.role === 'marksman' || e.role === 'mage' || e.role === 'assassin')
      .filter(e => !dangers.some(d => d.includes(e.champion)));
    
    if (enemyCarries.length > 0 && dangers.length < 2) {
      const topCarry = enemyCarries[0];
      if (topCarry.proWinRate && topCarry.proWinRate >= 50) {
        dangers.push(`${topCarry.champion} (their carry)`);
      }
    }
    
    // PART 4: Scaling / team-level danger
    if (theyOutscale && enemyLateGame.length > 0 && dangers.length < 2) {
      dangers.push(`letting ${enemyLateGame[0]} scale`);
    }
    
    // Build message
    if (dangers.length >= 2) {
      return `Don't feed ${dangers[0]} or ${dangers[1]}`;
    } else if (dangers.length === 1) {
      return `Don't feed ${dangers[0]}`;
    }
    
    // Absolute fallback
    if (focusTarget) {
      return `Don't let ${focusTarget.champion} get ahead - focus them in fights`;
    }
    
    return `Don't give early kills - stay grouped after lane phase`;
  };

  // Win probability calculation
  const calcWinProb = (): number => {
    let prob = 50;
    
    // Our champion win rate
    if (proStats) {
      prob += (proStats.winRate - 50) * 0.5;
    }
    
    // Weak enemies = higher chance
    const weakCount = enemyProfiles.filter(e => e.isWeak).length;
    prob += weakCount * 3;
    
    // Threats = lower chance
    const threatCount = enemyProfiles.filter(e => e.isThreat).length;
    prob -= threatCount * 2;
    
    // Scaling advantage
    if (weOutscale) prob += 4;
    if (theyOutscale) prob -= 4;
    
    // Ally synergy
    if (engagers.length >= 2) prob += 3;
    
    return Math.max(25, Math.min(75, Math.round(prob)));
  };
  
  return {
    myChampion: {
      job: myData.teamfightJob,
      powerSpike: myData.spikes,
      skillOrder: myData.keyAbility,
      proBuild: proStats?.mostCommonItems || [],
      proPattern: myData.keyAbility,
      fightVsFarm: myData.spikes[0]?.includes('Level') ? 'Fight at spike, farm until then' : 'Look for fights',
      vsThisComp: proStats?.winRate ? `${proStats.winRate}% WR in pro` : 'No data',
    },
    
    laneOpponent: {
      doIWin: vsOpponent 
        ? (vsOpponent.winRate >= 52 ? `Yes - ${vsOpponent.winRate}% WR in this matchup` : 
           vsOpponent.winRate <= 48 ? `No - ${vsOpponent.winRate}% WR, play safe` : 
           `Skill - ${vsOpponent.winRate}% WR, outplay dependent`)
        : laneOpponentData 
          ? (myData.role === laneOpponentData.role ? 'Skill matchup' : 'Depends on jungle')
          : 'Unknown matchup',
      theirSpike: laneOpponentData?.spikes[0] || 'Level 6',
      dodgeThis: laneOpponentData?.cc?.[0] || laneOpponentData?.weaknesses?.[0] || 'Their CC',
      baitThis: laneOpponentData?.weaknesses?.[0] 
        ? `Their ${laneOpponentData.weaknesses[0]}` 
        : 'Cooldowns',
      killPressure: laneOpponentData?.role === 'assassin' 
        ? 'HIGH - they can 100-0 you' 
        : laneOpponentData?.role === 'mage'
          ? 'Medium - poke then all-in'
          : laneOpponentData?.role === 'fighter'
            ? 'HIGH if they land CC'
            : 'Low - extended trades',
      playStyle: vsOpponent?.winRate 
        ? (vsOpponent.winRate >= 52 ? 'You win - trade often, zone them' : 
           vsOpponent.winRate <= 48 ? 'They win - farm safe, call jungler' : 
           'Even - punish mistakes, dont force')
        : laneOpponentData?.mobility === 'immobile' 
          ? 'They have no escape - call ganks'
          : 'Respect their mobility',
      proMatchup: laneOpponentData?.counterplay || 'Play around their cooldowns',
    },
    
    enemyTeam: {
      biggestThreat: biggestThreat 
        ? `${biggestThreat.champion} - ${biggestThreat.threatReason}`
        : focusTarget 
          ? `${focusTarget.champion} - primary damage threat`
          : `${enemyChampions[0]} - watch them`,
      focusInFight: focusTarget 
        ? `${focusTarget.champion} - ${focusTarget.mobility === 'immobile' ? 'immobile, easy target' : 'squishy carry'}`
        : `${enemyChampions[0]}`,
      avoid: avoidTarget 
        ? `${avoidTarget.champion} - ${avoidTarget.teamfightJob}, waste of CDs`
        : 'No major tank',
      ccToWatch: allCC.slice(0, 5),
      doTheyOutscale: theyOutscale 
        ? `YES - ${enemyLateGame.join(', ')} outscale. End fast.`
        : weOutscale 
          ? 'No - YOU outscale, play for late.'
          : 'Even - execution decides',
      theirWinCondition: biggestThreat
        ? `Protect ${biggestThreat.champion} and let them carry`
        : enemyLateGame.length > 0
          ? `Scale with ${enemyLateGame[0]}`
          : 'Group and teamfight',
      dangerousPlayers,
    },
    
    myTeam: {
      bestAlly: engagers[0] 
        ? `${engagers[0].champion} - follow their engage`
        : carries[0] 
          ? `${carries[0].champion} - peel for them`
          : allyChampions[0] || 'Yourself',
      synergy: engagers[0] && myData.role === 'assassin'
        ? `${engagers[0].champion} CC = free dive window`
        : carries[0] && (myData.role === 'support' || myData.role === 'tank')
          ? `Peel ${carries[0].champion}`
          : 'Standard teamwork',
      protect: carries[0]?.champion || 'No carry yet',
      setsUpMe: engagers[0] 
        ? `${engagers[0].champion} - wait for their CC`
        : 'Create your own openings',
      carryToPlayAround: carries[0]?.champion || 'Yourself',
      engager: engagers[0]?.champion || 'No clear engage - pick fights',
      needsHelp: 'Watch for struggling lanes',
    },
    
    gamePlan: {
      winCondition: weOutscale
        ? `Survive to 3 items, then ${carries[0]?.champion || 'your carry'} wins fights`
        : theyOutscale
          ? `End before 30 min - they outscale hard`
          : engagers.length > 0
            ? `${engagers[0].champion} engages on ${focusTarget?.champion || 'their carry'}, follow up`
            : weakestEnemy
              ? `Snowball by camping ${weakestEnemy.champion}`
              : 'Play to your win condition',
      fightWhen: myData.spikes[0] 
        ? `After ${myData.spikes[0]}`
        : 'When you hit power spike',
      dontFightWhen: theyOutscale
        ? `After 30 min - ${enemyLateGame.join('/')} will win`
        : biggestThreat
          ? `When ${biggestThreat.champion} has ult and you dont`
          : 'When outnumbered or outleveled',
      playThroughLane: weakestEnemy
        ? `Camp ${weakestEnemy.champion}'s lane`
        : myData.role === 'assassin' ? 'Roam after 6' : 'Play your lane',
      objectivePriority: weOutscale
        ? 'Scale > risky objectives'
        : 'Early dragons, snowball',
      splitOrGroup: allCC.length >= 4
        ? 'Split when possible - too much CC to group into'
        : 'Group for objectives',
      howToClose: weOutscale
        ? 'Baron after 3 items, siege'
        : 'Force fights when ahead, take Baron',
    },
    
    gutChecks: {
      favored: calcWinProb() >= 50,
      winProbability: calcWinProb(),
      playable: 'Always winnable',
      oneThingToWin: generateOneThingToWin(),
      oneThingToLose: generateOneThingToLose(),
    },
    
    overview: generateOverview(),
  };
  
  function generateOverview() {
    // Helper to format stats as array of individual stat lines
    const formatStats = (playerWR: number | null, proWR: number | null, kda?: number, deaths?: number, games?: number): string[] => {
      const parts: string[] = [];
      // Only show player WR if we have enough games
      if (playerWR !== null && games && games >= 2) {
        parts.push(`${Math.round(playerWR)}% player WR (${games} games)`);
      } else if (playerWR !== null && games === 1) {
        parts.push(`1 game indexed`);
      }
      // Only show pro WR if it's meaningful (not 0% edge case from no/minimal data)
      if (proWR !== null && proWR > 0) {
        parts.push(`${proWR}% pro WR`);
      }
      if (kda !== undefined && kda > 0) parts.push(`${kda.toFixed(1)} KDA`);
      if (deaths !== undefined && deaths > 0) parts.push(`${deaths.toFixed(1)} deaths/game`);
      return parts.length > 0 ? parts : ['Limited data'];
    };
    
    // ANALYZE ALLIES with player data
    let strongestAllyData: { champion: string; stats: string[] } | null = null;
    let weakestAllyData: { champion: string; stats: string[] } | null = null;
    
    const allyWithStats = allyChampions
      .filter(c => c !== userChampion)
      .map(champ => {
        const profile = allyPlayerProfiles?.get(champ);
        const proStats = getChampionStats(champ);
        const data = CHAMPION_DATA[champ];
        return {
          champion: champ,
          playerWR: profile?.stats.winRate ?? null,
          proWR: proStats?.winRate ?? null,
          kda: profile?.stats.avgKda ?? null,
          deaths: profile?.stats.avgDeaths ?? null,
          games: profile?.gamesOnChampion ?? null,
          isEngager: (data?.cc?.length || 0) >= 2,
          isCarry: data?.role === 'marksman' || data?.role === 'mage',
          hasPlayerData: !!profile,
        };
      });
    
    // Sort allies: player WR > pro WR > role
    const sortedAllies = [...allyWithStats].sort((a, b) => {
      if (a.playerWR !== null && b.playerWR !== null) return b.playerWR - a.playerWR;
      if (a.playerWR !== null) return -1;
      if (b.playerWR !== null) return 1;
      if (a.proWR !== null && b.proWR !== null) return b.proWR - a.proWR;
      return 0;
    });
    
    if (sortedAllies.length > 0) {
      const best = sortedAllies[0];
      // Only show strongest if we have actual data
      const hasBestData = (best.playerWR !== null && (best.games ?? 0) >= 2) || 
                          (best.proWR !== null && best.proWR > 0);
      if (hasBestData) {
        strongestAllyData = {
          champion: best.champion,
          stats: formatStats(best.playerWR, best.proWR, best.kda ?? undefined, undefined, best.games ?? undefined),
        };
      }
      
      const worst = sortedAllies[sortedAllies.length - 1];
      const hasWorstData = (worst.playerWR !== null && (worst.games ?? 0) >= 2) ||
                           (worst.proWR !== null && worst.proWR > 0);
      if (worst !== best && hasWorstData && (worst.playerWR !== null ? worst.playerWR < 50 : worst.proWR !== null && worst.proWR < 50)) {
        weakestAllyData = {
          champion: worst.champion,
          stats: formatStats(worst.playerWR, worst.proWR, undefined, worst.deaths ?? undefined, worst.games ?? undefined),
        };
      }
    }
    
    // ANALYZE ENEMIES with player data
    let strongestEnemyData: { champion: string; stats: string[] } | null = null;
    let weakestEnemyData: { champion: string; stats: string[] } | null = null;
    
    const enemyWithStats = enemyChampions.map(champ => {
      const profile = enemyPlayerProfiles?.get(champ);
      const proStats = getChampionStats(champ);
      return {
        champion: champ,
        playerWR: profile?.stats.winRate ?? null,
        proWR: proStats?.winRate ?? null,
        kda: profile?.stats.avgKda ?? null,
        deaths: profile?.stats.avgDeaths ?? null,
        games: profile?.gamesOnChampion ?? null,
        hasPlayerData: !!profile,
      };
    });
    
    const sortedEnemies = [...enemyWithStats].sort((a, b) => {
      if (a.playerWR !== null && b.playerWR !== null) return b.playerWR - a.playerWR;
      if (a.playerWR !== null) return -1;
      if (b.playerWR !== null) return 1;
      if (a.proWR !== null && b.proWR !== null) return b.proWR - a.proWR;
      return 0;
    });
    
    if (sortedEnemies.length > 0) {
      const strongest = sortedEnemies[0];
      // Only show threat if we have actual data to base it on
      const hasStrongestData = (strongest.playerWR !== null && (strongest.games ?? 0) >= 2) || 
                               (strongest.proWR !== null && strongest.proWR > 0);
      if (hasStrongestData) {
        strongestEnemyData = {
          champion: strongest.champion,
          stats: formatStats(strongest.playerWR, strongest.proWR, strongest.kda ?? undefined, undefined, strongest.games ?? undefined),
        };
      }
      
      const weakest = sortedEnemies[sortedEnemies.length - 1];
      // Only show target if we have data AND they're different from threat
      const hasWeakestData = (weakest.playerWR !== null && (weakest.games ?? 0) >= 2) ||
                             (weakest.proWR !== null && weakest.proWR > 0);
      if (weakest !== strongest && hasWeakestData) {
        weakestEnemyData = {
          champion: weakest.champion,
          stats: formatStats(weakest.playerWR, weakest.proWR, undefined, weakest.deaths ?? undefined, weakest.games ?? undefined),
        };
      }
    }
    
    // Generate strategy tips
    const tips: string[] = [];
    
    // Player-specific tips from enemy data
    if (enemyPlayerProfiles && enemyPlayerProfiles.size > 0) {
      for (const [champ, profile] of enemyPlayerProfiles) {
        const games = profile.gamesOnChampion || 0;
        
        if (profile.earlyGame?.preLv6Deaths >= 1.5) {
          tips.push(`⚔️ ${champ} dies ${profile.earlyGame.preLv6Deaths.toFixed(1)}x pre-6 - punish early`);
        }
        if (profile.stats?.avgDeaths >= 5) {
          tips.push(`💀 ${champ} averages ${profile.stats.avgDeaths.toFixed(1)} deaths - free gold`);
        }
        // Only flag as high WR player with enough games to be meaningful
        if (profile.stats?.winRate >= 70 && games >= 10) {
          tips.push(`⚠️ ${champ} has ${Math.round(profile.stats.winRate)}% WR (${games} games) - respect them`);
        }
      }
    }
    
    // Champion-based tips as fallback
    if (tips.length === 0 && weakestEnemy) {
      tips.push(`🎯 ${weakestEnemy.champion} is vulnerable - ${weakestEnemy.weaknessReason.split(' - ')[0]}`);
    }
    
    if (focusTarget && !tips.some(t => t.includes(focusTarget.champion))) {
      tips.push(`🔥 Focus ${focusTarget.champion} in teamfights - squishy carry`);
    }
    
    if (theyOutscale && enemyLateGame.length > 0) {
      tips.push(`⏰ End before 30 min - ${enemyLateGame.slice(0, 2).join('/')} outscale`);
    } else if (weOutscale) {
      tips.push(`📈 You outscale - farm safe, fight at 3 items`);
    }
    
    if (engagers.length >= 2) {
      tips.push(`👥 Strong engage - group and force fights`);
    }
    
    if (allCC.length >= 5) {
      tips.push(`⚡ Watch CC chain - ${allCC.slice(0, 3).join(', ')}`);
    }
    
    return {
      yourTeam: {
        strongest: strongestAllyData,
        weakest: weakestAllyData,
      },
      enemyTeam: {
        strongest: strongestEnemyData,
        weakest: weakestEnemyData,
      },
      strategyTips: tips.slice(0, 5),
    };
  }
}

export type { PlayerFocusedAnalysis, ChampionData };
