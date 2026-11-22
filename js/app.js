"use strict";

/* ==========================================================================
   0. CONFIGURATION
   ========================================================================== */
const CONFIG = {
    SLOTS: {
        MAX_WEAPONS: 6,
        MAX_PASSIVES: 6
    },
    GRID: {
        COLUMNS: 8
    },
    UNIVERSES: ["40k", "aos"],
    TILE_STATES: {
        AUTO: "auto",
        GRANT: "grant",
        SELECTED: "selected",
        STAGE: "stage",
        SYNERGY: "synergy",
        SEALED: "sealed",
        JOB_DONE: "job-done",
        UPGRADE_ME: "upgrade-me",
        DISABLED: "disabled",
        AUTO_RELIQUARY: "auto-reliquary"
    },
    FLAG_TYPES: {
        GRANT: "grant",
        ALT: "alt",
        ARCHEOTECH: "archeotech",
        RELIQUARY: "reliquary",
        EXOTIC: "exotic"
    },
    URLS: {
        DEFAULT_SITES: "https://sites.google.com/view/warhammersurvivorsplanner/full-page-embed"
    },
};

/* ==========================================================================
   1. SVG ICONS
   ========================================================================== */
/* ==========================================================================
   1a. SHORT ID DICTIONARIES
   ========================================================================== */
const WEAPON_IDS = {
    // 40K base weapons
    cs: "Chainsword", ec: "Eviscerator Chainsword",
    lg: "Lasgun", mg: "Meltagun",
    bg: "Boltgun", hb: "Heavy Bolter",
    sf: "Shield of Faith", ew: "Emperor's Wrath",
    fl: "Flamer", hf: "Heavy Flamer",
    cg: "Combat Shotgun", es: "Executioner shotgun",
    wb: "Whirlwind Battery", ob: "Orbital Bombardment",
    fg: "Frag Grenade", rp: "Ripper Pistol",
    mb: "Mechanical Bite", rd: "Remote Detonation",
    pk: "Power Klaw", be: "Bale Eye",
    ab: "Ardent Blade", wm: "Weapon of the Matriarch",
    pf: "Power Fist", ca: "Codex Astartes", gu: "Gauntlets Of Ultramar",
    sb: "Storm Bolter", ac: "Assault Cannon",
    bc: "Battle Cannon", ss: "Side Sponsons",
    sp: "Spear of the Faithful", tr: "Thorn of the White Rose",
    cr: "Crozius Arcanum", bf: "Benediction of Fury",
    sm: "Smite", fa: "Fury of the Ancients",
    fi: "Fidelis", pm: "Purgator Mirabilis",
    se: "Storm Eagle Rocket", dm: "Deathstrike Missile",
    // AOS base weapons
    ta: "Tempest Axes", wa: "Whirlwind Axes",
    bp: "Brace of Pistols", dp: "Duelling Pistols",
    nf: "Nebulous Sea-Fog", ai: "Aquatic Illusions",
    fc: "Fusil-Cannon", lf: "Long-Fusil",
    bs: "Boltstorm Pistol", tc: "Typhoon Crossbow",
    gb: "Grandblade", cg2: "Celestial Greatsword",
    cy: "Cyclone Sword", vg: "Voice of the God-King",
    fp: "Flintlock Pistols", af: "Aqshian Firestakes",
    fg2: "Fyrestorm Greataxe", mr: "Master of Runes", zt: "Zangrom-Thaz",
    sw: "Stormcharged Warhammer", us: "Uskavar the Sunderer",
    np: "Null Pendant", gm: "Ghal Maraz",
    bz: "Brazier Staff", tt: "Twin-Tailed Cat", eg: "Enchanted Glove",
    bh: "Blade of the High Heavens", th: "Thengavar",
    pk2: "Poisoned Throwing Knives", bv: "Bladed Vortex",
    rg: "Rope & Grapnel", gr: "Ghost of Rhea",
    mw: "Mystical Ward", wl: "Warding Lantern",
    // Generic / hobby weapons
    no: "Nuln Oil", me: "Mordant Earth",
    d6: "D6 Dice", sd: "Sustained Fire Dice",
    // Special grants
    at: "Archeotech", rl: "Reliquary", ex: "Exotic Weaponry", ap: "Artefacts of Power"
};

const PASSIVE_IDS = {
    // Shared passives
    wd: "White Dwarf", gn: "Gauntlet", gl: "Glue", bd: "Bandolier",
    lgs: "Liquid Green Stuff", bt: "Bugman's Tankard",
    tm: "Tape Measure", hg: "Hourglass", dc: "Dice Cube",
    lb: "Lightning Bolt", sa: "Sabaton", mt: "Magnet",
    sc: "Scatter Die", gd: "Golden Demon", co: "Chaos Sigil",
    rc: "Figure Case", av: "Ardcoat", tk: "Tactical Rock",
    // Universe-specific passives
    kmr: "Kragg Blackhammer's Master Rune", dls: "Da Lucky Stikk"
};

const ICONS = {
    award: `<path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526"/><circle cx="12" cy="8" r="6"/>`,
    check: `<path d="M20 6 9 17l-5-5"/>`,
    copy: `<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>`,
    flame: `<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>`,
    key: `<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>`,
    lock: `<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>`,
    share: `<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>`,
    sparkles: `<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/><path d="M4 17v2"/><path d="M5 18H3"/>`,
    upload: `<path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>`,
    wand: `<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.21 1.21 0 0 0 1.72 0L21.64 5.36a1.21 1.21 0 0 0 0-1.72"/><path d="m14 7 3 3"/><path d="M5 6v4"/><path d="M19 14v4"/><path d="M10 2v2"/><path d="M7 8H3"/><path d="M21 16h-4"/><path d="M11 3H9"/>`,
    x: `<path d="M18 6 6 18"/><path d="m6 6 12 12"/>`
};

const WAX_SEAL_SVG = `<img src="waxseal.png" alt="" class="ws-wax-seal" aria-hidden="true">`;

/* ==========================================================================
   1b. UTILITY NAMESPACE
   ========================================================================== */
const Utils = {
    /** Renders an inline SVG icon from the ICONS map */
    svg: (name, size = 14, sw = 2) =>
        `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0">${ICONS[name] || ""}</svg>`,

    /** Escapes HTML special characters */
    esc: (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])),

    /** Resolves a short ID to its full display name (weapon or passive) */
    resolveName: (id) => WEAPON_IDS[id] || PASSIVE_IDS[id] || id,

    /** Renders a sprite icon or falls back to initials */
    spriteHtml: (id) => {
        const fullName = Utils.resolveName(id);
        const hasIcon = WEAPON_IDS[id] || PASSIVE_IDS[id];
        const noIcon = id === "ap";
        if (hasIcon && !noIcon) {
            return `<span role="img" aria-label="${Utils.esc(fullName)}" class="ws-sprite-icon icon-ws-${id}"></span>`;
        }
        const ini = fullName.split(/[\s&-]+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");
        return `<span class="ws-mono" style="font-size:11px;font-weight:900">${Utils.esc(ini)}</span>`;
    },

    /** Inline wax seal SVG overlay for sealed tiles */
    WAX_SEAL_SVG: WAX_SEAL_SVG
};

// Keep top-level aliases for use in template literals
const svg = Utils.svg;
const esc = Utils.esc;
const spriteHtml = Utils.spriteHtml;

/* ==========================================================================
  3. DEDUPLICATED DATA & HYDRATION
  ========================================================================== */
const SHARED_PASSIVES = [
    "wd", "gn", "gl", "bd", "lgs", "bt",
    "tm", "hg", "dc", "lb", "sa", "mt",
    "sc", "gd", "co", "rc", "av", "tk"
];

const GIFT_EVOLUTIONS = new Set(["vg", "us", "gm", "gr", "rp", "be", "rl", "pm", "th"]);

const SHARED_WEAPONS = [
    {name: "no", passive: "hg", evolution: "me"},
    {name: "d6", passive: "sc", evolution: "sd"}
];

