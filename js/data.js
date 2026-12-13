"use strict";

/* ==========================================================================
   Game Data — Static data tables for Warhammer Survivors Planner
   ========================================================================== */

/* ==========================================================================
   0. CONFIGURATION
   ========================================================================== */
/** Application limits, UI tokens, and URL defaults. */
/**
 * @typedef {Object} PlannerConfig
 * @property {{MAX_WEAPONS: number, MAX_PASSIVES: number}} SLOTS Selection limits.
 * @property {{COLUMNS: number}} GRID Grid layout dimensions.
 * @property {UniverseKey[]} UNIVERSES Supported universe keys.
 * @property {Record<string, string>} TILE_STATES Tile status tokens.
 * @property {{DEFAULT_SITES: string}} URLS Default hosted planner URLs.
 */

/** @type {PlannerConfig} */
export const CONFIG = {
  SLOTS: {
    MAX_WEAPONS: 6,
    MAX_PASSIVES: 6,
  },
  GRID: {
    COLUMNS: 8,
  },
  UNIVERSES: ["40k", "aos"],
  TILE_STATES: {
    SELECTABLE: "selectable",
    AUTO: "auto",
    SELECTED: "selected",
    EVOLVED: "evolved",
    STAGE: "stage",
    SYNERGY: "synergy",
    SEALED: "sealed",
    JOB_DONE: "job-done",
    UPGRADE_ME: "upgrade-me",
    DISABLED: "disabled",
  },
  URLS: {
    DEFAULT_SITES:
      "https://sites.google.com/view/warhammersurvivorsplanner/full-page-embed",
  },
};

/** @typedef {"40k" | "aos"} UniverseKey */
/** @typedef {UniverseKey | "shared"} DataUniverse */

/* ==========================================================================
   1a. UNIFIED WEAPON LOOKUP TABLE
   All weapon data in a single structured object keyed by short ID.
   Each entry: { name, description, type, passive, evolution?, universe, baneOf?, expansion? }
   ========================================================================== */

/**
 * @typedef {Object} Weapon
 * @property {string} name - Display name of the weapon.
 * @property {string} description - Flavor text describing the weapon.
 * @property {"base" | "evol" | "gift" | "grant" | "grant_evolved"} type - Weapon category.
 * @property {string|null} [passive] - Passive ID required for evolution, or null.
 * @property {string} [evolution] - Short ID of the evolved weapon.
 * @property {DataUniverse} universe - Universe this weapon belongs to.
 * @property {string} [baneOf] - Boss ID this weapon is bane of.
 * @property {boolean} [expansion] - Whether the weapon is from an expansion.
 */

