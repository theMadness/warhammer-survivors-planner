/* ==========================================================================
   App Entry Point — DOM rendering, state management, and event handling
   All pure logic and data are imported from core.js
   ========================================================================== */

import {
    CONFIG,
    WEAPONS,
    PASSIVE_IDS,
    Utils,
    DATA,
    emptyBuild,
    encodeBuildHash,
    decodeBuildInput,
    computeSynergyMatrix,
    computeWeaponTile,
    computePassiveTile,
    buildTileCtx,
    filterWeaponIdsByState,
    filterPassiveIdsByState,
    computeBaneList,
    computeCharacterSelection,
    computeMapSelection,
    canToggleWeapon,
    canTogglePassive,
    getEffectiveWeaponCount,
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
    const hasIcon = WEAPONS[id] || PASSIVE_IDS[id];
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

/* ==========================================================================
  3. MUTATIONS & ACTIONS (DOM-aware wrappers around core pure functions)
  ========================================================================== */
function selectCharacter(charName) {
    const uData = DATA[state.universe];
    const build = currentBuild();
    const result = computeCharacterSelection(uData, build, charName);
    updateBuild(result);
    state.charQuery = charName ? charName : "";
    state.charOpen = false;
}

function selectMap(mapName) {
    if (!mapName) return updateBuild({ map: null });
    const uData = DATA[state.universe];
    const build = currentBuild();
    const result = computeMapSelection(uData, build, mapName);
    updateBuild(result);
}

function toggleWeapon(wName) {
    const uData = DATA[state.universe];
    const build = currentBuild();
    const { canToggle, action } = canToggleWeapon(uData, build, wName);
    if (!canToggle) return;

    if (action === 'remove') {
        updateBuild({ weapons: (build.weapons || []).filter((w) => w.name !== wName) });
    } else {
        const wObj = uData.weaponLookup.get(wName);
        updateBuild({ weapons: [...(build.weapons || []), wObj] });
    }
}

function togglePassive(pName) {
    const uData = DATA[state.universe];
    const build = currentBuild();
    const { canToggle, action } = canTogglePassive(uData, build, pName);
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
    const uData = DATA[u];
    const build = currentBuild();
    const charObj = uData.charMap.get(build.character) || null;
    const stageObj = uData.stageMap.get(build.map) || null;

    const tileCtx = buildTileCtx(build, u);

    // Compute bane status for the selected stage's endboss
    const baneList = computeBaneList(build, uData, stageObj);

    // Build the baseMap lookup: evolution id -> base weapon data
    const baseMap = new Map();
    for (const w of uData.weapons) {
        if (w.evolution && !w.isGrantBase) {
            baseMap.set(w.evolution, w);
        }
    }

    return {
        uData, build, charObj, stageObj, tileCtx, baseMap, baneList,
        hasArcheotech: tileCtx.hasArcheotech,
        hasReliquary: tileCtx.hasReliquary,
        hasExotic: tileCtx.hasExotic,
        ready: tileCtx.ready,
        missingPassive: tileCtx.missingPassive,
        bonusW: tileCtx.bonusW,
        bonusP: tileCtx.bonusP
    };
}

/**
 * Filter weapon IDs based on current search/filter state.
 * Returns an array of weapon IDs (codes) that pass the filter.
 */
function filterWeaponIds(ctx) {
    const { uData } = ctx;
    const filtered = [];
    for (const id of uData.allWeaponsOrder) {
        const t = computeWeaponTile(id, ctx);
        if (!t) continue;
        const q = state.gridSearch.trim().toLowerCase();
        if (q) {
            const keys = (t.searchKeys || []).filter(Boolean).map(k => String(k).toLowerCase());
            if (!keys.some(k => k.includes(q))) continue;
        }
        if (state.gridFilter === "synergy") {
            if (!t.synergized && !t.evoReady && !t.needsUpgrade) continue;
        } else if (state.gridFilter === "unsealed") {
            if (t.waxSeal || t.evoLock) continue;
        } else if (state.gridFilter === "sealed") {
            if (!t.waxSeal && !t.evoLock) continue;
        }
        filtered.push(id);
    }
    return filtered;
}

/**
 * Filter passive IDs based on current search/filter state.
 * Returns an array of passive IDs (codes) that pass the filter.
 */
function filterPassiveIds(ctx) {
    const { uData } = ctx;
    const filtered = [];
    for (const pName of uData.passives) {
        const t = computePassiveTile(pName, ctx);
        if (!t) continue;
        const q = state.gridSearch.trim().toLowerCase();
        if (q) {
            const keys = (t.searchKeys || []).filter(Boolean).map(k => String(k).toLowerCase());
            if (!keys.some(k => k.includes(q))) continue;
        }
        if (state.gridFilter === "synergy") {
            if (!t.synergized && !t.evoReady) continue;
        } else if (state.gridFilter === "unsealed") {
            if (t.waxSeal) continue;
        } else if (state.gridFilter === "sealed") {
            if (!t.waxSeal) continue;
        }
        filtered.push(pName);
    }
    return filtered;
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

function renderInspector(item) {
    if (!item) {
        return `<p class="meta inspector-empty-msg">Click base weapons &amp; passives to toggle your <strong class="inspector-highlight-green">${CONFIG.SLOTS.MAX_WEAPONS}+${CONFIG.SLOTS.MAX_PASSIVES} slots</strong>. <strong class="inspector-highlight-cyan">Archeotech</strong>, <strong class="inspector-highlight-amber">Reliquary</strong> &amp; <strong class="inspector-highlight-cyan">Exotic Weaponry</strong> use <strong class="inspector-highlight-zinc">0 slots</strong>.</p>`;
    }
    const statusBadge = item.kind === "evolution"
        ? ({
            [CONFIG.TILE_STATES.AUTO_RELIQUARY]: ["done", "Reliquary (0 Slots • Bypasses Req)"],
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
 * Synergy matrix recipe row: weapon + passive = evolution, as sprites.
 */
function renderEvoRow(weapon, passive, evolution, owned) {
    const slot = (id) => `<span class="evo-slot"${owned && owned.includes(id) ? ` data-owned="true"` : ""}>${spriteHtml(id)}</span>`;
    return `<div class="evo-row" title="${esc(`${Utils.resolveName(weapon)} + ${Utils.resolveName(passive)} = ${Utils.resolveName(evolution)}`)}">` +
        slot(weapon) +
        (PASSIVE_IDS[passive] ? `<span class="evo-op" aria-hidden="true">+</span>${slot(passive)}` : "") +
        `<span class="evo-op" aria-hidden="true">=</span>${slot(evolution)}</div>`;
}

function renderSlotBar(count, max, extras) {
    const pct = Math.round((count / max) * 100);
    return `<span class="slot-bar"><div class="slot-bar-track"></div><div class="slot-bar-fill" style="width:${pct}%"></div><span class="slot-bar-label">${count}/${max}</span></span>` + extras;
}

function render() {
    const d = computeDerived();
    const { uData, build, charObj, stageObj } = d;

    appEl.dataset.universe = state.universe;
    appEl.style.setProperty("--grid-cols", CONFIG.GRID.COLUMNS);
    document.getElementById("universe-label").textContent = uData.label;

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
        const list = getFilteredChars(uData, state.charQuery, build.character);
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
        const baseOpts = uData.weapons.filter((w) => !w.isGrantBase).map((w) =>
            `<option value="${esc(w.name)}"${build.grantBase === w.name ? " selected" : ""}>${esc(Utils.resolveName(w.name))}</option>`
        ).join("");
        const evoOpts = uData.allEvos.filter((e) => {
            const lookup = uData.weaponLookup.get(e);
            return lookup && lookup.isEvolved;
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
        stageSel.innerHTML = `<option value="">-- Select Stage (Optional) --</option>` + uData.stages.map((s) =>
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
            `<div class="stack-xs">${d.missingWeapon.map((m) => `<button type="button" class="matrix-card" data-action="toggle-weapon" data-name="${esc(m.weapon)}"${getEffectiveWeaponCount(uData, build) >= CONFIG.SLOTS.MAX_WEAPONS ? " disabled" : ""}>${renderEvoRow(m.weapon, m.passive, m.evolution, [m.passive])}</button>`).join("")}</div>` +
            `</div>` : "");

    const searchInput = document.getElementById("grid-search");
    if (document.activeElement !== searchInput) searchInput.value = state.gridSearch;
    document.getElementById("search-clear").hidden = !state.gridSearch;

    // Filter weapon/passive IDs, then render each tile inline
    const weaponIds = filterWeaponIds(d.tileCtx);
    const passiveIds = filterPassiveIds(d.tileCtx);

    // Build tileIndex and count synergies while rendering
    tileIndex = new Map();
    let synergyPickCount = 0;

    const weaponHtml = [];
    for (const id of weaponIds) {
        const t = computeWeaponTile(id, d.tileCtx);
        if (!t) continue;
        tileIndex.set(t.id, t);
        if (t.kind === "base" && t.synergized) synergyPickCount++;
        weaponHtml.push(renderTile(t));
    }

    const passiveHtml = [];
    for (const pName of passiveIds) {
        const t = computePassiveTile(pName, d.tileCtx);
        if (!t) continue;
        tileIndex.set(t.id, t);
        if (t.synergized) synergyPickCount++;
        passiveHtml.push(renderTile(t));
    }

    if (state.inspected) state.inspected = tileIndex.get(state.inspected.id) || null;
    document.getElementById("inspector").innerHTML = renderInspector(state.inspected);

    const tabs = [
        { id: "all", label: "All" },
        { id: "synergy", label: "Synergy", count: synergyPickCount },
        { id: "unsealed", label: "Unsealed" },
        { id: "sealed", label: "Sealed" }
    ];
    document.getElementById("filter-tabs").innerHTML = tabs.map((t) =>
        `<button type="button" class="seg-btn" data-action="set-filter" data-val="${t.id}" data-variant="${t.id}" aria-pressed="${state.gridFilter === t.id}"><span>${t.label}</span>${t.count > 0 ? `<span class="seg-count">${t.count}</span>` : ""}</button>`
    ).join("");

    const anyGrantActive = d.hasArcheotech || d.hasReliquary || d.hasExotic;
    const wExtras = (anyGrantActive ? `<span class="pill" data-tone="grant">+Free Choice</span>` : "") +
        (d.bonusW.length ? `<span class="pill" data-tone="stage">+${d.bonusW.length} Stage</span>` : "");
    const wCount = (build.weapons || []).length + ((d.hasArcheotech || d.hasExotic) && build.grantBase ? 1 : 0) + (d.hasReliquary && build.grantEvo ? 1 : 0);
    document.getElementById("weapons-meta").innerHTML = renderSlotBar(wCount, CONFIG.SLOTS.MAX_WEAPONS, wExtras);

    document.getElementById("weapons-grid").innerHTML = weaponHtml.length
        ? `<div class="grid">${weaponHtml.join("")}</div>`
        : `<div class="grid-empty">No weapon or evolution tiles match the current filter.</div>`;

    const pExtras = d.bonusP.length ? `<span class="pill" data-tone="stage">+${d.bonusP.length} Stage</span>` : "";
    document.getElementById("passives-meta").innerHTML = renderSlotBar((build.passives || []).length, CONFIG.SLOTS.MAX_PASSIVES, pExtras);

    document.getElementById("passives-grid").innerHTML = passiveHtml.length
        ? `<div class="grid">${passiveHtml.join("")}</div>`
        : `<div class="grid-empty">No passives match the current filter.</div>`;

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
    const uData = DATA[state.universe];
    const build = currentBuild();
    const list = getFilteredChars(uData, state.charQuery, build.character);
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
