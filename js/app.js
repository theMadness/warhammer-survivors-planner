/* ==========================================================================
   App Entry Point — DOM rendering, state management, and event handling
   All pure logic and data are imported from core.js
   ========================================================================== */

import {
    CONFIG,
    WEAPONS,
    PASSIVES,
    GAME_DATA,
    Utils,
    emptyBuild,
    encodeBuildHash,
    decodeBuildInput,
    computeBuildReadiness,
    filterItemsByCategory,
    computeCharacterSelection,
    computeMapSelection,
    canToggleItem,
    getFilteredChars
} from './core.js';

/* ==========================================================================
  1. SVG ICONS
  ========================================================================== */
const ICONS = {
    award: `<path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526"/><circle cx="12" cy="8" r="6"/>`,
    check: `<path d="M20 6 9 17l-5-5"/>`,
    copy: `<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>`,
    flame: `<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>`,
    lock: `<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>`,
    share: `<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>`,
    sparkles: `<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/><path d="M4 17v2"/><path d="M5 18H3"/>`,
    upload: `<path d="M12 3v12"/><path d="m17 8-5-5-5 5"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>`,
    x: `<path d="M18 6 6 18"/><path d="m6 6 12 12"/>`
};

// Extend Utils with SVG and sprite helpers (DOM-specific, not in core)
const svg = (name, size = 14, sw = 2) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="shrink-0">${ICONS[name] || ""}</svg>`;

const spriteHtml = (id) => {
    const fullName = Utils.resolveName(id);
    const hasIcon = WEAPONS[id] || PASSIVES[id];
    if (hasIcon) {
        return `<span role="img" aria-label="${Utils.esc(fullName)}" class="sprite-icon icon-${id}"></span>`;
    }
    const ini = fullName.split(/[\s&-]+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("");
    return `<span class="mono sprite-fallback">${Utils.esc(ini)}</span>`;
};

// Keep top-level alias for esc
const esc = Utils.esc;

/* ==========================================================================
  2. STATE & URL RESOLUTION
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

// Global readiness report — updated on each render via computeDerived()
let readiness = null;

/* ==========================================================================
  3. MUTATIONS & ACTIONS (DOM-aware wrappers around core pure functions)
  ========================================================================== */
function selectCharacter(charName) {
    const uData = GAME_DATA[state.universe];
    const build = currentBuild();
    const result = computeCharacterSelection(uData, build, charName);
    updateBuild(result);
    state.charQuery = charName ? charName : "";
    state.charOpen = false;
}

function selectMap(mapName) {
    if (!mapName) return updateBuild({ map: null });
    const uData = GAME_DATA[state.universe];
    const build = currentBuild();
    const result = computeMapSelection(uData, build, mapName);
    updateBuild(result);
}

function toggleWeapon(wName) {
    const build = currentBuild();
    const { canToggle, action } = canToggleItem('weapon', wName, build, readiness);
    if (!canToggle) return;

    if (action === 'remove') {
        updateBuild({ weapons: (build.weapons || []).filter((w) => w.name !== wName) });
    } else {
        const wObj = WEAPONS[wName];
        updateBuild({ weapons: [...(build.weapons || []), { name: wName, passive: wObj?.passive ?? null, evolution: wObj?.evolution ?? null, type: wObj?.type ?? "base", description: wObj?.description ?? null, hasEvoTile: true, isGrantBase: false }] });
    }
}

function togglePassive(pName) {
    const build = currentBuild();
    const { canToggle, action } = canToggleItem('passive', pName, build, readiness);
    if (!canToggle) return;

    if (action === 'remove') {
        updateBuild({ passives: (build.passives || []).filter((p) => p !== pName) });
    } else {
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
  4. DERIVED STATE COMPUTATION
  ========================================================================== */
function computeDerived() {
    const u = state.universe;
    const raw = GAME_DATA[u];
    const build = currentBuild();
    const charObj = raw.characters.find((c) => c.name === build.character) || null;
    const stageObj = raw.stages.find((s) => s.name === build.map) || null;

    // Build universe-wide weapon and passive lists from raw data
    const allWeaponsOrder = Object.entries(WEAPONS)
        .filter(([, w]) => w.universe === u || w.universe === "shared")
        .map(([id]) => id);
    const universePassives = Object.keys(PASSIVES).filter(id => PASSIVES[id].universe === u || PASSIVES[id].universe === "shared");

    // Compute build readiness report (stored globally for access in action functions)
    readiness = computeBuildReadiness(build, u);

    // Derive grant flags from character
    const hasArcheotech = charObj && charObj.weapons.some((w) => WEAPONS[w]?.type === "grant");
    const hasExotic = hasArcheotech; // same logic in the game
    const hasReliquary = charObj && charObj.weapons.some((w) => WEAPONS[w]?.type === "grant_evolved");

    // Stage bonuses
    const bonusW = stageObj ? stageObj.weapons : [];
    const bonusP = stageObj ? stageObj.passives : [];

    // Bane list (inline from computeBaneList)
    const baneList = computeBaneListInline(build, stageObj, readiness);

    // Synergy matrix (inline from computeSynergyMatrix / buildTileCtx)
    const { ready, missingPassive } = computeSynergyMatrixInline(build, u);

    return {
        build, charObj, stageObj, readiness, baneList,
        hasArcheotech, hasReliquary, hasExotic,
        ready, missingPassive,
        bonusW, bonusP,
        missingWeapon: false,
        allWeaponsOrder, universePassives,
        label: raw.label,
        stages: raw.stages
    };
}

function computeBaneListInline(build, stageObj, readiness) {
    if (!stageObj || !stageObj.endboss) return [];
    const activeWeaponIds = (build.weapons || []).map(w => w.name);
    const activePassives = new Set(build.passives || []);
    if (stageObj) {
        for (const pName of stageObj.passives) activePassives.add(pName);
    }
    const endboss = stageObj.endboss;
    const bosses = Array.isArray(endboss) ? endboss : [endboss];
    const result = [];
    for (const boss of bosses) {
        for (const [wid, w] of Object.entries(WEAPONS)) {
            if (w.baneOf === boss) {
                const isReady = readiness.items.upgradedActive.includes(wid);
                const isSelected = activeWeaponIds.includes(wid);
                result.push({ weaponId: wid, bossId: boss, selected: isReady || isSelected });
            }
        }
    }
    return result;
}

function computeSynergyMatrixInline(build, universe) {
    const activeWeapons = (build.weapons || []).map(w => w.name);
    const activeWeaponSet = new Set(activeWeapons);
    const activePassives = new Set(build.passives || []);
    const ready = [];
    const missingPassive = [];
    for (const w of activeWeapons) {
        const wData = WEAPONS[w];
        if (!wData || !wData.passive) continue;
        if (activePassives.has(wData.passive)) {
            ready.push({ weapon: w, passive: wData.passive, evolution: wData.evolution });
        } else {
            missingPassive.push({ weapon: w, passive: wData.passive, evolution: wData.evolution });
        }
    }
    return { ready, missingPassive };
}

/* ==========================================================================
  5. UNIFIED RENDERING & DELEGATED DOM BINDING
  ========================================================================== */
const appEl = document.getElementById("app");
let tileIndex = new Map();
let lastUniverseRendered = null;

function renderTile(t) {
    const isEvo = t.kind === "evolution";
    const tagEl = isEvo ? "div" : "button";
    const actionAttr = isEvo ? `aria-disabled="true"` : `type="button" data-action="${t.kind === "passive" ? "toggle-passive" : "toggle-weapon"}" data-name="${esc(t.name)}"`;
    const tagHtml = t.tag
        ? `<span class="tile-tag"${t.tagPos ? ` data-pos="${t.tagPos}"` : ""}${t.tagShape ? ` data-shape="${t.tagShape}"` : ""}>${t.tag === "✓" ? svg("check", 10, 3.5) : esc(t.tag)}</span>`
        : "";
    const giftClass = t.isGift ? " tile-gift" : t.isEvolved ? " tile-evolved" : "";

    return `<${tagEl} class="tile${giftClass}" data-tile-id="${esc(t.id)}" data-state="${t.state}" data-brackets="${t.brackets ? "true" : "false"}"${t.evoReady ? ` data-evo-ready="true"` : ""}${t.full ? ` data-full="true"` : ""} ${actionAttr} title="${esc(`${Utils.resolveName(t.name)} — ${t.detail}`)}">` +
        (t.waxSeal ? "seal" : "") +
        `<div class="tile-sprite">${spriteHtml(t.name)}</div>` +
        (t.evoLock ? `<span class="evo-lock">${svg("lock", 10)}</span>` : "") +
        tagHtml +
        `</${tagEl}>`;
}

function renderCell(type, id, ctx) {
    const item = type === "weapon" ? WEAPONS[id] : PASSIVES[id];
    if (!item) return null;

    const { manual, character, stage, upgraded, upgradeable, upgradesReady, atCap } = ctx;

    let tileState = "";
    let tag = "";
    let tagPos = "";
    let tagShape = "";
    let waxSeal = false;
    let evoLock = false;
    let evoReady = false;
    let synergized = false;
    let full = false;
    let brackets = true;
    let needsUpgrade = false;

    if (type === "weapon") {
        const w = item;
        const isEvolved = ["evol", "gift", "grant_evolved"].includes(w.type);
        const isGrant = w.type === "grant";

        if (isEvolved) {
            if (upgraded.includes(id)) {
                tileState = CONFIG.TILE_STATES.JOB_DONE;
                tag = "DONE ★";
                tagPos = "top";
                evoReady = true;
            } else if (upgradeable.includes(id)) {
                tileState = CONFIG.TILE_STATES.UPGRADE_ME;
                tag = "! UPGRADE";
                tagPos = "top";
                needsUpgrade = true;
            } else {
                tileState = CONFIG.TILE_STATES.DISABLED;
                evoLock = true;
                brackets = false;
            }
        } else if (character.includes(id)) {
            tileState = CONFIG.TILE_STATES.AUTO;
            tag = isGrant ? "0 SLOT" : "CHAR";
        } else if (stage.includes(id)) {
            tileState = CONFIG.TILE_STATES.STAGE;
            tag = "STAGE";
            brackets = false;
        } else if (manual.includes(id)) {
            tileState = CONFIG.TILE_STATES.SELECTED;
            tag = "✓";
            tagShape = "square";
            if (w.passive) {
                if (upgraded.includes(w.evolution)) {
                    evoReady = true;
                } else {
                    needsUpgrade = true;
                }
            }
        } else if (atCap) {
            tileState = CONFIG.TILE_STATES.SEALED;
            waxSeal = true;
            full = true;
        } else if (w.passive && upgradesReady.includes(w.passive)) {
            synergized = true;
            tileState = CONFIG.TILE_STATES.SYNERGY;
            tag = "★";
            tagShape = "square";
        }

        const tile = {
            kind: ["evol", "gift", "grant_evolved"].includes(w.type) ? "evolution" : "base",
            id: `w:${id}`,
            name: id,
            state: tileState,
            tag,
            tagPos,
            tagShape,
            waxSeal,
            evoLock,
            evoReady,
            synergized,
            full,
            brackets,
            needsUpgrade,
            isGift: w.type === "gift",
            isEvolved: w.type === "evol",
            detail: w.passive
                ? `Pairs with ${Utils.resolveName(w.passive)} → ${Utils.resolveName(w.evolution)}`
                : w.evolution
                    ? `Evolves into ${Utils.resolveName(w.evolution)}`
                    : "Base weapon"
        };

        tileIndex.set(tile.id, tile);
        return renderTile(tile);
    } else {
        // passive
        if (character.includes(id)) {
            tileState = CONFIG.TILE_STATES.AUTO;
            tag = "CHAR";
        } else if (stage.includes(id)) {
            tileState = CONFIG.TILE_STATES.STAGE;
            tag = "STAGE";
            brackets = false;
        } else if (manual.includes(id)) {
            tileState = CONFIG.TILE_STATES.SELECTED;
            tag = "✓";
            tagShape = "square";
            if (!upgradeable.some(w => WEAPONS[w]?.passive === id)) {
                evoReady = true;
            }
        } else if (atCap) {
            tileState = CONFIG.TILE_STATES.SEALED;
            waxSeal = true;
            full = true;
        } else if (upgradeable.some(w => WEAPONS[w]?.passive === id)) {
            synergized = true;
            tileState = CONFIG.TILE_STATES.SYNERGY;
            tag = "★";
            tagShape = "square";
        }

        const tile = {
            kind: "passive",
            id: `p:${id}`,
            name: id,
            state: tileState,
            tag,
            tagShape,
            waxSeal,
            evoLock: false,
            evoReady,
            synergized,
            full,
            brackets,
            isGift: false,
            isEvolved: false,
            detail: item.description || "Passive ability"
        };

        tileIndex.set(tile.id, tile);
        return renderTile(tile);
    }
}

function renderInspector(item) {
    if (!item) {
        return `<p class="meta inspector-empty-msg">Click base weapons &amp; passives to toggle your <strong class="inspector-highlight-green">${CONFIG.SLOTS.MAX_WEAPONS}+${CONFIG.SLOTS.MAX_PASSIVES} slots</strong>. <strong class="inspector-highlight-cyan">Archeotech</strong>, <strong class="inspector-highlight-amber">Reliquary</strong> &amp; <strong class="inspector-highlight-cyan">Exotic Weaponry</strong> use <strong class="inspector-highlight-zinc">0 slots</strong>.</p>`;
    }
    const statusBadge = item.kind === "evolution"
        ? ({
            [CONFIG.TILE_STATES.JOB_DONE]: ["done", "Job Done — Evolution Ready"],
            [CONFIG.TILE_STATES.UPGRADE_ME]: ["upgrade", `Upgrade Me — Equip ${Utils.resolveName(item.passiveName) || "Passive"}`],
            [CONFIG.TILE_STATES.DISABLED]: ["muted", "Disabled (Base Sealed)"]
        }[item.evoState] || ["muted", "Disabled"])
        : ({
            [CONFIG.TILE_STATES.AUTO]: ["char", "Locked by Character"],
            [CONFIG.TILE_STATES.SELECTED]: ["selected", "Manually Selected"],
            [CONFIG.TILE_STATES.STAGE]: ["stage", "Stage Implied"],
            [CONFIG.TILE_STATES.SEALED]: ["sealed", "Sealed in Game"]
        }[item.status] || ["muted", "Available"]);

    return `<div class="row min-0 gap-md">` +
        `<div class="inspector-thumb">${spriteHtml(item.name)}</div>` +
        `<div class="min-0">` +
        `<div class="truncate inspector-name">${esc(Utils.resolveName(item.name))}</div>` +
        `<div class="truncate meta">${esc(item.detail)}</div>` +
        `</div>` +
        `</div>` +
        `<div class="row-sm shrink-0">` +
        (item.kind !== "evolution" && item.evoReady ? `<span class="pill" data-tone="done">Job Done ★</span>` : "") +
        (item.kind !== "evolution" && item.needsUpgrade ? `<span class="pill" data-tone="upgrade">Upgrade Me</span>` : "") +
        (item.synergized ? `<span class="pill" data-tone="synergy">★ Synergy Pick</span>` : "") +
        `<span class="pill" data-tone="${statusBadge[0]}">${esc(statusBadge[1])}</span>` +
        `</div>`;
}

/**
 * Check if a passive ID has an associated icon/sprite.
 * @param {string} id - The passive short ID.
 * @returns {boolean} True if the passive has a sprite icon.
 */
const hasPassiveIcon = (id) => PASSIVES[id] !== undefined;

/**
 * Synergy matrix recipe row: weapon + passive = evolution, as sprites.
 */
function renderEvoRow(weapon, passive, evolution, owned) {
    const slot = (id) => `<span class="evo-slot"${owned && owned.includes(id) ? ` data-owned="true"` : ""}>${spriteHtml(id)}</span>`;
    return `<div class="evo-row" title="${esc(`${Utils.resolveName(weapon)} + ${Utils.resolveName(passive)} = ${Utils.resolveName(evolution)}`)}">` +
        slot(weapon) +
        (PASSIVES[passive] ? `<span class="evo-op" aria-hidden="true">+</span>${slot(passive)}` : "") +
        `<span class="evo-op" aria-hidden="true">=</span>${slot(evolution)}</div>`;
}

function renderSlotBar(count, max, extras) {
    const pct = Math.round((count / max) * 100);
    return `<span class="slot-bar"><div class="slot-bar-track"></div><div class="slot-bar-fill" style="width:${pct}%"></div><span class="slot-bar-label">${count}/${max}</span></span>` + extras;
}

function render() {
    const d = computeDerived();
    const { build, charObj, stageObj } = d;

    appEl.dataset.universe = state.universe;
    appEl.style.setProperty("--grid-cols", CONFIG.GRID.COLUMNS);
    document.getElementById("universe-label").textContent = d.label;

    appEl.querySelectorAll('[data-action="switch-universe"]').forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.dataset.val === state.universe));
    });

    const hash = encodeBuildHash(state.universe, build);
    if (hash) {
        try { history.replaceState(null, "", `#${hash}`); } catch {}
    }

    const charInput = document.getElementById("char-input");
    if (document.activeElement !== charInput) charInput.value = state.charQuery;
    document.getElementById("char-clear").hidden = !(state.charQuery || build.character);

    const ddEl = document.getElementById("char-dropdown");
    ddEl.hidden = !state.charOpen;
    if (state.charOpen) {
        const list = getFilteredChars(GAME_DATA[state.universe], state.charQuery, build.character);
        ddEl.innerHTML = list.length === 0
            ? `<div class="meta dd-empty-msg">No survivors match "${esc(state.charQuery)}"</div>`
            : list.map((c, idx) => {
                const rightTag = (c.weapons && c.weapons.length)
                    ? `${svg("lock", 10)}${c.weapons.map((wId) => esc(Utils.resolveName(wId))).join(" + ")}`
                    : `<span class="${c.grantType === CONFIG.FLAG_TYPES.RELIQUARY ? "text-amber-soft" : "text-cyan"}">${c.grantType === CONFIG.FLAG_TYPES.ARCHEOTECH ? "Archeotech (Free Choice)" : c.grantType === CONFIG.FLAG_TYPES.RELIQUARY ? (state.universe === "aos" ? "Artefacts of Power (Free Evo)" : "Reliquary (Free Evo)") : "Exotic Weaponry (Free Choice)"}</span>`;
                return `<button type="button" class="dd-item" data-action="select-char" data-name="${esc(c.name)}" data-idx="${idx}" data-selected="${c.name === build.character}" data-active="${idx === state.charHighlight}">` +
                    `<div>${esc(c.name)}${c.isAlt ? ` (Alt Skin)` : ""} ${rightTag}</div>` +
                    (c.passive ? `<p class="meta meta-tight">${esc(c.passive)}</p>` : "") +
                    `</button>`;
            }).join("");
    }

    const charCallout = document.getElementById("char-callout");
    const calloutIcons = [];
    if (charObj && charObj.weapons && charObj.weapons.length) {
        calloutIcons.push(...charObj.weapons.map((wId) => spriteHtml(wId)));
    }
    const hasGrantBase = (d.hasArcheotech || d.hasExotic) && build.grantBase;
    const hasGrantEvo = d.hasReliquary && build.grantEvo;
    if (hasGrantBase) {
        calloutIcons.push(spriteHtml(build.grantBase));
    }
    if (hasGrantEvo) {
        calloutIcons.push(spriteHtml(build.grantEvo));
    }
    charCallout.innerHTML = charObj ? `<div class="callout char-callout" data-tone="char">` +
        (charObj.passive ? `<div class="char-passive-desc">${esc(charObj.passive)}</div>` : "") +
        (calloutIcons.length
            ? `<div class="row-wrap char-locked-icons">${calloutIcons.join("")}</div>`
            : "") +
        `</div>` : "";

    const grantsBox = document.getElementById("grants-box");
    const hasAnyGrant = d.hasArcheotech || d.hasExotic || d.hasReliquary;
    grantsBox.hidden = !hasAnyGrant;
    if (hasAnyGrant) {
        const baseOpts = d.allWeaponsOrder.filter((id) => WEAPONS[id]?.type === "base").map((id) =>
            `<option value="${esc(id)}"${build.grantBase === id ? " selected" : ""}>${esc(Utils.resolveName(id))}</option>`
        ).join("");
        const evoOpts = d.allWeaponsOrder.filter((id) => {
            const w = WEAPONS[id];
            return w && (w.type === "evol" || w.type === "grant_evolved");
        }).map((e) =>
            `<option value="${esc(e)}"${build.grantEvo === e ? " selected" : ""}>${esc(Utils.resolveName(e))}</option>`
        ).join("");

        grantsBox.innerHTML =
            ((d.hasArcheotech || d.hasExotic) ? `<div class="callout" data-tone="grant">` +
                `<select id="grant-base" class="select"><option value="">-- Choose Any Starting Base Weapon --</option>${baseOpts}</select>` +
                `</div>` : "") +
            (d.hasReliquary ? `<div class="callout" data-tone="done">` +
                `<select id="reliquary-evo" class="select"><option value="">-- Choose Any Evolved Weapon Directly --</option>${evoOpts}</select>` +
                `</div>` : "");
    }

    const stageSel = document.getElementById("stage-select");
    if (lastUniverseRendered !== state.universe) {
        stageSel.innerHTML = `<option value="">-- Select Stage (Optional) --</option>` + d.stages.map((s) =>
            `<option value="${esc(s.name)}">${esc(s.name + (s.weapons.length || s.passives.length ? ` (+${s.weapons.length}W / +${s.passives.length}P)` : " (No Ground Items)"))}</option>`
        ).join("");
        lastUniverseRendered = state.universe;
    }
    stageSel.value = build.map || "";

    const stageIcons = [];
    if (stageObj) {
        stageObj.weapons.forEach((w) => stageIcons.push(spriteHtml(w)));
        stageObj.passives.forEach((p) => stageIcons.push(spriteHtml(p)));
    }

    // Bane block
    const baneList = d.baneList || [];
    let baneBlock = "";
    if (baneList.length) {
        const allSelected = baneList.every(b => b.selected);
        const anySelected = baneList.some(b => b.selected);
        const tone = allSelected ? "ok" : anySelected ? "partial" : "missing";
        baneBlock = `<div class="bane-block bane-block-${tone}">` +
            baneList.map(b => {
                const wName = Utils.resolveName(b.weaponId);
                const bossName = Utils.resolveName(b.bossId);
                return `<div class="bane-entry bane-entry-${b.selected ? "ok" : "missing"}">` +
                    `<span class="bane-icon">${spriteHtml(b.weaponId)}</span>` +
                    `<span class="bane-weapon-name">${esc(wName)}</span>` +
                    `<span>vs</span>` +
                    `<span class="bane-boss-name">${esc(bossName)}</span>` +
                    (b.selected ? `<span class="bane-check">✓</span>` : "") +
                    `</div>`;
            }).join("") +
            `</div>`;
    }

    document.getElementById("stage-callout").innerHTML = stageObj
        ? `<div class="callout" data-tone="stage">` +
            (stageIcons.length ? `<div class="row-wrap">${stageIcons.join("")}</div>` : "") +
            (stageObj.note ? `<p class="meta meta-tight">${esc(stageObj.note)}</p>` : "") +
            (stageObj.enemies ? `<p class="meta meta-tight">Enemies: ${esc(stageObj.enemies === "rand" ? "Random" : Utils.resolveName(stageObj.enemies))}</p>` : "") +
            (stageObj.endboss ? `<p class="meta meta-tight">Endboss: ${esc(Utils.resolveName(stageObj.endboss))}</p>` : "") +
            baneBlock +
            `</div>`
        : "";

    document.getElementById("matrix").innerHTML =
        `<div class="panel-head"><h2 class="heading">${svg("sparkles", 16)}<span>Synergy Matrix</span></h2><span class="mono matrix-ready-count">${d.ready.length} Ready</span></div>` +
        `<div class="stack-sm">` +
        `<div class="section-label section-label-emerald">${svg("award", 14)}<span>Complete Evolution Pairs (${d.ready.length})</span></div>` +
        (d.ready.length === 0
            ? `<p class="empty">No completed evolution pairs yet. Equip matching weapons and passives on the Bit Box grid.</p>`
            : `<div class="matrix-grid">${d.ready.map((r) => `<div class="matrix-card" data-state="${r.isBypass ? "reliquary" : "ready"}">${renderEvoRow(r.weapon, r.passive, r.evolution)}</div>`).join("")}</div>`) +
        `</div>` +
        (d.missingPassive.length ? `<div class="divider-top stack-sm">` +
            `<div class="section-label section-label-amber">${svg("flame", 14)}<span>Missing Passives for Selected Weapons (${d.missingPassive.length})</span></div>` +
            `<div class="stack-xs">${d.missingPassive.map((m) => `<button type="button" class="matrix-card" data-action="toggle-passive" data-name="${esc(m.passive)}"${(build.passives || []).length >= CONFIG.SLOTS.MAX_PASSIVES ? " disabled" : ""}>${renderEvoRow(m.weapon, m.passive, m.evolution, [m.weapon])}</button>`).join("")}</div>` +
            `</div>` : "") +
        (d.missingWeapon.length ? `<div class="divider-top stack-sm">` +
            `<div class="section-label section-label-fuchsia"><span>Synergistic Weapons for Selected Passives (${d.missingWeapon.length})</span></div>` +
            `<div class="stack-xs">${d.missingWeapon.map((m) => `<button type="button" class="matrix-card" data-action="toggle-weapon" data-name="${esc(m.weapon)}"${d.readiness.weaponsUsed >= CONFIG.SLOTS.MAX_WEAPONS ? " disabled" : ""}>${renderEvoRow(m.weapon, m.passive, m.evolution, [m.passive])}</button>`).join("")}</div>` +
            `</div>` : "");

    const searchInput = document.getElementById("grid-search");
    if (document.activeElement !== searchInput) searchInput.value = state.gridSearch;
    document.getElementById("search-clear").hidden = !state.gridSearch;

    // Render weapons and passives using the pure filter function
    const q = state.gridSearch.trim().toLowerCase();
    const filter = state.gridFilter;
    tileIndex = new Map();

    const readiness = d.readiness;

    const filteredWeapons = filterItemsByCategory(d.allWeaponsOrder, filter, q, readiness, true);
    const filteredPassives = filterItemsByCategory(d.universePassives, filter, q, readiness, false);

    const wCtx = {
        manual: readiness.items.manualActive.filter(x => WEAPONS[x] !== undefined),
        character: readiness.items.charActive.filter(x => WEAPONS[x] !== undefined),
        stage: readiness.items.stageActive.filter(x => WEAPONS[x] !== undefined),
        upgraded: readiness.items.upgradedActive,
        upgradeable: readiness.upgradeableWeapons,
        upgradesReady: readiness.upgradesReadyForWeapons,
        atCap: readiness.weaponsUsed >= CONFIG.SLOTS.MAX_WEAPONS
    };

    const pCtx = {
        manual: readiness.items.manualActive.filter(x => PASSIVES[x] !== undefined),
        character: readiness.items.charActive.filter(x => PASSIVES[x] !== undefined),
        stage: readiness.items.stageActive.filter(x => PASSIVES[x] !== undefined),
        upgraded: readiness.items.upgradedActive,
        upgradeable: readiness.upgradeableWeapons,
        upgradesReady: readiness.upgradesReadyForWeapons,
        atCap: readiness.passivesUsed >= CONFIG.SLOTS.MAX_PASSIVES
    };

    const passiveHtml = [];

    for (const pName of filteredPassives) {
        const html = renderCell("passive", pName, pCtx);
        if (html) {
            passiveHtml.push(html);
        }
    }

    if (state.inspected) state.inspected = tileIndex.get(state.inspected.id) || null;
    document.getElementById("inspector").innerHTML = renderInspector(state.inspected);

    const tabs = [
        { id: "all", label: "All" },
        { id: "base", label: "Base" },
        { id: "upgrades", label: "Upgrades" },
        { id: "sealed", label: "Sealed" }
    ];
    document.getElementById("filter-tabs").innerHTML = tabs.map((t) =>
        `<button type="button" class="seg-btn" data-action="set-filter" data-val="${t.id}" data-variant="${t.id}" aria-pressed="${state.gridFilter === t.id}"><span>${t.label}</span></button>`
    ).join("");

    const anyGrantActive = d.hasArcheotech || d.hasReliquary || d.hasExotic;
    const wExtras = (anyGrantActive ? `<span class="pill" data-tone="grant">+Free Choice</span>` : "") +
        (d.bonusW.length ? `<span class="pill" data-tone="stage">+${d.bonusW.length} Stage</span>` : "");
    document.getElementById("weapons-meta").innerHTML = renderSlotBar(d.readiness.weaponsUsed, CONFIG.SLOTS.MAX_WEAPONS, wExtras);

    const weaponsEmpty = filter === "sealed" && !wCtx.atCap
        ? `<div class="grid-empty">No sealed weapons — weapon slots are not yet full.</div>`
        : `<div class="grid-empty">No weapon or evolution tiles match the current filter.</div>`;
    document.getElementById("weapons-grid").innerHTML = filteredWeapons.length
        ? `<div class="grid">${filteredWeapons.map(w => renderCell("weapon", w, wCtx)).join("")}</div>`
        : weaponsEmpty;

    const pExtras = d.bonusP.length ? `<span class="pill" data-tone="stage">+${d.bonusP.length} Stage</span>` : "";
    document.getElementById("passives-meta").innerHTML = renderSlotBar(d.readiness.passivesUsed, CONFIG.SLOTS.MAX_PASSIVES, pExtras);

    const passivesEmpty = filter === "sealed" && !pCtx.atCap
        ? `<div class="grid-empty">No sealed passives — passive slots are not yet full.</div>`
        : `<div class="grid-empty">No passives match the current filter.</div>`;
    document.getElementById("passives-grid").innerHTML = passiveHtml.length
        ? `<div class="grid">${passiveHtml.join("")}</div>`
        : passivesEmpty;

    const modalEl = document.getElementById("modal");
    modalEl.hidden = !state.shareOpen;
    if (state.shareOpen) {
        const cleanBase = (state.publicSiteUrl || CONFIG.URLS.DEFAULT_SITES).split("#")[0].trim();
        const fullUrl = hash ? `${cleanBase}#${hash}` : cleanBase;
        modalEl.innerHTML = `<div class="modal">` +
            `<div class="panel-head"><h3 class="heading">${svg("share", 16)}<span>Share or Load Run Build</span></h3><button type="button" data-action="close-share" class="modal-close-btn">${svg("x", 16)}</button></div>` +
            (isGoogleSites ? `<div class="callout" data-tone="char google-sites-callout">Google Sites embed detected: links automatically target your public Google Sites page URL instead of the internal iframe host.</div>` : "") +
            `<div><label class="label label-sm" for="site-url">Hosted Page URL</label><input id="site-url" type="text" class="input mono input-site-url" value="${esc(state.publicSiteUrl)}" /></div>` +
            `<div><label class="label label-sm" for="share-url">Shareable Build Link</label><div class="row"><input id="share-url" type="text" readonly class="input mono input-share-url" value="${esc(fullUrl)}" /><button type="button" class="btn" data-variant="primary" data-action="copy-share">${svg("copy", 14)}<span>${state.copied ? "Copied!" : "Copy"}</span></button></div></div>` +
            `<div class="divider-top stack-sm"><label class="label label-sm m-0" for="import-input">Load Shared Build (Paste URL or #build=... Hash)</label><div class="row"><input id="import-input" type="text" class="input mono" placeholder="https://sites.google.com/...#build=..." value="${esc(state.importText)}" /><button type="button" class="btn" data-variant="amber" data-action="load-share">${svg("upload", 14)}<span>Load</span></button></div>${state.importError ? `<p class="import-error">${esc(state.importError)}</p>` : ""}</div>` +
            `</div>`;
    }
}