const RAW_GAME_DATA = {
    "40k": {
        label: "Warhammer 40,000",
        characters: [
            {name: "Malum Caedo", weapons: ["cs"], passive: "Gains +3% Strength for every weapon and passive equipped. +1 Save reduces incoming damage."},
            {name: "Trooper Bartosz Kozlowski", weapons: ["lg"], passive: "Gains +1 Redeployment every 15 levels (max 2). Gains +5% Veterancy for each Follower."},
            {name: "Brother Luca Amasius", weapons: ["bg"], passive: "Weapon cooldowns reduced by 20%."},
            {name: "Sister Superior Amalia Novena", weapons: ["sf"], passive: "Gains +10% Range every 10 levels (max +30%). Gains +10% Chance when below 50% health, increasing the likelihood of the Burning Status Effect being applied."},
            {name: "Canoness Aurora Veritas", weapons: ["fl"], passive: "Gains +10% Sustain every 10 levels (max +30%) increasing the duration of weapons and status effects."},
            {name: "Max Mahon", weapons: ["cg"], passive: "Gains +1% Strength every level. Gains a temporary Warded Status Effect on level up."},
            {name: "Max Mahon & K9 Mastiff", weapons: ["cg", "mb"], passive: "Gains +1% Strength every level. Gains a temporary Warded Status Effect on level up. Starts with an additional Mechanical Bite.", flag: CONFIG.FLAG_TYPES.ALT},
            {name: "Captain Tor Garadon", weapons: ["wb"], passive: "Temporary Attacks bonus on levels including the number 3."},
            {name: "The Legend of Catachan", weapons: ["fg"], passive: "Applies the Battleshocked status effect to nearby enemies at critically low Wounds. Finds more explosives."},
            {name: "K9 Mastiff", weapons: ["mb"], passive: "Retaliates when taking damage. Temporarily gains the Frenzied status effect at critically low Wounds."},
            {name: "K9 Mastiff & Max Mahon", weapons: ["mb", "cg"], passive: "Retaliates when taking damage. Temporarily gains the Frenzied status effect at critically low Wounds. Starts with an additional Combat Shotgun.", flag: CONFIG.FLAG_TYPES.ALT},
            {name: "Commissar Sebastian Yarrick", weapons: ["pk"], passive: "Consuming Redeployment increases Strength, Toughness and Corruption."},
            {name: "Chapter Master Marneus Calgar", weapons: ["pf"], passive: "Range and Strength benefit from the difference between Chance and Corruption."},
            {name: "Saint Celestine", weapons: ["ab"], passive: "Grows in Chance and Strength every level. Redeploys stronger."},
            {name: "Sergeant Furan", weapons: ["sb"], passive: "Gains +1% Skill per level if above 50% Wounds. Gains +1% Strength per level if below 50% Wounds."},
            {name: "Knight-Commander Pask", weapons: ["bc"], passive: "Gains +0.1 Toughness every level. Crushes enemies while moving."},
            {name: "Celestian Sacresant Aveline AboyÃ©", weapons: ["sp"], passive: "Gains +5% Range and Move on defeating a boss. Increased damage against Daemons."},
            {name: "Chaplain Fo'Baran", weapons: ["cr"], passive: "Gains +5% Range and +0.05 Toughness for each Follower. Finds more Hellfire Ammo."},
            {name: "Black Templars Castellan", weapons: ["bg"], passive: "Gains +10% Skill for each follower."},
            {name: "Chief Librarian Mephiston", weapons: ["sm"], passive: "Grows stronger every level. Triggers the Red Thirst at significant numbers of defeated enemies."},
            {name: "Lieutenant Demetrian Titus", weapons: ["cs"], passive: "Corruption scales with the number of weapons. Receives an Archeotech at level 13."},
            {name: "Technoarcheologist Daedalosus", weapons: [], passive: "Always gets 4 level up choices. Enemies may drop coins instead of gems. Starts with Archeotech (free slot + Reliquary upgrade).", flag: CONFIG.FLAG_TYPES.ARCHEOTECH},
            {name: "Balphamus Vaulk", weapons: [], passive: "Gains +10% Tithe for each weapon and passive equipped. Harnesses the Motive Force. Starts with Reliquary (free evolved weapon bypassing prerequisites).", flag: CONFIG.FLAG_TYPES.RELIQUARY},
            {name: "High Abbess Morvenn Vahl", weapons: ["fi"], passive: "All stats improve for every Adepta Sororitas follower."}
        ],
        stages: [
            {name: "Imperial Bastion", weapons: ["no"], passives: ["hg", "mt"], note: "Free Nuln Oil + Hourglass on ground (instant Mordant Earth evolution)."},
            {name: "Gallowdark", weapons: ["d6"], passives: ["dc", "gl", "sa", "sc"], note: "Free D6 Dice + Scatter Die on ground (instant Sustained Fire Dice)."},
            {name: "Ork Stronghold", weapons: ["no"], passives: ["bt", "hg", "lb", "lgs"], note: "Free Nuln Oil + Hourglass. Finding Makari with Auspex unlocks Da Lucky Stikk."},
            {name: "Imperial Shipyard", weapons: [], passives: ["co", "lgs", "sa", "tk"], note: "4 free ground passives including Tactical Rock for Saint Celestine."},
            {name: "Death World Invasion", weapons: ["se"], passives: ["ca", "fc", "wd"], note: "Free Storm Eagle Rocket + White Dwarf (Deathstrike Missile) & Codex Astartes."},
            {name: "Desert Wasteland", weapons: ["se"], passives: [...SHARED_PASSIVES].sort(), note: "All 18 standard passives spawn on the ground plus Storm Eagle Rocket (50% Ã— Chance)."},
            {name: "Hobby Table (40K)", weapons: ["d6"], passives: ["av", "dc", "gd", "sc", "tm"], note: "Free D6 Dice + Scatter Die & Golden Demon on the hobby table."},
            {name: "Perils of the Warp", weapons: [], passives: [], note: "30-minute survival gauntlet vs. Mortarion — no fixed ground weapons or passives."}
        ],
        weapons: [
            {name: "cs", passive: "tm", evolution: "ec"},
            {name: "lg", passive: "gn", evolution: "mg"},
            {name: "bg", passive: "dc", evolution: "hb"},
            {name: "sf", passive: "bt", evolution: "ew"},
            {name: "fl", passive: "gl", evolution: "hf"},
            {name: "cg", passive: "mt", evolution: "es"},
            {name: "wb", passive: "lgs", evolution: "ob"},
            {name: "fg", passive: "bd", evolution: "rp"},
            {name: "mb", passive: "sa", evolution: "rd"},
            {name: "pk", passive: "dls", evolution: "be"},
            {name: "ab", passive: "tk", evolution: "wm"},
            {name: "pf", passive: "ca", evolution: "gu"},
            {name: "sb", passive: "lb", evolution: "ac"},
            {name: "bc", passive: "rc", evolution: "ss"},
            {name: "sp", passive: "co", evolution: "tr"},
            {name: "cr", passive: "lb", evolution: "bf"},
            {name: "sm", passive: "av", evolution: "fa"},
            {name: "at", passive: null, evolution: "rl", option: CONFIG.FLAG_TYPES.GRANT},
            {name: "fi", passive: "gd", evolution: "pm"},
            {name: "se", passive: "wd", evolution: "dm"},
            ...SHARED_WEAPONS
        ],
        passives: ["dls", "ca", ...SHARED_PASSIVES]
    },
    "aos": {
        label: "Age of Sigmar",
        characters: [
            {name: "Neave Blacktalon", weapons: ["ta"], passive: "Moves 20% faster. Gains +10% Range every 5 levels (max 30%)."},
            {name: "Armand Callis", weapons: ["bp"], passive: "Gains +5% Reload every 10 levels (max +15%). Has +2 Attacks with exactly one follower."},
            {name: "Armand Callis & Hanniver Toll", weapons: ["bp", "fp"], passive: "Gains +5% Reload every 10 levels (max +15%). Has +2 Attacks with exactly one follower. Starts with an additional Flintlock Pistols.", flag: CONFIG.FLAG_TYPES.ALT},
            {name: "Lorai, Child of the Abyss", weapons: ["nf"], passive: "Gains +5% Chance every 5 levels (max +30%). Finds more endless spells."},
            {name: "Juntar Bernskyn", weapons: ["fc"], passive: "Gains +1 Save and +10% Reload when stationary."},
            {name: "Shakana Goldenblade", weapons: ["bs"], passive: "Gains +5% Skill every 10 levels (max 30%). Gains +5% Veterancy for every Weapon equipped."},
            {name: "Sharynn Azurwrath", weapons: ["gb"], passive: "Gains a bonus to Strength and Reload at critically low Wounds."},
            {name: "Hendrick, The Silver Wolf", weapons: ["cy"], passive: "Gains +5% Aura every 5 levels (max +30%). Gains a temporary Warded status effect whenever a new follower joins."},
            {name: "Hanniver Toll", weapons: ["fp"], passive: "Gains +5% Sustain every 5 levels (max +30%). +10% Damage against bosses."},
            {name: "Hanniver Toll & Armand Callis", weapons: ["fp", "bp"], passive: "Gains +5% Sustain every 5 levels (max +30%). +10% Damage against bosses. Starts with an additional Brace of Pistols.", flag: CONFIG.FLAG_TYPES.ALT},
            {name: "Gotrek Gurnisson", weapons: ["fg2"], passive: "Gains +1 Redeployment at certain kill thresholds. Redeploys with the Berserk Status effect."},
            {name: "Gotrek Gurnisson & Maleneth Witchblade", weapons: ["fg2", "pk2"], passive: "Gains +1 Redeployment at certain kill thresholds. Redeploys with the Berserk Status effect. Starts with an additional Poisoned Throwing Knives.", flag: CONFIG.FLAG_TYPES.ALT},
            {name: "Rostus Oxenhammer", weapons: ["sw"], passive: "Gains +10 Wounds for every 1000 enemies defeated."},
            {name: "Ulgromthier", weapons: ["bz"], passive: "Gains a random stat buff for every 100 coins collected. Finds more Ur-Gold runes."},
            {name: "Mistress Verentia", weapons: ["tt"], passive: "Gains +5% Move, Wounds and Skill every time she levels up her starting weapon."},
            {name: "Major Docheval", weapons: ["lf"], passive: "Strength scales with Save."},
            {name: "Lord-Commander Bastian Carthalos", weapons: ["us"], passive: "Gains +0.1 Toughness for every 1000 enemies defeated."},
            {name: "Yndrasta, the Celestial Spear", weapons: ["bh"], passive: "Gains +0.5% Sustain and Chance every level. Deals 50% extra damage to bosses."},
            {name: "Maleneth Witchblade", weapons: ["pk2"], passive: "Gains +5% Move, Strength and Sustain for every boss defeated."},
            {name: "Maleneth Witchblade & Gotrek Gurnisson", weapons: ["pk2", "fg2"], passive: "Gains +5% Move, Strength and Sustain for every boss defeated. Starts with an additional Fyrestorm Greataxe.", flag: CONFIG.FLAG_TYPES.ALT},
            {name: "Lyssa Revenya", weapons: ["rg"], passive: "Gains a bonus to Chance and Move when lots of enemies are in sight."},
            {name: "Valius, the Keeper Aqshian", weapons: ["mw"], passive: "Gains +5% Strength, Reload, Range and Move every 10 Levels. Corruption scales with all stats."},
            {name: "Lord-Magnate Brokk Grungsson", weapons: [], passive: "Ignores terrain. Gains +2% Tithe every time a Reroll, Skip or Banish is used. Starts with Exotic Weaponry (free weapon of choice, 0 slots used).", flag: CONFIG.FLAG_TYPES.EXOTIC},
            {name: "Drekki Flynt", weapons: ["ap"], passive: "Chance of collectathon increases with enemies killed."},
            {name: "Celestant-Prime, Hammer of Sigmar", weapons: ["gm"], passive: "All stats increase for every 1000 enemies defeated."}
        ],
        stages: [
            {name: "The Great Parch", weapons: ["no"], passives: ["av", "bd", "bt", "hg", "sa", "tm"], note: "Free Nuln Oil + Hourglass & 5 other ground passives."},
            {name: "Skrappa Spill", weapons: ["d6"], passives: ["dc", "gn", "kmr", "sc", "tm"], note: "Free D6 Dice + Scatter Die & Kragg Blackhammer's Master Rune for Gotrek."},
            {name: "Bloodwind Spoil", weapons: ["no"], passives: ["bt", "co", "hg", "tk"], note: "Free Nuln Oil + Hourglass, Tactical Rock & Chaos Sigil."},
            {name: "Under-Empire", weapons: [], passives: ["lb", "lgs", "sa"], note: "3 free ground passives in the Skaven tunnels."},
            {name: "The Twin-Tailed City", weapons: [], passives: ["co", "rc", "gl", "gd", "sc"], note: "5 free ground passives across Sigmar's metropolis."},
            {name: "Gnarlwood", weapons: [], passives: [...SHARED_PASSIVES].sort(), note: "All 18 standard passives spawn on the ground across the Gnarlwood."},
            {name: "Hobby Table (AoS)", weapons: ["d6"], passives: ["gl", "gd", "sc", "wd"], note: "Free D6 Dice + Scatter Die & Golden Demon on the AoS hobby table."},
            {name: "Necropolis", weapons: [], passives: ["np"], note: "Final showdown vs. Nagash — Null Pendant spawns on the ground (with Auspex)."}
        ],
        weapons: [
            {name: "ta", passive: "sa", evolution: "wa"},
            {name: "bp", passive: "bd", evolution: "dp"},
            {name: "nf", passive: "bt", evolution: "ai"},
            {name: "fc", passive: null, evolution: "lf"},
            {name: "bs", passive: "dc", evolution: "tc"},
            {name: "gb", passive: "tm", evolution: "cg2"},
            {name: "cy", passive: "mt", evolution: "vg"},
            {name: "fp", passive: "av", evolution: "af"},
            {name: "fg2", passive: "kmr", evolution: "zt"},
            {name: "sw", passive: "tk", evolution: "us", option: ["gm", "np"]},
            {name: "bz", passive: "lgs", evolution: "mr"},
            {name: "tt", passive: "gd", evolution: "eg"},
            {name: "bh", passive: "rc", evolution: "th"},
            {name: "pk2", passive: "gn", evolution: "bv"},
            {name: "rg", passive: "wd", evolution: "gr"},
            {name: "mw", passive: "gl", evolution: "wl"},
            {name: "ex", passive: null, evolution: "ap", option: CONFIG.FLAG_TYPES.GRANT},
            ...SHARED_WEAPONS
        ],
        passives: ["kmr", "np", ...SHARED_PASSIVES]
    }
};