/** @type {Record<string, Weapon>} */
export const WEAPONS = {
  cs: {
    name: "Chainsword",
    description: "Horizontal slash attack, hacks through enemies.",
    type: "base",
    passive: "tm",
    evolution: "ec",
    universe: "40k",
  },
  ec: {
    name: "Eviscerator Chainsword",
    description:
      "Evolved Chainsword. Brutal horizontal slash attack that inflicts Bleeding.",
    type: "evol",
    universe: "40k",
  },
  lg: {
    name: "Lasgun",
    description:
      "Shoots a las bolt at the nearest enemy. Damage decreases over distance.",
    type: "base",
    passive: "gn",
    evolution: "mg",
    universe: "40k",
  },
  mg: {
    name: "Meltagun",
    description:
      "Evolved Lasgun. Extremely powerful, short-ranged beam. Deals bonus damage to bosses and close enemies.",
    type: "evol",
    universe: "40k",
  },
  bg: {
    name: "Boltgun",
    description: "Fires exploding bolts in the faced direction.",
    type: "base",
    passive: "dc",
    evolution: "hb",
    universe: "40k",
  },
  hb: {
    name: "Heavy Bolter",
    description:
      "Evolved Boltgun. Lays down a constant barrage of suppressing fire.",
    type: "evol",
    universe: "40k",
  },
  sf: {
    name: "Shield of Faith",
    description:
      "Pulses a holy aura outwards, damaging and knocking back enemies.",
    type: "base",
    passive: "bt",
    evolution: "ew",
    universe: "40k",
  },
  ew: {
    name: "Emperor's Wrath",
    description:
      "Evolved Shield of Faith. A blazing aura that scorches nearby foes and heals the bearer.",
    type: "evol",
    universe: "40k",
  },
  fl: {
    name: "Flamer",
    description: "Shoots arcs of fire at random enemies. Does heavy damage.",
    type: "base",
    passive: "gl",
    evolution: "hf",
    universe: "40k",
  },
  hf: {
    name: "Heavy Flamer",
    description:
      "Evolved Flamer. Fires twin-jets of burning promethium, spreading fire to nearby foes.",
    type: "evol",
    universe: "40k",
  },
  cg: {
    name: "Combat Shotgun",
    description: "Fires in a wide spread at short range.",
    type: "base",
    passive: "mt",
    evolution: "es",
    universe: "40k",
  },
  es: {
    name: "Executioner shotgun",
    description:
      "Evolved Combat Shotgun. Executioner rounds seek out their target.",
    type: "evol",
    universe: "40k",
  },
  wb: {
    name: "Whirlwind Battery",
    description: "Rains missiles down on random enemies.",
    type: "base",
    passive: "lgs",
    evolution: "ob",
    universe: "40k",
  },
  ob: {
    name: "Orbital Bombardment",
    description:
      "Evolved Whirlwind Battery. Obliterates enemies leaving nothing but scorched ruin in its wake.",
    type: "evol",
    universe: "40k",
  },
  fg: {
    name: "Frag Grenade",
    description: "Throws a grenade at a random enemy.",
    type: "base",
    passive: "bd",
    evolution: "rp",
    universe: "40k",
  },
  rp: {
    name: "Ripper Pistol",
    description:
      "Gift of Frag Grenade. Fires a burst of bullets. Poisons enemies.",
    type: "gift",
    universe: "40k",
  },
  mb: {
    name: "Mechanical Bite",
    description: "Chomps enemies in a circling zone.",
    type: "base",
    passive: "sa",
    evolution: "rd",
    universe: "40k",
  },
  rd: {
    name: "Remote Detonation",
    description:
      "Evolved Mechanical Bite. Adds an electrical explosion to the target area, Stuns enemies.",
    type: "evol",
    universe: "40k",
  },
  pk: {
    name: "Power Klaw",
    description: "Powerful slashes that attack faster when health is low.",
    type: "base",
    passive: "dls",
    evolution: "be",
    universe: "40k",
  },
  be: {
    name: "Bale Eye",
    description:
      "Gift of Power Klaw. An 'evil eye' implant firing a short ranged laser, Battle-Shocks Orks. Bane of Ghazghkull Thraka.",
    type: "gift",
    universe: "40k",
    baneOf: "ghaz",
  },
  ab: {
    name: "Ardent Blade",
    description:
      "Fires a large blade blossoming with roses in the player facing direction.",
    type: "base",
    passive: "tk",
    evolution: "wm",
    universe: "40k",
  },
  wm: {
    name: "Weapon of the Matriarch",
    description:
      "Evolved Ardent Blade. Unleashes a burning horizontal strike. Bane of the Great Unclean One.",
    type: "evol",
    universe: "40k",
    baneOf: "guo",
  },
  pf: {
    name: "Power Fist",
    description: "Arcing punching attack, knocks back enemies.",
    type: "base",
    passive: "ca",
    evolution: "gu",
    universe: "40k",
  },
  gu: {
    name: "Gauntlets Of Ultramar",
    description:
      "Evolved Power Fist. Two fists that smash enemies and spray projectiles. Bane of the Norn Emissary.",
    type: "evol",
    universe: "40k",
    baneOf: "norn",
  },
  sb: {
    name: "Storm Bolter",
    description: "Bursts of diagonal bolter fire.",
    type: "base",
    passive: "lb",
    evolution: "ac",
    universe: "40k",
  },
  ac: {
    name: "Assault Cannon",
    description:
      "Evolved Storm Bolter. Rapid-firing cannon that unleashes a storm of bolts.",
    type: "evol",
    universe: "40k",
  },
  bc: {
    name: "Battle Cannon",
    description:
      "A high explosive shell that detonates on contact with an enemy or terrain.",
    type: "base",
    passive: "rc",
    evolution: "ss",
    universe: "40k",
  },
  ss: {
    name: "Side Sponsons",
    description:
      "Evolved Battle Cannon. Fires twin explosive shells from side-mounted sponsons.",
    type: "evol",
    universe: "40k",
  },
  sp: {
    name: "Spear of the Faithful",
    description:
      "Execute multiple thrusting attacks by changing vertical direction.",
    type: "base",
    passive: "co",
    evolution: "tr",
    universe: "40k",
  },
  tr: {
    name: "Thorn of the White Rose",
    description:
      "Evolved Spear of the Faithful. A holy lance that pierces through enemies, leaving a trail of fire.",
    type: "evol",
    universe: "40k",
  },
  cr: {
    name: "Crozius Arcanum",
    description: "Attacks and Stuns nearby enemies. Deals retaliatory damage.",
    type: "base",
    passive: "lb",
    evolution: "bf",
    universe: "40k",
  },
  bf: {
    name: "Benediction of Fury",
    description:
      "Evolved Crozius Arcanum. Channels lightning through the crozius, Shocking and Stunning nearby enemies.",
    type: "evol",
    universe: "40k",
  },
  sm: {
    name: "Smite",
    description: "Lightning that strikes the toughest nearby enemy.",
    type: "base",
    passive: "av",
    evolution: "fa",
    universe: "40k",
  },
  fa: {
    name: "Fury of the Ancients",
    description:
      "Evolved Smite. Calls down a pillar of warp energy that devastates the toughest enemy.",
    type: "evol",
    universe: "40k",
  },
  at: {
    name: "Archeotech",
    description: "Ancient technology. Grants a free evolved weapon slot.",
    type: "grant",
    passive: null,
    evolution: "rl",
    universe: "40k",
  },
  rl: {
    name: "Reliquary",
    description:
      "Evolved Archeotech. A powerful relic weapon chosen from available evolutions.",
    type: "grant_evolved",
    universe: "40k",
  },
  fi: {
    name: "Fidelis",
    description:
      "Underslung Heavy Bolter. Chance to trigger a miracle, increasing Attacks.",
    type: "base",
    passive: "gd",
    evolution: "pm",
    universe: "40k",
  },
  pm: {
    name: "Purgator Mirabilis",
    description:
      "Gift of Fidelis. Righteous missile salvos. Collecting coins increases next volley.",
    type: "gift",
    universe: "40k",
  },
  se: {
    name: "Storm Eagle Rocket",
    description: "Potent weapon of mass destruction.",
    type: "base",
    passive: "wd",
    evolution: "dm",
    universe: "40k",
  },
  dm: {
    name: "Deathstrike Missile",
    description:
      "Evolved Storm Eagle Rocket. Annihilates enemies, accumulates bonus XP.",
    type: "evol",
    universe: "40k",
  },
  na: {
    name: "Narthecium",
    description: "Restores Wounds based on Skill and Toughness.",
    type: "base",
    expansion: true,
    passive: null,
    evolution: "vs",
    universe: "40k",
  },
  vs: {
    name: "Vivispectrum",
    description:
      "Gift of Narthecium. Scanned enemies generate stat-boosting pickups and additional Redeployments.",
    type: "gift",
    expansion: true,
    universe: "40k",
  },
  cb: {
    name: "Condemnor Boltgun",
    description:
      "Prepares projectiles while moving, unleashing them when stopping. Deals critical damage at max range.",
    type: "base",
    expansion: true,
    passive: null,
    evolution: "vgr",
    universe: "40k",
  },
  vgr: {
    name: "Vortex Grenade",
    description:
      "Gift of Condemnor Boltgun. Grenades create vortexes pulling enemies into their area.",
    type: "gift",
    expansion: true,
    universe: "40k",
  },
  ta: {
    name: "Tempest Axes",
    description: "Makes a series of horizontal slashes at increasing distance.",
    type: "base",
    passive: "sa",
    evolution: "wa",
    universe: "aos",
  },
  wa: {
    name: "Whirlwind Axes",
    description:
      "Evolved Tempest Axes. Swirling horizontal axes infused with lightning.",
    type: "evol",
    universe: "aos",
  },
  bp: {
    name: "Brace of Pistols",
    description: "Shoots dual bursts of smoky bullets at the nearest enemy.",
    type: "base",
    passive: "bd",
    evolution: "dp",
    universe: "aos",
  },
  dp: {
    name: "Duelling Pistols",
    description:
      "Evolved Brace of Pistols. Rapid-firing dual pistols with increased accuracy.",
    type: "evol",
    universe: "aos",
  },
  nf: {
    name: "Nebulous Sea-Fog",
    description:
      "A constant, shimmering fog radiates out, damaging and slowing nearby enemies.",
    type: "base",
    passive: "bt",
    evolution: "ai",
    universe: "aos",
  },
  ai: {
    name: "Aquatic Illusions",
    description:
      "Evolved Nebulous Sea-Fog. A swirling tidal wave that drowns nearby enemies.",
    type: "evol",
    universe: "aos",
  },
  fc: {
    name: "Fusil-Cannon",
    description:
      "Shoots bullets in the faced direction, and bashes enemies with a shield.",
    type: "base",
    passive: null,
    evolution: "lf",
    universe: "aos",
  },
  lf: {
    name: "Long-Fusil",
    description:
      "Evolved Fusil-Cannon. Targeted sniper shot, Ogor uses its shield.",
    type: "evol",
    universe: "aos",
  },
  bs: {
    name: "Boltstorm Pistol",
    description: "Shoots at the nearest enemy.",
    type: "base",
    passive: "dc",
    evolution: "tc",
    universe: "aos",
  },
  tc: {
    name: "Typhoon Crossbow",
    description:
      "Evolved Boltstorm Pistol. Shoots powerful bolts of thunderous lightning at the foes of Sigmar.",
    type: "evol",
    universe: "aos",
  },
  gb: {
    name: "Grandblade",
    description: "Slow but powerful, cuts through swathes of enemies.",
    type: "base",
    passive: "tm",
    evolution: "cg2",
    universe: "aos",
  },
  cg2: {
    name: "Celestial Greatsword",
    description:
      "Evolved Grandblade. Strikes with additional slashes and makes multiple large sweep attacks.",
    type: "evol",
    universe: "aos",
  },
  cy: {
    name: "Cyclone Sword",
    description:
      "A sword swept along by a powerful gust of wind, targeting enemies before returning to the wielder.",
    type: "base",
    passive: "mt",
    evolution: "vg",
    universe: "aos",
  },
  vg: {
    name: "Voice of the God-King",
    description:
      "Gift of Cyclone Sword which can recharge this weapon, triggering a divine lightning strike.",
    type: "gift",
    universe: "aos",
  },
  fp: {
    name: "Flintlock Pistols",
    description: "Trick shots that ricochet off enemies.",
    type: "base",
    passive: "av",
    evolution: "af",
    universe: "aos",
  },
  af: {
    name: "Aqshian Firestakes",
    description:
      "Evolved Flintlock Pistol. Endlessly ricochets, does extra damage to magic users. Bane of Vizzik Skour.",
    type: "evol",
    universe: "aos",
    baneOf: "vizz",
  },
  fg2: {
    name: "Fyrestorm Greataxe",
    description:
      "An axe that swings based on movement. Damage affects duration.",
    type: "base",
    passive: "kmr",
    evolution: "zt",
    universe: "aos",
  },
  zt: {
    name: "Zangrom-Thaz",
    description:
      "Evolved Fyrestorm Greataxe. A fast swinging axe that burns enemies. Bane of Trugg.",
    type: "evol",
    universe: "aos",
    baneOf: "trug",
  },
  sw: {
    name: "Stormcharged Warhammer",
    description: "Hammer strikes that target nearby groups of enemies.",
    type: "base",
    passive: "tk",
    evolution: "us",
    universe: "aos",
  },
  us: {
    name: "Uskavar the Sunderer",
    description:
      "Gift of Stormcharged Warhammer. A slam of thunderous retribution that responds to nearby enemies. Bane of Skarbrand.",
    type: "gift",
    passive: "np",
    evolution: "gm",
    universe: "aos",
    baneOf: "skar",
  },
  gm: {
    name: "Ghal Maraz",
    description:
      "Gift of Uskavar the Sunderer. Nought may escape the divine wrath of the Great Shatterer.",
    type: "gift",
    universe: "aos",
  },
  bz: {
    name: "Brazier Staff",
    description: "Arcing magma projectiles.",
    type: "base",
    passive: "lgs",
    evolution: "mr",
    universe: "aos",
  },
  mr: {
    name: "Master of Runes",
    description:
      "Evolved Brazier Staff. Projectiles explode on the ground, inflicting Burning.",
    type: "evol",
    universe: "aos",
  },
  tt: {
    name: "Twin-Tailed Cat",
    description:
      "Summons 'Little Watchers' that attack enemies and might fetch pickup.",
    type: "base",
    passive: "gd",
    evolution: "eg",
    universe: "aos",
  },
  eg: {
    name: "Enchanted Glove",
    description:
      "Evolved Twin-Tailed Cat. 'Little Watchers' provide positive effect from collecting items.",
    type: "evol",
    universe: "aos",
  },
  bh: {
    name: "Blade of the High Heavens",
    description:
      "Powerful slashes in front and behind. Grants Blessed upon defeating many enemies.",
    type: "base",
    passive: "rc",
    evolution: "th",
    universe: "aos",
  },
  th: {
    name: "Thengavar",
    description:
      "Evolved Blade of the High Heavens. Sweeping celestial slashes that strike with divine power.",
    type: "gift",
    universe: "aos",
  },
  pk2: {
    name: "Poisoned Throwing Knives",
    description:
      "Throws a blade projectile that might bounce off enemies and inflict Poisoned.",
    type: "base",
    passive: "gn",
    evolution: "bv",
    universe: "aos",
  },
  bv: {
    name: "Bladed Vortex",
    description:
      "Evolved Poisoned Throwing Knives. A vortex of poisoned blades that home in on enemies.",
    type: "evol",
    universe: "aos",
  },
  rg: {
    name: "Rope & Grapnel",
    description:
      "Shoots a hook that restrains enemies, may instantly kill weaker foes.",
    type: "base",
    passive: "wd",
    evolution: "gr",
    universe: "aos",
  },
  gr: {
    name: "Ghost of Rhea",
    description:
      "Gift of Rope & Grapnel. Summons the Ghost of Rhea to charge forward and explode.",
    type: "gift",
    universe: "aos",
  },
  mw: {
    name: "Mystical Ward",
    description:
      "Blocks damage with a mystical ward that deals retaliatory damage when struck.",
    type: "base",
    passive: "gl",
    evolution: "wl",
    universe: "aos",
  },
  wl: {
    name: "Warding Lantern",
    description:
      "Evolved Mystical Ward. When all wards are depleted, releases a radiant explosion which can spread Burning.",
    type: "evol",
    universe: "aos",
  },
  ex: {
    name: "Exotic Weaponry",
    description: "Exotic weaponry. Choose any unlocked base weapon.",
    type: "grant",
    passive: null,
    evolution: "ap",
    universe: "aos",
  },
  ap: {
    name: "Artefacts of Power",
    description:
      "Evolved Exotic Weaponry. A powerful artefact weapon chosen from available evolutions.",
    type: "grant_evolved",
    universe: "aos",
  },
  no: {
    name: "Nuln Oil",
    description: "Paint pots that splash enemies with corrosive liquid.",
    type: "base",
    passive: "hg",
    evolution: "me",
    universe: "shared",
  },
  me: {
    name: "Mordant Earth",
    description:
      "Evolved Nuln Oil. Paint pots that create a damaging puddle on the ground.",
    type: "evol",
    universe: "shared",
  },
  d6: {
    name: "D6 Dice",
    description:
      "Bouncing dice that explode on impact. Damage depends on the rolled face.",
    type: "base",
    passive: "sc",
    evolution: "sd",
    universe: "shared",
  },
  sd: {
    name: "Sustained Fire Dice",
    description:
      "Evolved D6 Dice. Bouncing dice with increased damage and sustained fire effect.",
    type: "evol",
    universe: "shared",
  },
  wi: {
    name: "War-Iron",
    description: "Vertical War-Iron attacks.",
    type: "base",
    passive: null,
    evolution: "rnp",
    universe: "aos",
  },
  rnp: {
    name: "Runic Power",
    description:
      "Evolved War-Iron. Damaging War-Irons and runes cover a large area. May trigger retaliatory damage.",
    type: "evol",
    universe: "aos",
  },
  hsb: {
    name: "Heartseeker Bow",
    description:
      "Shoots lethal arrows in the faced direction. Charges heavy attack faster when stationary. Critical hits can create Blood Drops.",
    type: "base",
    passive: "lb",
    evolution: "ba",
    universe: "aos",
  },
  ba: {
    name: "Blood Arrows",
    description:
      "Gift of Heartseeker Bow. A hail of arrows rains down from the skies, inflicting Bleeding and Critical Hits.",
    type: "gift",
    universe: "aos",
  },
  bhn: {
    name: "Battle Horn",
    description: "Fires growing pulses of sound in the faced direction.",
    type: "base",
    passive: null,
    evolution: "boa",
    universe: "aos",
  },
  boa: {
    name: "Banner of Apotheosis",
    description:
      "Gift of Battle Horn. Heals and protects against negative status effects. Causes enemies to become Vulnerable.",
    type: "gift",
    universe: "aos",
  },
};

