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
            .filter(([, w]) => w.type === "base" || w.type === "grant_base")
            .map(([id, w]) => {
            const evoData = w.evolution ? (WEAPONS[w.evolution] ?? {}) : {};
            const secondEvo = evoData.evolution ? { name: evoData.evolution, passive: evoData.passive ?? null } : null;
            return {
                name: id,
                passive: w.passive ?? null,
                evolution: w.evolution ?? null,
                type: w.type,
                description: w.description ?? null,
                hasEvoTile: w.type !== "grant_base",
                isSlotFreeGrant: w.type === "grant_base",
                secondEvolution: secondEvo
            };
        });

        const weaponLookup = new Map();
        const allEvos = [];
        for (const w of weapons) {
            weaponLookup.set(w.name, w);
            if (w.evolution && w.evolution !== "rl" && w.evolution !== "ap") {
                if (!allEvos.includes(w.evolution)) allEvos.push(w.evolution);
                const evoData = WEAPONS[w.evolution] ?? {};
                const evoType = evoData.type ?? "evol";
                weaponLookup.set(w.evolution, {
                    name: w.evolution,
                    passive: w.secondEvolution ? w.secondEvolution.passive : null,
                    evolution: w.secondEvolution ? w.secondEvolution.name : null,
                    type: evoType,
                    description: evoData.description ?? null,
                    baneOf: evoData.baneOf ?? null,
                    isEvolvedStart: true,
                    isGift: evoType === "gift",
                    isEvolved: evoType !== "gift"
                });
            }
            if (w.secondEvolution) {
                if (!allEvos.includes(w.secondEvolution.name)) allEvos.push(w.secondEvolution.name);
                const secondData = WEAPONS[w.secondEvolution.name] ?? {};
                const secondType = secondData.type ?? "evol";
                weaponLookup.set(w.secondEvolution.name, {
                    name: w.secondEvolution.name,
                    passive: null,
                    evolution: null,
                    type: secondType,
                    description: secondData.description ?? null,
                    baneOf: secondData.baneOf ?? null,
                    isEvolvedStart: true,
                    isGift: secondType === "gift",
                    isEvolved: secondType !== "gift"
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

export const DATA = hydrateGameData();

/* ==========================================================================
   3. STATE & URL SERIALIZATION
   ========================================================================== */

export const emptyBuild = () => ({
    character: null,
    map: null,
    weapons: [],
    passives: [],
    freeGrantUnsealed: false,
    grantBaseWeapon: "",
    reliquaryEvoWeapon: ""
});

export function encodeBuildHash(universe, build) {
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
        const validEvo = typeof parsed.rw === "string" && uData.allEvos.includes(parsed.rw) && (() => { const l = uData.weaponLookup.get(parsed.rw); return l && l.isEvolved; })() ? parsed.rw : "";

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

    if (hasReliquary && build.reliquaryEvoWeapon) {
        const bypassWeapon = universe === "aos" ? "ap" : "rl";
        ready.push({ weapon: bypassWeapon, passive: "Bypasses Prerequisites", evolution: build.reliquaryEvoWeapon, isBypass: true });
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
export function buildWeaponTiles(uData, build, lockedSet, bonusW, readyWeapons, fullyEvolved, matchingWeapons, hasArcheotech, hasExotic, hasReliquary, grantType, universe) {
    const tiles = [];

    for (const w of uData.weapons) {
        if (w.isSlotFreeGrant) {
            const isAuto = (w.name === "at" && grantType === CONFIG.FLAG_TYPES.ARCHEOTECH) || (w.name === "ex" && grantType === CONFIG.FLAG_TYPES.EXOTIC);
            const isActive = isAuto || build.freeGrantUnsealed;
            const grantEffectiveCount = (build.weapons || []).length + ((hasArcheotech || hasExotic) && build.grantBaseWeapon ? 1 : 0) + (hasReliquary && build.reliquaryEvoWeapon ? 1 : 0);
            const isFull = grantEffectiveCount >= CONFIG.SLOTS.MAX_WEAPONS;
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
                const evoState = grantType === CONFIG.FLAG_TYPES.RELIQUARY ? CONFIG.TILE_STATES.AUTO_RELIQUARY : CONFIG.TILE_STATES.DISABLED;
                tiles.push({
                    kind: "evolution", id: "e:rl", name: "rl", state: evoState, evoState,
                    tag: grantType === CONFIG.FLAG_TYPES.RELIQUARY ? "0 SLOT ★" : "", tagPos: "top",
                    evoLock: grantType !== CONFIG.FLAG_TYPES.RELIQUARY, brackets: grantType === CONFIG.FLAG_TYPES.RELIQUARY, evoReady: grantType === CONFIG.FLAG_TYPES.RELIQUARY,
                    searchKeys: ["rl", "at", "Reliquary", "Archeotech"],
                    detail: grantType === CONFIG.FLAG_TYPES.RELIQUARY
                        ? "ACTIVE (0 Slots) — Grants 1 Evolved Weapon of Choice bypassing prerequisites"
                        : "Reliquary — Grants 1 Evolved Weapon of Choice bypassing prerequisites"
                });
            }
            if (w.evolution === "ap") {
                const apReliquary = grantType === CONFIG.FLAG_TYPES.RELIQUARY;
                const apState = apReliquary ? CONFIG.TILE_STATES.AUTO_RELIQUARY : CONFIG.TILE_STATES.DISABLED;
                tiles.push({
                    kind: "evolution", id: "e:ap", name: "ap", state: apState, evoState: apState,
                    tag: apReliquary ? "0 SLOT ★" : "", tagPos: "top",
                    evoLock: !apReliquary, brackets: apReliquary, evoReady: apReliquary,
                    searchKeys: ["ap", "ex", "Artefacts of Power", "Exotic Weaponry"],
                    detail: apReliquary
                        ? "ACTIVE (0 Slots) — Grants 1 Evolved Weapon of Choice bypassing prerequisites"
                        : "Artefacts of Power — Grants 1 Evolved Weapon of Choice bypassing prerequisites"
                });
            }
            continue;
        }

        const isAuto = lockedSet.has(w.name);
        const isStage = bonusW.includes(w.name);
        const isGrant = build.grantBaseWeapon === w.name;
        const isSelected = !isAuto && ((build.weapons || []).some((bw) => bw.name === w.name) || isGrant);
        const effectiveCount = (build.weapons || []).length + ((hasArcheotech || hasExotic) && build.grantBaseWeapon ? 1 : 0) + (hasReliquary && build.reliquaryEvoWeapon ? 1 : 0);
        const isFull = effectiveCount >= CONFIG.SLOTS.MAX_WEAPONS;
        const status = isAuto ? CONFIG.TILE_STATES.AUTO : isStage ? CONFIG.TILE_STATES.STAGE : isGrant ? CONFIG.TILE_STATES.GRANT : isSelected ? CONFIG.TILE_STATES.SELECTED : isFull ? CONFIG.TILE_STATES.SEALED : "";
        const isSealed = status === CONFIG.TILE_STATES.SEALED;
        const isEvoReady = !isSealed && readyWeapons.has(w.name);
        const isNeedsUpgrade = !isSealed && !fullyEvolved.has(w.name);
        const isActive = isAuto || isStage || isGrant || isSelected;
        const isSynergized = !isActive && matchingWeapons.has(w.name);

        tiles.push({
            kind: "base", id: `w:${w.name}`, name: w.name,
            state: isSynergized ? CONFIG.TILE_STATES.SYNERGY : status, status,
            tag: isSynergized ? "★" : status === CONFIG.TILE_STATES.AUTO ? "CHAR" : status === CONFIG.TILE_STATES.GRANT ? "FREE" : status === CONFIG.TILE_STATES.STAGE ? "STAGE" : status === CONFIG.TILE_STATES.SELECTED ? "✓" : "",
            tagShape: (isSynergized || status === CONFIG.TILE_STATES.SELECTED) ? "square" : "",
            waxSeal: isSealed, brackets: status !== CONFIG.TILE_STATES.STAGE,
            evoReady: isEvoReady, needsUpgrade: isNeedsUpgrade, synergized: isSynergized, full: isFull && !isActive,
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
                    tag: evoState === CONFIG.TILE_STATES.JOB_DONE ? "DONE ★" : evoState === CONFIG.TILE_STATES.UPGRADE_ME ? "! UPGRADE" : "",
                    tagPos: "top", evoLock: evoState === CONFIG.TILE_STATES.DISABLED, brackets: evoState !== CONFIG.TILE_STATES.DISABLED,
                    evoReady: evoState === CONFIG.TILE_STATES.JOB_DONE, needsUpgrade: evoState === CONFIG.TILE_STATES.UPGRADE_ME,
                    isGift: evoLookup?.isGift, isEvolved: evoLookup?.isEvolved,
                    searchKeys: [w.evolution, Utils.resolveName(w.evolution), w.name, Utils.resolveName(w.name), w.passive, Utils.resolveName(w.passive)],
                    detail: relBypass
                        ? (universe === "aos" ? "ARTEFACTS OF POWER BYPASS! Granted directly with 0 slots & 0 passive requirements" : "RELIQUARY BYPASS! Granted directly with 0 slots & 0 passive requirements")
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
                        tag: secondEvoState === CONFIG.TILE_STATES.JOB_DONE ? "DONE ★" : secondEvoState === CONFIG.TILE_STATES.UPGRADE_ME ? "! UPGRADE" : "",
                        tagPos: "top", evoLock: secondEvoState === CONFIG.TILE_STATES.DISABLED, brackets: secondEvoState !== CONFIG.TILE_STATES.DISABLED,
                        evoReady: secondEvoState === CONFIG.TILE_STATES.JOB_DONE, needsUpgrade: secondEvoState === CONFIG.TILE_STATES.UPGRADE_ME,
                        isGift: secondEvoLookup?.isGift, isEvolved: secondEvoLookup?.isEvolved,
                        searchKeys: [secondEvoName, Utils.resolveName(secondEvoName), w.evolution, Utils.resolveName(w.evolution), w.name, Utils.resolveName(w.name), w.secondEvolution.passive, Utils.resolveName(w.secondEvolution.passive)],
                        detail: secondRelBypass
                            ? (universe === "aos" ? "ARTEFACTS OF POWER BYPASS! Granted directly with 0 slots & 0 passive requirements" : "RELIQUARY BYPASS! Granted directly with 0 slots & 0 passive requirements")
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
export function buildPassiveTiles(uData, build, bonusP, neededPassives, readyWeapons, fullyEvolved, uskavarUnlocked) {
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
            tag: isSynergized ? "★" : status === CONFIG.TILE_STATES.STAGE ? "STAGE" : status === CONFIG.TILE_STATES.SELECTED ? "✓" : "",
            tagShape: (isSynergized || status === CONFIG.TILE_STATES.SELECTED) ? "square" : "",
            waxSeal: isSealed, brackets: status !== CONFIG.TILE_STATES.STAGE,
            evoReady: pairedReady, synergized: isSynergized, full: isFull && !isSelected,
            searchKeys: [pName, Utils.resolveName(pName), ...directW.flatMap((w) => [w.name, Utils.resolveName(w.name), w.evolution, Utils.resolveName(w.evolution)]), ...secondW.flatMap((w) => [w.name, Utils.resolveName(w.name), w.evolution, Utils.resolveName(w.evolution), w.secondEvolution.name, Utils.resolveName(w.secondEvolution.name)])],
            detail: targets.length ? `Evolves: ${targets.join(", ")}` : "Utility Passive"
        };
    });
}

/* ==========================================================================
   5. MUTATIONS & ACTIONS (pure logic parts)
   ========================================================================== */

/**
 * Compute the new weapons array when selecting a character.
 * Returns { weapons, grantBaseWeapon, reliquaryEvoWeapon }
 */
export function computeCharacterSelection(uData, build, charName) {
    const oldChar = uData.charMap.get(build.character);
    const oldLocked = new Set(oldChar ? oldChar.weapons : []);
    const nextChar = uData.charMap.get(charName) || null;

    if (!nextChar) {
        return {
            character: null,
            weapons: (build.weapons || []).filter((w) => !oldLocked.has(w.name)),
            grantBaseWeapon: build.freeGrantUnsealed ? build.grantBaseWeapon : "",
            reliquaryEvoWeapon: build.freeGrantUnsealed ? build.reliquaryEvoWeapon : ""
        };
    }

    const newLockedObjs = nextChar.weapons.map((w) => uData.weaponLookup.get(w)).filter((w) => w && !w.isSlotFreeGrant);
    const newLockedSet = new Set(newLockedObjs.map((w) => w.name));
    let kept = (build.weapons || []).filter((w) => !oldLocked.has(w.name) && !newLockedSet.has(w.name));
    const maxExtra = Math.max(0, CONFIG.SLOTS.MAX_WEAPONS - newLockedObjs.length);
    if (kept.length > maxExtra) kept = kept.slice(0, maxExtra);

    const willHaveGrant = nextChar.grantType === CONFIG.FLAG_TYPES.ARCHEOTECH || nextChar.grantType === CONFIG.FLAG_TYPES.EXOTIC || build.freeGrantUnsealed;
    const willHaveRel = nextChar.grantType === CONFIG.FLAG_TYPES.RELIQUARY || build.freeGrantUnsealed;

    return {
        character: nextChar.name,
        weapons: [...newLockedObjs, ...kept],
        grantBaseWeapon: willHaveGrant ? build.grantBaseWeapon : "",
        reliquaryEvoWeapon: willHaveRel ? build.reliquaryEvoWeapon : ""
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
    if (wObj.isSlotFreeGrant) return { canToggle: false, action: null };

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
    const hasArcheotech = grantType === CONFIG.FLAG_TYPES.ARCHEOTECH || build.freeGrantUnsealed;
    const hasExotic = grantType === CONFIG.FLAG_TYPES.EXOTIC || build.freeGrantUnsealed;
    const hasReliquary = grantType === CONFIG.FLAG_TYPES.RELIQUARY || build.freeGrantUnsealed;
    const hasGrant = (hasArcheotech || hasExotic) && build.grantBaseWeapon;
    const hasRelGrant = hasReliquary && build.reliquaryEvoWeapon;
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
