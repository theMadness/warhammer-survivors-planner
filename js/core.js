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
    /** @param {unknown} s @returns {string} Escaped HTML text. */
    esc: (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])),

    /** @param {string} id @returns {string} Display name for a known ID, or the ID itself. */
    resolveName: (id) => WEAPONS[id]?.name || PASSIVES[id]?.name || BOSS_IDS[id] || ENEMY_IDS[id] || id
};

/* ==========================================================================
   3. STATE & URL SERIALIZATION
   ========================================================================== */

/** @typedef {"40k"|"aos"} UniverseKey */
/** @typedef {(typeof WEAPONS)[string]} Weapon */
/** @typedef {(typeof PASSIVES)[string]} Passive */
/** @typedef {(typeof CHARACTERS)[string]} Character */
/** @typedef {(typeof STAGES)[string]} Stage */

/** A selected weapon stored in a build, with the fields needed by readiness logic. */
/**
 * @typedef {Object} WeaponSelection
 * @property {string} name - Weapon short ID.
 * @property {string|null} [passive] - Passive short ID required for its evolution.
 * @property {string|null} [evolution] - Evolved weapon short ID.
 * @property {string} type - Weapon category copied from the data table.
 * @property {string|null} [description] - Optional display description.
 * @property {boolean} [isGrantBase] - Whether this selection represents a grant slot.
 * @property {boolean} [isEvolved] - Whether this selection is an evolved weapon.
 */

/** Current planner selection for one universe. */
/**
 * @typedef {Object} Build
 * @property {string|null} character - Selected character short ID, or null.
 * @property {string|null} map - Selected stage/map short ID, or null.
 * @property {WeaponSelection[]} weapons - Manually selected weapon records.
 * @property {string[]} passives - Manually selected passive short IDs.
 * @property {boolean} grantUnlocked - Whether grant items are unlocked.
 * @property {string} grantBase - Selected grant base weapon short ID, or an empty string.
 * @property {string} grantEvo - Selected grant evolution short ID, or an empty string.
 */

/** Fields changed by a selection action; omitted fields remain unchanged. */
/** @typedef {Partial<Build>} BuildPatch */

/** Result of decoding a share URL or build hash. */
/**
 * @typedef {Object} DecodedBuild
 * @property {UniverseKey} universe - Universe encoded by the share data.
 * @property {Build} build - Validated build restored from the share data.
 */

/** Result of checking whether an item can be toggled. */
/**
 * @typedef {Object} ToggleAvailability
 * @property {boolean} canToggle - Whether the requested change is allowed.
 * @property {"add"|"remove"|null} action - Change to apply, or null when unavailable.
 */

/** Character lookup pair returned by the character filter. */
/** @typedef {[string, Character]} CharacterEntry */

/** Item availability and evolution state for the current build. */
/**
 * @typedef {Object} BuildReadinessReport
 * @property {Object} items - Grouped weapon and passive IDs by their current role.
 * @property {string[]} items.manualActive - IDs selected directly in the planner.
 * @property {string[]} items.charActive - IDs granted by the selected character.
 * @property {string[]} items.stageActive - IDs provided by the selected stage.
 * @property {string[]} items.upgradedActive - IDs represented by completed evolutions.
 * @property {string[]} items.evolvedBases - Base weapon IDs consumed by non-gift evolutions.
 * @property {string[]} items.available - IDs that may still be selected under slot limits.
 * @property {string[]} upgradeableWeapons - Active weapons missing a required passive.
 * @property {number} weaponsUsed - Number of occupied weapon slots.
 * @property {number} passivesUsed - Number of occupied passive slots.
 * @property {{covered: string[], missing: string[]}} bane - Bane weapon coverage for the selected stage's endbosses.
 * @property {string[]} upgradesReadyForWeapons - Equipped passive IDs with no matching active weapon.
 */

/** A bane-weapon row for a selected stage. */
/**
 * @typedef {Object} BaneListEntry
 * @property {string} weaponId - Bane weapon short ID.
 * @property {string} bossId - Endboss short ID this weapon counters.
 * @property {boolean} selected - Whether the weapon or its evolution is active.
 */

/** Visual status flags derived for a weapon or passive grid tile. */
/**
 * @typedef {Object} ItemTileData
 * @property {"weapon"|"passive"|"evolution"} kind - Tile category used by the renderer.
 * @property {string} state - Tile state token from CONFIG.TILE_STATES.
 * @property {string} tag - Optional short status label.
 * @property {string} tagPos - Optional label position.
 * @property {string} tagShape - Optional label shape.
 * @property {boolean} waxSeal - Whether to display the sealed-item mark.
 * @property {boolean} evoLock - Whether the evolution is locked.
 * @property {boolean} evoReady - Whether its evolution is ready.
 * @property {boolean} synergized - Whether it completes or starts a synergy.
 * @property {boolean} full - Whether the relevant selection limit is full.
 * @property {boolean} brackets - Whether tile brackets are shown.
 * @property {boolean} needsUpgrade - Whether an upgrade component is missing.
 * @property {boolean} disabled - Whether the tile cannot be interacted with.
 * @property {boolean} isGift - Whether this weapon is a gift.
 * @property {boolean} isEvolved - Whether this weapon is an evolution.
 */

/** A weapon/passive/evolution combination rendered by the synergy matrix. */
/**
 * @typedef {Object} SynergyRecipe
 * @property {string} weapon - Base weapon short ID.
 * @property {string|null} passive - Required passive short ID, or null for a direct upgrade.
 * @property {string} evolution - Resulting weapon short ID.
 * @property {"paired"|"direct"} kind - Recipe component pattern.
 * @property {string[]} composition - Ordered IDs making up the recipe.
 * @property {string[]} missing - Missing ingredient kinds, if any.
 * @property {{weapon: boolean, passive: boolean, evolution: boolean}} owned - Whether each recipe item is active.
 * @property {boolean} canAdd - Whether the missing ingredient fits in its slot.
 */

