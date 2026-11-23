"use strict";

/* ==========================================================================
   Core Logic Module — Pure functions for Warhammer Survivors Planner
   Data tables are imported from ./data.js
   ========================================================================== */

import {
    CONFIG,
    WEAPONS,
    PASSIVE_IDS,
    BOSS_IDS,
    ENEMY_IDS,
    SHARED_PASSIVES,
    RAW_GAME_DATA
} from './data.js';

export {
    CONFIG,
    WEAPONS,
    PASSIVE_IDS,
    BOSS_IDS,
    ENEMY_IDS,
    SHARED_PASSIVES,
    RAW_GAME_DATA
};

/* ==========================================================================
   1b. UTILITY NAMESPACE
   ========================================================================== */
export const Utils = {
    /** Escapes HTML special characters */
    esc: (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])),

    /** Resolves a short ID to its full display name (weapon, passive, boss, or enemy) */
    resolveName: (id) => WEAPONS[id]?.name || PASSIVE_IDS[id] || BOSS_IDS[id] || ENEMY_IDS[id] || id,
};

/**
 * Hydrates raw game data into structured DATA objects with computed properties.
 * @returns {object} Hydrated DATA object keyed by universe
 */
export function hydrateGameData() {
    const data = {};
    for (const [uKey, raw] of Object.entries(RAW_GAME_DATA)) {
        const characters = raw.characters.map(({name, weapons, passive, flag}) => ({
            name,
            weapons: Array.isArray(weapons) ? weapons : [],
            passive,
            isAlt: flag === CONFIG.FLAG_TYPES.ALT,
            grantType: flag && flag !== CONFIG.FLAG_TYPES.ALT ? flag : null
        }));
        const stages = raw.stages.map(({name, weapons, passives, note, enemies, endboss}) => ({ name, weapons, passives, note, enemies, endboss }));
        const weapons = Object.entries(WEAPONS)
            .filter(([, w]) => w.universe === uKey || w.universe === "shared")
            .filter(([, w]) => w.type === "base" || w.type === "grant")
            .map(([id, w]) => {
            return {
                name: id,
                passive: w.passive ?? null,
                evolution: w.evolution ?? null,
                type: w.type,
                description: w.description ?? null,
                hasEvoTile: w.type !== "grant",
                isGrantBase: w.type === "grant"
            };
        });

        // Ordered array of WEAPONS keys (base, evol, gift, grant, grant_evolved) for render ordering
        const allWeaponsOrder = Object.entries(WEAPONS)
            .filter(([, w]) => w.universe === uKey || w.universe === "shared")
            .map(([id]) => id);

        const weaponLookup = new Map();
        const allEvos = [];
        for (const w of weapons) {
            weaponLookup.set(w.name, w);
            if (w.evolution && WEAPONS[w.evolution]?.type !== "grant_evolved") {
                if (!allEvos.includes(w.evolution)) allEvos.push(w.evolution);
                const evoData = WEAPONS[w.evolution] ?? {};
                const evoType = evoData.type ?? "evol";
                weaponLookup.set(w.evolution, {
                    name: w.evolution,
                    passive: null,
                    evolution: null,
                    type: evoType,
                    description: evoData.description ?? null,
                    baneOf: evoData.baneOf ?? null,
                    isEvolvedStart: true,
                    isGift: evoType === "gift",
                    isEvolved: evoType !== "gift"
                });
            }
        }

        // We need to add those further evolutions to weaponLookup as well.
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
                        description: furtherData.description ?? null,
                        baneOf: furtherData.baneOf ?? null,
                        isEvolvedStart: true,
                        isGift: furtherType === "gift",
                        isEvolved: furtherType !== "gift"
                    });
                }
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
            allWeaponsOrder,
            weaponLookup,
            allEvos,
            passives: raw.passives,
            passiveSet: new Set(raw.passives)
        };
    }
    return data;
}

export const DATA = hydrateGameData();

/* ==========================================================================
   3. STATE & URL SERIALIZATION
   ========================================================================== */

export const emptyBuild = () => ({
    character: null,
    map: null,
    weapons: [],
    passives: [],
    grantUnlocked: false,
    grantBase: "",
    grantEvo: ""
});

export function encodeBuildHash(universe, build) {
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
}

