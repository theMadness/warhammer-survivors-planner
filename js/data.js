"use strict";

/* ==========================================================================
   Game Data — Static data tables for Warhammer Survivors Planner
   ========================================================================== */

/* ==========================================================================
   0. CONFIGURATION
   ========================================================================== */
export const CONFIG = {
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
   1a. SHORT ID DICTIONARIES
   ========================================================================== */
export const WEAPON_IDS = {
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
    pf: "Power Fist", gu: "Gauntlets Of Ultramar",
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
    sw: "Stormcharged Warhammer", us: "Uskavar the Sunderer", gm: "Ghal Maraz",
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

export const PASSIVE_IDS = {
    // Shared passives
    wd: "White Dwarf", gn: "Gauntlet", gl: "Glue", bd: "Bandolier",
    lgs: "Liquid Green Stuff", bt: "Bugman's Tankard",
    tm: "Tape Measure", hg: "Hourglass", dc: "Dice Cube",
    lb: "Lightning Bolt", sa: "Sabaton", mt: "Magnet",
    sc: "Scatter Die", gd: "Golden Demon", co: "Chaos Sigil",
    rc: "Figure Case", av: "Ardcoat", tk: "Tactical Rock",
    // Universe-specific passives
    kmr: "Kragg Blackhammer's Master Rune", np: "Null Pendant",
    dls: "Da Lucky Stikk", ca:"Codex Astartes",
};

/* ==========================================================================
   3. DEDUPLICATED DATA & HYDRATION
   ========================================================================== */
export const SHARED_PASSIVES = [
    "wd", "gn", "gl", "bd", "lgs", "bt",
    "tm", "hg", "dc", "lb", "sa", "mt",
    "sc", "gd", "co", "rc", "av", "tk"
];

export const GIFT_EVOLUTIONS = new Set(["vg", "us", "gm", "gr", "rp", "be", "rl", "pm", "th"]);

export const SHARED_WEAPONS = [
    {name: "no", passive: "hg", evolution: "me"},
    {name: "d6", passive: "sc", evolution: "sd"}
];

export const RAW_GAME_DATA = {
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
            {name: "Celestian Sacresant Aveline Aboyé", weapons: ["sp"], passive: "Gains +5% Range and Move on defeating a boss. Increased damage against Daemons."},
            {name: "Chaplain Fo'Baran", weapons: ["cr"], passive: "Gains +5% Range and +0.05 Toughness for each Follower. Finds more Hellfire Ammo."},
            {name: "Black Templars Castellan", weapons: ["bg"], passive: "Gains +10% Skill for each follower."},
            {name: "Chief Librarian Mephiston", weapons: ["sm"], passive: "Grows stronger every level. Triggers the Red Thirst at significant numbers of defeated enemies."},
            {name: "Lieutenant Demetrian Titus", weapons: ["cs"], passive: "Corruption scales with the number of weapons. Receives an Archeotech at level 13."},
            {name: "Technoarcheologist Daedalosus", weapons: [], passive: "Always gets 4 level up choices. Enemies may drop coins instead of gems. Starts with Archeotech (free slot).", flag: CONFIG.FLAG_TYPES.ARCHEOTECH},
            {name: "Balphamus Vaulk", weapons: [], passive: "Gains +10% Tithe for each weapon and passive equipped. Harnesses the Motive Force. Starts with Reliquary (free evolved weapon bypassing prerequisites).", flag: CONFIG.FLAG_TYPES.RELIQUARY},
            {name: "High Abbess Morvenn Vahl", weapons: ["fi"], passive: "All stats improve for every Adepta Sororitas follower."}
        ],
        stages: [
            {name: "Imperial Bastion", weapons: ["no"], passives: ["hg", "mt"]},
            {name: "Gallowdark", weapons: ["d6"], passives: ["dc", "gl", "sa", "sc"]},
            {name: "Ork Stronghold", weapons: ["no"], passives: ["bt", "hg", "lb", "lgs"], note: "Finding Makari with Auspex unlocks Da Lucky Stikk."},
            {name: "Imperial Shipyard", weapons: [], passives: ["co", "lgs", "sa", "tk"]},
            {name: "Death World Invasion", weapons: ["se"], passives: ["ca", "fc", "wd"]},
            {name: "Desert Wasteland", weapons: ["se"], passives: [...SHARED_PASSIVES].sort(), note: "Storm Eagle Rocket (50% × Chance)."},
            {name: "Hobby Table (40K)", weapons: ["d6"], passives: ["av", "dc", "gd", "sc", "tm"]},
            {name: "Perils of the Warp", weapons: [], passives: []}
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
            {name: "Drekki Flynt", weapons: [], passive: "Chance of collectathon increases with enemies killed. Starts with Artefacts of Power (free evolved weapon bypassing prerequisites).", flag: CONFIG.FLAG_TYPES.RELIQUARY},
            {name: "Celestant-Prime, Hammer of Sigmar", weapons: ["gm"], passive: "All stats increase for every 1000 enemies defeated."}
        ],
        stages: [
            {name: "The Great Parch", weapons: ["no"], passives: ["av", "bd", "bt", "hg", "sa", "tm"]},
            {name: "Skrappa Spill", weapons: ["d6"], passives: ["dc", "gn", "kmr", "sc", "tm"]},
            {name: "Bloodwind Spoil", weapons: ["no"], passives: ["bt", "co", "hg", "tk"]},
            {name: "Under-Empire", weapons: [], passives: ["lb", "lgs", "sa"]},
            {name: "The Twin-Tailed City", weapons: [], passives: ["co", "rc", "gl", "gd", "sc"]},
            {name: "Gnarlwood", weapons: [], passives: [...SHARED_PASSIVES].sort()},
            {name: "Hobby Table (AoS)", weapons: ["d6"], passives: ["gl", "gd", "sc", "wd"]},
            {name: "Necropolis", weapons: [], passives: ["np"], note: "Null Pendant spawns on the ground (with Auspex)."}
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