/** @type {Record<string, {name: string, universe: DataUniverse}>} Weapon art without a playable weapon record. */
export const NON_ROSTER_WEAPON_ART = {
  bhf: { name: "Brazier of Holy Fire", universe: "40k" },
  rb: { name: "Retaliatory Bite", universe: "40k" },
  sq: { name: "Squish", universe: "40k" },
  psy: { name: "Psyoculum", universe: "40k" },
  cbb: { name: "Cinderblast Bomb", universe: "aos" },
  qs: { name: "Quicksilver Swords", universe: "aos" },
};

/* ==========================================================================
   1b. UNIFIED PASSIVE LOOKUP TABLE
   All passive data in a single structured object keyed by short ID.
   Each entry: { name, description, universe }
   ========================================================================== */

/**
 * @typedef {Object} Passive
 * @property {string} name - Display name of the passive.
 * @property {string} description - Flavor text describing the passive effect.
 * @property {DataUniverse} universe - Universe this passive belongs to.
 */

/** @type {Record<string, Passive>} */
export const PASSIVES = {
  // 40K-specific passives
  dls: {
    name: "Da Lucky Stikk",
    description:
      "Increases Chance and Bait as it levels up, attracting more enemies.",
    universe: "40k",
  },
  ca: {
    name: "Codex Astartes",
    description:
      "Improves combat effectiveness and reduces Corruption. At max level, adds 2 projectiles and 3 Redeployments.",
    universe: "40k",
  },
  // AoS-specific passives
  kmr: {
    name: "Kragg Blackhammer's Master Rune",
    description: "Raises the level of every other held passive by one.",
    universe: "aos",
  },
  np: {
    name: "Null Pendant",
    description:
      "Weakens enemy magic, healing, and magical attacks; higher ranks further reduce their effects.",
    universe: "aos",
  },
  // Shared passives
  wd: {
    name: "White Dwarf",
    description: "Increases experience gained from Gems by 8% per rank.",
    universe: "shared",
  },
  gn: {
    name: "Gauntlet",
    description: "Increases inflicted damage by 10% per rank.",
    universe: "shared",
  },
  gl: {
    name: "Glue",
    description:
      "Reduces incoming damage by 1 and increases retaliatory damage by 10%.",
    universe: "shared",
  },
  bd: {
    name: "Bandolier",
    description: "Reduces weapon reload time by 8% per rank.",
    universe: "shared",
  },
  lgs: {
    name: "Liquid Green Stuff",
    description: "Increases maximum Wounds by 20% per rank.",
    universe: "shared",
  },
  bt: {
    name: "Bugman's Tankard",
    description: "Restores 0.2 Wounds per second per rank.",
    universe: "shared",
  },
  tm: {
    name: "Tape Measure",
    description: "Increases attack size by 10% per rank.",
    universe: "shared",
  },
  hg: {
    name: "Hourglass",
    description: "Increases attack and effect duration by 10% per rank.",
    universe: "shared",
  },
  dc: {
    name: "Dice Cube",
    description: "Adds extra projectiles to weapons.",
    universe: "shared",
  },
  lb: {
    name: "Lightning Bolt",
    description: "Increases projectile speed by 10% per rank.",
    universe: "shared",
  },
  sa: {
    name: "Sabaton",
    description: "Increases movement speed by 10% per rank.",
    universe: "shared",
  },
  mt: {
    name: "Magnet",
    description: "Increases the distance from which items can be collected.",
    universe: "shared",
  },
  sc: {
    name: "Scatter Die",
    description: "Increases Chance by 10% per rank.",
    universe: "shared",
  },
  gd: {
    name: "Golden Demon",
    description: "Increases Coins earned by 10% per rank.",
    universe: "shared",
  },
  co: {
    name: "Chaos Sigil",
    description:
      "Increases enemy speed, health, quantity, and spawn frequency by 10%; higher ranks add Corruption.",
    universe: "shared",
  },
  rc: {
    name: "Figure Case",
    description:
      "Adds one Redeployment per rank; redeploy with 50% of your Wounds.",
    universe: "shared",
  },
  av: {
    name: "Ardcoat",
    description: "Increases the invulnerability time after taking damage.",
    universe: "shared",
  },
  tk: {
    name: "Tactical Rock",
    description:
      "Increases Strength, Skill, Sustain, and Aura, but attracts tougher enemies and adds Corruption at higher ranks.",
    universe: "shared",
  },
};

