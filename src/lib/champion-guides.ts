// Champion-specific guides with actual useful information
// Items, powerspikes, playstyle, combos, etc.

export interface ChampionGuide {
  name: string;
  role: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  playstyle: string;
  strengths: string[];
  weaknesses: string[];
  powerspikes: {
    early: string;
    mid: string;
    late: string;
  };
  coreItems: string[];
  situationalItems: string[];
  boots: string;
  skillOrder: string;
  combo: string;
  tips: string[];
  counters: string[];
  synergies: string[];
}

export const CHAMPION_GUIDES: Record<string, ChampionGuide> = {
  // Supports
  Milio: {
    name: 'Milio',
    role: 'Enchanter Support',
    difficulty: 'Easy',
    playstyle: 'Peel and protect your carries with shields, heals, and cleanse. Stay behind your team.',
    strengths: ['Strong shields', 'Team-wide cleanse ult', 'Long range poke', 'Good sustain'],
    weaknesses: ['Squishy', 'No hard engage', 'Weak if caught alone', 'Relies on team'],
    powerspikes: {
      early: 'Level 2 with Q+E for poke and shield trades',
      mid: 'Moonstone + Staff of Flowing Water - huge healing/shielding',
      late: 'Full build with Redemption - keep team alive through anything',
    },
    coreItems: ['Moonstone Renewer', 'Staff of Flowing Water', 'Redemption'],
    situationalItems: ['Mikaels Blessing', 'Ardent Censer', 'Shurelyas Battlesong'],
    boots: 'Ionian Boots of Lucidity',
    skillOrder: 'E > W > Q (max E first for shields)',
    combo: 'W (buff ally) → E (shield) → Q (poke/slow) → R (cleanse when CC lands)',
    tips: [
      'Save R for big enemy CC chains (Amumu ult, Malphite ult)',
      'W gives attack range - use on ADC for safe farming',
      'E can shield minions to block Blitz/Thresh hooks',
      'Stay max range - you have no escapes',
    ],
    counters: ['Blitzcrank', 'Nautilus', 'Leona'],
    synergies: ['Jinx', 'Kogmaw', 'Twitch'],
  },

  Thresh: {
    name: 'Thresh',
    role: 'Tank/Catcher Support',
    difficulty: 'Hard',
    playstyle: 'Make picks with hooks, peel with flay, save allies with lantern. Playmaking support.',
    strengths: ['Game-changing hooks', 'Lantern saves', 'Strong all-in', 'Scales with souls'],
    weaknesses: ['Hook is telegraphed', 'Squishy early', 'High skill cap', 'No sustain'],
    powerspikes: {
      early: 'Level 2 all-in with Q+E is deadly',
      mid: 'Locket + boots - roam and make picks',
      late: 'Stacked souls make you tanky - frontline for team',
    },
    coreItems: ['Locket of the Iron Solari', 'Knights Vow', 'Zekes Convergence'],
    situationalItems: ['Redemption', 'Mikaels Blessing', 'Gargoyle Stoneplate'],
    boots: 'Mobility Boots (roam) or Plated Steelcaps',
    skillOrder: 'Q > E > W (max Q for hook CD)',
    combo: 'E (flay forward) → Q (easier hook) → Q2 (fly in) → R (box)',
    tips: [
      'Flay first makes hook easier to land',
      'Throw lantern before fights start for escape option',
      'Hook minions to reposition, dont always hold it',
      'Walk up and threaten hook - zone without casting',
    ],
    counters: ['Morgana', 'Sivir', 'Ezreal'],
    synergies: ['Kalista', 'Samira', 'Draven'],
  },

  Lulu: {
    name: 'Lulu',
    role: 'Enchanter Support',
    difficulty: 'Medium',
    playstyle: 'Buff your carry and polymorph divers. Excellent at enabling hyper-carries.',
    strengths: ['Polymorph shuts down assassins', 'Strong buffs', 'Great peel', 'Lane bully'],
    weaknesses: ['Squishy', 'No sustain', 'Long cooldowns early', 'Mana hungry'],
    powerspikes: {
      early: 'Level 1-3 poke is very strong',
      mid: 'Moonstone + ability haste - constant shields',
      late: 'R on fed carry wins fights instantly',
    },
    coreItems: ['Moonstone Renewer', 'Staff of Flowing Water', 'Ardent Censer'],
    situationalItems: ['Redemption', 'Mikaels Blessing', 'Shurelyas'],
    boots: 'Ionian Boots of Lucidity',
    skillOrder: 'E > W > Q',
    combo: 'E (on enemy for poke or ally for shield) → Q (slow) → W (poly diver or buff carry)',
    tips: [
      'W assassins BEFORE they jump your carry',
      'E minions to extend Q range for poke',
      'R gives knockup - use for interrupts',
      'Ult before your carry gets bursted, not after',
    ],
    counters: ['Zyra', 'Brand', 'Xerath'],
    synergies: ['Kogmaw', 'Jinx', 'Twitch', 'Vayne'],
  },

  Nautilus: {
    name: 'Nautilus',
    role: 'Tank/Engage Support',
    difficulty: 'Easy',
    playstyle: 'All-in and CC-lock enemies. Hook, root, knockup - chain CC for kills.',
    strengths: ['Tons of CC', 'Point-click ult', 'Tanky', 'Easy to play'],
    weaknesses: ['Slow', 'No sustain', 'Useless if behind', 'Predictable'],
    powerspikes: {
      early: 'Level 2-3 all-in wins most lanes',
      mid: 'Locket - survive fights and engage',
      late: 'Ult their carry on cooldown',
    },
    coreItems: ['Locket of the Iron Solari', 'Knights Vow', 'Zekes Convergence'],
    situationalItems: ['Thornmail', 'Gargoyle Stoneplate', 'Redemption'],
    boots: 'Plated Steelcaps or Mercury Treads',
    skillOrder: 'Q > E > W',
    combo: 'Q (hook) → AA (root) → E (slow) → R (knockup) → AA',
    tips: [
      'Hook terrain to escape or reposition',
      'Auto attack roots - weave autos between abilities',
      'R travels through enemies - hit backline through frontline',
      'Save Q to peel if you already used ult for engage',
    ],
    counters: ['Morgana', 'Braum', 'Tahm Kench'],
    synergies: ['Samira', 'Kaisa', 'Lucian'],
  },

  // Mages
  Ahri: {
    name: 'Ahri',
    role: 'Mage/Assassin',
    difficulty: 'Medium',
    playstyle: 'Poke with Q, look for charm picks. Use ult to chase or escape.',
    strengths: ['Safe laning', 'Pick potential', 'High mobility', 'Sustain'],
    weaknesses: ['Charm is dodgeable', 'Low DPS', 'Falls off vs tanks', 'Mana issues early'],
    powerspikes: {
      early: 'Level 6 all-in with ult is strong',
      mid: 'Ludens + Sorc boots - one-shot squishies',
      late: 'Look for picks, dont teamfight front to back',
    },
    coreItems: ['Ludens Tempest', 'Shadowflame', 'Rabadons Deathcap'],
    situationalItems: ['Zhonyas Hourglass', 'Banshees Veil', 'Void Staff'],
    boots: 'Sorcerers Shoes',
    skillOrder: 'Q > W > E',
    combo: 'E (charm) → W → Q → R through them → AA',
    tips: [
      'Use Q return damage - it does true damage',
      'Charm then ult through them for guaranteed combo',
      'Save 1 ult charge for escape',
      'Roam after shoving wave - great ganks with charm',
    ],
    counters: ['Kassadin', 'Galio', 'Fizz'],
    synergies: ['Lee Sin', 'Jarvan', 'Elise'],
  },

  Viktor: {
    name: 'Viktor',
    role: 'Control Mage',
    difficulty: 'Hard',
    playstyle: 'Farm safely, scale into late game monster. Zone with W, burst with E+R.',
    strengths: ['Insane scaling', 'AoE damage', 'Zone control', 'Waveclear'],
    weaknesses: ['Weak early', 'Immobile', 'Needs items', 'Hex core delays power'],
    powerspikes: {
      early: 'First hex upgrade (E) - waveclear unlocked',
      mid: 'Ludens + 2nd upgrade - real damage starts',
      late: 'Full build Viktor is terrifying - zone entire teams',
    },
    coreItems: ['Hexcore (upgrade E first)', 'Ludens Tempest', 'Rabadons Deathcap'],
    situationalItems: ['Zhonyas Hourglass', 'Lich Bane', 'Void Staff'],
    boots: 'Sorcerers Shoes',
    skillOrder: 'E > Q > W',
    combo: 'E (poke) in lane | E → R → W → Q in fights',
    tips: [
      'Upgrade E first for waveclear',
      'W zones enemies - they have to respect it',
      'R follows enemies - drop on melee engagers',
      'Q shield helps survive burst - dont forget it',
    ],
    counters: ['Fizz', 'Zed', 'Kassadin'],
    synergies: ['Jarvan', 'Amumu', 'Orianna'],
  },

  // ADCs
  Jinx: {
    name: 'Jinx',
    role: 'Hypercarry ADC',
    difficulty: 'Medium',
    playstyle: 'Farm safely early, scale into late game teamfight monster. Get resets to pop off.',
    strengths: ['Insane late game', 'Reset passive', 'Global ult', 'AoE damage'],
    weaknesses: ['Weak early', 'Immobile', 'No self-peel', 'Needs setup'],
    powerspikes: {
      early: 'IE + Runaans - start dealing damage',
      mid: '3 items + passive - pentakill potential',
      late: 'Full build with passive up = team wipe',
    },
    coreItems: ['Infinity Edge', 'Runaans Hurricane', 'Rapid Firecannon'],
    situationalItems: ['Lord Dominiks Regards', 'Guardian Angel', 'Bloodthirster'],
    boots: 'Berserkers Greaves',
    skillOrder: 'Q > W > E',
    combo: 'W (slow) → E (trap) → Q (rockets for AoE) → R (execute)',
    tips: [
      'Use minigun for single targets, rockets for AoE',
      'E behind you when being chased',
      'Ult low HP enemies across map for resets',
      'Stay back until you get a reset, then go ham',
    ],
    counters: ['Draven', 'Lucian', 'Caitlyn'],
    synergies: ['Lulu', 'Thresh', 'Nautilus'],
  },

  Vayne: {
    name: 'Vayne',
    role: 'Duelist ADC',
    difficulty: 'Hard',
    playstyle: 'Short trades with Q+AA, kite back. Shred tanks with W true damage.',
    strengths: ['Tank shredder', 'Outplay potential', 'Strong 1v1', 'Scales hard'],
    weaknesses: ['Short range', 'Weak early', 'Squishy', 'Hard to play'],
    powerspikes: {
      early: 'Level 6 - ult gives outplay potential',
      mid: 'BOTRK + Guinsoos - W procs constantly',
      late: '3+ items - melt anyone',
    },
    coreItems: ['Blade of the Ruined King', 'Guinsoos Rageblade', 'Phantom Dancer'],
    situationalItems: ['Infinity Edge', 'Guardian Angel', 'Wits End'],
    boots: 'Berserkers Greaves',
    skillOrder: 'Q > W > E',
    combo: 'AA → Q (auto reset) → AA → E (condemn into wall)',
    tips: [
      'Condemn into walls for stun - huge damage',
      'Q resets auto - always AA before Q',
      'Ult makes Q invisible - use for jukes',
      'Dont fight early - farm and scale',
    ],
    counters: ['Caitlyn', 'Draven', 'Miss Fortune'],
    synergies: ['Lulu', 'Thresh', 'Braum'],
  },

  // Fighters
  Jax: {
    name: 'Jax',
    role: 'Skirmisher/Fighter',
    difficulty: 'Medium',
    playstyle: 'Split push and 1v1. Scale into late game raid boss.',
    strengths: ['Best late game duelist', 'Tower destroyer', 'Dodge with E', 'Hybrid damage'],
    weaknesses: ['Weak early', 'Kitable', 'Needs items', 'No sustain'],
    powerspikes: {
      early: 'Level 6 - ult gives resists for trades',
      mid: 'Trinity + BOTRK - 1v1 almost anyone',
      late: 'Full build - unkillable 1v1',
    },
    coreItems: ['Trinity Force', 'Blade of the Ruined King', 'Deaths Dance'],
    situationalItems: ['Steraks Gage', 'Guardian Angel', 'Randuins Omen'],
    boots: 'Plated Steelcaps or Mercury Treads',
    skillOrder: 'Q > W > E (or E > W vs heavy AA)',
    combo: 'Q (jump) → AA → W (reset) → E (dodge) → AA → E2 (stun)',
    tips: [
      'E blocks ALL auto attacks - use vs ADCs',
      'W is auto reset - weave it in',
      'Q to minions to escape or engage',
      'Split push - you win most 1v1s late',
    ],
    counters: ['Malphite', 'Teemo', 'Gragas'],
    synergies: ['Lulu', 'Karma', 'Orianna'],
  },

  Darius: {
    name: 'Darius',
    role: 'Juggernaut',
    difficulty: 'Easy',
    playstyle: 'Run at enemies, stack passive, dunk. Lane bully that dominates melee matchups.',
    strengths: ['Lane bully', 'Pentakill ult resets', 'True damage', 'Tanky with damage'],
    weaknesses: ['Kiteable', 'No mobility', 'Falls off if behind', 'Weak to ranged'],
    powerspikes: {
      early: 'Level 1-3 all-ins are lethal',
      mid: 'Trinity Force - run people down',
      late: '5 stack passive + ult = true damage nuke',
    },
    coreItems: ['Trinity Force', 'Steraks Gage', 'Deaths Dance'],
    situationalItems: ['Dead Mans Plate', 'Force of Nature', 'Gargoyle Stoneplate'],
    boots: 'Plated Steelcaps or Mercury Treads',
    skillOrder: 'Q > E > W',
    combo: 'E (pull) → AA → W → Q → AA → R (at 5 stacks)',
    tips: [
      'Q outer edge heals and does more damage',
      'Get 5 stacks before ulting for max damage',
      'Ult resets on kill - chain dunks',
      'Ghost > Flash for running people down',
    ],
    counters: ['Vayne', 'Quinn', 'Kayle'],
    synergies: ['Yuumi', 'Lulu', 'Orianna'],
  },

  // Assassins
  Zed: {
    name: 'Zed',
    role: 'Assassin',
    difficulty: 'Hard',
    playstyle: 'Poke with W+Q, all-in at 6. Delete ADCs then swap back to shadow.',
    strengths: ['High burst', 'Outplay potential', 'Strong roams', 'Energy (no mana)'],
    weaknesses: ['Useless vs armor', 'Zhonyas counters ult', 'Hard to master', 'Falls off'],
    powerspikes: {
      early: 'Level 3 W+E+Q combo hurts',
      mid: 'Level 6 - kill any squishy',
      late: 'Struggles vs grouped teams',
    },
    coreItems: ['Youmuus Ghostblade', 'Eclipse', 'Serylda\'s Grudge'],
    situationalItems: ['Edge of Night', 'Guardian Angel', 'Black Cleaver'],
    boots: 'Ionian Boots of Lucidity',
    skillOrder: 'Q > E > W',
    combo: 'W (shadow) → E+Q → R → E+Q → AA → R back',
    tips: [
      'W is your escape - dont waste it',
      'R makes you untargetable briefly',
      'Swap to R shadow to dodge skillshots',
      'Roam bot when you hit 6',
    ],
    counters: ['Lissandra', 'Malzahar', 'Galio'],
    synergies: ['Nautilus', 'Leona', 'Jarvan'],
  },

  Katarina: {
    name: 'Katarina',
    role: 'Assassin',
    difficulty: 'Hard',
    playstyle: 'Get resets in fights to chain kills. High risk, high reward.',
    strengths: ['Reset passive', 'AoE damage', 'High mobility', 'Snowballs hard'],
    weaknesses: ['Weak early laning', 'CC destroys her', 'Needs resets', 'Squishy'],
    powerspikes: {
      early: 'Level 2 cheese with E+Q ignite',
      mid: 'BOTRK or Nashors - sustained DPS',
      late: 'Resets win teamfights instantly',
    },
    coreItems: ['Blade of the Ruined King', 'Nashors Tooth', 'Zhonyas Hourglass'],
    situationalItems: ['Rabadons Deathcap', 'Shadowflame', 'Void Staff'],
    boots: 'Sorcerers Shoes',
    skillOrder: 'Q > E > W (or E > Q for burst)',
    combo: 'E (to enemy) → W → Q → E (to dagger) → R',
    tips: [
      'Pick up daggers - they do most damage',
      'Wait for CC to be used before going in',
      'E to daggers or minions to escape',
      'Roam constantly - your laning is weak',
    ],
    counters: ['Diana', 'Kassadin', 'Galio'],
    synergies: ['Nautilus', 'Leona', 'Amumu'],
  },

  // Tanks
  Ornn: {
    name: 'Ornn',
    role: 'Tank',
    difficulty: 'Medium',
    playstyle: 'Survive lane, scale with passive upgrades. Engage with R in teamfights.',
    strengths: ['Upgrades ally items', 'Strong teamfight ult', 'Unkillable late', 'Good trading'],
    weaknesses: ['Low kill pressure', 'R is telegraphed', 'Weak vs sustained damage', 'Slow'],
    powerspikes: {
      early: 'Level 3 trades with brittle proc',
      mid: 'Level 13+ - upgrade ally items',
      late: 'Masterwork items make team stronger',
    },
    coreItems: ['Sunfire Aegis', 'Thornmail', 'Gargoyle Stoneplate'],
    situationalItems: ['Force of Nature', 'Randuins Omen', 'Abyssal Mask'],
    boots: 'Plated Steelcaps or Mercury Treads',
    skillOrder: 'Q > W > E',
    combo: 'Q (pillar) → W (brittle) → E (into pillar) → AA (brittle proc)',
    tips: [
      'W makes you unstoppable - use vs CC',
      'E into your own Q pillar for knockup',
      'Upgrade your carry first (usually ADC)',
      'R goes through terrain - angle it',
    ],
    counters: ['Fiora', 'Vayne', 'Gwen'],
    synergies: ['Jinx', 'Yasuo', 'Samira'],
  },

  Malphite: {
    name: 'Malphite',
    role: 'Tank',
    difficulty: 'Easy',
    playstyle: 'Farm safely, stack armor, then press R to win teamfights. Ultimate engage tool.',
    strengths: ['Game-changing ult', 'Destroys AD comps', 'Easy to play', 'Great teamfight'],
    weaknesses: ['Useless without ult', 'Weak vs AP', 'Mana hungry early', 'Passive breaks easily'],
    powerspikes: {
      early: 'Level 6 - your ult is your entire kit',
      mid: 'Sunfire + Frozen Heart - unkillable vs AD',
      late: 'Full armor build - ADCs tickle you',
    },
    coreItems: ['Sunfire Aegis', 'Frozen Heart', 'Thornmail'],
    situationalItems: ['Randuins Omen', 'Gargoyle Stoneplate', 'Force of Nature'],
    boots: 'Plated Steelcaps',
    skillOrder: 'Q > E > W',
    combo: 'R (engage) → E → W → Q (slow escaping enemies)',
    tips: [
      'R is unstoppable - cant be CCd during it',
      'Flash + R for longer range engage',
      'Use Q to poke and chase/escape',
      'Wait for key abilities before ulting (Zhonyas, dashes)',
      'Save ult for 3+ man knockups in teamfights',
    ],
    counters: ['Sylas', 'Mordekaiser', 'Gwen'],
    synergies: ['Yasuo', 'Samira', 'Miss Fortune'],
  },

  Leona: {
    name: 'Leona',
    role: 'Tank/Engage Support',
    difficulty: 'Easy',
    playstyle: 'All-in engage support. E in, stun lock enemies, win 2v2s.',
    strengths: ['Tons of CC', 'Tanky', 'Strong all-in', 'Easy to play'],
    weaknesses: ['No sustain', 'All-in or nothing', 'Useless if behind', 'Weak vs poke'],
    powerspikes: {
      early: 'Level 2 E+Q all-in is deadly',
      mid: 'Level 6 - R is great engage or disengage',
      late: 'Frontline for team and CC priority targets',
    },
    coreItems: ['Locket of the Iron Solari', 'Knights Vow', 'Zekes Convergence'],
    situationalItems: ['Thornmail', 'Gargoyle Stoneplate', 'Redemption'],
    boots: 'Mobility Boots or Plated Steelcaps',
    skillOrder: 'Q > W > E',
    combo: 'E (gap close) → Q (stun) → W (tank up) → R (follow up stun)',
    tips: [
      'W before E for tankiness during engage',
      'E roots you briefly - be sure of commit',
      'R can zone or disengage if needed',
      'Passive procs on AA - let ADC proc them',
    ],
    counters: ['Morgana', 'Janna', 'Tahm Kench'],
    synergies: ['Samira', 'Miss Fortune', 'Draven'],
  },

  Blitzcrank: {
    name: 'Blitzcrank',
    role: 'Tank/Catcher Support',
    difficulty: 'Medium',
    playstyle: 'Land hooks to win. One hook can decide the game.',
    strengths: ['Game-changing hooks', 'Strong pick potential', 'Good roams', 'Silence on R'],
    weaknesses: ['Hook dependent', 'Useless if missing Qs', 'No sustain', 'Weak in lane vs poke'],
    powerspikes: {
      early: 'Level 2 - hook + knockup kills',
      mid: 'Mobility boots - roam and hook',
      late: 'One hook on carry wins teamfight',
    },
    coreItems: ['Locket of the Iron Solari', 'Knights Vow', 'Frozen Heart'],
    situationalItems: ['Zekes Convergence', 'Gargoyle Stoneplate', 'Redemption'],
    boots: 'Mobility Boots',
    skillOrder: 'Q > E > W',
    combo: 'Q (hook) → E (knockup) → R (silence) → AA',
    tips: [
      'Walk up to threaten hook - zone without casting',
      'Hook through minion gaps as they die',
      'E can interrupt dashes/channels',
      'Roam mid after pushing wave',
    ],
    counters: ['Morgana', 'Sivir', 'Ezreal'],
    synergies: ['Draven', 'Lucian', 'Samira'],
  },

  // More Mages
  Lux: {
    name: 'Lux',
    role: 'Mage/Artillery',
    difficulty: 'Easy',
    playstyle: 'Poke from range, catch people with Q, one-shot with combo.',
    strengths: ['Long range', 'Strong burst', 'Shield for team', 'Low CD ult late'],
    weaknesses: ['Immobile', 'Skillshot reliant', 'Squishy', 'Weak if behind'],
    powerspikes: {
      early: 'Level 6 - full combo one-shots',
      mid: 'Ludens + Horizon Focus - huge damage',
      late: 'Ult on 20s CD - spam it',
    },
    coreItems: ['Ludens Tempest', 'Horizon Focus', 'Rabadons Deathcap'],
    situationalItems: ['Zhonyas Hourglass', 'Banshees Veil', 'Void Staff'],
    boots: 'Sorcerers Shoes',
    skillOrder: 'E > Q > W',
    combo: 'Q (root) → E → R → AA (proc passive)',
    tips: [
      'E gives vision - use to check bushes',
      'Q roots 2 targets - angle it',
      'R has no cast time - combo fast',
      'W shields twice - hit allies on return',
    ],
    counters: ['Fizz', 'Zed', 'Yasuo'],
    synergies: ['Jarvan', 'Amumu', 'Miss Fortune'],
  },

  Syndra: {
    name: 'Syndra',
    role: 'Burst Mage',
    difficulty: 'Hard',
    playstyle: 'Zone with balls, burst with R. More balls = more damage.',
    strengths: ['High burst', 'Long range stun', 'Zoning power', 'Strong laning'],
    weaknesses: ['Immobile', 'Hard to master', 'Falls off vs tanks', 'Mana hungry'],
    powerspikes: {
      early: 'Level 3 - strong trades',
      mid: 'Ludens + 2 items - one-shot potential',
      late: '7 ball ult deletes anyone',
    },
    coreItems: ['Ludens Tempest', 'Shadowflame', 'Rabadons Deathcap'],
    situationalItems: ['Zhonyas Hourglass', 'Banshees Veil', 'Void Staff'],
    boots: 'Sorcerers Shoes',
    skillOrder: 'Q > W > E',
    combo: 'Q → Q → Q → E (stun) → W → Q → R (7 balls)',
    tips: [
      'More balls out = more ult damage',
      'E pushes ALL balls - set up multi-stuns',
      'W can grab jungle camps/cannons',
      'Scatter the Weak stuns if it hits a ball',
    ],
    counters: ['Fizz', 'Kassadin', 'Yasuo'],
    synergies: ['Jarvan', 'Amumu', 'Lee Sin'],
  },

  // More ADCs
  Caitlyn: {
    name: 'Caitlyn',
    role: 'Marksman',
    difficulty: 'Medium',
    playstyle: 'Bully lane with range, siege towers, snipe with R.',
    strengths: ['Longest AA range', 'Strong lane bully', 'Great siege', 'Headshot damage'],
    weaknesses: ['Weak mid game', 'Low DPS vs tanks', 'Needs setup', 'Trap reliant'],
    powerspikes: {
      early: 'Level 1-3 lane dominance with range',
      mid: 'IE + RFC - headshots hurt',
      late: 'Full crit build - machine gun headshots',
    },
    coreItems: ['Infinity Edge', 'Rapid Firecannon', 'Lord Dominiks Regards'],
    situationalItems: ['Bloodthirster', 'Guardian Angel', 'Mortal Reminder'],
    boots: 'Berserkers Greaves',
    skillOrder: 'Q > W > E',
    combo: 'E (net back) → Q → AA (headshot) → W (trap under them)',
    tips: [
      'Trap under CCd enemies for guaranteed headshot',
      'E gives headshot - weave it in',
      'Use traps to zone and siege',
      'Ult low HP enemies across map',
    ],
    counters: ['Samira', 'Sivir', 'Draven'],
    synergies: ['Lux', 'Morgana', 'Karma'],
  },

  Ezreal: {
    name: 'Ezreal',
    role: 'Marksman',
    difficulty: 'Medium',
    playstyle: 'Poke with Q, stay safe with E. Skill-based ADC.',
    strengths: ['Safe with E', 'Strong poke', 'Flexible builds', 'Good mid game'],
    weaknesses: ['Low DPS if missing Qs', 'Weak late vs crit ADCs', 'No waveclear', 'Team reliant'],
    powerspikes: {
      early: 'Tear + Sheen - Q spam starts',
      mid: 'Manamune + Trinity - strong spike',
      late: 'Full build - Q machine gun',
    },
    coreItems: ['Manamune', 'Trinity Force', 'Serylda\'s Grudge'],
    situationalItems: ['Frozen Heart', 'Maw of Malmortius', 'Guardian Angel'],
    boots: 'Ionian Boots of Lucidity',
    skillOrder: 'Q > E > W',
    combo: 'E (in) → AA → W → Q → AA | Poke: W → Q (procs W)',
    tips: [
      'W+Q procs bonus damage - use for trades',
      'E is your escape - dont waste it',
      'Q reduces all cooldowns - spam it',
      'R at start of fight for damage stacks',
    ],
    counters: ['Draven', 'Kalista', 'Lucian'],
    synergies: ['Karma', 'Yuumi', 'Braum'],
  },

  MissFortune: {
    name: 'Miss Fortune',
    role: 'Marksman',
    difficulty: 'Easy',
    playstyle: 'Lane bully with Q bounce, teamfight with R.',
    strengths: ['Strong laning', 'Devastating ult', 'Easy to play', 'Good poke'],
    weaknesses: ['Immobile', 'Ult channeled', 'Falls off 1v1', 'Predictable'],
    powerspikes: {
      early: 'Level 1-3 - Q bounce chunks',
      mid: 'Collector + IE - crit ult destroys',
      late: 'Full build ult = team wipe',
    },
    coreItems: ['The Collector', 'Infinity Edge', 'Lord Dominiks Regards'],
    situationalItems: ['Bloodthirster', 'Guardian Angel', 'Mortal Reminder'],
    boots: 'Berserkers Greaves',
    skillOrder: 'Q > E > W',
    combo: 'E (slow) → R (ult) | Q bounce off dying minion for poke',
    tips: [
      'Q bounces to target behind - kill minion to chunk enemy',
      'Ult does more damage per wave - full channel important',
      'W passive gives MS - kite with autos',
      'Save ult for wombo combos (Malphite, Amumu)',
    ],
    counters: ['Samira', 'Yasuo', 'Sivir'],
    synergies: ['Leona', 'Nautilus', 'Amumu'],
  },

  // More Fighters/Bruisers
  Aatrox: {
    name: 'Aatrox',
    role: 'Juggernaut',
    difficulty: 'Medium',
    playstyle: 'Hit Q sweetspots for massive damage and healing. Drain tank in fights.',
    strengths: ['Huge healing', 'Strong teamfight', 'Good 1v2 potential', 'Revive on ult'],
    weaknesses: ['Grevious wounds hurts', 'Q is telegraphed', 'Falls off late', 'Kiteable'],
    powerspikes: {
      early: 'Level 3 - full Q combo trades',
      mid: 'Goredrinker + Black Cleaver - sustain monster',
      late: 'Ult makes you raid boss for fights',
    },
    coreItems: ['Eclipse', 'Black Cleaver', 'Serylda\'s Grudge'],
    situationalItems: ['Deaths Dance', 'Guardian Angel', 'Maw of Malmortius'],
    boots: 'Plated Steelcaps or Mercury Treads',
    skillOrder: 'Q > E > W',
    combo: 'Q1 → E (reposition) → Q2 → W (pull) → Q3 (knockup)',
    tips: [
      'Q sweetspots (edges) do bonus damage and heal more',
      'E resets Q animation - combo faster',
      'W pulls after delay - combo with Q3',
      'Ult gives AD and revive - use in fights',
    ],
    counters: ['Fiora', 'Irelia', 'Camille'],
    synergies: ['Lulu', 'Yuumi', 'Orianna'],
  },

  Garen: {
    name: 'Garen',
    role: 'Juggernaut',
    difficulty: 'Easy',
    playstyle: 'Run at enemies with Q, spin with E, execute with R. Simple but effective.',
    strengths: ['Tanky', 'True damage ult', 'Passive regen', 'Simple'],
    weaknesses: ['Kiteable', 'No CC', 'Predictable', 'Weak to ranged'],
    powerspikes: {
      early: 'Level 6 - execute ult',
      mid: 'Stridebreaker + Deadmans - catch people',
      late: 'Full tank - run at backline',
    },
    coreItems: ['Stridebreaker', 'Dead Mans Plate', 'Force of Nature'],
    situationalItems: ['Mortal Reminder', 'Guardian Angel', 'Randuins Omen'],
    boots: 'Plated Steelcaps or Mercury Treads',
    skillOrder: 'E > Q > W',
    combo: 'Q (silence + MS) → E (spin) → R (execute)',
    tips: [
      'Q removes slows and silences',
      'W gives shield and tenacity - use vs CC',
      'E does more damage to isolated targets',
      'R does missing HP damage - use as execute',
    ],
    counters: ['Vayne', 'Quinn', 'Teemo'],
    synergies: ['Yuumi', 'Lulu', 'Morgana'],
  },

  Camille: {
    name: 'Camille',
    role: 'Diver/Fighter',
    difficulty: 'Hard',
    playstyle: 'Split push and dive carries with E+R lockdown.',
    strengths: ['True damage', 'Great mobility', 'Strong dueling', 'Lockdown ult'],
    weaknesses: ['Hard to master', 'Weak early', 'E is telegraphed', 'Squishy early'],
    powerspikes: {
      early: 'Level 6 - ult lockdown enables kills',
      mid: 'Trinity + Ravenous - sustained DPS',
      late: 'True damage Q2 melts anyone',
    },
    coreItems: ['Trinity Force', 'Ravenous Hydra', 'Deaths Dance'],
    situationalItems: ['Guardian Angel', 'Steraks Gage', 'Maw of Malmortius'],
    boots: 'Plated Steelcaps or Mercury Treads',
    skillOrder: 'Q > E > W',
    combo: 'E1 (to wall) → E2 (stun) → AA → Q1 → W → Q2 (true damage)',
    tips: [
      'Q2 after 1.5s deals true damage - wait for it',
      'E stuns if you hit champion with dash',
      'W heals if you hit outer edge',
      'R traps enemy - use on carries',
    ],
    counters: ['Jax', 'Renekton', 'Poppy'],
    synergies: ['Orianna', 'Lulu', 'Karma'],
  },

  Renekton: {
    name: 'Renekton',
    role: 'Fighter/Diver',
    difficulty: 'Easy',
    playstyle: 'Lane bully with fury-empowered abilities. Snowball early, dive carries.',
    strengths: ['Strong early', 'Great sustain', 'Point-click stun', 'Dive potential'],
    weaknesses: ['Falls off hard', 'Short range', 'Needs fury', 'Useless if behind'],
    powerspikes: {
      early: 'Level 3 - empowered W is deadly',
      mid: 'BOTRK + Cleaver - peak strength',
      late: 'Falls off - end game early',
    },
    coreItems: ['Blade of the Ruined King', 'Black Cleaver', 'Deaths Dance'],
    situationalItems: ['Guardian Angel', 'Steraks Gage', 'Gargoyle Stoneplate'],
    boots: 'Plated Steelcaps or Mercury Treads',
    skillOrder: 'Q > E > W',
    combo: 'E (in) → W (stun) → Q → AA → E (out) | With fury: save fury for W',
    tips: [
      '50+ fury empowers next ability - manage it',
      'Empowered W stuns longer and breaks shields',
      'E gives fury if you hit enemy',
      'R gives instant fury and stats - use in fights',
    ],
    counters: ['Quinn', 'Vayne', 'Illaoi'],
    synergies: ['Jarvan', 'Orianna', 'Lulu'],
  },

  // Assassins
  Talon: {
    name: 'Talon',
    role: 'Assassin',
    difficulty: 'Medium',
    playstyle: 'Roam constantly, jump walls, one-shot squishies.',
    strengths: ['Insane roams', 'Wall hop passive', 'Fast burst', 'Snowballs hard'],
    weaknesses: ['Falls off late', 'Weak vs armor', 'Ult CD dependent', 'Useless if behind'],
    powerspikes: {
      early: 'Level 2 - W+Q kills with ignite',
      mid: 'Youmuus - roam speed + lethality',
      late: 'Look for picks only',
    },
    coreItems: ['Youmuus Ghostblade', 'Eclipse', 'Serylda\'s Grudge'],
    situationalItems: ['Edge of Night', 'Guardian Angel', 'Black Cleaver'],
    boots: 'Ionian Boots of Lucidity or Mobility Boots',
    skillOrder: 'W > Q > E',
    combo: 'W (out) → Q (gap close) → AA → R → AA (bleed passive procs)',
    tips: [
      'E lets you hop ANY unique wall - path creatively',
      '3 abilities + passive = bleed proc - huge damage',
      'Roam bot when wave is pushed',
      'R gives invisibility - use to escape or reposition',
    ],
    counters: ['Pantheon', 'Malzahar', 'Lissandra'],
    synergies: ['Nautilus', 'Leona', 'Jarvan'],
  },

  Akali: {
    name: 'Akali',
    role: 'Assassin',
    difficulty: 'Hard',
    playstyle: 'Weave in and out with E and R, burst with passive-empowered autos.',
    strengths: ['High outplay', 'Great mobility', 'Shroud invisibility', 'Mixed damage'],
    weaknesses: ['Hard to master', 'Weak early', 'Energy hungry', 'Falls off vs tanks'],
    powerspikes: {
      early: 'Level 6 - all-in potential',
      mid: 'Hextech + Zhonyas - strong assassin',
      late: 'Picks in teamfights, cant frontline',
    },
    coreItems: ['Hextech Rocketbelt', 'Zhonyas Hourglass', 'Shadowflame'],
    situationalItems: ['Rabadons Deathcap', 'Void Staff', 'Lich Bane'],
    boots: 'Sorcerers Shoes',
    skillOrder: 'Q > E > W',
    combo: 'E1 → E2 → Q → AA (passive) → R1 → Q → AA → R2 (execute)',
    tips: [
      'Passive empowered AA does bonus damage - proc it',
      'W shroud makes you invisible - use to dodge/reset',
      'E2 follows target anywhere - use for chases',
      'R2 is execute - save for low HP',
    ],
    counters: ['Kassadin', 'Galio', 'Annie'],
    synergies: ['Nautilus', 'Jarvan', 'Orianna'],
  },

  // Junglers
  Viego: {
    name: 'Viego',
    role: 'Skirmisher',
    difficulty: 'Medium',
    playstyle: 'Get resets by possessing enemies. Take over fights with stolen abilities.',
    strengths: ['Reset on kills', 'Steals abilities', 'Good sustain', 'Flexible'],
    weaknesses: ['Needs to snowball', 'Squishy', 'Relies on resets', 'Hard to teamfight'],
    powerspikes: {
      early: 'Level 3 - good ganks with W',
      mid: 'BOTRK + Trinity - dueling power',
      late: 'Teamfight resets = pentakill potential',
    },
    coreItems: ['Blade of the Ruined King', 'Trinity Force', 'Deaths Dance'],
    situationalItems: ['Guardian Angel', 'Steraks Gage', 'Wits End'],
    boots: 'Plated Steelcaps or Mercury Treads',
    skillOrder: 'Q > W > E',
    combo: 'W (stun) → Q → AA → E (mist) → Possess on kill → Repeat',
    tips: [
      'Possessing gives full HP reset - chain kills',
      'E gives camo in mist - use for ganks',
      'R resets on possession - spam it',
      'Take over fed enemies to use their items',
    ],
    counters: ['Rammus', 'Poppy', 'Lee Sin'],
    synergies: ['Lulu', 'Orianna', 'Karma'],
  },

  KhaZix: {
    name: 'Kha\'Zix',
    role: 'Assassin',
    difficulty: 'Medium',
    playstyle: 'Isolate and delete targets. Evolve for power spikes.',
    strengths: ['Isolation damage', 'Strong invades', 'Snowballs hard', 'Invisibility'],
    weaknesses: ['Weak in teamfights', 'Needs isolation', 'Falls off vs grouped', 'Squishy'],
    powerspikes: {
      early: 'Level 6 - first evolution',
      mid: 'Duskblade + evolved Q - one-shots',
      late: 'Pick isolated targets, dont teamfight',
    },
    coreItems: ['Duskblade of Draktharr', 'Edge of Night', 'Serylda\'s Grudge'],
    situationalItems: ['Guardian Angel', 'Black Cleaver', 'Maw of Malmortius'],
    boots: 'Ionian Boots of Lucidity',
    skillOrder: 'Q > W > E',
    combo: 'R (invis) → Q (isolated) → AA → W → E out (or E resets on kill)',
    tips: [
      'Evolve Q first for damage, E for resets, R for safety',
      'Isolated targets take bonus damage - essential',
      'R gives invis - use to reposition in fights',
      'E resets on kill - chain assassinations',
    ],
    counters: ['Rammus', 'Lee Sin', 'Elise'],
    synergies: ['Orianna', 'Lulu', 'Nautilus'],
  },

  Hecarim: {
    name: 'Hecarim',
    role: 'Diver',
    difficulty: 'Easy',
    playstyle: 'Farm fast, run at enemies with E, fear with R.',
    strengths: ['Fast clear', 'Strong ganks', 'Teamfight ult', 'Scales well'],
    weaknesses: ['Weak early dueling', 'Needs ramp up', 'Kiteable early', 'Mana hungry'],
    powerspikes: {
      early: 'Level 6 - R engage',
      mid: 'Trinity + Spear - run people down',
      late: 'Full build = unkillable while dealing damage',
    },
    coreItems: ['Trinity Force', 'Spear of Shojin', 'Deaths Dance'],
    situationalItems: ['Dead Mans Plate', 'Force of Nature', 'Guardian Angel'],
    boots: 'Plated Steelcaps or Mercury Treads',
    skillOrder: 'Q > E > W',
    combo: 'E (charge) → R (fear into team) → Q spam → W (sustain)',
    tips: [
      'E gains damage over charge time - run at them',
      'R fears away from center - angle it to push into team',
      'Q spam is your DPS - keep pressing it',
      'W heals based on damage around you - use in fights',
    ],
    counters: ['Lillia', 'Kindred', 'Graves'],
    synergies: ['Orianna', 'Lulu', 'Yasuo'],
  },

  // More supports
  Soraka: {
    name: 'Soraka',
    role: 'Enchanter Support',
    difficulty: 'Easy',
    playstyle: 'Heal your team constantly. Global ult saves allies anywhere.',
    strengths: ['Insane healing', 'Global ult', 'Silence zone', 'Easy to play'],
    weaknesses: ['Squishy', 'W costs HP', 'No mobility', 'Grievous wounds destroys her'],
    powerspikes: {
      early: 'Level 6 - global save with R',
      mid: 'Moonstone + Warmogs - infinite sustain',
      late: 'Keep team alive through anything',
    },
    coreItems: ['Moonstone Renewer', 'Warmogs Armor', 'Redemption'],
    situationalItems: ['Staff of Flowing Water', 'Mikaels Blessing', 'Spirit Visage'],
    boots: 'Ionian Boots of Lucidity',
    skillOrder: 'W > Q > E',
    combo: 'Q (hit for HP restore) → W (heal ally) → E (silence zone) → R (team heal)',
    tips: [
      'Q restores your HP - hit enemies before healing',
      'E silences then roots - put under assassins',
      'R is global - watch minimap for low allies',
      'Warmogs lets you heal without losing HP (at 1100 bonus HP)',
    ],
    counters: ['Pyke', 'Blitzcrank', 'Nautilus'],
    synergies: ['Kogmaw', 'Jinx', 'Vayne'],
  },

  Senna: {
    name: 'Senna',
    role: 'Enchanter/Marksman Support',
    difficulty: 'Medium',
    playstyle: 'Poke and heal simultaneously. Scale infinitely with souls.',
    strengths: ['Scales infinitely', 'Long range', 'Heals and damages', 'Global ult'],
    weaknesses: ['Squishy', 'Slow attack speed', 'Immobile', 'Needs souls'],
    powerspikes: {
      early: 'Q poke and sustain',
      mid: '60+ souls - noticeable range/crit',
      late: '100+ souls - becomes second ADC',
    },
    coreItems: ['Umbral Glaive', 'Eclipse', 'Rapid Firecannon'],
    situationalItems: ['Guardian Angel', 'Edge of Night', 'Lord Dominiks'],
    boots: 'Boots of Swiftness',
    skillOrder: 'Q > W > E',
    combo: 'AA → Q (heals ally, damages enemy) → W (root) → AA → R (global)',
    tips: [
      'Collect souls from minions and champions',
      'Q goes through enemies - line up heal and poke',
      'E camo helps team approach or escape',
      'R is global - save allies or snipe kills',
    ],
    counters: ['Blitzcrank', 'Nautilus', 'Leona'],
    synergies: ['Tahm Kench', 'Seraphine', 'Jhin'],
  },

  Pyke: {
    name: 'Pyke',
    role: 'Assassin Support',
    difficulty: 'Hard',
    playstyle: 'Roam and assassinate. Share ult gold with team.',
    strengths: ['Gold generation', 'Execute ult', 'Strong roams', 'Camouflage'],
    weaknesses: ['Squishy', 'Cant build HP', 'Falls off late', 'High skill cap'],
    powerspikes: {
      early: 'Level 6 - execute unlocked',
      mid: 'Duskblade + Umbral - lethality spike',
      late: 'Get resets or youre useless',
    },
    coreItems: ['Duskblade of Draktharr', 'Umbral Glaive', 'Edge of Night'],
    situationalItems: ['Youmuus Ghostblade', 'Guardian Angel', 'Serpents Fang'],
    boots: 'Mobility Boots',
    skillOrder: 'Q > E > W',
    combo: 'W (camo) → E (dash + stun) → Q (hook) → R (execute)',
    tips: [
      'R execute threshold shown - wait for X',
      'E stun hits behind you - dash through them',
      'W heals damage taken - use to survive poke',
      'Ult gives gold to you AND last assister',
    ],
    counters: ['Nautilus', 'Leona', 'Morgana'],
    synergies: ['Draven', 'Kalista', 'Lucian'],
  },

  // Junglers
  LeeSin: {
    name: 'Lee Sin',
    role: 'Fighter/Assassin',
    difficulty: 'Hard',
    playstyle: 'Early game ganks and invades. Make plays with insec kicks.',
    strengths: ['Strong early game', 'High mobility', 'Insec plays', 'Invade potential'],
    weaknesses: ['Falls off hard', 'High skill cap', 'Bad if behind', 'Energy management'],
    powerspikes: {
      early: 'Level 3 ganks are deadly',
      mid: 'Eclipse + dirk - burst squishies',
      late: 'Kick priority targets into team',
    },
    coreItems: ['Eclipse', 'Black Cleaver', 'Deaths Dance'],
    situationalItems: ['Guardian Angel', 'Maw of Malmortius', 'Steraks Gage'],
    boots: 'Plated Steelcaps or Mercury Treads',
    skillOrder: 'Q > E > W',
    combo: 'Q1 → Q2 → AA → E → AA → R | Insec: Ward → W → R → Q',
    tips: [
      'Ward jump is essential - practice it',
      'Insec = W behind enemy → R into team',
      'Invade early - you win most 1v1s',
      'End early - you fall off late',
    ],
    counters: ['Rammus', 'Elise', 'Shyvana'],
    synergies: ['Yasuo', 'Orianna', 'Samira'],
  },
};

// Get guide for a champion
export function getChampionGuide(championName: string): ChampionGuide | null {
  // Try direct match first
  if (CHAMPION_GUIDES[championName]) {
    return CHAMPION_GUIDES[championName];
  }

  // Try case-insensitive match
  const normalizedName = championName.replace(/[^a-zA-Z]/g, '').toLowerCase();
  for (const [key, guide] of Object.entries(CHAMPION_GUIDES)) {
    if (key.toLowerCase() === normalizedName) {
      return guide;
    }
  }

  return null;
}

// Get all available champion guides
export function getAvailableGuides(): string[] {
  return Object.keys(CHAMPION_GUIDES);
}