/**
 * Hydrates raw game data into structured DATA objects with computed properties.
 * @returns {object} Hydrated DATA object keyed by universe
 */
function hydrateGameData() {
    const data = {};
    for (const [uKey, raw] of Object.entries(RAW_GAME_DATA)) {
        const characters = raw.characters.map(({name, weapons, passive, flag}) => ({
            name,
            weapons: Array.isArray(weapons) ? weapons : [],
            passive,
            isAlt: flag === CONFIG.FLAG_TYPES.ALT,
            grantType: flag && flag !== CONFIG.FLAG_TYPES.ALT ? flag : null
        }));
        const stages = raw.stages.map(({name, weapons, passives, note}) => ({ name, weapons, passives, note }));
        const weapons = raw.weapons.map(({name, passive, evolution, option}) => ({
            name,
            passive,
            evolution,
            hasEvoTile: option !== CONFIG.FLAG_TYPES.GRANT,
            isSlotFreeGrant: option === CONFIG.FLAG_TYPES.GRANT,
            secondEvolution: Array.isArray(option) ? { name: option[0], passive: option[1] } : null
        }));

        const weaponLookup = new Map();
        const allEvos = [];
        for (const w of weapons) {
            weaponLookup.set(w.name, w);
            if (w.evolution && w.evolution !== "rl" && w.evolution !== "ap") {
                if (!allEvos.includes(w.evolution)) allEvos.push(w.evolution);
                const isGift = GIFT_EVOLUTIONS.has(w.evolution);
                weaponLookup.set(w.evolution, {
                    name: w.evolution,
                    passive: w.secondEvolution ? w.secondEvolution.passive : null,
                    evolution: w.secondEvolution ? w.secondEvolution.name : null,
                    isEvolvedStart: true,
                    isGift: isGift,
                    isEvolved: !isGift
                });
            }
            if (w.secondEvolution) {
                if (!allEvos.includes(w.secondEvolution.name)) allEvos.push(w.secondEvolution.name);
                const secondIsGift = GIFT_EVOLUTIONS.has(w.secondEvolution.name);
                weaponLookup.set(w.secondEvolution.name, {
                    name: w.secondEvolution.name,
                    passive: null,
                    evolution: null,
                    isEvolvedStart: true,
                    isGift: secondIsGift,
                    isEvolved: !secondIsGift
                });
            }
        }

        data[uKey] = {
            label: raw.label,
            subtitle: raw.subtitle,
            characters,
            charMap: new Map(characters.map((c) => [c.name, c])),
            stages,
            stageMap: new Map(stages.map((s) => [s.name, s])),
            weapons,
            weaponLookup,
            allEvos,
            passives: raw.passives,
            passiveSet: new Set(raw.passives)
        };
    }
    return data;
}

const DATA = hydrateGameData();

/* ==========================================================================
   3. STATE & URL SERIALIZATION
   ========================================================================== */

const isGoogleSites = (() => {
    const h = location.hostname || "";
    return h.includes("googleusercontent.com") || h.includes("atari-embeds") || window.self !== window.top;
})();

const resolveInitialUrl = () => {
    try {
        const saved = localStorage.getItem("ws_planner_site_url");
        if (saved && saved.startsWith("http")) return saved;
    } catch {}
    return isGoogleSites ? CONFIG.URLS.DEFAULT_SITES : `${location.origin}${location.pathname}`;
};

const emptyBuild = () => ({
    character: null,
    map: null,
    weapons: [],
    passives: [],
    freeGrantUnsealed: false,
    grantBaseWeapon: "",
    reliquaryEvoWeapon: ""
});