/* ==========================================================================
   1c. DERIVED LOOKUPS
   ========================================================================== */
/** @type {Record<string, string>} Boss short IDs mapped to display names. */
export const BOSS_IDS = {
  // 40K bosses
  norn: "Norn Emissary",
  guo: "Great Unclean One",
  ghaz: "Ghazghkull Mag Uruk Thraka",
  mort: "Mortarion, Daemon Primarch of Nurgle",
  // AoS bosses
  vizz: "Vizzik Skour, Prophet of the Horned Rat",
  trug: "Trugg the Troggoth King",
  skar: "Skarbrand",
  nag: "Nagash, Supreme Lord of the Undead",
  // Special
  random: "Random",
};

/** @type {Record<string, string>} Enemy faction short IDs mapped to display names. */
export const ENEMY_IDS = {
  // 40K factions
  tyr: "Tyranids",
  dgd: "Death Guard",
  ork: "Orks",
  // AoS factions
  ska: "Skaven",
  gob: "Gloomspite Gitz",
  krn: "Blades of Khorne",
  // Special
  gho: "Nagash + Ghosts",
};

/* ==========================================================================
   2. CHARACTER & STAGE LOOKUP TABLES
   ========================================================================== */

/**
 * @typedef {Object} Character
 * @property {string} name - Character display name.
 * @property {string[]} weapons - Starting weapon short IDs.
 * @property {string} passive - Character passive ability description.
 * @property {UniverseKey} universe - Universe this character belongs to.
 * @property {boolean} [alt] - Whether this is an alternate version of a character.
 */