/* ==========================================================================
  6. DELEGATED EVENT LISTENERS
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
        const shareInput = document.getElementById("share-url");
        if (shareInput && await copyShareUrl(shareInput.value)) {
            state.copied = true;
            render();
            setTimeout(() => { state.copied = false; if (state.shareOpen) render(); }, 2500);
        }
    } else if (action === "close-share") {
        state.shareOpen = false;
        render();
    } else if (action === "copy-share") {
        const shareInput = document.getElementById("share-url");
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
    if (id === "char-input") {
        state.charQuery = e.target.value;
        state.charOpen = true;
        state.charHighlight = 0;
        render();
    } else if (id === "grid-search") {
        state.gridSearch = e.target.value;
        render();
    } else if (id === "site-url") {
        state.publicSiteUrl = e.target.value;
        try { localStorage.setItem("ws_planner_site_url", e.target.value); } catch {}
        const hash = encodeBuildHash(state.universe, currentBuild());
        const cleanBase = (state.publicSiteUrl || CONFIG.URLS.DEFAULT_SITES).split("#")[0].trim();
        const shareInput = document.getElementById("share-url");
        if (shareInput) shareInput.value = hash ? `${cleanBase}#${hash}` : cleanBase;
    } else if (id === "import-input") {
        state.importText = e.target.value;
        state.importError = "";
    }
});

appEl.addEventListener("change", (e) => {
    const id = e.target.id;
    if (id === "stage-select") {
        selectMap(e.target.value);
        render();
    } else if (id === "grant-base") {
        updateBuild({ grantBase: e.target.value });
        render();
    } else if (id === "reliquary-evo") {
        updateBuild({ grantEvo: e.target.value });
        render();
    }
});

appEl.addEventListener("focusin", (e) => {
    if (e.target.id === "char-input") {
        state.charOpen = true;
        render();
    } else if (e.target.id === "share-url") {
        e.target.select();
    }
});

appEl.addEventListener("keydown", (e) => {
    if (e.target.id !== "char-input") return;
    if (!state.charOpen && (e.key === "ArrowDown" || e.key === "Enter")) {
        state.charOpen = true;
        render();
        return;
    }
    if (!state.charOpen) return;
    const build = currentBuild();
    const list = getFilteredChars(GAME_DATA[state.universe], state.charQuery, build.character);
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
            document.getElementById("inspector").innerHTML = renderInspector(item);
        }
        return;
    }
    const ddItem = e.target.closest("[data-action='select-char']");
    if (ddItem) {
        const idx = Number(ddItem.dataset.idx);
        if (idx !== state.charHighlight) {
            state.charHighlight = idx;
            appEl.querySelectorAll(".dd-item").forEach((el, i) => {
                el.dataset.active = String(i === idx);
            });
        }
    }
});

document.addEventListener("mousedown", (e) => {
    if (state.charOpen && !e.target.closest("#char-box")) {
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
