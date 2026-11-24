"use strict";

/* ==========================================================================
   Core Logic Module — Pure functions for Warhammer Survivors Planner
   Data tables are imported from ./data.js
   ========================================================================== */

import {
    CONFIG,
    WEAPONS,
    PASSIVES,
    BOSS_IDS,
    ENEMY_IDS,
    SHARED_PASSIVES,
    CHARACTERS,
    STAGES,
    GAME_DATA
} from './data.js';

export {
    CONFIG,
    WEAPONS,
    PASSIVES,
    BOSS_IDS,
    ENEMY_IDS,
    SHARED_PASSIVES,
    CHARACTERS,
    STAGES,
    GAME_DATA
};

/* ==========================================================================
   1b. UTILITY NAMESPACE
   ========================================================================== */
export const Utils = {
    /** Escapes HTML special characters */
    esc: (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])),

    /** Resolves a short ID to its full display name (weapon, passive, boss, or enemy) */
    resolveName: (id) => WEAPONS[id]?.name || PASSIVES[id]?.name || BOSS_IDS[id] || ENEMY_IDS[id] || id
};

/* ==========================================================================
   3. STATE & URL SERIALIZATION
   ========================================================================== */

/**
 * @typedef {Object} Build
 * @property {string|null} character - Selected character short ID, or null.
 * @property {string|null} map - Selected stage/map short ID, or null.
 * @property {string[]} weapons - Manually selected weapons.
 * @property {string[]} passives - Selected passive names.
 * @property {boolean} grantUnlocked - Whether grant items are unlocked.
 * @property {string} grantBase - Selected grant base weapon name.
 * @property {string} grantEvo - Selected grant evolved weapon name.
 */

export const emptyBuild = () => ({
    character: null,
    map: null,
    weapons: [],
    passives: [],
    grantUnlocked: false,
    grantBase: "",
    grantEvo: ""
});