/**
 * @typedef {Object} Stage
 * @property {string} name - Stage display name.
 * @property {string[]} weapons - Bonus weapon short IDs dropped on this stage.
 * @property {string[]} passives - Passive IDs available on this stage.
 * @property {string | (string | string[])[]} enemies - Enemy faction ID or IDs for this stage.
 * @property {string | string[]} endboss - Boss ID or IDs for the stage endboss.
 * @property {UniverseKey} universe - Universe this stage belongs to.
 * @property {string} [note] - Optional note about stage mechanics.
 * @property {StageDetails} [details] - Stage metadata from the game data export.
 */

/**
 * @typedef {Object} StageDetails
 * @property {string} stageNumber
 * @property {string} [description]
 * @property {string} [tips]
 * @property {string} [hyperTips]
 * @property {number} timeLimit
 * @property {number} enemySpeed
 * @property {number} enemyHealth
 * @property {number} gold
 * @property {number} xp
 */

/** @type {Record<string, Character>} Characters keyed by short ID. */
export const CHARACTERS = {
  mc: {
    name: "Malum Caedo",
    weapons: ["cs"],
    passive:
      "Gains +3% Strength for every weapon and passive equipped. +1 Save reduces incoming damage.",
    universe: "40k",
  },
  tbk: {
    name: "Trooper Bartosz Kozlowski",
    weapons: ["lg"],
    passive:
      "Gains +1 Redeployment every 15 levels (max 2). Gains +5% Veterancy for each Follower.",
    universe: "40k",
  },
  bla: {
    name: "Brother Luca Amasius",
    weapons: ["bg"],
    passive: "Weapon cooldowns reduced by 20%.",
    universe: "40k",
  },
  san: {
    name: "Sister Superior Amalia Novena",
    weapons: ["sf"],
    passive:
      "Gains +10% Range every 10 levels (max +30%). Gains +10% Chance when below 50% health, increasing the likelihood of the Burning Status Effect being applied.",
    universe: "40k",
  },
  cav: {
    name: "Canoness Aurora Veritas",
    weapons: ["fl"],
    passive:
      "Gains +10% Sustain every 10 levels (max +30%) increasing the duration of weapons and status effects.",
    universe: "40k",
  },
  mm: {
    name: "Max Mahon",
    weapons: ["cg"],
    passive:
      "Gains +1% Strength every level. Gains a temporary Warded Status Effect on level up.",
    universe: "40k",
  },
  mmk: {
    name: "Max Mahon & K9 Mastiff",
    weapons: ["cg", "mb"],
    passive:
      "Gains +1% Strength every level. Gains a temporary Warded Status Effect on level up. Starts with an additional Mechanical Bite.",
    alt: true,
    universe: "40k",
  },
  ctg: {
    name: "Captain Tor Garadon",
    weapons: ["wb"],
    passive: "Temporary Attacks bonus on levels including the number 3.",
    universe: "40k",
  },
  loc: {
    name: "The Legend of Catachan",
    weapons: ["fg"],
    passive:
      "Applies the Battleshocked status effect to nearby enemies at critically low Wounds. Finds more explosives.",
    universe: "40k",
  },
  k9: {
    name: "K9 Mastiff",
    weapons: ["mb"],
    passive:
      "Retaliates when taking damage. Temporarily gains the Frenzied status effect at critically low Wounds.",
    universe: "40k",
  },
  k9m: {
    name: "K9 Mastiff & Max Mahon",
    weapons: ["mb", "cg"],
    passive:
      "Retaliates when taking damage. Temporarily gains the Frenzied status effect at critically low Wounds. Starts with an additional Combat Shotgun.",
    alt: true,
    universe: "40k",
  },
  csy: {
    name: "Commissar Sebastian Yarrick",
    weapons: ["pk"],
    passive:
      "Consuming Redeployment increases Strength, Toughness and Corruption.",
    universe: "40k",
  },
  cmc: {
    name: "Chapter Master Marneus Calgar",
    weapons: ["pf"],
    passive:
      "Range and Strength benefit from the difference between Chance and Corruption.",
    universe: "40k",
  },
  cel: {
    name: "Saint Celestine",
    weapons: ["ab"],
    passive: "Grows in Chance and Strength every level. Redeploys stronger.",
    universe: "40k",
  },
  cig: {
    name: "Saint Celestine & Inquisitor Katarinya Greyfax",
    weapons: ["ab", "cb"],
    passive:
      "Grows in Chance and Strength every level. Redeploys stronger. Starts with an additional Condemnor Boltgun.",
    alt: true,
    universe: "40k",
  },
  sfu: {
    name: "Sergeant Furan",
    weapons: ["sb"],
    passive:
      "Gains +1% Skill per level if above 50% Wounds. Gains +1% Strength per level if below 50% Wounds.",
    universe: "40k",
  },
  kcp: {
    name: "Knight-Commander Pask",
    weapons: ["bc"],
    passive: "Gains +0.1 Toughness every level. Crushes enemies while moving.",
    universe: "40k",
  },
  csa: {
    name: "Celestian Sacresant Aveline Aboyé",
    weapons: ["sp"],
    passive:
      "Gains +5% Range and Move on defeating a boss. Increased damage against Daemons.",
    universe: "40k",
  },
  cf: {
    name: "Chaplain Fo'Baran",
    weapons: ["cr"],
    passive:
      "Gains +5% Range and +0.05 Toughness for each Follower. Finds more Hellfire Ammo.",
    universe: "40k",
  },
  btc: {
    name: "Black Templars Castellan",
    weapons: ["bg"],
    passive: "Gains +10% Skill for each follower.",
    universe: "40k",
  },
  clm: {
    name: "Chief Librarian Mephiston",
    weapons: ["sm"],
    passive:
      "Grows stronger every level. Triggers the Red Thirst at significant numbers of defeated enemies.",
    universe: "40k",
  },
  ldt: {
    name: "Lieutenant Demetrian Titus",
    weapons: ["cs"],
    passive:
      "Corruption scales with the number of weapons. Receives an Archeotech at level 13.",
    universe: "40k",
  },
  tda: {
    name: "Technoarcheologist Daedalosus",
    weapons: ["at"],
    passive:
      "Always gets 4 level up choices. Enemies may drop coins instead of gems. Starts with Archeotech (free slot).",
    universe: "40k",
  },
  bva: {
    name: "Balphamus Vaulk",
    weapons: ["rl"],
    passive:
      "Gains +10% Tithe for each weapon and passive equipped. Harnesses the Motive Force. Starts with Reliquary (free evolved weapon bypassing prerequisites).",
    universe: "40k",
  },
  hmv: {
    name: "High Abbess Morvenn Vahl",
    weapons: ["fi"],
    passive: "All stats improve for every Adepta Sororitas follower.",
    universe: "40k",
  },
  agv: {
    name: "Apothecary Gallan Vesparin",
    weapons: ["na"],
    passive:
      "Gains +20 Wounds every 10 levels (max +100). Gains +1% Veterancy at critically low Wounds.",
    universe: "40k",
  },
  ikg: {
    name: "Inquisitor Katarinya Greyfax",
    weapons: ["cb"],
    passive: "Deals +25% extra damage to Psykers. Psykers explode on death.",
    universe: "40k",
  },
  igc: {
    name: "Inquisitor Katarinya Greyfax & Saint Celestine",
    weapons: ["cb", "ab"],
    passive:
      "Deals +25% extra damage to Psykers. Psykers explode on death. Starts with an additional Ardent Blade.",
    alt: true,
    universe: "40k",
  },
  kpb: {
    name: "Knight-Commander Pask",
    weapons: ["bc"],
    passive: "Gains +0.1 Toughness every level. Crushes enemies while moving.",
    alt: true,
    universe: "40k",
  },
  nbt: {
    name: "Neave Blacktalon",
    weapons: ["ta"],
    passive: "Moves 20% faster. Gains +10% Range every 5 levels (max 30%).",
    universe: "aos",
  },
  acl: {
    name: "Armand Callis",
    weapons: ["bp"],
    passive:
      "Gains +5% Reload every 10 levels (max +15%). Has +2 Attacks with exactly one follower.",
    universe: "aos",
  },
  ach: {
    name: "Armand Callis & Hanniver Toll",
    weapons: ["bp", "fp"],
    passive:
      "Gains +5% Reload every 10 levels (max +15%). Has +2 Attacks with exactly one follower. Starts with an additional Flintlock Pistols.",
    alt: true,
    universe: "aos",
  },
  lca: {
    name: "Lorai, Child of the Abyss",
    weapons: ["nf"],
    passive:
      "Gains +5% Chance every 5 levels (max +30%). Finds more endless spells.",
    universe: "aos",
  },
  jbn: {
    name: "Juntar Bernskyn",
    weapons: ["fc"],
    passive: "Gains +1 Save and +10% Reload when stationary.",
    universe: "aos",
  },
  sgb: {
    name: "Shakana Goldenblade",
    weapons: ["bs"],
    passive:
      "Gains +5% Skill every 10 levels (max 30%). Gains +5% Veterancy for every Weapon equipped.",
    universe: "aos",
  },
  saz: {
    name: "Sharynn Azurwrath",
    weapons: ["gb"],
    passive: "Gains a bonus to Strength and Reload at critically low Wounds.",
    universe: "aos",
  },
  hsw: {
    name: "Hendrick, The Silver Wolf",
    weapons: ["cy"],
    passive:
      "Gains +5% Aura every 5 levels (max +30%). Gains a temporary Warded status effect whenever a new follower joins.",
    universe: "aos",
  },
  htl: {
    name: "Hanniver Toll",
    weapons: ["fp"],
    passive:
      "Gains +5% Sustain every 5 levels (max +30%). +10% Damage against bosses.",
    universe: "aos",
  },
  hta: {
    name: "Hanniver Toll & Armand Callis",
    weapons: ["fp", "bp"],
    passive:
      "Gains +5% Sustain every 5 levels (max +30%). +10% Damage against bosses. Starts with an additional Brace of Pistols.",
    alt: true,
    universe: "aos",
  },
  ggr: {
    name: "Gotrek Gurnisson",
    weapons: ["fg2"],
    passive:
      "Gains +1 Redeployment at certain kill thresholds. Redeploys with the Berserk Status effect.",
    universe: "aos",
  },
  ggm: {
    name: "Gotrek Gurnisson & Maleneth Witchblade",
    weapons: ["fg2", "pk2"],
    passive:
      "Gains +1 Redeployment at certain kill thresholds. Redeploys with the Berserk Status effect. Starts with an additional Poisoned Throwing Knives.",
    alt: true,
    universe: "aos",
  },
  rox: {
    name: "Rostus Oxenhammer",
    weapons: ["sw"],
    passive: "Gains +10 Wounds for every 1000 enemies defeated.",
    universe: "aos",
  },
  ulg: {
    name: "Ulgromthier",
    weapons: ["bz"],
    passive:
      "Gains a random stat buff for every 100 coins collected. Finds more Ur-Gold runes.",
    universe: "aos",
  },
  mvr: {
    name: "Mistress Verentia",
    weapons: ["tt"],
    passive:
      "Gains +5% Move, Wounds and Skill every time she levels up her starting weapon.",
    universe: "aos",
  },
  mdc: {
    name: "Major Docheval",
    weapons: ["lf"],
    passive: "Strength scales with Save.",
    universe: "aos",
  },
  lcb: {
    name: "Lord-Commander Bastian Carthalos",
    weapons: ["us"],
    passive: "Gains +0.1 Toughness for every 1000 enemies defeated.",
    universe: "aos",
  },
  ycs: {
    name: "Yndrasta, the Celestial Spear",
    weapons: ["bh"],
    passive:
      "Gains +0.5% Sustain and Chance every level. Deals 50% extra damage to bosses.",
    universe: "aos",
  },
  mwc: {
    name: "Maleneth Witchblade",
    weapons: ["pk2"],
    passive: "Gains +5% Move, Strength and Sustain for every boss defeated.",
    universe: "aos",
  },
  mwg: {
    name: "Maleneth Witchblade & Gotrek Gurnisson",
    weapons: ["pk2", "fg2"],
    passive:
      "Gains +5% Move, Strength and Sustain for every boss defeated. Starts with an additional Fyrestorm Greataxe.",
    alt: true,
    universe: "aos",
  },
  lrv: {
    name: "Lyssa Revenya",
    weapons: ["rg"],
    passive:
      "Gains a bonus to Chance and Move when lots of enemies are in sight.",
    universe: "aos",
  },
  vak: {
    name: "Valius, the Keeper Aqshian",
    weapons: ["mw"],
    passive:
      "Gains +5% Strength, Reload, Range and Move every 10 Levels. Corruption scales with all stats.",
    universe: "aos",
  },
  lmb: {
    name: "Lord-Magnate Brokk Grungsson",
    weapons: ["ex"],
    passive:
      "Ignores terrain. Gains +2% Tithe every time a Reroll, Skip or Banish is used. Starts with Exotic Weaponry (free weapon of choice, 0 slots used).",
    universe: "aos",
  },
  dfl: {
    name: "Drekki Flynt",
    weapons: ["ap"],
    passive:
      "Chance of collectathon increases with enemies killed. Starts with Artefacts of Power (free evolved weapon bypassing prerequisites).",
    universe: "aos",
  },
  cph: {
    name: "Celestant-Prime, Hammer of Sigmar",
    weapons: ["gm"],
    passive: "All stats increase for every 1000 enemies defeated.",
    universe: "aos",
  },
  kyr: {
    name: "Kyrae",
    weapons: ["hsb"],
    passive: "Consuming Blood Drops applies the Berserk status effect.",
    universe: "aos",
  },
  lug: {
    name: "Lugash",
    weapons: ["wi"],
    passive:
      "Gains a random stat buff for every Ur-Gold Rune collected (max +20%). Temporarily gains the Berserk status effect at critically low Wounds.",
    universe: "aos",
  },
};