function encodeBuildHash(universe, build) {
    try {
        const payload = {
            u: universe,
            c: build.character || "",
            m: build.map || "",
            w: (build.weapons || []).map((w) => w.name),
            p: build.passives || [],
            fg: Boolean(build.freeGrantUnsealed),
            gw: build.grantBaseWeapon || "",
            rw: build.reliquaryEvoWeapon || ""
        };
        const bytes = new TextEncoder().encode(JSON.stringify(payload));
        let bin = "";
        bytes.forEach((b) => { bin += String.fromCharCode(b); });
        return `build=${btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
    } catch {
        return "";
    }
}

function decodeBuildInput(raw) {
    try {
        if (!raw || typeof raw !== "string") return null;
        const trimmed = raw.trim();
        const idx = trimmed.indexOf("#");
        const frag = idx >= 0 ? trimmed.slice(idx + 1) : trimmed;
        const m = frag.match(/(?:^|&)build=([A-Za-z0-9\-_]+)/);
        if (!m) return null;

        let b64 = m[1].replace(/-/g, "+").replace(/_/g, "/");
        while (b64.length % 4) b64 += "=";
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const parsed = JSON.parse(new TextDecoder().decode(bytes));

        const universe = parsed.u === "aos" ? "aos" : "40k";
        const uData = DATA[universe];
        const charObj = uData.charMap.get(parsed.c) || null;
        const stageObj = uData.stageMap.get(parsed.m) || null;
        const bonusW = new Set(stageObj ? stageObj.weapons : []);
        const bonusP = new Set(stageObj ? stageObj.passives : []);

        const weapons = [];
        const addWeapon = (wName, checkStage) => {
            if (weapons.length >= CONFIG.SLOTS.MAX_WEAPONS || weapons.some((w) => w.name === wName)) return;
            if (checkStage && bonusW.has(wName)) return;
            const wObj = uData.weaponLookup.get(wName);
            if (wObj && !wObj.isSlotFreeGrant) weapons.push(wObj);
        };
        (charObj ? charObj.weapons : []).forEach((w) => addWeapon(w, false));
        if (Array.isArray(parsed.w)) parsed.w.forEach((w) => addWeapon(w, true));

        const passives = [];
        if (Array.isArray(parsed.p)) {
            for (const pName of parsed.p) {
                if (passives.length < CONFIG.SLOTS.MAX_PASSIVES && !passives.includes(pName) && !bonusP.has(pName) && uData.passiveSet.has(pName)) {
                    passives.push(pName);
                }
            }
        }

        const validBase = typeof parsed.gw === "string" && uData.weapons.some((w) => !w.isSlotFreeGrant && w.name === parsed.gw) ? parsed.gw : "";
        const validEvo = typeof parsed.rw === "string" && uData.allEvos.includes(parsed.rw) ? parsed.rw : "";

        return {
            universe,
            build: {
                character: charObj ? charObj.name : null,
                map: stageObj ? stageObj.name : null,
                weapons,
                passives,
                freeGrantUnsealed: Boolean(parsed.fg),
                grantBaseWeapon: validBase,
                reliquaryEvoWeapon: validEvo
            }
        };
    } catch {
        return null;
    }
}

const initDecoded = decodeBuildInput(location.hash);
const state = {
    universe: initDecoded ? initDecoded.universe : "40k",
    builds: {
        "40k": initDecoded && initDecoded.universe === "40k" ? initDecoded.build : emptyBuild(),
        "aos": initDecoded && initDecoded.universe === "aos" ? initDecoded.build : emptyBuild()
    },
    charQuery: initDecoded && initDecoded.build.character ? initDecoded.build.character : "",
    charOpen: false,
    charHighlight: 0,
    gridSearch: "",
    gridFilter: "all",
    inspected: null,
    publicSiteUrl: resolveInitialUrl(),
    shareOpen: false,
    copied: false,
    importText: "",
    importError: ""
};

const currentBuild = () => state.builds[state.universe];
const updateBuild = (patch) => Object.assign(state.builds[state.universe], patch);

/* ==========================================================================
   4. SYNERGY & UNIFIED TILE ENGINE
   ========================================================================== */

/**
 * Computes the synergy matrix: ready pairs, missing passives, missing weapons.
 */
function computeSynergyMatrix(activeWeapons, activeWeaponSet, activePassives, uData, hasReliquary, build) {
    const ready = [];
    const readyWeapons = new Set();
    const fullyEvolved = new Set();
    const missingPassive = [];
    const missingWeapon = [];

    if (hasReliquary && build.reliquaryEvoWeapon) {
        ready.push({ weapon: "rl", passive: "Bypasses Prerequisites", evolution: build.reliquaryEvoWeapon, isBypass: true });
    }

    for (const w of activeWeapons) {
        const firstReady = !w.passive || activePassives.has(w.passive);
        if (firstReady) {
            readyWeapons.add(w.name);
            ready.push({ weapon: w.name, passive: w.passive || "Max Level / Pickup", evolution: w.evolution });
        } else {
            missingPassive.push({ weapon: w.name, passive: w.passive, evolution: w.evolution });
        }

        if (w.secondEvolution && firstReady) {
            if (activePassives.has(w.secondEvolution.passive)) {
                fullyEvolved.add(w.name);
                ready.push({ weapon: w.evolution, passive: w.secondEvolution.passive, evolution: w.secondEvolution.name });
            } else {
                missingPassive.push({ weapon: w.evolution, passive: w.secondEvolution.passive, evolution: w.secondEvolution.name });
            }
        } else if (firstReady) {
            fullyEvolved.add(w.name);
        }
    }

    for (const p of activePassives) {
        for (const w of uData.weapons) {
            if (w.passive === p && !activeWeaponSet.has(w.name)) {
                missingWeapon.push({ weapon: w.name, passive: p, evolution: w.evolution });
            }
        }
    }

    return { ready, readyWeapons, fullyEvolved, missingPassive, missingWeapon };
}

/**
 * Builds weapon tiles from the universe data and current build state.
 */
function buildWeaponTiles(uData, build, lockedSet, bonusW, readyWeapons, fullyEvolved, matchingWeapons, hasArcheotech, hasExotic, hasReliquary, grantType) {
    const tiles = [];

    for (const w of uData.weapons) {
        if (w.isSlotFreeGrant) {
            const isAuto = (w.name === "at" && grantType === CONFIG.FLAG_TYPES.ARCHEOTECH) || (w.name === "ex" && grantType === CONFIG.FLAG_TYPES.EXOTIC);
            const isActive = isAuto || build.freeGrantUnsealed;
            const isFull = (build.weapons || []).length >= CONFIG.SLOTS.MAX_WEAPONS;
            const status = isAuto ? CONFIG.TILE_STATES.AUTO : isActive ? CONFIG.TILE_STATES.GRANT : isFull ? CONFIG.TILE_STATES.SEALED : CONFIG.TILE_STATES.DISABLED;
            const isDisabled = status === CONFIG.TILE_STATES.DISABLED;
            tiles.push({
                kind: "base", id: `w:${w.name}`, name: w.name, state: status, status,
                tag: isAuto ? "CHAR" : isActive ? "0 SLOT" : "",
                waxSeal: isFull && !isActive, evoLock: isDisabled, brackets: true, evoReady: isActive,
                searchKeys: [w.name, Utils.resolveName(w.name), w.evolution, Utils.resolveName(w.evolution)],
                detail: `${Utils.resolveName(w.name)} — Grants 1 Weapon of Choice at start (uses 0 of ${CONFIG.SLOTS.MAX_WEAPONS} weapon slots)`
            });
            if (w.evolution === "rl") {
                const evoState = grantType === CONFIG.FLAG_TYPES.RELIQUARY ? CONFIG.TILE_STATES.AUTO_RELIQUARY : hasReliquary ? CONFIG.TILE_STATES.JOB_DONE : CONFIG.TILE_STATES.DISABLED;
                tiles.push({
                    kind: "evolution", id: "e:rl", name: "rl", state: evoState, evoState,
                    tag: hasReliquary ? "0 SLOT ★" : "", tagPos: "top",
                    evoLock: !hasReliquary, brackets: hasReliquary, evoReady: hasReliquary,
                    searchKeys: ["rl", "at", "Reliquary", "Archeotech"],
                    detail: hasReliquary
                        ? "ACTIVE (0 Slots) — Grants 1 Evolved Weapon of Choice bypassing prerequisites"
                        : "Unlocks automatically when Archeotech is unsealed (0 slots used)"
                });
            }
            continue;
        }

        const isAuto = lockedSet.has(w.name);
        const isStage = bonusW.includes(w.name);
        const isGrant = build.grantBaseWeapon === w.name;
        const isSelected = !isAuto && ((build.weapons || []).some((bw) => bw.name === w.name) || isGrant);
        const isFull = (build.weapons || []).length >= CONFIG.SLOTS.MAX_WEAPONS;
        const status = isAuto ? CONFIG.TILE_STATES.AUTO : isStage ? CONFIG.TILE_STATES.STAGE : isGrant ? CONFIG.TILE_STATES.GRANT : isSelected ? CONFIG.TILE_STATES.SELECTED : isFull ? CONFIG.TILE_STATES.SEALED : "";
        const isSealed = status === CONFIG.TILE_STATES.SEALED;
        const isEvoReady = !isSealed && readyWeapons.has(w.name);
        const isNeedsUpgrade = !isSealed && !fullyEvolved.has(w.name);
        const isActive = isAuto || isStage || isGrant || isSelected;
        const isSynergized = !isActive && matchingWeapons.has(w.name);

        tiles.push({
            kind: "base", id: `w:${w.name}`, name: w.name,
            state: isSynergized ? CONFIG.TILE_STATES.SYNERGY : status, status,
            tag: isSynergized ? "â˜…" : status === CONFIG.TILE_STATES.AUTO ? "CHAR" : status === CONFIG.TILE_STATES.GRANT ? "FREE" : status === CONFIG.TILE_STATES.STAGE ? "STAGE" : status === CONFIG.TILE_STATES.SELECTED ? "âœ“" : "",
            tagShape: (isSynergized || status === CONFIG.TILE_STATES.SELECTED) ? "square" : "",
            waxSeal: isSealed, brackets: status !== CONFIG.TILE_STATES.STAGE,
            evoReady: isEvoReady, needsUpgrade: isNeedsUpgrade, synergized: isSynergized, full: isFull,
            searchKeys: [w.name, Utils.resolveName(w.name), w.evolution, Utils.resolveName(w.evolution), w.passive, Utils.resolveName(w.passive), w.secondEvolution?.name, Utils.resolveName(w.secondEvolution?.name), w.secondEvolution?.passive, Utils.resolveName(w.secondEvolution?.passive)],
            detail: w.secondEvolution
                ? `Pairs with ${Utils.resolveName(w.passive)} → ${Utils.resolveName(w.evolution)} (+ ${Utils.resolveName(w.secondEvolution.passive)} → ${Utils.resolveName(w.secondEvolution.name)})`
                : w.passive ? `Pairs with ${Utils.resolveName(w.passive)} → ${Utils.resolveName(w.evolution)}` : w.evolution ? `Evolves into ${Utils.resolveName(w.evolution)}` : "Evolved Starting Weapon"
        });

        if (w.hasEvoTile && w.evolution) {
            const evoLookup = uData.weaponLookup.get(w.evolution);
            const evoCharLocked = lockedSet.has(w.evolution);
            const relBypass = build.reliquaryEvoWeapon === w.evolution;
            if (evoCharLocked) {
                const evoStart = uData.weaponLookup.get(w.evolution);
                const evoReady = !evoStart?.passive || readyWeapons.has(w.evolution);
                tiles.push({
                    kind: "base", id: `w:${w.evolution}`, name: w.evolution,
                    state: CONFIG.TILE_STATES.AUTO, status: CONFIG.TILE_STATES.AUTO, tag: "CHAR", brackets: true,
                    evoReady, needsUpgrade: Boolean(evoStart?.passive) && !evoReady,
                    isGift: evoLookup?.isGift, isEvolved: evoLookup?.isEvolved,
                    searchKeys: [w.evolution, Utils.resolveName(w.evolution), evoStart?.passive, Utils.resolveName(evoStart?.passive), evoStart?.evolution, Utils.resolveName(evoStart?.evolution)],
                    detail: evoStart?.passive ? `Pairs with ${Utils.resolveName(evoStart.passive)} → ${Utils.resolveName(evoStart.evolution)}` : "Evolved Starting Weapon"
                });
            } else {
                const isActive = isAuto || isStage || isGrant || isSelected;
                const evoState = relBypass ? CONFIG.TILE_STATES.JOB_DONE : isSealed ? CONFIG.TILE_STATES.DISABLED : isEvoReady ? CONFIG.TILE_STATES.JOB_DONE : isActive ? CONFIG.TILE_STATES.UPGRADE_ME : CONFIG.TILE_STATES.DISABLED;
                tiles.push({
                    kind: "evolution", id: `e:${w.evolution}`, name: w.evolution,
                    state: evoState, evoState, passiveName: w.passive,
                    tag: evoState === CONFIG.TILE_STATES.JOB_DONE ? "DONE â˜…" : evoState === CONFIG.TILE_STATES.UPGRADE_ME ? "! UPGRADE" : "",
                    tagPos: "top", evoLock: evoState === CONFIG.TILE_STATES.DISABLED, brackets: evoState !== CONFIG.TILE_STATES.DISABLED,
                    evoReady: evoState === CONFIG.TILE_STATES.JOB_DONE, needsUpgrade: evoState === CONFIG.TILE_STATES.UPGRADE_ME,
                    isGift: evoLookup?.isGift, isEvolved: evoLookup?.isEvolved,
                    searchKeys: [w.evolution, Utils.resolveName(w.evolution), w.name, Utils.resolveName(w.name), w.passive, Utils.resolveName(w.passive)],
                    detail: relBypass
                        ? "RELIQUARY BYPASS! Granted directly with 0 slots & 0 passive requirements"
                        : evoState === CONFIG.TILE_STATES.DISABLED
                            ? `Evolution of ${Utils.resolveName(w.name)} (Sealed — unseal ${Utils.resolveName(w.name)} first)`
                            : evoState === CONFIG.TILE_STATES.UPGRADE_ME
                                ? `UPGRADE ME! Base ${Utils.resolveName(w.name)} is active — select ${Utils.resolveName(w.passive)} in Passives to evolve`
                                : w.passive ? `JOB DONE! ${Utils.resolveName(w.name)} + ${Utils.resolveName(w.passive)} → ${w.evolution}` : `JOB DONE! ${Utils.resolveName(w.name)} → ${w.evolution}`
                });
            }
            // Second evolution tile (e.g., Ghal Maraz to the right of Uskavar)
            if (w.secondEvolution) {
                const secondEvoName = w.secondEvolution.name;
                const secondEvoLookup = uData.weaponLookup.get(secondEvoName);
                const secondEvoCharLocked = lockedSet.has(secondEvoName);
                const secondRelBypass = build.reliquaryEvoWeapon === secondEvoName;
                if (secondEvoCharLocked) {
                    tiles.push({
                        kind: "base", id: `w:${secondEvoName}`, name: secondEvoName,
                        state: CONFIG.TILE_STATES.AUTO, status: CONFIG.TILE_STATES.AUTO, tag: "CHAR", brackets: true,
                        evoReady: true, needsUpgrade: false,
                        isGift: secondEvoLookup?.isGift, isEvolved: secondEvoLookup?.isEvolved,
                        searchKeys: [secondEvoName, Utils.resolveName(secondEvoName)],
                        detail: "Evolved Starting Weapon"
                    });
                } else {
                    const isActive = isAuto || isStage || isGrant || isSelected;
                    const secondEvoState = secondRelBypass ? CONFIG.TILE_STATES.JOB_DONE : isSealed ? CONFIG.TILE_STATES.DISABLED : fullyEvolved.has(w.name) ? CONFIG.TILE_STATES.JOB_DONE : isActive ? CONFIG.TILE_STATES.UPGRADE_ME : CONFIG.TILE_STATES.DISABLED;
                    tiles.push({
                        kind: "evolution", id: `e:${secondEvoName}`, name: secondEvoName,
                        state: secondEvoState, evoState: secondEvoState, passiveName: w.secondEvolution.passive,
                        tag: secondEvoState === CONFIG.TILE_STATES.JOB_DONE ? "DONE â˜…" : secondEvoState === CONFIG.TILE_STATES.UPGRADE_ME ? "! UPGRADE" : "",
                        tagPos: "top", evoLock: secondEvoState === CONFIG.TILE_STATES.DISABLED, brackets: secondEvoState !== CONFIG.TILE_STATES.DISABLED,
                        evoReady: secondEvoState === CONFIG.TILE_STATES.JOB_DONE, needsUpgrade: secondEvoState === CONFIG.TILE_STATES.UPGRADE_ME,
                        isGift: secondEvoLookup?.isGift, isEvolved: secondEvoLookup?.isEvolved,
                        searchKeys: [secondEvoName, Utils.resolveName(secondEvoName), w.evolution, Utils.resolveName(w.evolution), w.name, Utils.resolveName(w.name), w.secondEvolution.passive, Utils.resolveName(w.secondEvolution.passive)],
                        detail: secondRelBypass
                            ? "RELIQUARY BYPASS! Granted directly with 0 slots & 0 passive requirements"
                            : secondEvoState === CONFIG.TILE_STATES.DISABLED
                                ? `Second evolution of ${Utils.resolveName(w.name)} (Sealed — unseal ${Utils.resolveName(w.name)} first)`
                                : secondEvoState === CONFIG.TILE_STATES.UPGRADE_ME
                                    ? `UPGRADE ME! ${Utils.resolveName(w.evolution)} is active — select ${Utils.resolveName(w.secondEvolution.passive)} in Passives to evolve`
                                    : `JOB DONE! ${Utils.resolveName(w.evolution)} + ${Utils.resolveName(w.secondEvolution.passive)} → ${secondEvoName}`
                    });
                }
            }
        }
    }

    return tiles;
}

/**
* Builds passive tiles from the universe data and current build state.
*/
function buildPassiveTiles(uData, build, bonusP, neededPassives, readyWeapons, fullyEvolved, uskavarUnlocked) {
    const isFull = (build.passives || []).length >= CONFIG.SLOTS.MAX_PASSIVES;
    return uData.passives.map((pName) => {
        const status = bonusP.includes(pName) ? CONFIG.TILE_STATES.STAGE : (build.passives || []).includes(pName) ? CONFIG.TILE_STATES.SELECTED : isFull ? CONFIG.TILE_STATES.SEALED : "";
        const isSealed = status === CONFIG.TILE_STATES.SEALED;
        const neededBy = neededPassives.get(pName) || [];
        const isSelected = status === CONFIG.TILE_STATES.SELECTED || status === CONFIG.TILE_STATES.STAGE;
        const isSynergized = !isSelected && neededBy.length > 0;
        const directW = uData.weapons.filter((w) => w.passive === pName);
        const secondW = uData.weapons.filter((w) => w.secondEvolution?.passive === pName);
        const targets = [
            ...directW.map((w) => `${Utils.resolveName(w.name)} → ${Utils.resolveName(w.evolution)}`),
            ...secondW.map((w) => `${Utils.resolveName(w.evolution)} → ${Utils.resolveName(w.secondEvolution.name)}`)
        ];
        const pairedReady = !isSealed && (
            directW.some((w) => readyWeapons.has(w.name)) ||
            (uskavarUnlocked && secondW.some((w) => fullyEvolved.has(w.name) || readyWeapons.has(w.evolution)))
        );

        return {
            kind: "passive", id: `p:${pName}`, name: pName,
            state: isSynergized ? CONFIG.TILE_STATES.SYNERGY : status, status,
            tag: isSynergized ? "â˜…" : status === CONFIG.TILE_STATES.STAGE ? "STAGE" : status === CONFIG.TILE_STATES.SELECTED ? "âœ“" : "",
            tagShape: (isSynergized || status === CONFIG.TILE_STATES.SELECTED) ? "square" : "",
            waxSeal: isSealed, brackets: status !== CONFIG.TILE_STATES.STAGE,
            evoReady: pairedReady, synergized: isSynergized, full: isFull,
            searchKeys: [pName, Utils.resolveName(pName), ...directW.flatMap((w) => [w.name, Utils.resolveName(w.name), w.evolution, Utils.resolveName(w.evolution)]), ...secondW.flatMap((w) => [w.name, Utils.resolveName(w.name), w.evolution, Utils.resolveName(w.evolution), w.secondEvolution.name, Utils.resolveName(w.secondEvolution.name)])],
            detail: targets.length ? `Evolves: ${targets.join(", ")}` : "Utility Passive"
        };
    });
}

/**
 * Main orchestrator: computes all derived state from the current build.
 */
function computeDerived() {
    const u = state.universe;
    const uData = DATA[u];
    const build = currentBuild();
    const charObj = uData.charMap.get(build.character) || null;
    const stageObj = uData.stageMap.get(build.map) || null;
    const lockedSet = new Set(charObj ? charObj.weapons : []);
    const bonusW = stageObj ? stageObj.weapons : [];
    const bonusP = stageObj ? stageObj.passives : [];

    const grantType = charObj ? charObj.grantType : null;
    const hasArcheotech = u === "40k" && (grantType === CONFIG.FLAG_TYPES.ARCHEOTECH || build.freeGrantUnsealed);
    const hasReliquary = u === "40k" && (grantType === CONFIG.FLAG_TYPES.RELIQUARY || hasArcheotech);
    const hasExotic = u === "aos" && (grantType === CONFIG.FLAG_TYPES.EXOTIC || build.freeGrantUnsealed);
    const grantBaseObj = (hasArcheotech || hasExotic) && build.grantBaseWeapon ? uData.weaponLookup.get(build.grantBaseWeapon) : null;

    const activeWeapons = [...(build.weapons || [])];
    if (grantBaseObj && !activeWeapons.some((w) => w.name === grantBaseObj.name)) activeWeapons.push(grantBaseObj);
    for (const wName of bonusW) {
        if (!activeWeapons.some((w) => w.name === wName)) {
            const wObj = uData.weaponLookup.get(wName);
            if (wObj) activeWeapons.push(wObj);
        }
    }
    const activeWeaponSet = new Set(activeWeapons.map((w) => w.name));
    const activePassives = new Set([...(build.passives || []), ...bonusP]);

    const uskavarUnlocked = u === "aos" && (
        activeWeaponSet.has("us") ||
        (activeWeaponSet.has("sw") && activePassives.has("tk"))
    );

    // Compute synergy matrix
    const { ready, readyWeapons, fullyEvolved, missingPassive, missingWeapon } = computeSynergyMatrix(
        activeWeapons, activeWeaponSet, activePassives, uData, hasReliquary, build
    );

    // Compute needed passives map
    const neededPassives = new Map();
    for (const w of activeWeapons) {
        if (w.passive) {
            if (!neededPassives.has(w.passive)) neededPassives.set(w.passive, []);
            neededPassives.get(w.passive).push(w.name);
        }
        if (w.secondEvolution && w.secondEvolution.passive && uskavarUnlocked) {
            const sp = w.secondEvolution.passive;
            if (!neededPassives.has(sp)) neededPassives.set(sp, []);
            neededPassives.get(sp).push(`${w.evolution} (${w.name})`);
        }
    }
    const matchingWeapons = new Set(uData.weapons.filter((w) => w.passive && activePassives.has(w.passive)).map((w) => w.name));

    // Build tiles
    const rawWeaponTiles = buildWeaponTiles(uData, build, lockedSet, bonusW, readyWeapons, fullyEvolved, matchingWeapons, hasArcheotech, hasExotic, hasReliquary, grantType);
    const rawPassiveTiles = buildPassiveTiles(uData, build, bonusP, neededPassives, readyWeapons, fullyEvolved, uskavarUnlocked);

    // Apply search/filter and coordinates
    const applyCoordsAndFilter = (tiles) => {
        const q = state.gridSearch.trim().toLowerCase();
        return tiles
            .map((t, i) => ({ ...t, row: Math.floor(i / CONFIG.GRID.COLUMNS) + 1, col: (i % CONFIG.GRID.COLUMNS) + 1 }))
            .filter((t) => {
                if (q && !t.searchKeys.some((k) => k && k.toLowerCase().includes(q))) return false;
                if (state.gridFilter === "synergy") return t.synergized || t.evoReady || t.needsUpgrade;
                if (state.gridFilter === "unsealed") return !t.waxSeal && !t.evoLock;
                if (state.gridFilter === "sealed") return Boolean(t.waxSeal || t.evoLock);
                return true;
            });
    };

    const synergyPickCount =
        rawWeaponTiles.filter((t) => t.kind === "base" && t.synergized).length +
        rawPassiveTiles.filter((t) => t.synergized).length;

    return {
        uData, build, charObj, stageObj, lockedSet, bonusW, bonusP,
        hasArcheotech, hasReliquary, hasExotic,
        ready, missingPassive, missingWeapon,
        weaponTiles: applyCoordsAndFilter(rawWeaponTiles),
        passiveTiles: applyCoordsAndFilter(rawPassiveTiles),
        synergyPickCount
    };
}

/* ==========================================================================
   5. MUTATIONS & ACTIONS
   ========================================================================== */
function selectCharacter(charName) {
    const uData = DATA[state.universe];
    const build = currentBuild();
    const oldChar = uData.charMap.get(build.character);
    const oldLocked = new Set(oldChar ? oldChar.weapons : []);
    const nextChar = uData.charMap.get(charName) || null;

    if (!nextChar) {
        updateBuild({
            character: null,
            weapons: (build.weapons || []).filter((w) => !oldLocked.has(w.name)),
            grantBaseWeapon: build.freeGrantUnsealed ? build.grantBaseWeapon : "",
            reliquaryEvoWeapon: build.freeGrantUnsealed ? build.reliquaryEvoWeapon : ""
        });
        state.charQuery = "";
        state.charOpen = false;
        return;
    }

    const newLockedObjs = nextChar.weapons.map((w) => uData.weaponLookup.get(w)).filter((w) => w && !w.isSlotFreeGrant);
    const newLockedSet = new Set(newLockedObjs.map((w) => w.name));
    let kept = (build.weapons || []).filter((w) => !oldLocked.has(w.name) && !newLockedSet.has(w.name));
    const maxExtra = Math.max(0, CONFIG.SLOTS.MAX_WEAPONS - newLockedObjs.length);
    if (kept.length > maxExtra) kept = kept.slice(0, maxExtra);

    const willHaveGrant = nextChar.grantType === CONFIG.FLAG_TYPES.ARCHEOTECH || nextChar.grantType === CONFIG.FLAG_TYPES.EXOTIC || build.freeGrantUnsealed;
    const willHaveRel = nextChar.grantType === CONFIG.FLAG_TYPES.RELIQUARY || nextChar.grantType === CONFIG.FLAG_TYPES.ARCHEOTECH || (state.universe === "40k" && build.freeGrantUnsealed);

    updateBuild({
        character: nextChar.name,
        weapons: [...newLockedObjs, ...kept],
        grantBaseWeapon: willHaveGrant ? build.grantBaseWeapon : "",
        reliquaryEvoWeapon: willHaveRel ? build.reliquaryEvoWeapon : ""
    });
    state.charQuery = nextChar.name;
    state.charOpen = false;
}

function selectMap(mapName) {
    if (!mapName) return updateBuild({ map: null });
    const uData = DATA[state.universe];
    const build = currentBuild();
    const charObj = uData.charMap.get(build.character);
    const lockedSet = new Set(charObj ? charObj.weapons : []);
    const stage = uData.stageMap.get(mapName);
    const bonusW = stage ? stage.weapons : [];
    const bonusP = stage ? stage.passives : [];
    updateBuild({
        map: mapName,
        weapons: (build.weapons || []).filter((w) => lockedSet.has(w.name) || !bonusW.includes(w.name)),
        passives: (build.passives || []).filter((p) => !bonusP.includes(p))
    });
}

function toggleWeapon(wName) {
    const uData = DATA[state.universe];
    const build = currentBuild();
    const wObj = uData.weaponLookup.get(wName);
    if (!wObj) return;

    if (wObj.isSlotFreeGrant) {
        // Exotic/Archeotech can only be activated by character selection — prevent manual clicking
        return;
    }

    const charObj = uData.charMap.get(build.character);
    const stageObj = uData.stageMap.get(build.map);
    if (charObj?.weapons.includes(wName) || stageObj?.weapons.includes(wName)) return;

    const exists = (build.weapons || []).some((w) => w.name === wName);
    if (exists) {
        updateBuild({ weapons: (build.weapons || []).filter((w) => w.name !== wName) });
    } else if ((build.weapons || []).length < CONFIG.SLOTS.MAX_WEAPONS) {
        updateBuild({ weapons: [...(build.weapons || []), wObj] });
    }
}

function togglePassive(pName) {
    const uData = DATA[state.universe];
    const build = currentBuild();
    const stageObj = uData.stageMap.get(build.map);
    if (!pName || stageObj?.passives.includes(pName)) return;

    if ((build.passives || []).includes(pName)) {
        updateBuild({ passives: (build.passives || []).filter((p) => p !== pName) });
    } else if ((build.passives || []).length < CONFIG.SLOTS.MAX_PASSIVES) {
        updateBuild({ passives: [...(build.passives || []), pName] });
    }
}

async function copyShareUrl(url) {
    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(url);
            return true;
        }
    } catch {}
    try {
        const ta = document.createElement("textarea");
        ta.value = url;
        ta.style.cssText = "position:fixed;left:-9999px";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
        return true;
    } catch {
        return false;
    }
}

/* ==========================================================================
   6. UNIFIED RENDERING & DELEGATED DOM BINDING
   ========================================================================== */
const appEl = document.getElementById("app");
let tileIndex = new Map();
let lastUniverseRendered = null;

function getFilteredChars() {
    const uData = DATA[state.universe];
    const q = state.charQuery.trim().toLowerCase();
    const sel = currentBuild().character;
    if (!q || (sel && q === sel.toLowerCase())) return uData.characters;
    return uData.characters.filter((c) => {
        if (c.name.toLowerCase().includes(q)) return true;
        if (c.passive && c.passive.toLowerCase().includes(q)) return true;
        if (c.grantType && c.grantType.toLowerCase().includes(q)) return true;
        if (c.weapons) {
            return c.weapons.some((wId) => {
                const wName = Utils.resolveName(wId);
                return wName.toLowerCase().includes(q);
            });
        }
        return false;
    });
}

function renderTile(t) {
    const isEvo = t.kind === "evolution";
    const tagEl = isEvo ? "div" : "button";
    const actionAttr = isEvo ? `aria-disabled="true"` : `type="button" data-action="${t.kind === "passive" ? "toggle-passive" : "toggle-weapon"}" data-name="${esc(t.name)}"`;
    const tagHtml = t.tag
        ? `<span class="ws-tile-tag"${t.tagPos ? ` data-pos="${t.tagPos}"` : ""}${t.tagShape ? ` data-shape="${t.tagShape}"` : ""}>${t.tag === "âœ“" ? svg("check", 10, 3.5) : esc(t.tag)}</span>`
        : "";
    const giftClass = t.isGift ? " ws-tile-gift" : t.isEvolved ? " ws-tile-evolved" : "";

    return `<${tagEl} class="ws-tile${giftClass}" data-tile-id="${esc(t.id)}" data-state="${t.state}" data-brackets="${t.brackets ? "true" : "false"}"${t.evoReady ? ` data-evo-ready="true"` : ""}${t.full ? ` data-full="true"` : ""} ${actionAttr} title="${esc(`${Utils.resolveName(t.name)} (R${t.row}:C${t.col}) — ${t.detail}`)}">` +
        (t.waxSeal ? WAX_SEAL_SVG : "") +
        `<div class="ws-tile-sprite">${spriteHtml(t.name)}</div>` +
        (t.evoLock ? `<span class="ws-evo-lock">${svg("lock", 10)}</span>` : "") +
        tagHtml +
        `</${tagEl}>`;
}

function renderInspector(item) {
    if (!item) {
        return `<p class="ws-meta" style="margin:0">Click base weapons &amp; passives to toggle your <strong style="color:#34d399">${CONFIG.SLOTS.MAX_WEAPONS}+${CONFIG.SLOTS.MAX_PASSIVES} slots</strong>. <strong style="color:#5eead4">Archeotech</strong>, <strong style="color:#fde047">Reliquary</strong> &amp; <strong style="color:#5eead4">Exotic Weaponry</strong> use <strong style="color:var(--zinc-200)">0 slots</strong>.</p>`;
    }
    const statusBadge = item.kind === "evolution"
        ? ({
            [CONFIG.TILE_STATES.AUTO_RELIQUARY]: ["done", "Reliquary (0 Slots â€¢ Bypasses Req)"],
            [CONFIG.TILE_STATES.JOB_DONE]: ["done", "Job Done — Evolution Ready"],
            [CONFIG.TILE_STATES.UPGRADE_ME]: ["upgrade", `Upgrade Me — Equip ${Utils.resolveName(item.passiveName) || "Passive"}`],
            [CONFIG.TILE_STATES.DISABLED]: ["muted", "Disabled (Base Sealed)"]
        }[item.evoState] || ["muted", "Disabled"])
        : ({
            [CONFIG.TILE_STATES.AUTO]: ["char", "Locked by Character"],
            [CONFIG.TILE_STATES.GRANT]: ["grant", "Free Grant (0 Slots Used)"],
            [CONFIG.TILE_STATES.SELECTED]: ["selected", "Manually Selected"],
            [CONFIG.TILE_STATES.STAGE]: ["stage", "Stage Implied"],
            [CONFIG.TILE_STATES.SEALED]: ["sealed", "Sealed in Game"]
        }[item.status] || ["muted", "Available"]);

    return `<div class="ws-row ws-min-0" style="gap:0.75rem">` +
        `<div class="ws-inspector-thumb">${spriteHtml(item.name)}</div>` +
        `<div class="ws-min-0">` +
        `<div class="ws-row"><span class="ws-truncate" style="font-size:12px;font-weight:700;color:var(--zinc-100)">${esc(Utils.resolveName(item.name))}</span><span class="ws-mono" style="font-size:10px;color:var(--zinc-500)">R${item.row}:C${item.col}</span></div>` +
        `<div class="ws-truncate ws-meta">${esc(item.detail)}</div>` +
        `</div>` +
        `</div>` +
        `<div class="ws-row-sm ws-shrink-0">` +
        (item.kind !== "evolution" && item.evoReady ? `<span class="ws-pill" data-tone="done">Job Done â˜…</span>` : "") +
        (item.kind !== "evolution" && item.needsUpgrade ? `<span class="ws-pill" data-tone="upgrade">Upgrade Me</span>` : "") +
        (item.synergized ? `<span class="ws-pill" data-tone="synergy">â˜… Synergy Pick</span>` : "") +
        `<span class="ws-pill" data-tone="${statusBadge[0]}">${esc(statusBadge[1])}</span>` +
        `</div>`;
}

function renderSlotBar(count, max, extras) {
    const pct = Math.round((count / max) * 100);
    return `<span class="ws-slot-bar"><div class="ws-slot-bar-track"></div><div class="ws-slot-bar-fill" style="width:${pct}%"></div><span class="ws-slot-bar-label">${count}/${max}</span></span>` + extras;
}

function render() {
    const d = computeDerived();
    const { uData, build, charObj, stageObj } = d;

    appEl.dataset.universe = state.universe;
    appEl.style.setProperty("--grid-cols", CONFIG.GRID.COLUMNS);
    document.getElementById("ws-universe-label").textContent = uData.label;

    appEl.querySelectorAll('[data-action="switch-universe"]').forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.dataset.val === state.universe));
    });

    const hash = encodeBuildHash(state.universe, build);
    if (hash) {
        try { history.replaceState(null, "", `#${hash}`); } catch {}
    }

    const charInput = document.getElementById("ws-char-input");
    if (document.activeElement !== charInput) charInput.value = state.charQuery;
    document.getElementById("ws-char-clear").hidden = !(state.charQuery || build.character);

    const ddEl = document.getElementById("ws-char-dropdown");
    ddEl.hidden = !state.charOpen;
    if (state.charOpen) {
        const list = getFilteredChars();
        ddEl.innerHTML = list.length === 0
            ? `<div class="ws-meta" style="padding:0.625rem 0.75rem;font-style:italic">No survivors match "${esc(state.charQuery)}"</div>`
            : list.map((c, idx) => {
                const rightTag = (c.weapons && c.weapons.length)
                    ? `${svg("lock", 10)}${esc(c.weapons.map((wId) => Utils.resolveName(wId)).join(" + "))}`
                    : `<span style="color:${c.grantType === CONFIG.FLAG_TYPES.RELIQUARY ? "#fde047" : "#5eead4"}">${c.grantType === CONFIG.FLAG_TYPES.ARCHEOTECH ? "Archeotech (Free Choice)" : c.grantType === CONFIG.FLAG_TYPES.RELIQUARY ? "Reliquary (Free Evo)" : "Exotic Weaponry (Free Choice)"}</span>`;
                return `<button type="button" class="ws-dd-item" data-action="select-char" data-name="${esc(c.name)}" data-idx="${idx}" data-selected="${c.name === build.character}" data-active="${idx === state.charHighlight}">` +
                    `<div class="ws-between"><div class="ws-row-sm ws-min-0"><span class="ws-truncate" style="font-weight:${c.name === build.character ? 700 : 600}">${esc(c.name)}</span>${c.isAlt ? `<span class="ws-pill" data-tone="alt">Alt Skin</span>` : ""}</div><span class="ws-mono ws-row-sm ws-shrink-0" style="font-size:11px;color:#fbbf24">${rightTag}</span></div>` +
                    (c.passive ? `<p class="ws-meta" style="margin:0;line-height:1.35">${esc(c.passive)}</p>` : "") +
                    `</button>`;
            }).join("");
    }

    const charCallout = document.getElementById("ws-char-callout");
    charCallout.innerHTML = charObj ? `<div class="ws-callout" data-tone="char">` +
        `<div class="ws-between" style="flex-wrap:wrap;gap:0.5rem">` +
        (charObj && charObj.weapons && charObj.weapons.length
            ? `<span class="ws-row-sm" style="color:rgba(253,230,138,0.9)">${svg("lock", 14)}<span>Locked ${charObj.weapons.length > 1 ? "Weapons" : "Weapon"}:</span></span><div class="ws-row-wrap">${charObj.weapons.map((wId) => `<span class="ws-pill" data-tone="char">${esc(Utils.resolveName(wId))}</span>`).join("")}</div>`
            : `<span class="ws-row-sm" style="color:#5eead4">${svg("wand", 14)}<span>${charObj.grantType === CONFIG.FLAG_TYPES.ARCHEOTECH ? "Starts with Archeotech + Reliquary (0 Weapon Slots Used)" : charObj.grantType === CONFIG.FLAG_TYPES.RELIQUARY ? "Starts with Reliquary (Free Evolved Weapon â€¢ 0 Slots Used)" : "Starts with Exotic Weaponry (Free Weapon Choice â€¢ 0 Slots Used)"}</span></span>`) +
        `</div>` +
        (charObj.passive ? `<div class="ws-trait-box"><strong style="text-transform:uppercase;font-size:10px;letter-spacing:0.05em;color:#fbbf24;margin-right:0.375rem">Trait:</strong>${esc(charObj.passive)}</div>` : "") +
        `</div>` : "";

    const grantsBox = document.getElementById("ws-grants-box");
    const hasAnyGrant = d.hasArcheotech || d.hasExotic || d.hasReliquary;
    grantsBox.hidden = !hasAnyGrant;
    if (hasAnyGrant) {
        const baseOpts = uData.weapons.filter((w) => !w.isSlotFreeGrant).map((w) =>
            `<option value="${esc(w.name)}"${build.grantBaseWeapon === w.name ? " selected" : ""}>${esc(Utils.resolveName(w.name) + (w.passive ? ` (Pairs with ${Utils.resolveName(w.passive)} → ${Utils.resolveName(w.evolution)})` : ""))}</option>`
        ).join("");
        const evoOpts = uData.allEvos.map((e) =>
            `<option value="${esc(e)}"${build.reliquaryEvoWeapon === e ? " selected" : ""}>${esc(Utils.resolveName(e))}</option>`
        ).join("");

        grantsBox.innerHTML =
            ((d.hasArcheotech || d.hasExotic) ? `<div class="ws-callout" data-tone="grant">` +
                `<div class="ws-between"><span class="ws-section-label" style="color:#5eead4">${svg("wand", 14)}<span>${d.hasArcheotech ? "Archeotech — Weapon of Choice (Free Slot)" : "Exotic Weaponry — Weapon of Choice (Free Slot)"}</span></span><span class="ws-pill" data-tone="grant">0 / 6 Slots</span></div>` +
                `<select id="ws-grant-base" class="ws-select"><option value="">-- Choose Any Starting Base Weapon --</option>${baseOpts}</select>` +
                `</div>` : "") +
            (d.hasReliquary ? `<div class="ws-callout" data-tone="done">` +
                `<div class="ws-between"><span class="ws-section-label" style="color:#fde047">${svg("key", 14)}<span>Reliquary — Evolved Weapon (Bypasses Req)</span></span><span class="ws-pill" data-tone="done">Free Evo</span></div>` +
                `<select id="ws-reliquary-evo" class="ws-select"><option value="">-- Choose Any Evolved Weapon Directly --</option>${evoOpts}</select>` +
                `</div>` : "");
    }

    const stageSel = document.getElementById("ws-stage-select");
    if (lastUniverseRendered !== state.universe) {
        stageSel.innerHTML = `<option value="">-- Select Stage (Optional) --</option>` + uData.stages.map((s) =>
            `<option value="${esc(s.name)}">${esc(s.name + (s.weapons.length || s.passives.length ? ` (+${s.weapons.length}W / +${s.passives.length}P)` : " (No Ground Items)"))}</option>`
        ).join("");
        lastUniverseRendered = state.universe;
    }
    stageSel.value = build.map || "";

    document.getElementById("ws-stage-callout").innerHTML = stageObj ? `<div class="ws-callout" data-tone="stage">` +
        (stageObj.weapons.length ? `<div class="ws-row-wrap"><span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#7dd3fc;margin-right:0.25rem">Free Weapons:</span>${stageObj.weapons.map((w) => `<span class="ws-pill" data-tone="stage">${esc(Utils.resolveName(w))}</span>`).join("")}</div>` : "") +
        (stageObj.passives.length ? `<div class="ws-row-wrap"><span style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#7dd3fc;margin-right:0.25rem">Free Passives:</span>${stageObj.passives.map((p) => `<span class="ws-pill" data-tone="stage">${esc(Utils.resolveName(p))}</span>`).join("")}</div>` : "") +
        (stageObj.note ? `<p class="ws-meta" style="margin:0;line-height:1.35">${esc(stageObj.note)}</p>` : "") +
        `</div>` : "";

    document.getElementById("ws-matrix").innerHTML =
        `<div class="ws-panel-head"><h2 class="ws-heading">${svg("sparkles", 16)}<span>Synergy Matrix</span></h2><span class="ws-mono" style="font-size:11px;color:#34d399">${d.ready.length} Ready</span></div>` +
        `<div class="ws-stack-sm">` +
        `<div class="ws-section-label" style="color:#34d399">${svg("award", 14)}<span>Complete Evolution Pairs (${d.ready.length})</span></div>` +
        (d.ready.length === 0
            ? `<p class="ws-empty">No completed evolution pairs yet. Equip matching weapons and passives on the Bit Box grid.</p>`
            : `<div class="ws-stack-xs">${d.ready.map((r) => `<div class="ws-matrix-card" data-state="${r.isBypass ? "reliquary" : "ready"}"><div class="ws-min-0"><div class="ws-truncate" style="font-weight:700;color:${r.isBypass ? "#fde047" : "#6ee7b7"}">${esc(Utils.resolveName(r.evolution))}</div><div class="ws-truncate ws-meta">${esc(`${Utils.resolveName(r.weapon)} + ${Utils.resolveName(r.passive)}`)}</div></div><span class="ws-pill" data-tone="${r.isBypass ? "done" : "selected"}">${r.isBypass ? "RELIQUARY" : "READY"}</span></div>`).join("")}</div>`) +
        `</div>` +
        (d.missingPassive.length ? `<div class="ws-divider-top ws-stack-sm">` +
            `<div class="ws-section-label" style="color:#fbbf24">${svg("flame", 14)}<span>Missing Passives for Selected Weapons (${d.missingPassive.length})</span></div>` +
            `<div class="ws-stack-xs">${d.missingPassive.map((m) => `<button type="button" class="ws-matrix-card" data-action="toggle-passive" data-name="${esc(m.passive)}"${(build.passives || []).length >= CONFIG.SLOTS.MAX_PASSIVES ? " disabled" : ""}><div class="ws-min-0"><div class="ws-truncate" style="font-weight:600">Need <strong style="color:#e879f9">${esc(Utils.resolveName(m.passive))}</strong></div><div class="ws-truncate ws-meta">${esc(`${Utils.resolveName(m.weapon)} → ${Utils.resolveName(m.evolution)}`)}</div></div><span class="ws-pill" data-tone="synergy">+ Equip</span></button>`).join("")}</div>` +
            `</div>` : "") +
        (d.missingWeapon.length ? `<div class="ws-divider-top ws-stack-sm">` +
            `<div class="ws-section-label" style="color:#e879f9"><span>Synergistic Weapons for Selected Passives (${d.missingWeapon.length})</span></div>` +
            `<div class="ws-stack-xs">${d.missingWeapon.map((m) => `<button type="button" class="ws-matrix-card" data-action="toggle-weapon" data-name="${esc(m.weapon)}"${(build.weapons || []).length >= CONFIG.SLOTS.MAX_WEAPONS ? " disabled" : ""}><div class="ws-min-0"><div class="ws-truncate" style="font-weight:600">Unseal <strong style="color:#e879f9">${esc(Utils.resolveName(m.weapon))}</strong></div><div class="ws-truncate ws-meta">${esc(`Pairs with ${Utils.resolveName(m.passive)} → ${Utils.resolveName(m.evolution)}`)}</div></div><span class="ws-pill" data-tone="synergy">+ Equip</span></button>`).join("")}</div>` +
            `</div>` : "");

    const searchInput = document.getElementById("ws-grid-search");
    if (document.activeElement !== searchInput) searchInput.value = state.gridSearch;
    document.getElementById("ws-search-clear").hidden = !state.gridSearch;

    const tabs = [
        { id: "all", label: "All" },
        { id: "synergy", label: "Synergy", count: d.synergyPickCount },
        { id: "unsealed", label: "Unsealed" },
        { id: "sealed", label: "Sealed" }
    ];
    document.getElementById("ws-filter-tabs").innerHTML = tabs.map((t) =>
        `<button type="button" class="ws-seg-btn" data-action="set-filter" data-val="${t.id}" data-variant="${t.id}" aria-pressed="${state.gridFilter === t.id}"><span>${t.label}</span>${t.count > 0 ? `<span class="ws-seg-count">${t.count}</span>` : ""}</button>`
    ).join("");

    tileIndex = new Map([...d.weaponTiles, ...d.passiveTiles].map((t) => [t.id, t]));
    if (state.inspected) state.inspected = tileIndex.get(state.inspected.id) || null;
    document.getElementById("ws-inspector").innerHTML = renderInspector(state.inspected);

    const anyGrantActive = d.hasArcheotech || d.hasReliquary || d.hasExotic;
    const wExtras = (anyGrantActive ? `<span class="ws-pill" data-tone="grant">+Free Choice</span>` : "") +
        (d.bonusW.length ? `<span class="ws-pill" data-tone="stage">+${d.bonusW.length} Stage</span>` : "");
    document.getElementById("ws-weapons-meta").innerHTML = renderSlotBar((build.weapons || []).length, CONFIG.SLOTS.MAX_WEAPONS, wExtras);

    document.getElementById("ws-weapons-grid").innerHTML = d.weaponTiles.length
        ? `<div class="ws-grid">${d.weaponTiles.map(renderTile).join("")}</div>`
        : `<div class="ws-grid-empty">No weapon or evolution tiles match the current filter.</div>`;

    const pExtras = d.bonusP.length ? `<span class="ws-pill" data-tone="stage">+${d.bonusP.length} Stage</span>` : "";
    document.getElementById("ws-passives-meta").innerHTML = renderSlotBar((build.passives || []).length, CONFIG.SLOTS.MAX_PASSIVES, pExtras);

    document.getElementById("ws-passives-grid").innerHTML = d.passiveTiles.length
        ? `<div class="ws-grid">${d.passiveTiles.map(renderTile).join("")}</div>`
        : `<div class="ws-grid-empty">No passives match the current filter.</div>`;

    const modalEl = document.getElementById("ws-modal");
    modalEl.hidden = !state.shareOpen;
    if (state.shareOpen) {
        const cleanBase = (state.publicSiteUrl || CONFIG.URLS.DEFAULT_SITES).split("#")[0].trim();
        const fullUrl = hash ? `${cleanBase}#${hash}` : cleanBase;
        modalEl.innerHTML = `<div class="ws-modal">` +
            `<div class="ws-panel-head"><h3 class="ws-heading">${svg("share", 16)}<span>Share or Load Run Build</span></h3><button type="button" data-action="close-share" style="color:var(--zinc-400)">${svg("x", 16)}</button></div>` +
            (isGoogleSites ? `<div class="ws-callout" data-tone="char" style="margin-top:0;font-size:11px;color:rgba(253,230,138,0.9)">Google Sites embed detected: links automatically target your public Google Sites page URL instead of the internal iframe host.</div>` : "") +
            `<div><label class="ws-label ws-label-sm" for="ws-site-url">Hosted Page URL</label><input id="ws-site-url" type="text" class="ws-input ws-mono" style="color:var(--zinc-300)" value="${esc(state.publicSiteUrl)}" /></div>` +
            `<div><label class="ws-label ws-label-sm" for="ws-share-url">Shareable Build Link</label><div class="ws-row"><input id="ws-share-url" type="text" readonly class="ws-input ws-mono" style="color:#6ee7b7" value="${esc(fullUrl)}" /><button type="button" class="ws-btn" data-variant="primary" data-action="copy-share">${svg("copy", 14)}<span>${state.copied ? "Copied!" : "Copy"}</span></button></div></div>` +
            `<div class="ws-divider-top ws-stack-sm"><label class="ws-label ws-label-sm" style="margin:0" for="ws-import-input">Load Shared Build (Paste URL or #build=... Hash)</label><div class="ws-row"><input id="ws-import-input" type="text" class="ws-input ws-mono" placeholder="https://sites.google.com/...#build=..." value="${esc(state.importText)}" /><button type="button" class="ws-btn" data-variant="amber" data-action="load-share">${svg("upload", 14)}<span>Load</span></button></div>${state.importError ? `<p style="margin:0;font-size:11px;color:#f87171">${esc(state.importError)}</p>` : ""}</div>` +
            `</div>`;
    }
}

/* ==========================================================================
   7. DELEGATED EVENT LISTENERS
   ========================================================================== */
render();

appEl.addEventListener("click", async (e) => {
    const target = e.target.closest("[data-action]");
    if (!target) return;
    const { action, val, name } = target.dataset;

    if (action === "switch-universe" && val !== state.universe) {
        state.universe = val;
        state.charQuery = currentBuild().character || "";
        state.charOpen = false;
        state.inspected = null;
        render();
    } else if (action === "reset-build") {
        state.builds[state.universe] = emptyBuild();
        state.charQuery = "";
        state.gridSearch = "";
        state.gridFilter = "all";
        state.inspected = null;
        render();
    } else if (action === "clear-char") {
        selectCharacter(null);
        render();
    } else if (action === "select-char") {
        selectCharacter(name);
        render();
    } else if (action === "clear-search") {
        state.gridSearch = "";
        render();
    } else if (action === "set-filter") {
        state.gridFilter = val;
        render();
    } else if (action === "toggle-weapon") {
        toggleWeapon(name);
        render();
    } else if (action === "toggle-passive") {
        togglePassive(name);
        render();
    } else if (action === "open-share") {
        state.importError = "";
        state.shareOpen = true;
        render();
        const shareInput = document.getElementById("ws-share-url");
        if (shareInput && await copyShareUrl(shareInput.value)) {
            state.copied = true;
            render();
            setTimeout(() => { state.copied = false; if (state.shareOpen) render(); }, 2500);
        }
    } else if (action === "close-share") {
        state.shareOpen = false;
        render();
    } else if (action === "copy-share") {
        const shareInput = document.getElementById("ws-share-url");
        if (shareInput && await copyShareUrl(shareInput.value)) {
            state.copied = true;
            render();
            setTimeout(() => { state.copied = false; if (state.shareOpen) render(); }, 2500);
        }
    } else if (action === "load-share") {
        const decoded = decodeBuildInput(state.importText);
        if (!decoded) {
            state.importError = "Invalid link or #build= code. Paste a full planner URL or #build=... hash.";
            render();
            return;
        }
        state.universe = decoded.universe;
        state.builds[decoded.universe] = decoded.build;
        state.charQuery = decoded.build.character || "";
        state.importText = "";
        state.importError = "";
        state.shareOpen = false;
        render();
    }
});

appEl.addEventListener("input", (e) => {
    const id = e.target.id;
    if (id === "ws-char-input") {
        state.charQuery = e.target.value;
        state.charOpen = true;
        state.charHighlight = 0;
        render();
    } else if (id === "ws-grid-search") {
        state.gridSearch = e.target.value;
        render();
    } else if (id === "ws-site-url") {
        state.publicSiteUrl = e.target.value;
        try { localStorage.setItem("ws_planner_site_url", e.target.value); } catch {}
        const hash = encodeBuildHash(state.universe, currentBuild());
        const cleanBase = (state.publicSiteUrl || CONFIG.URLS.DEFAULT_SITES).split("#")[0].trim();
        const shareInput = document.getElementById("ws-share-url");
        if (shareInput) shareInput.value = hash ? `${cleanBase}#${hash}` : cleanBase;
    } else if (id === "ws-import-input") {
        state.importText = e.target.value;
        state.importError = "";
    }
});

appEl.addEventListener("change", (e) => {
    const id = e.target.id;
    if (id === "ws-stage-select") {
        selectMap(e.target.value);
        render();
    } else if (id === "ws-grant-base") {
        updateBuild({ grantBaseWeapon: e.target.value });
        render();
    } else if (id === "ws-reliquary-evo") {
        updateBuild({ reliquaryEvoWeapon: e.target.value });
        render();
    }
});

appEl.addEventListener("focusin", (e) => {
    if (e.target.id === "ws-char-input") {
        state.charOpen = true;
        render();
    } else if (e.target.id === "ws-share-url") {
        e.target.select();
    }
});

appEl.addEventListener("keydown", (e) => {
    if (e.target.id !== "ws-char-input") return;
    if (!state.charOpen && (e.key === "ArrowDown" || e.key === "Enter")) {
        state.charOpen = true;
        render();
        return;
    }
    if (!state.charOpen) return;
    const list = getFilteredChars();
    if (e.key === "ArrowDown") {
        e.preventDefault();
        state.charHighlight = list.length ? (state.charHighlight + 1) % list.length : 0;
        render();
    } else if (e.key === "ArrowUp") {
        e.preventDefault();
        state.charHighlight = list.length ? (state.charHighlight - 1 + list.length) % list.length : 0;
        render();
    } else if (e.key === "Enter") {
        e.preventDefault();
        if (list[state.charHighlight]) {
            selectCharacter(list[state.charHighlight].name);
            render();
        }
    } else if (e.key === "Escape") {
        state.charOpen = false;
        render();
    }
});

appEl.addEventListener("mouseover", (e) => {
    const tileEl = e.target.closest("[data-tile-id]");
    if (tileEl) {
        const item = tileIndex.get(tileEl.dataset.tileId);
        if (item && state.inspected?.id !== item.id) {
            state.inspected = item;
            document.getElementById("ws-inspector").innerHTML = renderInspector(item);
        }
        return;
    }
    const ddItem = e.target.closest("[data-action='select-char']");
    if (ddItem) {
        const idx = Number(ddItem.dataset.idx);
        if (idx !== state.charHighlight) {
            state.charHighlight = idx;
            appEl.querySelectorAll(".ws-dd-item").forEach((el, i) => {
                el.dataset.active = String(i === idx);
            });
        }
    }
});

document.addEventListener("mousedown", (e) => {
    if (state.charOpen && !e.target.closest("#ws-char-box")) {
        state.charOpen = false;
        render();
    }
});

window.addEventListener("hashchange", () => {
    const decoded = decodeBuildInput(location.hash);
    if (decoded) {
        state.universe = decoded.universe;
        state.builds[decoded.universe] = decoded.build;
        state.charQuery = decoded.build.character || "";
        render();
    }
});