export function decodeBuildInput(raw) {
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
            if (wObj && !wObj.isGrantBase) weapons.push(wObj);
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

        const validBase = typeof parsed.gb === "string" && uData.weapons.some((w) => !w.isGrantBase && w.name === parsed.gb) ? parsed.gb : "";
        const validEvo = typeof parsed.re === "string" && uData.allEvos.includes(parsed.re) && (() => { const l = uData.weaponLookup.get(parsed.re); return l && l.isEvolved; })() ? parsed.re : "";

        return {
            universe,
            build: {
                character: charObj ? charObj.name : null,
                map: stageObj ? stageObj.name : null,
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
}

/* ==========================================================================
   4. SYNERGY & UNIFIED TILE ENGINE
   ========================================================================== */

/**
 * Computes the synergy matrix: ready pairs, missing passives, missing weapons.
 */
export function computeSynergyMatrix(activeWeapons, activeWeaponSet, activePassives, uData, hasReliquary, build, universe) {
    const ready = [];
    const readyWeapons = new Set();
    const fullyEvolved = new Set();
    const missingPassive = [];
    const missingWeapon = [];

    if (hasReliquary && build.grantEvo) {
        const bypassWeapon = universe === "aos" ? "ap" : "rl";
        ready.push({ weapon: bypassWeapon, passive: "Bypasses Prerequisites", evolution: build.grantEvo, isBypass: true });
    }

    for (const w of activeWeapons) {
        const firstReady = !w.passive || activePassives.has(w.passive);
        if (firstReady) {
            readyWeapons.add(w.name);
            ready.push({ weapon: w.name, passive: w.passive || "Max Level / Pickup", evolution: w.evolution });
        } else {
            missingPassive.push({ weapon: w.name, passive: w.passive, evolution: w.evolution });
        }

        if (firstReady) {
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
 * Build the tile context object from build state.
 */
export function buildTileCtx(build, universe) {
    const uData = DATA[universe];
    const charObj = uData.charMap.get(build.character) || null;
    const stageObj = uData.stageMap.get(build.map) || null;
    const lockedSet = new Set(charObj ? charObj.weapons : []);
    const bonusW = stageObj ? stageObj.weapons : [];
    const bonusP = stageObj ? stageObj.passives : [];

    const grantType = charObj ? charObj.grantType : null;
    const hasArcheotech = universe === CONFIG.UNIVERSES[0] && (grantType === CONFIG.FLAG_TYPES.ARCHEOTECH || build.grantUnlocked);
    const hasExotic = universe === CONFIG.UNIVERSES[1] && (grantType === CONFIG.FLAG_TYPES.EXOTIC || build.grantUnlocked);
    const hasReliquary = grantType === CONFIG.FLAG_TYPES.RELIQUARY || build.grantUnlocked;

    const grantBaseObj = (hasArcheotech || hasExotic) && build.grantBase ? uData.weaponLookup.get(build.grantBase) : null;

    const activeWeapons = [...(build.weapons || [])];
    if (grantBaseObj && !activeWeapons.some((w) => w.name === grantBaseObj.name)) activeWeapons.push(grantBaseObj);
    for (const wName of bonusW) {
        if (!activeWeapons.some((w) => w.name === wName)) {
            const wObj = uData.weaponLookup.get(wName);
            if (wObj) activeWeapons.push(wObj);
        }
    }
    const activeWeaponSet = new Set(activeWeapons.map((w) => w.name));
    const activePassives = new Set(build.passives || []);
    for (const pName of bonusP) activePassives.add(pName);

    const { ready, readyWeapons, fullyEvolved, missingPassive } = computeSynergyMatrix(activeWeapons, activeWeaponSet, activePassives, uData, hasReliquary, build, universe);

    const matchingWeapons = new Set(
        uData.weapons.filter(w => w.passive && activePassives.has(w.passive)).map(w => w.name)
    );

    // Build the baseMap lookup: evolution id -> base weapon data
    const baseMap = new Map();
    for (const w of uData.weapons) {
        if (w.evolution && !w.isGrantBase) {
            baseMap.set(w.evolution, w);
        }
    }

    // Needed passives: map passive -> weapons that need it
    const neededPassives = new Map();
    for (const item of missingPassive) {
        const arr = neededPassives.get(item.passive) || [];
        arr.push(item.weapon);
        neededPassives.set(item.passive, arr);
    }

    return {
        uData, build, lockedSet, bonusW, bonusP, grantType,
        hasArcheotech, hasExotic, hasReliquary, u: universe,
        activeWeapons, activeWeaponSet, activePassives,
        ready, readyWeapons, fullyEvolved, missingPassive, matchingWeapons,
        baseMap, neededPassives
    };
}

/**
 * Compute a single weapon tile from its ID and the tile context.
 * Returns null for tiles that should not be rendered.
 */
export function computeWeaponTile(id, ctx) {
    const { uData, build, lockedSet, bonusW, readyWeapons, fullyEvolved, matchingWeapons,
            hasArcheotech, hasExotic, hasReliquary, grantType, u, baseMap } = ctx;

    const wType = WEAPONS[id]?.type;

    // Skip grant_evolved entries that are not the current grant's evolution
    if (wType === "grant_evolved") {
        const parentBase = baseMap.get(id);
        if (parentBase) {
            const isReliquary = id === "rl";
            const isAp = id === "ap";
            if ((isReliquary || isAp) && hasReliquary) {
                return {
                    kind: "evolution", id: `e:${id}`, name: id,
                    state: CONFIG.TILE_STATES.AUTO_RELIQUARY, evoState: CONFIG.TILE_STATES.AUTO_RELIQUARY,
                    tag: "0 SLOT ★", tagPos: "top", brackets: true, evoReady: true,
                    isGift: false, isEvolved: true,
                    searchKeys: [id, Utils.resolveName(id)],
                    detail: "ACTIVE (0 Slots) — Grants 1 Evolved Weapon of Choice bypassing prerequisites"
                };
            }
        }
        return null;
    }

    // Handle base and grant types
    if (wType === "base" || wType === "grant") {
        const w = uData.weaponLookup.get(id);
        if (!w) return null;

        if (w.isGrantBase) {
            const evo = WEAPONS[w.evolution];
            const isAuto = w.type === "grant" && evo?.type === "grant_evolved" && (grantType === CONFIG.FLAG_TYPES.ARCHEOTECH || grantType === CONFIG.FLAG_TYPES.EXOTIC);
            const isActive = isAuto || build.grantUnlocked;
            const grantEffectiveCount = (build.weapons || []).length + ((hasArcheotech || hasExotic) && build.grantBase ? 1 : 0) + (hasReliquary && build.grantEvo ? 1 : 0);
            const isFull = grantEffectiveCount >= CONFIG.SLOTS.MAX_WEAPONS;
            const status = isAuto ? CONFIG.TILE_STATES.AUTO : isActive ? CONFIG.TILE_STATES.GRANT : isFull ? CONFIG.TILE_STATES.SEALED : CONFIG.TILE_STATES.DISABLED;
            const isDisabled = status === CONFIG.TILE_STATES.DISABLED;
            return {
                kind: "base", id: `w:${w.name}`, name: w.name, state: status, status,
                tag: isAuto ? "CHAR" : isActive ? "0 SLOT" : "",
                waxSeal: isFull && !isActive, evoLock: isDisabled, brackets: true, evoReady: isActive,
                searchKeys: [w.name, Utils.resolveName(w.name), w.evolution, Utils.resolveName(w.evolution)],
                detail: `${Utils.resolveName(w.name)} — Grants 1 Weapon of Choice at start (uses 0 of ${CONFIG.SLOTS.MAX_WEAPONS} weapon slots)`
            };
        }

        const isAuto = lockedSet.has(w.name);
        const isStage = bonusW.includes(w.name);
        const isGrant = build.grantBase === w.name;
        const isSelected = !isAuto && ((build.weapons || []).some((bw) => bw.name === w.name) || isGrant);
        const effectiveCount = (build.weapons || []).length + ((hasArcheotech || hasExotic) && build.grantBase ? 1 : 0) + (hasReliquary && build.grantEvo ? 1 : 0);
        const isFull = effectiveCount >= CONFIG.SLOTS.MAX_WEAPONS;
        const status = isAuto ? CONFIG.TILE_STATES.AUTO : isStage ? CONFIG.TILE_STATES.STAGE : isGrant ? CONFIG.TILE_STATES.GRANT : isSelected ? CONFIG.TILE_STATES.SELECTED : isFull ? CONFIG.TILE_STATES.SEALED : "";
        const isSealed = status === CONFIG.TILE_STATES.SEALED;
        const isEvoReady = !isSealed && readyWeapons.has(w.name);
        const isNeedsUpgrade = !isSealed && !fullyEvolved.has(w.name);
        const isActive = isAuto || isStage || isGrant || isSelected;
        const isSynergized = !isActive && matchingWeapons.has(w.name);

        return {
            kind: "base", id: `w:${w.name}`, name: w.name,
            state: isSynergized ? CONFIG.TILE_STATES.SYNERGY : status, status,
            tag: isSynergized ? "★" : status === CONFIG.TILE_STATES.AUTO ? "CHAR" : status === CONFIG.TILE_STATES.GRANT ? "FREE" : status === CONFIG.TILE_STATES.STAGE ? "STAGE" : status === CONFIG.TILE_STATES.SELECTED ? "✓" : "",
            tagShape: (isSynergized || status === CONFIG.TILE_STATES.SELECTED) ? "square" : "",
            waxSeal: isSealed, brackets: status !== CONFIG.TILE_STATES.STAGE,
            evoReady: isEvoReady, needsUpgrade: isNeedsUpgrade, synergized: isSynergized, full: isFull && !isActive,
            searchKeys: [w.name, Utils.resolveName(w.name), w.evolution, Utils.resolveName(w.evolution), w.passive, Utils.resolveName(w.passive)],
            detail: w.passive ? `Pairs with ${Utils.resolveName(w.passive)} → ${Utils.resolveName(w.evolution)}` : w.evolution ? `Evolves into ${Utils.resolveName(w.evolution)}` : "Evolved Starting Weapon"
        };
    }

    // Handle evolution types (evol, gift)
    if (wType === "evol" || wType === "gift") {
        const baseW = baseMap.get(id);
        if (!baseW) return null;

        const baseName = baseW.name;
        const evoLookup = uData.weaponLookup.get(id);
        const evoCharLocked = lockedSet.has(id);
        const relBypass = build.grantEvo === id;

        if (evoCharLocked) {
            const evoStart = uData.weaponLookup.get(id);
            const evoReady = !evoStart?.passive || readyWeapons.has(id);
            return {
                kind: "base", id: `w:${id}`, name: id,
                state: CONFIG.TILE_STATES.AUTO, status: CONFIG.TILE_STATES.AUTO, tag: "CHAR", brackets: true,
                evoReady, needsUpgrade: Boolean(evoStart?.passive) && !evoReady,
                isGift: evoLookup?.isGift, isEvolved: evoLookup?.isEvolved,
                searchKeys: [id, Utils.resolveName(id), evoStart?.passive, Utils.resolveName(evoStart?.passive), evoStart?.evolution, Utils.resolveName(evoStart?.evolution)],
                detail: evoStart?.passive ? `Pairs with ${Utils.resolveName(evoStart.passive)} → ${Utils.resolveName(evoStart.evolution)}` : "Evolved Starting Weapon"
            };
        }

        const isAuto = lockedSet.has(baseName);
        const isStage = bonusW.includes(baseName);
        const isGrant = build.grantBase === baseName;
        const isSelected = !isAuto && ((build.weapons || []).some((bw) => bw.name === baseName) || isGrant);
        const effectiveCount = (build.weapons || []).length + ((hasArcheotech || hasExotic) && build.grantBase ? 1 : 0) + (hasReliquary && build.grantEvo ? 1 : 0);
        const isFull = effectiveCount >= CONFIG.SLOTS.MAX_WEAPONS;
        const isSealed = isFull && !isAuto && !isStage && !isGrant && !isSelected;
        const isEvoReady = !isSealed && readyWeapons.has(baseName);
        const isActive = isAuto || isStage || isGrant || isSelected;
        const evoState = relBypass ? CONFIG.TILE_STATES.JOB_DONE : isSealed ? CONFIG.TILE_STATES.DISABLED : isEvoReady ? CONFIG.TILE_STATES.JOB_DONE : isActive ? CONFIG.TILE_STATES.UPGRADE_ME : CONFIG.TILE_STATES.DISABLED;

        return {
            kind: "evolution", id: `e:${id}`, name: id,
            state: evoState, evoState, passiveName: baseW.passive,
            tag: evoState === CONFIG.TILE_STATES.JOB_DONE ? "DONE ★" : evoState === CONFIG.TILE_STATES.UPGRADE_ME ? "! UPGRADE" : "",
            tagPos: "top", evoLock: evoState === CONFIG.TILE_STATES.DISABLED, brackets: evoState !== CONFIG.TILE_STATES.DISABLED,
            evoReady: evoState === CONFIG.TILE_STATES.JOB_DONE, needsUpgrade: evoState === CONFIG.TILE_STATES.UPGRADE_ME,
            isGift: evoLookup?.isGift, isEvolved: evoLookup?.isEvolved,
            searchKeys: [id, Utils.resolveName(id), baseName, Utils.resolveName(baseName), baseW.passive, Utils.resolveName(baseW.passive)],
            detail: relBypass
                ? (u === CONFIG.UNIVERSES[1] ? "ARTEFACTS OF POWER BYPASS! Granted directly with 0 slots & 0 passive requirements" : "RELIQUARY BYPASS! Granted directly with 0 slots & 0 passive requirements")
                : evoState === CONFIG.TILE_STATES.DISABLED
                    ? `Evolution of ${Utils.resolveName(baseName)} (Sealed — unseal ${Utils.resolveName(baseName)} first)`
                    : evoState === CONFIG.TILE_STATES.UPGRADE_ME
                        ? `UPGRADE ME! Base ${Utils.resolveName(baseName)} is active — select ${Utils.resolveName(baseW.passive)} in Passives to evolve`
                        : baseW.passive ? `JOB DONE! ${Utils.resolveName(baseName)} + ${Utils.resolveName(baseW.passive)} → ${id}` : `JOB DONE! ${Utils.resolveName(baseName)} → ${id}`
        };
    }

    return null;
}

/**
 * Compute a single passive tile from its ID and the tile context.
 */
export function computePassiveTile(pName, ctx) {
    const { uData, build, bonusP, neededPassives, readyWeapons } = ctx;

    const isFull = (build.passives || []).length >= CONFIG.SLOTS.MAX_PASSIVES;
    const status = bonusP.includes(pName) ? CONFIG.TILE_STATES.STAGE : (build.passives || []).includes(pName) ? CONFIG.TILE_STATES.SELECTED : isFull ? CONFIG.TILE_STATES.SEALED : "";
    const isSealed = status === CONFIG.TILE_STATES.SEALED;
    const neededBy = neededPassives.get(pName) || [];
    const isSelected = status === CONFIG.TILE_STATES.SELECTED || status === CONFIG.TILE_STATES.STAGE;
    const isSynergized = !isSelected && neededBy.length > 0;
    const directW = uData.weapons.filter((w) => w.passive === pName);
    const targets = directW.map((w) => `${Utils.resolveName(w.name)} → ${Utils.resolveName(w.evolution)}`);
    const pairedReady = !isSealed && directW.some((w) => readyWeapons.has(w.name));

    return {
        kind: "passive", id: `p:${pName}`, name: pName,
        state: isSynergized ? CONFIG.TILE_STATES.SYNERGY : status, status,
        tag: isSynergized ? "★" : status === CONFIG.TILE_STATES.STAGE ? "STAGE" : status === CONFIG.TILE_STATES.SELECTED ? "✓" : "",
        tagShape: (isSynergized || status === CONFIG.TILE_STATES.SELECTED) ? "square" : "",
        waxSeal: isSealed, brackets: status !== CONFIG.TILE_STATES.STAGE,
        evoReady: pairedReady, synergized: isSynergized, full: isFull && !isSelected,
        searchKeys: [pName, Utils.resolveName(pName), ...directW.flatMap((w) => [w.name, Utils.resolveName(w.name), w.evolution, Utils.resolveName(w.evolution)])],
        detail: targets.length ? `Evolves: ${targets.join(", ")}` : "Utility Passive"
    };
}

/**
 * Filter weapon IDs by tile state (synergy, unsealed, sealed) and search query.
 * @returns {string[]} Weapon IDs that pass the filter, in the same order as the input.
 */
export function filterWeaponIdsByState(weaponIds, build, universe, filterValue, searchQuery = "") {
    const ctx = buildTileCtx(build, universe);
    const q = searchQuery.trim().toLowerCase();
    const filtered = [];

    for (const id of weaponIds) {
        const t = computeWeaponTile(id, ctx);
        if (!t) continue;

        // Search filter
        if (q) {
            const keys = (t.searchKeys || []).filter(Boolean).map(k => String(k).toLowerCase());
            if (!keys.some(k => k.includes(q))) continue;
        }

        // State filter
        const state = t.state;
        if (filterValue === "synergy") {
            if (!t.synergized && !t.evoReady && !t.needsUpgrade) continue;
        } else if (filterValue === "unsealed") {
            if (t.waxSeal || t.evoLock) continue;
        } else if (filterValue === "sealed") {
            if (!t.waxSeal && !t.evoLock) continue;
        }

        filtered.push(id);
    }

    return filtered;
}

/**
 * Filter passive IDs by tile state and search query.
 * @returns {string[]} Passive IDs that pass the filter.
 */
export function filterPassiveIdsByState(passiveIds, build, universe, filterValue, searchQuery = "") {
    const ctx = buildTileCtx(build, universe);
    const q = searchQuery.trim().toLowerCase();
    const filtered = [];

    for (const pName of passiveIds) {
        const t = computePassiveTile(pName, ctx);
        if (!t) continue;

        if (q) {
            const keys = (t.searchKeys || []).filter(Boolean).map(k => String(k).toLowerCase());
            if (!keys.some(k => k.includes(q))) continue;
        }

        if (filterValue === "synergy") {
            if (!t.synergized && !t.evoReady) continue;
        } else if (filterValue === "unsealed") {
            if (t.waxSeal) continue;
        } else if (filterValue === "sealed") {
            if (!t.waxSeal) continue;
        }

        filtered.push(pName);
    }

    return filtered;
}

/**
 * Compute the bane list for the selected stage's endboss.
 * A bane weapon counters a specific boss — it must be fully evolved (base + passive equipped).
 * Returns an array of { weaponId, bossId, selected } entries.
 */
export function computeBaneList(build, uData, stageObj) {
    const charObj = uData.charMap.get(build.character) || null;
    const bonusW = stageObj ? stageObj.weapons : [];

    const activeWeapons = [...(build.weapons || [])];
    for (const wName of bonusW) {
        if (!activeWeapons.some((w) => w.name === wName)) {
            const wObj = uData.weaponLookup.get(wName);
            if (wObj) activeWeapons.push(wObj);
        }
    }
    const activeWeaponSet = new Set(activeWeapons.map((w) => w.name));
    const activePassives = new Set(build.passives || []);
    const bonusP = stageObj ? stageObj.passives : [];
    for (const pName of bonusP) activePassives.add(pName);

    const endboss = stageObj ? stageObj.endboss : null;

    // Find all bane weapons in this universe
    const baneWeapons = [];
    for (const [id, w] of Object.entries(WEAPONS)) {
        if ((w.universe === (uData.label.includes("40") ? "40k" : "aos") || w.universe === "shared") && w.baneOf) {
            baneWeapons.push({ id, bossId: w.baneOf });
        }
    }

    // If the stage has a specific endboss, only show banes for that boss
    // If endboss is "random" (Hobby Table), show all banes
    const relevantBanes = endboss === "random"
        ? baneWeapons
        : baneWeapons.filter(b => b.bossId === endboss);

    return relevantBanes.map(({ id, bossId }) => {
        // Find the base weapon that evolves into this bane weapon
        const baseW = uData.weapons.find((w) => w.evolution === id);
        if (!baseW) return { weaponId: id, bossId, selected: false };

        const hasBase = activeWeaponSet.has(baseW.name);
        const hasPassive = baseW.passive && activePassives.has(baseW.passive);
        return { weaponId: id, bossId, selected: hasBase && hasPassive };
    });
}

/* ==========================================================================
   5. MUTATIONS & ACTIONS (pure logic parts)
   ========================================================================== */

/**
 * Compute the new weapons array when selecting a character.
 * Returns { weapons, grantBase, grantEvo }
 */
export function computeCharacterSelection(uData, build, charName) {
    const oldChar = uData.charMap.get(build.character);
    const oldLocked = new Set(oldChar ? oldChar.weapons : []);
    const nextChar = uData.charMap.get(charName) || null;

    if (!nextChar) {
        return {
            character: null,
            weapons: (build.weapons || []).filter((w) => !oldLocked.has(w.name)),
            grantBase: build.grantUnlocked ? build.grantBase : "",
            grantEvo: build.grantUnlocked ? build.grantEvo : ""
        };
    }

    const newLockedObjs = nextChar.weapons.map((w) => uData.weaponLookup.get(w)).filter((w) => w && !w.isGrantBase);
    const newLockedSet = new Set(newLockedObjs.map((w) => w.name));
    let kept = (build.weapons || []).filter((w) => !oldLocked.has(w.name) && !newLockedSet.has(w.name));
    const maxExtra = Math.max(0, CONFIG.SLOTS.MAX_WEAPONS - newLockedObjs.length);
    if (kept.length > maxExtra) kept = kept.slice(0, maxExtra);

    const willHaveGrant = nextChar.grantType === CONFIG.FLAG_TYPES.ARCHEOTECH || nextChar.grantType === CONFIG.FLAG_TYPES.EXOTIC || build.grantUnlocked;
    const willHaveRel = nextChar.grantType === CONFIG.FLAG_TYPES.RELIQUARY || build.grantUnlocked;

    return {
        character: nextChar.name,
        weapons: [...newLockedObjs, ...kept],
        grantBase: willHaveGrant ? build.grantBase : "",
        grantEvo: willHaveRel ? build.grantEvo : ""
    };
}

/**
 * Compute the new build when selecting a map.
 * Returns { map, weapons, passives }
 */
export function computeMapSelection(uData, build, mapName) {
    if (!mapName) return { map: null };
    const charObj = uData.charMap.get(build.character);
    const lockedSet = new Set(charObj ? charObj.weapons : []);
    const stage = uData.stageMap.get(mapName);
    const bonusW = stage ? stage.weapons : [];
    const bonusP = stage ? stage.passives : [];
    return {
        map: mapName,
        weapons: (build.weapons || []).filter((w) => lockedSet.has(w.name) || !bonusW.includes(w.name)),
        passives: (build.passives || []).filter((p) => !bonusP.includes(p))
    };
}

/**
 * Check if a weapon can be toggled on (not locked, not stage-bonus, within slot limit).
 * Returns { canToggle, action: 'add' | 'remove' | null }
 */
export function canToggleWeapon(uData, build, wName) {
    const wObj = uData.weaponLookup.get(wName);
    if (!wObj) return { canToggle: false, action: null };
    if (wObj.isGrantBase) return { canToggle: false, action: null };

    const charObj = uData.charMap.get(build.character);
    const stageObj = uData.stageMap.get(build.map);
    if (charObj?.weapons.includes(wName) || stageObj?.weapons.includes(wName)) return { canToggle: false, action: null };

    const exists = (build.weapons || []).some((w) => w.name === wName);
    if (exists) return { canToggle: true, action: 'remove' };
    if (getEffectiveWeaponCount(uData, build) < CONFIG.SLOTS.MAX_WEAPONS) return { canToggle: true, action: 'add' };
    return { canToggle: false, action: null };
}

/**
 * Check if a passive can be toggled on (not stage-bonus, within slot limit).
 * Returns { canToggle, action: 'add' | 'remove' | null }
 */
export function canTogglePassive(uData, build, pName) {
    const stageObj = uData.stageMap.get(build.map);
    if (!pName || stageObj?.passives.includes(pName)) return { canToggle: false, action: null };

    if ((build.passives || []).includes(pName)) return { canToggle: true, action: 'remove' };
    if ((build.passives || []).length < CONFIG.SLOTS.MAX_PASSIVES) return { canToggle: true, action: 'add' };
    return { canToggle: false, action: null };
}

/**
 * Compute the effective weapon count for slot bar display.
 * Includes the grant base weapon when a grant-type character has selected one.
 */
export function getEffectiveWeaponCount(uData, build) {
    const charObj = uData.charMap.get(build.character);
    const grantType = charObj ? charObj.grantType : null;
    const hasArcheotech = grantType === CONFIG.FLAG_TYPES.ARCHEOTECH || build.grantUnlocked;
    const hasExotic = grantType === CONFIG.FLAG_TYPES.EXOTIC || build.grantUnlocked;
    const hasReliquary = grantType === CONFIG.FLAG_TYPES.RELIQUARY || build.grantUnlocked;
    const hasGrant = (hasArcheotech || hasExotic) && build.grantBase;
    const hasRelGrant = hasReliquary && build.grantEvo;
    return (build.weapons || []).length + (hasGrant ? 1 : 0) + (hasRelGrant ? 1 : 0);
}

/**
 * Filter characters by query string.
 */
export function getFilteredChars(uData, query, selectedChar) {
    const q = query.trim().toLowerCase();
    if (!q || (selectedChar && q === selectedChar.toLowerCase())) return uData.characters;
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