/** @type {Record<string, {name: string, universe: DataUniverse}>} Artwork not used by a playable roster entry. */
export const NON_ROSTER_CHARACTER_ART = {
  bel: { name: "Belrig Boldhand", universe: "aos" },
};

/** @type {string[]} Shared passive IDs, derived from the PASSIVES lookup. */
export const SHARED_PASSIVES = Object.keys(PASSIVES).filter(
  (id) => PASSIVES[id].universe === "shared",
);

/** @type {Record<string, Stage>} Stages keyed by short ID. */
export const STAGES = {
  ib: {
    name: "Imperial Bastion",
    details: {
      stageNumber: "Stage 1",
      timeLimit: 1500,
      enemySpeed: 1.35,
      enemyHealth: 1,
      gold: 1.3,
      xp: 1,
    },
    weapons: ["no"],
    passives: ["hg", "mt"],
    enemies: ["tyr"],
    endboss: ["norn"],
    universe: "40k",
  },
  gld: {
    name: "Gallowdark",
    details: {
      stageNumber: "Stage 2",
      timeLimit: 1500,
      enemySpeed: 1.25,
      enemyHealth: 1,
      gold: 1,
      xp: 1,
    },
    weapons: ["d6"],
    passives: ["dc", "gl", "sa", "sc"],
    enemies: ["dgd"],
    endboss: ["guo"],
    universe: "40k",
  },
  os: {
    name: "Ork Stronghold",
    details: {
      stageNumber: "Stage 3",
      timeLimit: 1500,
      enemySpeed: 1.25,
      enemyHealth: 1,
      gold: 1.2,
      xp: 1,
    },
    weapons: ["no"],
    passives: ["bt", "hg", "lb", "lgs"],
    note: "Finding Makari with Auspex unlocks Da Lucky Stikk.",
    enemies: ["ork"],
    endboss: ["ghaz"],
    universe: "40k",
  },
  isy: {
    name: "Imperial Shipyard",
    details: {
      stageNumber: "Stage 4",
      tips: "Elevators aid navigation",
      timeLimit: 1500,
      enemySpeed: 1.25,
      enemyHealth: 1,
      gold: 1.3,
      xp: 1,
    },
    weapons: [],
    passives: ["co", "lgs", "sa", "tk"],
    enemies: ["dgd"],
    endboss: ["guo"],
    universe: "40k",
  },
  dwi: {
    name: "Death World Invasion",
    details: {
      stageNumber: "Stage 5",
      timeLimit: 1500,
      enemySpeed: 1.4,
      enemyHealth: 1,
      gold: 1.4,
      xp: 1,
    },
    weapons: ["se"],
    passives: ["ca", "wd"],
    enemies: ["tyr"],
    endboss: ["norn"],
    universe: "40k",
  },
  dwt: {
    name: "Desert Wasteland",
    details: {
      stageNumber: "Challenge",
      description: "No healing items can be found here.",
      tips: "No health drops. Enemies get stronger and faster over time.",
      timeLimit: 1500,
      enemySpeed: 1.25,
      enemyHealth: 1,
      gold: 1.25,
      xp: 1,
    },
    weapons: ["se"],
    passives: [...SHARED_PASSIVES].sort(),
    note: "Storm Eagle Rocket (50% × Chance).",
    enemies: ["tyr"],
    endboss: ["norn"],
    universe: "40k",
  },
  ht40: {
    name: "Hobby Table (40K)",
    details: {
      stageNumber: "Challenge",
      tips: "Random enemy waves from normal stages",
      timeLimit: 1500,
      enemySpeed: 1.25,
      enemyHealth: 1.5,
      gold: 1.5,
      xp: 1,
    },
    weapons: ["d6"],
    passives: ["av", "dc", "gd", "sc", "tm"],
    enemies: ["tyr", "dgd", "ork"],
    endboss: ["norn", "guo", "ghaz"],
    universe: "40k",
  },
  ptw: {
    name: "Perils of the Warp",
    details: {
      stageNumber: "Special",
      timeLimit: 1800,
      enemySpeed: 1,
      enemyHealth: 1,
      gold: 1,
      xp: 1,
    },
    weapons: [],
    passives: [],
    enemies: ["dgd"],
    endboss: ["mort"],
    universe: "40k",
  },
  tgp: {
    name: "The Great Parch",
    details: {
      stageNumber: "Stage 1",
      description: "Aqshy Great Parch",
      timeLimit: 1500,
      enemySpeed: 1.1,
      enemyHealth: 1,
      gold: 1,
      xp: 1,
    },
    weapons: ["no"],
    passives: ["av", "bd", "bt", "hg", "sa", "tm"],
    enemies: ["ska"],
    endboss: ["vizz"],
    universe: "aos",
  },
  ssp: {
    name: "Skrappa Spill",
    details: {
      stageNumber: "Stage 2",
      timeLimit: 1500,
      enemySpeed: 1.25,
      enemyHealth: 1,
      gold: 1.3,
      xp: 1,
    },
    weapons: ["d6"],
    passives: ["dc", "gn", "kmr", "sc", "tm"],
    enemies: ["gob"],
    endboss: ["trug"],
    universe: "aos",
  },
  bws: {
    name: "Bloodwind Spoil",
    details: {
      stageNumber: "Stage 3",
      timeLimit: 1500,
      enemySpeed: 1.25,
      enemyHealth: 1,
      gold: 1.2,
      xp: 1,
    },
    weapons: ["no"],
    passives: ["bt", "co", "hg", "tk"],
    enemies: ["krn"],
    endboss: ["skar"],
    universe: "aos",
  },
  ue: {
    name: "Under-Empire",
    details: {
      stageNumber: "Stage 4",
      timeLimit: 1500,
      enemySpeed: 1.25,
      enemyHealth: 1,
      gold: 1.3,
      xp: 1,
    },
    weapons: [],
    passives: ["lb", "lgs", "sa"],
    enemies: ["ska"],
    endboss: ["vizz"],
    universe: "aos",
  },
  ttc: {
    name: "The Twin-Tailed City",
    details: {
      stageNumber: "Stage 5",
      description:
        "The Twin-Tailed City is centered around the Stormrift Realmgate that joins Hammerhal Aqshan and Hammerhal Ghyran.",
      tips: "Travel by Realmgate between Aqshan and Ghyran",
      timeLimit: 1500,
      enemySpeed: 1.4,
      enemyHealth: 1,
      gold: 1.4,
      xp: 1,
    },
    weapons: [],
    passives: ["co", "rc", "gl", "gd", "sc"],
    enemies: ["krn"],
    endboss: ["skar"],
    universe: "aos",
  },
  gnw: {
    name: "Gnarlwood",
    details: {
      stageNumber: "Challenge",
      tips: "No health drops. Enemies get stronger and faster over time.",
      timeLimit: 1500,
      enemySpeed: 1.25,
      enemyHealth: 1,
      gold: 1.25,
      xp: 1,
    },
    weapons: [],
    passives: [...SHARED_PASSIVES].sort(),
    enemies: ["gob"],
    endboss: ["trug"],
    universe: "aos",
  },
  htaos: {
    name: "Hobby Table (AoS)",
    details: {
      stageNumber: "Challenge",
      tips: "Random enemy waves from normal stages",
      timeLimit: 1500,
      enemySpeed: 1.25,
      enemyHealth: 1.5,
      gold: 1.5,
      xp: 1,
    },
    weapons: ["d6"],
    passives: ["gl", "gd", "sc", "wd"],
    enemies: ["ska", ["gob"], "krn"],
    endboss: ["vizz", "trug", "skar"],
    universe: "aos",
  },
  nec: {
    name: "Necropolis",
    details: {
      stageNumber: "Special",
      timeLimit: 1500,
      enemySpeed: 1,
      enemyHealth: 1,
      gold: 1,
      xp: 1,
    },
    weapons: [],
    passives: ["np"],
    note: "Null Pendant spawns on the ground (with Auspex).",
    enemies: "gho",
    endboss: "nag",
    universe: "aos",
  },
};

/* ==========================================================================
   3. UNIVERSE META DATA
   ========================================================================== */

/**
 * @typedef {Object} GameDataEntry
 * @property {string} label - Universe display label.
 * @property {string[]} passives - All passive IDs in this universe.
 */

/** @type {Record<UniverseKey, GameDataEntry>} */
export const GAME_DATA = {
  "40k": {
    label: "Warhammer 40,000",
    passives: Object.keys(PASSIVES).filter(
      (id) =>
        PASSIVES[id].universe === "40k" || PASSIVES[id].universe === "shared",
    ),
  },
  aos: {
    label: "Age of Sigmar",
    passives: Object.keys(PASSIVES).filter(
      (id) =>
        PASSIVES[id].universe === "aos" || PASSIVES[id].universe === "shared",
    ),
  },
};