/** Complete and incomplete evolution recipes. */
/**
 * @typedef {Object} SynergyMatrixData
 * @property {SynergyRecipe[]} complete - Recipes whose evolution is already active.
 * @property {SynergyRecipe[]} missingPassive - Active weapons missing their passive.
 * @property {SynergyRecipe[]} missingWeapon - Equipped passives missing a weapon.
 */

/** Compatibility representation returned by getSynergyMatrixData. */
/**
 * @typedef {Object} LegacySynergyMatrixData
 * @property {string[]} ready - Ready evolution IDs.
 * @property {{weapon: string, passive: string|null, evolution: string}[]} missingPassive - Recipes missing a passive.
 * @property {{weapon: string, passive: string|null, evolution: string}[]} missingWeapon - Recipes missing a weapon.
 */

/** @returns {Build} A fresh build with no selections. */
export const emptyBuild = () => ({
    character: null,
    map: null,
    weapons: [],
    passives: [],
    grantUnlocked: false,
    grantBase: "",
    grantEvo: ""
});

/** @param {UniverseKey} universe @param {Build} build @returns {string} URL fragment value, or an empty string if serialization fails. */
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

/** @param {unknown} raw Full URL, hash, or build fragment to decode. @returns {DecodedBuild|null} Validated build data, or null when input is invalid. */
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
 * Compute the build fields changed when selecting a character.
 * @param {UniverseKey} universe Universe to select the character in.
 * @param {Build} build Current build state.
 * @param {string|null} charKey Character short ID, or null to clear the selection.
 * @returns {BuildPatch} Character and weapon fields to merge into the build.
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
 * Compute the build fields changed when selecting a stage.
 * @param {UniverseKey} universe Universe containing the stage.
 * @param {Build} build Current build state.
 * @param {string|null} mapKey Stage short ID, or null to clear the selection.
 * @returns {BuildPatch} Stage and affected weapon/passive fields to merge into the build.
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
 * Check whether a weapon or passive can be selected or removed.
 * @param {"weapon"|"passive"} type Item category.
 * @param {string} id Item short ID.
 * @param {Build} build Current build state.
 * @param {BuildReadinessReport} readiness Derived slot and availability state.
 * @returns {ToggleAvailability} Whether the change is permitted and the action to apply.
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
 * Compute the partial build update for toggling an item.
 * @param {"weapon"|"passive"} type Item category.
 * @param {string} id Item short ID.
 * @param {Build} build Current build state.
 * @param {BuildReadinessReport} readiness Derived slot and availability state.
 * @returns {BuildPatch|null} Fields to merge into the build, or null when the change is unavailable.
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
 * Filter characters by universe, display name, passive text, or starting weapon.
 * @param {UniverseKey} universe Universe to search.
 * @param {string} query User-entered search text.
 * @param {string|null} selectedCharKey Currently selected character ID, if any.
 * @returns {CharacterEntry[]} Matching character IDs and records.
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
 * Compute item availability, occupied slots, completed evolutions, and bane coverage.
 * @param {Build} build - The current build state (character, map, weapons, passives, etc.)
 * @param {UniverseKey} universe - The universe key.
 * @returns {BuildReadinessReport} Build readiness report
 */
const computeBuildReadiness = (build, universe) => {
    /** @type {BuildReadinessReport} */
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
 * @param {Build} build Current build state.
 * @param {Stage|null} stage Selected stage, or null when no stage is selected.
 * @param {BuildReadinessReport} readiness Derived item readiness.
 * @param {Record<string, Weapon>} [weapons] Weapon lookup to use instead of the shared table.
 * @returns {BaneListEntry[]} Bane weapon rows for the stage's endbosses.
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
 * Derive grid display state for a weapon or passive.
 * @param {"weapon"|"passive"} type Item category.
 * @param {string} id Item short ID.
 * @param {BuildReadinessReport} readiness Derived item readiness.
 * @param {Record<string, Weapon>} [weapons] Weapon lookup to use instead of the shared table.
 * @param {Record<string, Passive>} [passives] Passive lookup to use instead of the shared table.
 * @returns {ItemTileData|null} Tile state, or null if the ID is unknown.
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
 * Derive complete and partial evolution recipes for the synergy matrix.
 * @param {Object} options Inputs used to derive the matrix.
 * @param {Build} [options.build] Current build state, when available.
 * @param {BuildReadinessReport} options.readiness Derived item readiness.
 * @param {UniverseKey} [options.universe] Universe used to filter candidate weapons.
 * @param {Record<string, Weapon>} [options.weapons] Weapon lookup to use instead of the shared table.
 * @param {Record<string, Passive>} [options.passives] Passive lookup to use instead of the shared table.
 * @returns {SynergyMatrixData} Complete recipes and suggestions for missing ingredients.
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
 * Return the legacy synergy matrix shape for callers that only need evolution IDs.
 * @param {BuildReadinessReport} readiness Derived item readiness.
 * @param {UniverseKey} universe Universe used to filter candidate weapons.
 * @returns {LegacySynergyMatrixData} Ready evolution IDs and incomplete recipe ingredients.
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
 * @param {"all"|"base"|"upgrades"|"sealed"} filter - The active filter tab.
 * @param {string} searchQuery - Lowercased search query string (may be empty).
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