export const encodeBuildHash = (universe, build) => {
    try {
        const payload = {
            u: universe,
            c: build.character || "",
            m: build.map || "",
            w: (build.weapons || []).map((w) => w.name),
            p: build.passives || [],
            gu: Boolean(build.grantUnlocked),
            gb: build.grantBase || "",
            re: build.grantEvo || ""
        };
        const bytes = new TextEncoder().encode(JSON.stringify(payload));
        let bin = "";
        bytes.forEach((b) => { bin += String.fromCharCode(b); });
        return `build=${btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
    } catch {
        return "";
    }
};

export const decodeBuildInput = raw => {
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
        const charObj = parsed.c ? (CHARACTERS[parsed.c] || null) : null;
        const stageObj = parsed.m ? (STAGES[parsed.m] || null) : null;
        const bonusW = new Set(stageObj ? stageObj.weapons : []);
        const bonusP = new Set(stageObj ? stageObj.passives : []);

        // Build weapon lookup from WEAPONS for this universe
        const weaponLookup = new Map();
        const allEvos = [];
        const baseWeapons = Object.entries(WEAPONS)
            .filter(([, w]) => w.universe === universe || w.universe === "shared")
            .filter(([, w]) => w.type === "base" || w.type === "grant");
        for (const [id, w] of baseWeapons) {
            weaponLookup.set(id, {
                name: id,
                passive: w.passive ?? null,
                evolution: w.evolution ?? null,
                type: w.type,
                isGrantBase: w.type === "grant"
            });
            if (w.evolution && WEAPONS[w.evolution]?.type !== "grant_evolved") {
                if (!allEvos.includes(w.evolution)) allEvos.push(w.evolution);
                const evoData = WEAPONS[w.evolution] ?? {};
                const evoType = evoData.type ?? "evol";
                weaponLookup.set(w.evolution, {
                    name: w.evolution,
                    passive: null,
                    evolution: null,
                    type: evoType,
                    isEvolved: evoType !== "gift"
                });
            }
        }
        // Add further evolutions
        for (const [evoName, evoEntry] of weaponLookup) {
            const evoWEAPONS = WEAPONS[evoName];
            if (evoWEAPONS && evoWEAPONS.evolution && WEAPONS[evoWEAPONS.evolution]?.type !== "grant_evolved") {
                const furtherEvo = evoWEAPONS.evolution;
                if (!weaponLookup.has(furtherEvo)) {
                    if (!allEvos.includes(furtherEvo)) allEvos.push(furtherEvo);
                    const furtherData = WEAPONS[furtherEvo] ?? {};
                    const furtherType = furtherData.type ?? "evol";
                    weaponLookup.set(furtherEvo, {
                        name: furtherEvo,
                        passive: null,
                        evolution: null,
                        type: furtherType,
                        isEvolved: furtherType !== "gift"
                    });
                }
            }
        }

        const passiveSet = new Set(rawUniverse.passives);

        const weapons = [];
        const addWeapon = (wName, checkStage) => {
            if (weapons.length >= CONFIG.SLOTS.MAX_WEAPONS || weapons.some((w) => w.name === wName)) return;
            if (checkStage && bonusW.has(wName)) return;
            const wObj = weaponLookup.get(wName);
            if (wObj && !wObj.isGrantBase) weapons.push(wObj);
        };
        (charObj ? charObj.weapons : []).forEach((w) => addWeapon(w, false));
        if (Array.isArray(parsed.w)) parsed.w.forEach((w) => addWeapon(w, true));

        const passives = [];
        if (Array.isArray(parsed.p)) {
            for (const pName of parsed.p) {
                if (passives.length < CONFIG.SLOTS.MAX_PASSIVES && !passives.includes(pName) && !bonusP.has(pName) && passiveSet.has(pName)) {
                    passives.push(pName);
                }
            }
        }

        const validBase = typeof parsed.gb === "string" && baseWeapons.some(([id, w]) => w.type !== "grant" && id === parsed.gb) ? parsed.gb : "";
        const validEvo = typeof parsed.re === "string" && allEvos.includes(parsed.re) && (() => { const l = weaponLookup.get(parsed.re); return l && l.isEvolved; })() ? parsed.re : "";

        return {
            universe,
            build: {
                character: parsed.c || null,
                map: parsed.m || null,
                weapons,
                passives,
                grantUnlocked: Boolean(parsed.gu),
                grantBase: validBase,
                grantEvo: validEvo
            }
        };
    } catch {
        return null;
    }
};

/* ==========================================================================
   4. MUTATIONS & ACTIONS (pure logic parts)
   ========================================================================== */

/**
 * Compute the new weapons array when selecting a character.
 * Returns { weapons, grantBase, grantEvo }
 */
export const computeCharacterSelection = (universe, build, charKey) => {
    const oldChar = build.character ? (CHARACTERS[build.character] || null) : null;
    const oldLocked = new Set(oldChar ? oldChar.weapons : []);
    const nextChar = charKey ? (CHARACTERS[charKey] || null) : null;

    if (!nextChar) {
        return {
            character: null,
            weapons: (build.weapons || []).filter((w) => !oldLocked.has(w.name)),
            grantBase: build.grantUnlocked ? build.grantBase : "",
            grantEvo: build.grantUnlocked ? build.grantEvo : ""
        };
    }

    // Build weapon objects from WEAPONS directly
    const newLockedObjs = nextChar.weapons.map((wId) => {
        const w = WEAPONS[wId];
        if (!w || w.type === 'grant') return null;
        return {
            name: wId,
            passive: w.passive ?? null,
            evolution: w.evolution ?? null,
            type: w.type
        };
    }).filter(Boolean);
    const newLockedSet = new Set(newLockedObjs.map((w) => w.name));
    let kept = (build.weapons || []).filter((w) => !oldLocked.has(w.name) && !newLockedSet.has(w.name));
    const maxExtra = Math.max(0, CONFIG.SLOTS.MAX_WEAPONS - newLockedObjs.length);
    if (kept.length > maxExtra) kept = kept.slice(0, maxExtra);

    return {
        character: charKey,
        weapons: [...newLockedObjs, ...kept],
        grantBase: nextChar.weapons.find(w => WEAPONS[w]?.type === 'grant') ? build.grantBase : "",
        grantEvo: nextChar.weapons.find(w => WEAPONS[w]?.type === 'grant_evolved') ? build.grantEvo : ""
    };
};

/**
 * Compute the new build when selecting a map.
 * Returns { map, weapons, passives }
 */
export const computeMapSelection = (universe, build, mapKey) => {
    if (!mapKey) return { map: null };
    const charObj = build.character ? (CHARACTERS[build.character] || null) : null;
    const lockedSet = new Set(charObj ? charObj.weapons : []);
    const stage = STAGES[mapKey] || null;
    const bonusW = stage ? stage.weapons : [];
    const bonusP = stage ? stage.passives : [];
    return {
        map: mapKey,
        weapons: (build.weapons || []).filter((w) => lockedSet.has(w.name) || !bonusW.includes(w.name)),
        passives: (build.passives || []).filter((p) => !bonusP.includes(p))
    };
};

/**
 * Check if an item (weapon or passive) can be toggled.
 * Returns { canToggle, action: 'add' | 'remove' | null }
 */
export const canToggleItem = (type, id, build, readiness) => {
    // type: "weapon" or "passive"
    // For weapons, uses WEAPONS and readiness.items/weaponsUsed
    // For passives, uses readiness.items/passivesUsed
    if (type === "weapon") {
        const weapon = WEAPONS[id];
        if (!weapon) return { canToggle: false, action: null };
        if (weapon.type === 'grant' || weapon.type === 'grant_evolved') return { canToggle: false, action: null };
        if (readiness.items.charActive.includes(id) || readiness.items.stageActive.includes(id)) return { canToggle: false, action: null };
        const exists = (build.weapons || []).some((w) => w.name === id);
        if (exists) return { canToggle: true, action: 'remove' };
        if (readiness.weaponsUsed < CONFIG.SLOTS.MAX_WEAPONS) return { canToggle: true, action: 'add' };
        return { canToggle: false, action: null };
    } else {
        if (!id) return { canToggle: false, action: null };
        if (readiness.items.stageActive.includes(id)) return { canToggle: false, action: null };
        if ((build.passives || []).includes(id)) return { canToggle: true, action: 'remove' };
        if (readiness.passivesUsed < CONFIG.SLOTS.MAX_PASSIVES) return { canToggle: true, action: 'add' };
        return { canToggle: false, action: null };
    }
};

/**
 * Compute the build fields changed by toggling an item, or null when it cannot be toggled.
 */
export const computeToggleItemPatch = (type, id, build, readiness) => {
    const { canToggle, action } = canToggleItem(type, id, build, readiness);
    if (!canToggle) return null;

    if (type === 'weapon') {
        const weapons = build.weapons || [];
        if (action === 'remove') {
            return { weapons: weapons.filter((weapon) => weapon.name !== id) };
        }
        const weapon = WEAPONS[id];
        return {
            weapons: [...weapons, {
                name: id,
                passive: weapon?.passive ?? null,
                evolution: weapon?.evolution ?? null,
                type: weapon?.type ?? 'base',
                description: weapon?.description ?? null
            }]
        };
    }

    const passives = build.passives || [];
    return {
        passives: action === 'remove'
            ? passives.filter((passive) => passive !== id)
            : [...passives, id]
    };
};

/**
 * Filter characters by query string. Returns an array of [key, char] tuples.
 */
export const getFilteredChars = (universe, query, selectedCharKey) => {
    const q = query.trim().toLowerCase();
    const allChars = Object.entries(CHARACTERS).filter(([, c]) => c.universe === universe);
    const selectedChar = selectedCharKey ? (CHARACTERS[selectedCharKey] || null) : null;
    if (!q || (selectedChar && q === selectedChar.name.toLowerCase())) return allChars;
    return allChars.filter(([, c]) => {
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
};

/* ==========================================================================
   6. BUILD READINESS REPORT
   ========================================================================== */

/**
 * @typedef {Object} BuildReadinessReport
 * @property {Object} items - Classification of all weapons and passives in the universe.
 * @property {string[]} items.manualActive - Item IDs the user manually selected (weapons + passives from `build.weapons` and `build.passives`).
 * @property {string[]} items.charActive - Item IDs granted by the selected character (locked weapons, grant base, grant evolution).
 * @property {string[]} items.stageActive - Item IDs provided as stage bonuses (bonus weapons + bonus passives from the selected map).
 * @property {string[]} upgradeableWeapons - Weapon IDs that are active but missing their required passive, so the evolution is not yet ready.
 * @property {string[]} items.upgradedActive - Item IDs that are fully evolved: a weapon whose base is active and passive equipped, or a passive equipped with a matching active weapon.
 * @property {string[]} items.evolvedBases - Active base weapon IDs consumed by a non-gift evolution.
 * @property {string[]} items.available - Item IDs that are not active and can still be selected (slot limit not reached).
 * @property {number} weaponsUsed - Number of weapon slots currently used (0 to 6), counting manually selected weapons excluding grant-type items.
 * @property {number} passivesUsed - Number of passive slots currently used (0 to 6), counting manually selected passives excluding grant-type items.
 * @property {Object} bane - Bane weapon coverage for the selected stage's endboss.
 * @property {string[]} bane.covered - Bane weapon IDs that are evolution-ready (base active + passive equipped), meaning the boss weakness is covered.
 * @property {string[]} bane.missing - Bane weapon IDs that are not yet evolution-ready, meaning the boss weakness is not covered.
 * @property {string[]} upgradesReadyForWeapons - Equipped passive IDs with no matching active weapon.
 */

/**
 * Computes a Build Readiness Report from the current build state.
 * Returns a structured summary of item readiness, bane coverage,
 * and untapped synergies.
 *
 * @param {Build} build - The current build state (character, map, weapons, passives, etc.)
 * @param {string} universe - The universe key ("40k" or "aos")
 * @returns {BuildReadinessReport} Build readiness report
 */
const computeBuildReadiness = (build, universe) => {
    /** @var BuildReadinessReport state */
    const state = {
        items: {
            manualActive: [],
            charActive: [],
            stageActive: [],
            upgradedActive: [],
            evolvedBases: [],
            available: []
        },
        weaponsUsed: 0,
        passivesUsed: 0,
        bane: { covered: [], missing: [] },
        upgradeableWeapons: [],
        upgradesReadyForWeapons: []
    };

    const selectedCharacter = build.character ? (CHARACTERS[build.character] || null) : null;
    const selectedStage = build.map ? (STAGES[build.map] || null) : null;

    state.items.stageActive = selectedStage ? selectedStage.weapons.concat(selectedStage.passives) : [];
    state.items.charActive = selectedCharacter ? [...selectedCharacter.weapons] : [];

    const hasGrantEvoSlot = selectedCharacter && selectedCharacter.weapons.some((w) => WEAPONS[w]?.type === 'grant_evolved' || (WEAPONS[w]?.evolution && WEAPONS[WEAPONS[w].evolution]?.type === 'grant_evolved'));
    const hasGrantBaseSlot = selectedCharacter && selectedCharacter.weapons.some((w) => WEAPONS[w]?.type === 'grant');

    if (hasGrantEvoSlot && build.grantEvo) {
        state.items.charActive.push(build.grantEvo);
    }
    if (hasGrantBaseSlot && build.grantBase && !state.items.charActive.includes(build.grantBase)) {
        state.items.charActive.push(build.grantBase);
    }
    // Normalize: build.weapons stores objects with .name, build.passives stores strings
    const manualWeaponIds = (build.weapons || []).map(w => typeof w === 'string' ? w : w.name);
    const manualPassiveIds = build.passives || [];
    state.items.manualActive = manualWeaponIds.concat(manualPassiveIds);

    const allWeapons = state.items.manualActive.concat(state.items.charActive, state.items.stageActive).filter(w => WEAPONS[w] !== undefined);
    const allPassives = state.items.manualActive.concat(state.items.charActive, state.items.stageActive).filter(p => PASSIVES[p] !== undefined);

    const realManualWeaponCount = state.items.manualActive.reduce((l, w) => {
        if (WEAPONS[w]?.flag === 'gift') { throw new Error(`Unexpected "gift" weapon in manualActive: ${w}`); }
        return (!WEAPONS[w] || WEAPONS[w].type === 'grant' || WEAPONS[w].type === 'grant_evo') ? l : l + 1;
    }, 0);
    const realManualPassiveCount = state.items.manualActive.reduce((l, p) => (
        (!PASSIVES[p] || PASSIVES[p].type === 'grant' || PASSIVES[p].type === 'grant_evo') ? l : l + 1
    ), 0);

    // grantEvo weapons (Reliquary choice, etc.) use a slot unless they are grant_evolved type
    const grantEvoWeaponCount = (hasGrantEvoSlot && build.grantEvo && WEAPONS[build.grantEvo]?.type !== 'grant_evolved') ? 1 : 0;
    // grantBase weapons (Archeotech/Exotic choice) use a slot only when explicitly selected
    const grantBaseWeaponCount = (hasGrantBaseSlot && build.grantBase) ? 1 : 0;

    state.weaponsUsed = realManualWeaponCount + grantEvoWeaponCount + grantBaseWeaponCount;
    state.passivesUsed = realManualPassiveCount;

    for(const w of allWeapons) {
        const weapon = WEAPONS[w];
        if (weapon.passive === null) {
            if (weapon.type !== 'grant' && weapon.evolution) {
                state.items.upgradedActive.push(weapon.evolution);
                if (WEAPONS[weapon.evolution]?.type !== 'gift' && !state.items.evolvedBases.includes(w)) {
                    state.items.evolvedBases.push(w);
                }
            }
        } else if (weapon.passive !== undefined) {
            if (allPassives.includes(weapon.passive)) {
                state.items.upgradedActive.push(weapon.evolution);
                if (WEAPONS[weapon.evolution]?.type !== 'gift' && !state.items.evolvedBases.includes(w)) {
                    state.items.evolvedBases.push(w);
                }
                // But what about second evolution?
                if (WEAPONS[weapon.evolution].passive !== undefined) {
                    if (allPassives.includes(WEAPONS[weapon.evolution].passive)) {
                        state.items.upgradedActive.push(WEAPONS[weapon.evolution].evolution);
                    } else {
                        state.upgradeableWeapons.push(weapon.evolution);
                    }
                }
            } else {
                state.upgradeableWeapons.push(w);
            }
        }
    }

    for (const p of allPassives) {
        if (!allWeapons.concat(state.items.upgradedActive).some(w => WEAPONS[w]?.passive === p)) {
            state.upgradesReadyForWeapons.push(p);
        }
    }

    if (selectedStage && selectedStage.endboss) {
        const bosses = Array.isArray(selectedStage.endboss) ? selectedStage.endboss : [selectedStage.endboss];
        for (const boss of bosses) {
            const found = state.items.upgradedActive.find(w => WEAPONS[w]?.baneOf === boss);
            if (found) {
                state.bane.covered.push(found);
            } else {
                for (const [wid, w] of Object.entries(WEAPONS)) {
                    if (w.baneOf === boss) {
                        state.bane.missing.push(wid);
                    }
                }
            }
        }
    }

    return state;
};

/**
 * Derive bane weapon rows for a stage, including manual selections and ready evolutions.
 */
export const deriveBaneListData = (build, stage, readiness, weapons = WEAPONS) => {
    if (!stage || !stage.endboss) return [];

    const activeWeaponIds = new Set((build.weapons || []).map((weapon) => weapon.name));
    const upgradedActive = new Set(readiness.items.upgradedActive || []);
    const bosses = Array.isArray(stage.endboss) ? stage.endboss : [stage.endboss];

    return bosses.flatMap((boss) => Object.entries(weapons)
        .filter(([, weapon]) => weapon.baneOf === boss)
        .map(([weaponId]) => ({
            weaponId,
            bossId: boss,
            selected: upgradedActive.has(weaponId) || activeWeaponIds.has(weaponId)
        })));
};

export default computeBuildReadiness

/**
 * Derives display state for one grid item from the build readiness report.
 */
export const deriveItemTileData = (type, id, readiness, weapons = WEAPONS, passives = PASSIVES) => {
    const item = type === 'weapon' ? weapons[id] : type === 'passive' ? passives[id] : null;
    if (!item) return null;

    const manual = new Set(readiness.items.manualActive || []);
    const character = new Set(readiness.items.charActive || []);
    const stage = new Set(readiness.items.stageActive || []);
    const upgraded = new Set(readiness.items.upgradedActive || []);
    const active = new Set([...manual, ...character, ...stage, ...upgraded]);
    const evolvedBases = new Set(readiness.items.evolvedBases || []);
    const upgradeable = new Set(readiness.upgradeableWeapons || []);
    const upgradesReady = new Set(readiness.upgradesReadyForWeapons || []);
    const atCap = type === 'weapon'
        ? readiness.weaponsUsed >= CONFIG.SLOTS.MAX_WEAPONS
        : readiness.passivesUsed >= CONFIG.SLOTS.MAX_PASSIVES;

    const tile = {
        kind: type === 'weapon' && ['evol', 'gift', 'grant_evolved'].includes(item.type) ? 'evolution' : type,
        state: '',
        tag: '',
        tagPos: '',
        tagShape: '',
        waxSeal: false,
        evoLock: false,
        evoReady: false,
        synergized: false,
        full: false,
        brackets: true,
        needsUpgrade: false,
        disabled: false,
        isGift: type === 'weapon' && item.type === 'gift',
        isEvolved: type === 'weapon' && item.type === 'evol'
    };

    if (type === 'weapon') {
        const isEvolved = ['evol', 'gift', 'grant_evolved'].includes(item.type);

        if (isEvolved) {
            if (upgraded.has(id)) {
                tile.state = CONFIG.TILE_STATES.JOB_DONE;
                tile.tag = 'DONE ★';
                tile.tagPos = 'top';
                tile.evoReady = true;
            } else if (character.has(id)) {
                tile.state = CONFIG.TILE_STATES.AUTO;
                tile.tag = 'CHAR';
                tile.evoReady = true;
            } else if (upgradeable.has(id)) {
                tile.state = CONFIG.TILE_STATES.UPGRADE_ME;
                tile.tag = '! UPGRADE';
                tile.tagPos = 'top';
                tile.needsUpgrade = true;
            } else {
                tile.state = CONFIG.TILE_STATES.DISABLED;
                tile.evoLock = true;
                tile.brackets = false;
            }
        } else if (evolvedBases.has(id)) {
            tile.state = CONFIG.TILE_STATES.EVOLVED;
            tile.tag = '✓';
            tile.tagShape = 'square';
            tile.evoReady = true;
            tile.disabled = true;
        } else if (character.has(id)) {
            tile.state = CONFIG.TILE_STATES.AUTO;
            tile.tag = 'CHAR';
        } else if (stage.has(id)) {
            tile.state = CONFIG.TILE_STATES.STAGE;
            tile.tag = 'STAGE';
            tile.brackets = false;
        } else if (manual.has(id)) {
            tile.state = CONFIG.TILE_STATES.SELECTED;
            tile.tag = '✓';
            tile.tagShape = 'square';
            if (item.passive) {
                if (upgraded.has(item.evolution)) {
                    tile.evoReady = true;
                } else {
                    tile.needsUpgrade = true;
                }
            }
        } else if (atCap) {
            tile.state = CONFIG.TILE_STATES.SEALED;
            tile.waxSeal = true;
            tile.full = true;
        } else if (item.passive && upgradesReady.has(item.passive)) {
            tile.synergized = true;
            tile.state = CONFIG.TILE_STATES.SYNERGY;
            tile.tag = '★';
            tile.tagShape = 'square';
        }
    } else {
        if (character.has(id)) {
            tile.state = CONFIG.TILE_STATES.AUTO;
            tile.tag = 'CHAR';
        } else if (stage.has(id)) {
            tile.state = CONFIG.TILE_STATES.STAGE;
            tile.tag = 'STAGE';
            tile.brackets = false;
        } else if (manual.has(id)) {
            tile.state = CONFIG.TILE_STATES.SELECTED;
            tile.tag = '✓';
            tile.tagShape = 'square';
            if (![...upgradeable].some((weapon) => weapons[weapon]?.passive === id)) {
                tile.evoReady = true;
            }
        } else if (atCap) {
            tile.state = CONFIG.TILE_STATES.SEALED;
            tile.waxSeal = true;
            tile.full = true;
        } else if ([...upgradeable].some((weapon) => weapons[weapon]?.passive === id && !active.has(weapons[weapon]?.evolution))) {
            tile.synergized = true;
            tile.state = CONFIG.TILE_STATES.SYNERGY;
            tile.tag = '★';
            tile.tagShape = 'square';
        }
    }

    return tile;
};

/**
 * Derives complete and partial evolution recipes for the synergy matrix.
 */
export const deriveSynergyMatrixData = ({ build, readiness, universe, weapons = WEAPONS, passives = PASSIVES }) => {
    const manualWeapons = new Set((build?.weapons || []).map((weapon) => typeof weapon === 'string' ? weapon : weapon.name));
    const manualPassives = new Set(build?.passives || []);
    const charActive = new Set(readiness.items?.charActive || []);
    const activeItems = [
        ...(readiness.items?.manualActive || []),
        ...charActive,
        ...(readiness.items?.stageActive || []),
        ...(readiness.items?.upgradedActive || [])
    ];
    const active = new Set(activeItems);
    for (const id of manualWeapons) active.add(id);
    for (const id of manualPassives) active.add(id);

    const parentsByEvolution = new Map();
    for (const [weapon, data] of Object.entries(weapons)) {
        if (!data.evolution || (!data.passive && data.passive !== null) || (data.passive && !passives[data.passive])) continue;
        if (!parentsByEvolution.has(data.evolution)) parentsByEvolution.set(data.evolution, []);
        parentsByEvolution.get(data.evolution).push({ weapon, passive: data.passive ?? null, evolution: data.evolution });
    }

    const makeRecipe = (recipe, missing = [], canAdd = true) => ({
        ...recipe,
        kind: recipe.passive ? 'paired' : 'direct',
        composition: recipe.passive
            ? [recipe.weapon, recipe.passive, recipe.evolution]
            : [recipe.weapon, recipe.evolution],
        missing,
        owned: {
            weapon: active.has(recipe.weapon) || manualWeapons.has(recipe.weapon),
            passive: Boolean(recipe.passive && (active.has(recipe.passive) || manualPassives.has(recipe.passive))),
            evolution: active.has(recipe.evolution)
        },
        canAdd
    });
    const completeTargets = new Set(readiness.items?.upgradedActive || []);
    for (const id of active) {
        if (['evol', 'gift'].includes(weapons[id]?.type) && !charActive.has(id)) completeTargets.add(id);
    }
    const complete = [...completeTargets].flatMap((evolution) => parentsByEvolution.get(evolution) || [])
        .map((recipe) => makeRecipe(recipe, []));
    const missingPassive = [...new Set(readiness.upgradeableWeapons || [])]
        .flatMap((weapon) => {
            const data = weapons[weapon];
            if (!data?.passive || !passives[data.passive] || !data.evolution || active.has(data.evolution)) return [];
            return [makeRecipe({ weapon, passive: data.passive, evolution: data.evolution }, ['passive'], readiness.passivesUsed < CONFIG.SLOTS.MAX_PASSIVES)];
        });
    const missingWeapon = [...new Set(readiness.upgradesReadyForWeapons || [])]
        .flatMap((passive) => Object.entries(weapons)
            .filter(([weapon, data]) => passives[passive] && data.passive === passive && data.evolution &&
                (!universe || data.universe === universe || data.universe === 'shared'))
            .map(([weapon, data]) => makeRecipe({ weapon, passive, evolution: data.evolution }, ['weapon'], readiness.weaponsUsed < CONFIG.SLOTS.MAX_WEAPONS)));

    return { complete, missingPassive, missingWeapon };
};

/**
 * Legacy matrix shape retained for callers that only need evolution IDs.
 */
export const getSynergyMatrixData = (readiness, universe) => {
    const matrix = deriveSynergyMatrixData({ readiness, universe });
    return {
        ready: [...new Set(matrix.complete.map(({ evolution }) => evolution))],
        missingPassive: matrix.missingPassive.map(({ weapon, passive, evolution }) => ({ weapon, passive, evolution })),
        missingWeapon: matrix.missingWeapon.map(({ weapon, passive, evolution }) => ({ weapon, passive, evolution }))
    };
};

/* ==========================================================================
   7. ITEM FILTERING
   ========================================================================== */

/**
 * Filters a list of weapon or passive IDs based on category filter and search query.
 * Pure function — takes readiness data and returns filtered IDs.
 *
 * @param {string[]} ids - The full list of item IDs to filter (e.g., allWeaponsOrder or passives list)
 * @param {string} filter - The active filter tab: "all", "base", "upgrades", or "sealed"
 * @param {string} searchQuery - Lowercased search query string (may be empty)
 * @param {BuildReadinessReport} readiness - The build readiness report
 * @param {boolean} isWeapon - True if filtering weapons, false if filtering passives
 * @returns {string[]} Filtered list of item IDs
 */
export const filterItemsByCategory = (ids, filter, searchQuery, readiness, isWeapon) => {
    const allActiveItems = readiness.items.manualActive.concat(readiness.items.charActive, readiness.items.stageActive);

    // Passives used to upgrade weapons
    const upgradePassives = new Set();
    for (const w of allActiveItems) {
        if (WEAPONS[w]?.passive) {
            upgradePassives.add(WEAPONS[w].passive);
        }
    }
    for (const w of readiness.items.upgradedActive) {
        if (WEAPONS[w]?.passive) {
            upgradePassives.add(WEAPONS[w].passive);
        }
    }

    const atCap = isWeapon
        ? readiness.weaponsUsed >= CONFIG.SLOTS.MAX_WEAPONS
        : readiness.passivesUsed >= CONFIG.SLOTS.MAX_PASSIVES;

    const filtered = [];
    for (const id of ids) {
        // Search filter
        if (searchQuery) {
            const name = Utils.resolveName(id).toLowerCase();
            if (!name.includes(searchQuery) && !id.toLowerCase().includes(searchQuery)) continue;
        }

        if (isWeapon) {
            const w = WEAPONS[id];
            if (!w) continue;
            const isEvolved = ["evol", "gift", "grant_evolved"].includes(w.type);
            const isGrant = w.type === "grant";
            const isGrantEvo = w.type === "grant_evolved";
            const isActive = allActiveItems.includes(id);

            if (filter === "base" && (isEvolved || isGrantEvo)) continue;
            if (filter === "upgrades" && !(isEvolved || isGrantEvo)) continue;
            if (filter === "sealed" && (isActive || isEvolved || isGrant || isGrantEvo || !atCap)) continue;
        } else {
            const p = PASSIVES[id];
            if (!p) continue;
            const isActive = allActiveItems.includes(id);
            const isUpgradePassive = upgradePassives.has(id);

            if (filter === "base" && isUpgradePassive) continue;
            if (filter === "upgrades" && !isUpgradePassive) continue;
            if (filter === "sealed" && (isActive || !atCap)) continue;
        }

        filtered.push(id);
    }

    return filtered;
};
