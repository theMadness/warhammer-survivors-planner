/* ==========================================================================
   App Entry Point — DOM rendering, state management, and event handling
   All pure logic and data are imported from core.js
   ========================================================================== */

import computeBuildAnalysis, {
  CHARACTERS,
  computeCharacterSelection,
  computeMapSelection,
  computeToggleItemPatch,
  CONFIG,
  decodeBuildInput,
  deriveBaneListData,
  deriveItemTileData,
  deriveSynergyItemIds,
  emptyBuild,
  encodeBuildHash,
  GAME_DATA,
  getFilteredChars,
  PASSIVES,
  STAGES,
  Utils,
  WEAPONS,
} from "./core.js";

/** @typedef {"40k"|"aos"} UniverseKey */

/** Build selections tracked separately for each universe. */
/**
 * @typedef {Object} AppBuild
 * @property {string|null} character Selected character ID, or null.
 * @property {string|null} map Selected stage ID, or null.
 * @property {{name: string, passive: string|null, evolution: string|null, type: string, description?: string|null, isGrantBase?: boolean, isEvolved?: boolean}[]} weapons Manually selected weapon records.
 * @property {string[]} passives Manually selected passive IDs.
 * @property {boolean} grantUnlocked Whether grant items are unlocked.
 * @property {string} grantBase Selected grant base weapon ID, or an empty string.
 * @property {string} grantEvo Selected grant evolution ID, or an empty string.
 */

/** Planner UI state, including the build for each universe. */
/**
 * @typedef {Object} PlannerState
 * @property {UniverseKey} universe Currently active universe.
 * @property {Record<UniverseKey, AppBuild>} builds Per-universe build selections.
 * @property {string} charQuery Character search text.
 * @property {boolean} charOpen Whether the character dropdown is open.
 * @property {number} charHighlight Highlighted character index.
 * @property {string|null} charPreview Character ID currently shown in the picker preview.
 * @property {boolean} weaponPickerOpen Whether the weapon selection dialog is open.
 * @property {number|null} weaponPickerSlot Slot being edited in the weapon selection dialog.
 * @property {number|null} weaponPickerFocusSlot Visible slot to focus when the weapon picker closes.
 * @property {"base"|"evo"|null} weaponPickerGrant Grant weapon category being edited, if any.
 * @property {boolean} passivePickerOpen Whether the passive selection dialog is open.
 * @property {number|null} passivePickerSlot Slot being edited in the passive selection dialog.
 * @property {string} weaponSelectionSearch Weapon picker search text.
 * @property {string} passiveSelectionSearch Passive picker search text.
 * @property {boolean} bitboxOpen Whether the Bit Box reference dialog is open.
 * @property {string} publicSiteUrl Hosted planner URL used when sharing.
 * @property {boolean} shareOpen Whether the share dialog is open.
 * @property {boolean} copied Whether the share URL was copied successfully.
 * @property {string} importText User-provided URL or build hash.
 * @property {string} importError Validation error for the import field.
 */

/** Build Analysis data consumed by the app renderer and grid tiles. */
/**
 * @typedef {Object} AppBuildAnalysis
 * @property {{manualActive: Set<string>, charActive: Set<string>, stageActive: Set<string>, upgradedActive: Set<string>, evolvedBases: Set<string>, available: Set<string>}} items Active item IDs grouped by source and status.
 * @property {Set<string>} upgradeableWeapons Active weapons missing a required passive.
 * @property {number} weaponsUsed Number of occupied weapon slots.
 * @property {number} passivesUsed Number of occupied passive slots.
 * @property {{covered: Set<string>, missing: Set<string>}} bane Bane weapon coverage for selected stage endbosses.
 * @property {Set<string>} upgradesReadyForWeapons Equipped passive IDs with no matching active weapon.
 */

/* ==========================================================================
  1. SVG ICONS
  ========================================================================== */
const ICONS = {
  award: `<path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526"/><circle cx="12" cy="8" r="6"/>`,
  copy: `<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>`,
  flame: `<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>`,
  lock: `<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>`,
  share: `<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>`,
  sparkles: `<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/><path d="M4 17v2"/><path d="M5 18H3"/>`,
  x: `<path d="M18 6 6 18"/><path d="m6 6 12 12"/>`,
};

// Extend Utils with SVG and sprite helpers (DOM-specific, not in core)
/**
 *  @param {string} name Icon key.
 *  @param {number} [size] Icon width and height in pixels.
 *  @param {number} [sw] Stroke width.
 *  @returns {string} SVG markup for the named icon.
 */
const svg = (name, size = 14, sw = 2) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="shrink-0">${ICONS[name] || ""}</svg>`;

/**
 *  @param {string} id Weapon, passive, boss, or enemy short ID.
 *  @returns {string} Accessible sprite markup.
 */
const spriteHtml = (id) => {
  const assetType = WEAPONS[id] ? "weapons" : PASSIVES[id] ? "passives" : null;
  return assetType
    ? `<span role="img" aria-label="${Utils.esc(Utils.resolveName(id))}" class="sprite-icon item-${id}"></span>`
    : `<span class="mono sprite-fallback">${Utils.esc(
        Utils.resolveName(id)
          .split(/[\s&-]+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((p) => p[0].toUpperCase())
          .join(""),
      )}</span>`;
};

const CHARACTER_ART_CLASSES = {
  mc: "character_malum",
  tbk: "character_kozlowski",
  bla: "character_brotherluca",
  san: "character_novena",
  ctg: "character_garadon",
  loc: "character_catachan",
  k9: "character_k9",
  mm: "character_arbites_vigilant",
  csy: "character_yarrick",
  cmc: "character_calgar",
  cel: "character_saint_celestine",
  cav: "character_veyrath",
  sfu: "character_sergeant_furan",
  kcp: "character_pask",
  csa: "character_celestiant_aveline",
  cf: "character_fobaran",
  btc: "character_castellan",
  clm: "character_mephiston",
  ldt: "character_titus",
  tda: "character_technoarcheologist",
  bva: "character_techpriest_manipulus",
  hmv: "character_morvenn_vahl",
  agv: "character_brother_vesparin",
  ikg: "character_greyfax",
  kpb: "character_pask_b",
  nbt: "character_neave",
  acl: "character_callis",
  lca: "character_lorai",
  jbn: "character_freeguild_fusilier",
  sgb: "character_shakana",
  saz: "character_stormcaster",
  hsw: "character_hendrick",
  htl: "character_toll",
  ggr: "character_gotrek",
  ulg: "character_auricrunemaster",
  rox: "character_rostus_oxenhammer",
  mvr: "character_mistress_verentia",
  mdc: "character_major_docheval",
  lcb: "character_carthalos",
  ycs: "character_yndrasta",
  mwc: "character_maleneth_witchblade",
  lrv: "character_lyssa_revenya",
  vak: "character_valius",
  lmb: "character_brokk",
  dfl: "character_drekki_flynt",
  cph: "character_celestant_prime",
  kyr: "character_kyrae",
  lug: "character_lugash",
};

const CHARACTER_ART_PAIRS = {
  mmk: ["mm", "k9"],
  k9m: ["k9", "mm"],
  cig: ["cel", "ikg"],
  igc: ["ikg", "cel"],
  ach: ["acl", "htl"],
  hta: ["htl", "acl"],
  ggm: ["ggr", "mwc"],
  mwg: ["mwc", "ggr"],
};

const getCharacterArtKeys = (charKey) =>
  CHARACTER_ART_PAIRS[charKey] ||
  (CHARACTER_ART_CLASSES[charKey] ? [charKey] : []);

const renderCharacterArtParts = (charKey, artClass) =>
  getCharacterArtKeys(charKey)
    .map((key) => `<span class="${artClass} char-${key}"></span>`)
    .join("");

// Keep top-level alias for esc
const esc = Utils.esc;

/** @param {string|null} charKey Character ID to display. @returns {string} Character detail markup. */
const renderCharacterSummary = (charKey) => {
  const character = charKey ? CHARACTERS[charKey] || null : null;
  if (!character) {
    return (
      `<span class="character-profile">` +
      `<span class="character-profile-portrait character-profile-empty" aria-hidden="true">?</span>` +
      `<span class="character-profile-copy">` +
      `<span class="character-profile-name">Choose a survivor</span>` +
      `<span class="character-profile-passive">Select a character to see their starting weapon and ability.</span>` +
      `</span>` +
      `</span>`
    );
  }

  const weapons = character.weapons || [];
  const charName = `${character.name}${character.alt ? " (Alt Skin)" : ""}`;
  const artKeys = getCharacterArtKeys(charKey);
  const portrait = artKeys.length > 1
    ? `<span class="character-profile-sprite character-art-stack character-art-stack-sprite">${renderCharacterArtParts(charKey, "character-art-sprite")}</span>`
    : artKeys.length
      ? `<span class="character-profile-sprite character-art-sprite char-${artKeys[0]}"></span>`
      : weapons.length
        ? `<span class="character-profile-sprite">${spriteHtml(weapons[0])}</span>`
        : `<span class="character-profile-initial">${esc(character.name.slice(0, 1))}</span>`;
  const weaponIcons = weapons
    .map(
      (weaponId) =>
        `<span class="character-profile-weapon" title="${esc(`Starting weapon: ${Utils.resolveName(weaponId)}`)}">${spriteHtml(weaponId)}</span>`,
    )
    .join("");

  return (
    `<span class="character-profile">` +
    `<span class="character-profile-portrait" aria-hidden="true">${portrait}</span>` +
    `<span class="character-profile-copy">` +
    `<span class="character-profile-name">${esc(charName)}</span>` +
    `<span class="character-profile-passive">${esc(character.passive || "Ability not documented.")}</span>` +
    `</span>` +
    (weaponIcons
      ? `<span class="character-profile-weapons" role="group" aria-label="Starting weapons">${weaponIcons}</span>`
      : "") +
    `</span>`
  );
};

/** @param {string|null} charKey Character ID to display. @param {boolean} preview Whether this is a temporary preview. */
const updateCharacterTrigger = (charKey, preview = false) => {
  const trigger = document.getElementById("char-trigger");
  if (!trigger) return;
  const character = charKey ? CHARACTERS[charKey] || null : null;
  const selectedCharacter = currentBuild().character
    ? CHARACTERS[currentBuild().character] || null
    : null;
  const characterName = (entry) =>
    entry ? `${entry.name}${entry.alt ? " (Alt Skin)" : ""}` : null;
  const displayedName = characterName(character);
  const selectedName = characterName(selectedCharacter);
  trigger.innerHTML = renderCharacterSummary(charKey);
  trigger.setAttribute(
    "aria-label",
    preview
      ? `${displayedName || "No survivor"} preview. Current selection is ${selectedName || "none"}.`
      : selectedName
        ? `${selectedName}. Open character selection.`
        : "Choose a survivor or champion.",
  );
};

/** @param {{weapons?: string[]}|null} character Character whose starting weapon choice is being resolved. */
const getCharacterGrant = (character) => {
  const grantWeapon = (character?.weapons || []).find((id) =>
    ["grant", "grant_evolved"].includes(WEAPONS[id]?.type),
  );
  if (!grantWeapon) return null;
  return {
    id: grantWeapon,
    type: WEAPONS[grantWeapon].type === "grant" ? "base" : "evo",
  };
};

/* ==========================================================================
  2. STATE & URL RESOLUTION
  ========================================================================== */

const isGoogleSites = (() =>
  (location.hostname || "").includes("googleusercontent.com") ||
  (location.hostname || "").includes("atari-embeds") ||
  window.self !== window.top)();

/** @returns {string} The saved hosted URL or an appropriate default URL. */
const resolveInitialUrl = () => {
  try {
    const saved = localStorage.getItem("ws_planner_site_url");
    if (saved && saved.startsWith("http")) return saved;
  } catch {}
  return isGoogleSites
    ? CONFIG.URLS.DEFAULT_SITES
    : `${location.origin}${location.pathname}`;
};

const initDecoded = decodeBuildInput(location.hash);
/** @type {PlannerState} */
const state = {
  universe: initDecoded ? initDecoded.universe : "40k",
  builds: {
    "40k":
      initDecoded && initDecoded.universe === "40k"
        ? initDecoded.build
        : emptyBuild(),
    aos:
      initDecoded && initDecoded.universe === "aos"
        ? initDecoded.build
        : emptyBuild(),
  },
  charQuery:
    initDecoded && initDecoded.build.character
      ? (CHARACTERS[initDecoded.build.character] || {}).name || ""
      : "",
  charOpen: false,
  charHighlight: 0,
  charPreview: null,
  weaponPickerOpen: false,
  weaponPickerSlot: null,
  weaponPickerFocusSlot: null,
  weaponPickerGrant: null,
  passivePickerOpen: false,
  passivePickerSlot: null,
  weaponSelectionSearch: "",
  passiveSelectionSearch: "",
  bitboxOpen: false,
  publicSiteUrl: resolveInitialUrl(),
  shareOpen: false,
  copied: false,
  importText: "",
  importError: "",
};

/** @returns {AppBuild} Build for the currently active universe. */
const currentBuild = () => state.builds[state.universe];
/** @param {Partial<AppBuild>} patch Fields to merge into the active build. @returns {AppBuild} The updated build. */
const updateBuild = (patch) =>
  Object.assign(state.builds[state.universe], patch);

// Global build analysis — updated on each render via computeDerived()
/** @type {AppBuildAnalysis|null} */
let buildAnalysis = null;

/* ==========================================================================
  3. MUTATIONS & ACTIONS (DOM-aware wrappers around core pure functions)
  ========================================================================== */
/** @param {string|null} charKey Character ID to select, or null to clear. @returns {void} */
const selectCharacter = (charKey) => {
  updateBuild(computeCharacterSelection(currentBuild(), charKey));
  state.charQuery = charKey ? (CHARACTERS[charKey] || {}).name || "" : "";
  state.charOpen = false;
  state.charPreview = null;
};

/** @param {string|null} mapKey Stage ID to select, or null to clear. @returns {void} */
const selectMap = (mapKey) => {
  if (!mapKey) return updateBuild({ map: null });
  updateBuild(computeMapSelection(currentBuild(), mapKey));
};

/** @param {object|null} stage Stage whose details, pickups, and note should be shown. */
const renderStageCallout = (stage) => {
  const stageItems = stage ? stage.weapons.concat(stage.passives) : [];
  const details = stage?.details;
  const modifiers = details
    ? [
        ["Enemy speed", details.enemySpeed],
        ["Enemy health", details.enemyHealth],
        ["Gold", details.gold],
        ["XP", details.xp],
      ]
        .filter(([, multiplier]) => multiplier !== 1)
        .map(
          ([label, multiplier]) =>
            `${label} ${multiplier > 1 ? "+" : ""}${Math.round((multiplier - 1) * 100)}%`,
        )
    : [];
  document.getElementById("stage-callout").innerHTML = stage
    ? `<div class="callout" data-tone="stage">` +
      (details
        ? `<p class="meta meta-tight">${esc(details.stageNumber)} · ${Math.round(details.timeLimit / 60)} min</p>` +
          (details.description
            ? `<p class="meta meta-tight">${esc(details.description)}</p>`
            : "") +
          (details.tips
            ? `<p class="meta meta-tight">${esc(details.tips)}</p>`
            : "") +
          (details.hyperTips
            ? `<p class="meta meta-tight">Hyper: ${esc(details.hyperTips)}</p>`
            : "") +
          (modifiers.length
            ? `<p class="meta meta-tight">${modifiers.map(esc).join(" · ")}</p>`
            : "")
        : "") +
      (stageItems.length
        ? `<p class="meta meta-tight">Free ground pickups</p><div class="row-wrap stage-pickups">${stageItems.map(spriteHtml).join("")}</div>`
        : `<p class="meta meta-tight">No free ground pickups.</p>`) +
      (stage.note ? `<p class="meta meta-tight">${esc(stage.note)}</p>` : "") +
      `</div>`
    : "";
};

/** @param {string} wName Weapon short ID to toggle. @returns {void} */
const toggleWeapon = (wName) => {
  const patch = computeToggleItemPatch(
    "weapon",
    wName,
    currentBuild(),
    buildAnalysis,
  );
  if (patch) updateBuild(patch);
};

/** @param {string} pName Passive short ID to toggle. @returns {void} */
const togglePassive = (pName) => {
  const patch = computeToggleItemPatch(
    "passive",
    pName,
    currentBuild(),
    buildAnalysis,
  );
  if (patch) updateBuild(patch);
};

/** @param {string} url URL to copy. @returns {Promise<boolean>} Whether a copy attempt succeeded. */
const copyShareUrl = async (url) => {
  try {
    if (!navigator.clipboard || !window.isSecureContext) return false;
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    return false;
  }
};

/* ==========================================================================
  4. DERIVED STATE COMPUTATION
  ========================================================================== */
/** Recompute the build analysis model for the active build. @returns {void} */
const computeDerived = () => {
  buildAnalysis = computeBuildAnalysis(currentBuild());
};

/* ==========================================================================
  5. UNIFIED RENDERING & DELEGATED DOM BINDING
  ========================================================================== */
/** @type {HTMLElement|null} Root element receiving rendered markup. */
const appEl = document.getElementById("app");

/**
 *  @param {TileData} t Fully composed grid tile.
 *  @param {"weapon"|"passive"} kind Tile category.
 *  @returns {string} Tile HTML.
 */
const renderCell = (
  { id, selected, hinted, surpassed, upgradeType, isSealed },
  kind,
) => {
  const tileId = `${kind}:${id}`;
  const tileData = {
    id,
    tileId,
    selected,
    hinted,
    surpassed,
    isSealed,
  };
  if (upgradeType) tileData.upgradeType = upgradeType;

  return (
    `<div class="tile" role="img" aria-label="${esc(`${Utils.resolveName(id)}${isSealed ? ", excluded" : selected !== "no" ? ", selected" : ""}`)}" ${Utils.toDataAttributes(tileData)} title="${esc(`${Utils.resolveName(id)} — ${Utils.getDescription(id)}`)}">` +
    `<div class="tile-sprite">${spriteHtml(id)}</div>` +
    `</div>`
  );
};

/** @param {"weapon"|"passive"} kind Item category. @param {string} id Item ID. @returns {string} Neutral reference tile, assuming the current item limit has been reached. */
const renderReferenceCell = (kind, id) => {
  const tile = deriveItemTileData(kind, id, buildAnalysis);
  if (!tile) return "";
  return renderCell(
    {
      ...tile,
      selected: "no",
      hinted: false,
      surpassed: false,
      isSealed:
        tile.selected === "no" &&
        (kind === "passive" || WEAPONS[id]?.type === "base"),
    },
    kind,
  );
};

/** @param {string} weaponId Base weapon ID. @param {Set<string>} bossIds Selected stage boss IDs. */
const findStageBossBane = (weaponId, bossIds) => {
  const visited = new Set();
  let currentId = weaponId;
  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);
    const weapon = WEAPONS[currentId];
    if (!weapon) return null;
    if (bossIds.has(weapon.baneOf))
      return { weaponId: currentId, bossId: weapon.baneOf };
    currentId = weapon.evolution;
  }
  return null;
};

/** @param {"weapon"|"passive"} type Item category. @param {string} id Item short ID. @param {Set<string>} bossIds Selected stage boss IDs. */
const renderSelectionOption = (type, id, bossIds = new Set()) => {
  const tile = deriveItemTileData(type, id, buildAnalysis);
  if (!tile) return "";
  const item = type === "weapon" ? WEAPONS[id] : PASSIVES[id];
  const upgradeReady = tile.hinted && tile.toggleable;
  const bossBane = type === "weapon" ? findStageBossBane(id, bossIds) : null;
  const selected = tile.selected !== "no";
  const status =
    tile.selected === "manual"
      ? "Selected"
      : tile.selected === "char"
        ? "Starting"
        : tile.selected === "stage"
          ? "Stage"
          : tile.selected === "upgrade"
            ? "Upgrade"
            : tile.isSealed
              ? "Slots full"
              : "";
  const tagName = tile.toggleable ? "button" : "div";
  const controlAttributes = tile.toggleable
    ? `type="button" data-action="toggle" data-name="${esc(id)}" aria-pressed="${selected}"`
    : `aria-disabled="true"`;
  const recommendations =
    (upgradeReady
      ? `<span class="pick-option-reason" data-reason="upgrade">Upgrade ready</span>`
      : "") +
    (bossBane
      ? `<span class="pick-option-reason" data-reason="boss" title="${esc(`Evolves into ${WEAPONS[bossBane.weaponId].name}, Bane of ${Utils.resolveName(bossBane.bossId)}`)}">Boss bane</span>`
      : "");
  return (
    `<${tagName} class="pick-option" data-name="${esc(id)}" data-selected="${tile.selected}" data-hinted="${tile.hinted}" data-upgrade-ready="${upgradeReady}" data-boss-bane="${Boolean(bossBane)}"${tile.isSealed ? ` data-is-sealed="true"` : ""} ${controlAttributes} title="${esc(`${item.name} — ${item.description}`)}">` +
    `${spriteHtml(id)}<span class="pick-option-name">${esc(item.name)}</span>` +
    (status ? `<span class="pick-option-status">${status}</span>` : "") +
    (recommendations
      ? `<span class="pick-option-recommendations">${recommendations}</span>`
      : "") +
    `</${tagName}>`
  );
};

/**
 *  @param {number} count Occupied slots.
 *  @param {number} max Slot limit.
 *  @param {string} extras Additional inline markup.
 *  @returns {string} Slot meter HTML.
 */
const renderSlotBar = (count, max, extras) => {
  const progress =
    max > 0 ? Math.max(0, Math.min(100, Math.round((count / max) * 100))) : 0;
  return (
    `<span class="slot-bar">` +
    `<span class="slot-bar-track"><span class="slot-bar-fill" style="width: ${progress}%"></span></span>` +
    `<span class="slot-bar-label">${count}/${max}</span>` +
    `</span>` +
    extras
  );
};

/** Render the current build, derived models, and controls into the application root. @returns {void} */
const render = () => {
  computeDerived();

  const raw = GAME_DATA[state.universe];
  const build = currentBuild();
  const selectedCharacter = build.character
    ? CHARACTERS[build.character] || null
    : null;
  const characterGrant = getCharacterGrant(selectedCharacter);
  const characterGrantType = characterGrant?.type || null;
  const selectedStage = build.map ? STAGES[build.map] || null : null;

  const allWeaponsOrder = Object.entries(WEAPONS)
    .filter(([, w]) => w.universe === state.universe || w.universe === "shared")
    .sort(
      ([, a], [, b]) =>
        Number(Boolean(a.expansion)) - Number(Boolean(b.expansion)),
    )
    .map(([id]) => id);
  const universePassives = Object.keys(PASSIVES).filter(
    (id) =>
      PASSIVES[id].universe === state.universe ||
      PASSIVES[id].universe === "shared",
  );
  const bonusW = selectedStage ? selectedStage.weapons : [];
  const bonusP = selectedStage ? selectedStage.passives : [];
  const baneList = deriveBaneListData(build, selectedStage, buildAnalysis);
  appEl.dataset.universe = state.universe;
  appEl.style.setProperty("--grid-cols", String(CONFIG.GRID.COLUMNS));
  document.getElementById("universe-label").textContent = raw.label;

  appEl.querySelectorAll('[data-action="switch-universe"]').forEach((btn) => {
    btn.setAttribute(
      "aria-pressed",
      String(btn.dataset.val === state.universe),
    );
  });

  const hash = encodeBuildHash(state.universe, build);
  if (hash) {
    try {
      history.replaceState(null, "", `#${hash}`);
    } catch {}
  }

  const charTrigger = document.getElementById("char-trigger");
  updateCharacterTrigger(build.character);
  charTrigger.setAttribute("aria-expanded", String(state.charOpen));

  const ddEl = document.getElementById("char-dropdown");
  ddEl.hidden = !state.charOpen;
  if (state.charOpen) {
    const list = getFilteredChars(
      state.universe,
      state.charQuery,
      build.character,
    );
    if (!list.some(([key]) => key === state.charPreview)) {
      const selectedIndex = list.findIndex(([key]) => key === build.character);
      state.charHighlight = selectedIndex >= 0 ? selectedIndex + 1 : 0;
      state.charPreview = selectedIndex >= 0 ? list[selectedIndex][0] : null;
    } else {
      state.charHighlight = state.charPreview
        ? list.findIndex(([key]) => key === state.charPreview) + 1
        : 0;
    }
    updateCharacterTrigger(state.charPreview || build.character, !!state.charPreview);
    const options = list
      .map(([key, character], idx) => {
        const weapons = character.weapons || [];
        const weaponNames = weapons.map((id) => Utils.resolveName(id));
        const charName = `${character.name}${character.alt ? " (Alt Skin)" : ""}`;
        const description = character.passive
          ? `${charName}. ${character.passive}`
          : `${charName}. Ability not documented.`;
        const artKeys = getCharacterArtKeys(key);
        const portraitMarkup = artKeys.length > 1
          ? `<span class="character-option-portrait" aria-hidden="true"><span class="character-art-stack character-art-stack-portrait">${renderCharacterArtParts(key, "character-art-portrait")}</span></span>`
          : artKeys.length
            ? `<span class="character-option-portrait" aria-hidden="true"><span class="character-art-portrait char-${artKeys[0]}"></span></span>`
            : `<span class="character-option-portrait" aria-hidden="true"><span class="character-option-initial">${esc(character.name.slice(0, 1))}</span></span>`;
        const weaponMarkup = weapons.length
          ? `<span class="character-option-weapons" aria-hidden="true">${weapons
              .map(
                (weaponId) =>
                  `<span class="character-option-weapon" title="${esc(`Starting weapon: ${Utils.resolveName(weaponId)}`)}">${spriteHtml(weaponId)}</span>`,
              )
              .join("")}</span>`
          : "";
        const weaponHint = weaponNames.length
          ? `Starting weapon${weaponNames.length > 1 ? "s" : ""}: ${weaponNames.join(" and ")}. `
          : "Starting weapon not documented. ";
        return (
          `<button type="button" class="character-option" data-action="select-char" data-key="${esc(key)}" data-idx="${idx + 1}" data-selected="${key === build.character}" data-active="${idx + 1 === state.charHighlight}" aria-pressed="${key === build.character}" aria-label="${esc(`${description} ${weaponHint}Click to select.`)}">` +
          weaponMarkup +
          portraitMarkup +
          `<span class="sr-only character-option-name">${esc(charName)}</span>` +
          `</button>`
        );
      })
      .join("");
    ddEl.innerHTML =
      `<div class="char-picker-panel" role="dialog" aria-labelledby="char-picker-title">` +
      `<span id="char-picker-title" class="sr-only">Choose a survivor</span>` +
      `<div class="char-picker-layout">` +
      `<label class="sr-only" for="char-input">Search survivors</label>` +
      `<input id="char-input" type="search" class="input char-picker-search" placeholder="Find a survivor..." value="${esc(state.charQuery)}" autocomplete="off" />` +
      `<div class="char-picker-options" role="group" aria-label="Survivors">` +
      `<button type="button" class="character-option character-option-none" data-action="select-char" data-key="" data-idx="0" data-selected="${!build.character}" data-active="${state.charHighlight === 0}" aria-pressed="${!build.character}" aria-label="No character. Click to clear the selection."><span class="character-option-none-mark" aria-hidden="true">—</span><span class="character-option-none-label">No character</span></button>` +
      (list.length
        ? options
        : `<div class="char-picker-empty">No survivors match “${esc(state.charQuery)}”.</div>`) +
      `</div>` +
      `</div>` +
      `</div>`;
  }

  const stageSelect = document.getElementById("stage-select");
  stageSelect.innerHTML =
    `<option value="">-- Select Stage (Optional) --</option>` +
    Object.entries(STAGES)
      .filter(([, stage]) => stage.universe === state.universe)
      .map(
        ([key, stage]) =>
          `<option value="${esc(key)}">${esc(stage.name)}</option>`,
      )
      .join("");
  stageSelect.value = build.map || "";
  renderStageCallout(selectedStage);

  const weaponSearch = document.getElementById("weapon-search");
  if (document.activeElement !== weaponSearch)
    weaponSearch.value = state.weaponSelectionSearch;
  const passiveSearch = document.getElementById("passive-search");
  if (document.activeElement !== passiveSearch)
    passiveSearch.value = state.passiveSelectionSearch;
  const weaponQuery = state.weaponSelectionSearch.trim().toLowerCase();
  const matchesWeaponSearch = (item) =>
    !weaponQuery ||
    `${item.name} ${item.description}`.toLowerCase().includes(weaponQuery);
  const passiveQuery = state.passiveSelectionSearch.trim().toLowerCase();
  const matchesPassiveSearch = (item) =>
    !passiveQuery ||
    `${item.name} ${item.description}`.toLowerCase().includes(passiveQuery);
  const selectableWeapons = allWeaponsOrder.filter(
    (id) => WEAPONS[id].type === "base" && matchesWeaponSearch(WEAPONS[id]),
  );
  const stageBossIds = new Set(
    selectedStage?.endboss
      ? Array.isArray(selectedStage.endboss)
        ? selectedStage.endboss
        : [selectedStage.endboss]
      : [],
  );
  const activeGrantPicker = state.weaponPickerOpen
    ? state.weaponPickerGrant
    : null;
  const grantWeaponTypes =
    activeGrantPicker === "base" ? ["base"] : ["evol", "grant_evolved"];
  const selectableGrantWeapons = activeGrantPicker
    ? allWeaponsOrder.filter(
        (id) =>
          grantWeaponTypes.includes(WEAPONS[id]?.type) &&
          matchesWeaponSearch(WEAPONS[id]),
      )
    : [];
  const selectedGrantWeapon =
    activeGrantPicker === "base" ? build.grantBase : build.grantEvo;
  document.getElementById("weapon-picker-title").textContent =
    activeGrantPicker === "base"
      ? "Choose a Starting Weapon"
      : activeGrantPicker === "evo"
        ? "Choose an Evolved Weapon"
        : "Choose a Weapon";
  const selectablePassives = universePassives.filter((id) =>
    matchesPassiveSearch(PASSIVES[id]),
  );
  document.getElementById("weapon-picker").innerHTML = activeGrantPicker
    ? `<button type="button" class="pick-option pick-option-none" data-action="clear-grant-weapon"><span class="pick-option-name">Nothing</span></button>` +
      (selectableGrantWeapons.length
        ? selectableGrantWeapons
            .map(
              (id) =>
                `<button type="button" class="pick-option" data-action="select-grant-weapon" data-name="${esc(id)}" data-selected="${selectedGrantWeapon === id}">${spriteHtml(id)}<span class="pick-option-name">${esc(WEAPONS[id].name)}</span>${selectedGrantWeapon === id ? `<span class="pick-option-status">Starting</span>` : ""}</button>`,
            )
            .join("")
        : `<p class="empty selection-empty">No starting weapons match this search.</p>`)
    : `<button type="button" class="pick-option pick-option-none" data-action="clear-weapon-slot"><span class="pick-option-name">Nothing</span></button>` +
      (selectableWeapons.length
        ? selectableWeapons
            .map((id) => renderSelectionOption("weapon", id, stageBossIds))
            .join("")
        : `<p class="empty selection-empty">No weapons match this search.</p>`);
  const selectedWeapons = build.weapons || [];
  const lockedWeaponIds = new Set(
    (selectedCharacter?.weapons || []).filter(
      (id) => !["grant", "grant_evolved"].includes(WEAPONS[id]?.type),
    ),
  );
  document.getElementById("weapon-slots").innerHTML = Array.from(
    {
      length: Math.max(
        CONFIG.SLOTS.MAX_WEAPONS,
        selectedWeapons.length + (characterGrantType ? 1 : 0),
      ),
    },
    (_, slot) => {
      const weaponIndex = slot - (characterGrantType ? 1 : 0);
      if (characterGrantType && slot === 0) {
        const selectedGrant =
          characterGrantType === "base" ? build.grantBase : build.grantEvo;
        if (!selectedGrant)
          return (
            `<button type="button" class="weapon-slot weapon-slot-empty" data-action="open-weapon-picker" data-slot="${slot}" data-grant-type="${characterGrantType}" aria-label="Choose a starting weapon for slot 1">` +
            `<span class="weapon-slot-bestower-neutral" aria-hidden="true">${spriteHtml(characterGrant.id)}</span>` +
            `<span class="weapon-slot-plus" aria-hidden="true">+</span><span>Choose</span>` +
            `</button>`
          );

        return (
          `<div class="weapon-slot weapon-slot-filled weapon-slot-grant">` +
          `<span class="weapon-slot-bestower-background" aria-hidden="true">${spriteHtml(characterGrant.id)}</span>` +
          `<button type="button" class="weapon-slot-item" data-action="open-weapon-picker" data-slot="${slot}" data-grant-type="${characterGrantType}" aria-label="Change starting weapon ${esc(Utils.resolveName(selectedGrant))}">${spriteHtml(selectedGrant)}</button>` +
          `</div>`
        );
      }

      const weapon = selectedWeapons[weaponIndex];
      if (!weapon)
        return (
          `<button type="button" class="weapon-slot weapon-slot-empty" data-action="open-weapon-picker" data-slot="${slot}" data-weapon-index="${weaponIndex}" aria-label="Choose a weapon for slot ${slot + 1}">` +
          `<span class="weapon-slot-plus" aria-hidden="true">+</span><span>Choose</span>` +
          `</button>`
        );

      const id = weapon.name;
      const itemName = Utils.resolveName(id);
      const isLocked = lockedWeaponIds.has(id);
      return (
        `<div class="weapon-slot weapon-slot-filled">` +
        `<button type="button" class="weapon-slot-item${isLocked ? " weapon-slot-item-locked" : ""}"${isLocked ? " disabled" : ` data-action="open-weapon-picker"`} data-slot="${slot}" data-weapon-index="${weaponIndex}" aria-label="${esc(isLocked ? `${itemName}, locked starting weapon` : `Change ${itemName}`)}">${spriteHtml(id)}${isLocked ? `<span class="weapon-slot-lock">Locked</span>` : ""}</button>` +
        `</div>`
      );
    },
  ).join("");
  document.getElementById("passive-picker").innerHTML =
    `<button type="button" class="pick-option pick-option-none" data-action="clear-passive-slot"><span class="pick-option-name">Nothing</span></button>` +
    (selectablePassives.length
      ? selectablePassives.map((id) => renderSelectionOption("passive", id)).join("")
      : `<p class="empty selection-empty">No passives match this search.</p>`);
  const selectedPassives = build.passives || [];
  document.getElementById("passive-slots").innerHTML = Array.from(
    { length: CONFIG.SLOTS.MAX_PASSIVES },
    (_, slot) => {
      const id = selectedPassives[slot];
      if (!id)
        return (
          `<button type="button" class="passive-slot passive-slot-empty" data-action="open-passive-picker" data-slot="${slot}" aria-label="Choose a passive for slot ${slot + 1}">` +
          `<span class="weapon-slot-plus" aria-hidden="true">+</span><span>Choose</span>` +
          `</button>`
        );

      const itemName = Utils.resolveName(id);
      return (
        `<div class="passive-slot passive-slot-filled">` +
        `<button type="button" class="passive-slot-item" data-action="open-passive-picker" data-slot="${slot}" aria-label="Change ${esc(itemName)}">${spriteHtml(id)}</button>` +
        `</div>`
      );
    },
  ).join("");

  const activeWeaponIds = new Set(
    [
      ...buildAnalysis.items.manualActive,
      ...buildAnalysis.items.charActive,
      ...buildAnalysis.items.stageActive,
      ...buildAnalysis.items.upgradedActive,
    ].filter((id) => WEAPONS[id]),
  );
  const visibleWeaponIds = [...activeWeaponIds].filter(
    (id) => !buildAnalysis.items.upgradedActive.has(WEAPONS[id]?.evolution),
  );
  const activeWeaponsMarkup = visibleWeaponIds.length
    ? `<div class="active-weapon-list">${visibleWeaponIds
        .map(
          (id) =>
            `<div class="active-weapon">${spriteHtml(id)}<span>${esc(Utils.resolveName(id))}</span></div>`,
        )
        .join("")}</div>`
    : `<p class="empty summary-empty">No active weapons yet.</p>`;

  const bosses = selectedStage?.endboss
    ? Array.isArray(selectedStage.endboss)
      ? selectedStage.endboss
      : [selectedStage.endboss]
    : [];
  const bossStatus = bosses.map((bossId) => {
    const candidates = baneList.filter((entry) => entry.bossId === bossId);
    const equipped = candidates.find((entry) => entry.selected);
    return {
      bossId,
      ready: Boolean(equipped),
      weaponId: equipped?.weaponId || candidates[0]?.weaponId || "",
    };
  });
  const bossesCovered = bossStatus.filter((boss) => boss.ready).length;
  const readiness = !bossStatus.length
    ? "unknown"
    : bossesCovered === bossStatus.length
      ? "ready"
      : bossesCovered
        ? "partial"
        : "missing";
  const readinessLabel = {
    unknown: "Choose a stage to check boss coverage",
    ready: "Boss-ready",
    partial: "Partially equipped",
    missing: "Boss weapon missing",
  }[readiness];
  const bossSummary = bossStatus.length
    ? `<div class="boss-status" data-readiness="${readiness}"><div class="readiness-heading"><span class="readiness-indicator" aria-hidden="true"></span><strong>${readinessLabel}</strong></div><div class="boss-list">${bossStatus
        .map(
          ({ bossId, ready, weaponId }) =>
            `<div class="boss-entry" data-covered="${ready}">${weaponId ? spriteHtml(weaponId) : ""}<span>${esc(Utils.resolveName(bossId))}</span><span class="boss-entry-status">${ready ? "Covered" : "Missing"}</span></div>`,
        )
        .join("")}</div></div>`
    : `<div class="boss-status" data-readiness="unknown"><p class="meta">Choose a stage with an end boss to check your bane coverage.</p></div>`;
  const characterName = selectedCharacter?.name || "No character selected";
  const stageName = selectedStage?.name || "No stage selected";
  document.getElementById("build-summary").innerHTML =
    `<div class="summary-context"><div><span class="meta">Survivor / Champion</span><strong>${esc(characterName)}</strong></div><div><span class="meta">Stage</span><strong>${esc(stageName)}</strong></div></div>` +
    `<div class="summary-slots"><div><span>Weapons</span>${renderSlotBar(buildAnalysis.weaponsUsed, CONFIG.SLOTS.MAX_WEAPONS, "")}</div><div><span>Passives</span>${renderSlotBar(buildAnalysis.passivesUsed, CONFIG.SLOTS.MAX_PASSIVES, "")}</div></div>` +
    `<section class="summary-section"><h3 class="sub-heading">Active Weapons</h3>${activeWeaponsMarkup}</section>` +
    `<section class="summary-section"><h3 class="sub-heading">Boss Readiness</h3>${bossSummary}</section>`;

  document.getElementById("bitbox-modal").hidden = !state.bitboxOpen;
  document.getElementById("weapon-picker-modal").hidden =
    !state.weaponPickerOpen;
  document.getElementById("passive-picker-modal").hidden =
    !state.passivePickerOpen;

  // Render the complete weapons and passives lists in the reference.
  const wExtras = bonusW.length ? `<span>+${bonusW.length} Stage</span>` : "";
  document.getElementById("reference-weapons-meta").innerHTML = wExtras;

  document.getElementById("weapons-grid").innerHTML = allWeaponsOrder.length
    ? `<div class="grid">${allWeaponsOrder.map((w) => renderReferenceCell("weapon", w)).join("")}</div>`
    : `<div class="grid-empty">No weapons or evolutions available.</div>`;

  const pExtras = bonusP.length ? `<span>+${bonusP.length} Stage</span>` : "";
  document.getElementById("reference-passives-meta").innerHTML = pExtras;

  document.getElementById("passives-grid").innerHTML = universePassives.length
    ? `<div class="grid">${universePassives.map((p) => renderReferenceCell("passive", p)).join("")}</div>`
    : `<div class="grid-empty">No passives available.</div>`;

  const modalEl = document.getElementById("modal");
  modalEl.hidden = !state.shareOpen;
  if (state.shareOpen) {
    const cleanBase = (state.publicSiteUrl || CONFIG.URLS.DEFAULT_SITES)
      .split("#")[0]
      .trim();
    const fullUrl = hash ? `${cleanBase}#${hash}` : cleanBase;
    modalEl.innerHTML =
      `<div class="modal">` +
      `<div class="panel-head"><h3 class="heading">${svg("share", 16)}<span>Share or Load Run Build</span></h3><button type="button" data-action="close-share" class="modal-close-btn">${svg("x", 16)}</button></div>` +
      (isGoogleSites
        ? `<div class="callout" data-tone="char google-sites-callout">Google Sites embed detected: links automatically target your public Google Sites page URL instead of the internal iframe host.</div>`
        : "") +
      `<div><label class="label label-sm" for="site-url">Hosted Page URL</label><input id="site-url" type="text" class="input mono input-site-url" value="${esc(state.publicSiteUrl)}" /></div>` +
      `<div><label class="label label-sm" for="share-url">Shareable Build Link</label><div class="row"><input id="share-url" type="text" readonly class="input mono input-share-url" value="${esc(fullUrl)}" /><button type="button" class="btn" data-variant="primary" data-action="copy-share">${svg("copy", 14)}<span>${state.copied ? "Copied!" : "Copy"}</span></button></div></div>` +
      `<div class="divider-top stack-sm"><label class="label label-sm m-0" for="import-input">Load Shared Build (Paste URL or #build=... Hash)</label><div class="row"><input id="import-input" type="text" class="input mono" placeholder="https://sites.google.com/...#build=..." value="${esc(state.importText)}" /><button type="button" class="btn" data-variant="amber" data-action="load-share">${svg("upload", 14)}<span>Load</span></button></div>${state.importError ? `<p class="import-error">${esc(state.importError)}</p>` : ""}</div>` +
      `</div>`;
  }
};

/** @param {string} charKey Character ID to show in the temporary preview. @param {number} index Position in the filtered list. */
const updateCharacterPreview = (charKey, index) => {
  state.charPreview = charKey;
  state.charHighlight = index;
  updateCharacterTrigger(charKey, true);
  appEl.querySelectorAll(".character-option").forEach((option) => {
    option.dataset.active = String(option.dataset.key === charKey);
  });
};

/** Highlight visible grid tiles that share an evolution recipe with the hovered tile. */
const updateSynergyHighlights = (tileEl) => {
  const partners = new Set(
    deriveSynergyItemIds(tileEl.dataset.tileId, state.universe),
  );
  appEl
    .querySelectorAll(".tile-synergy-highlight")
    .forEach((el) => el.classList.remove("tile-synergy-highlight"));
  appEl.querySelectorAll(".tile[data-tile-id]").forEach((el) => {
    if (partners.has(el.dataset.tileId))
      el.classList.add("tile-synergy-highlight");
  });
};

const clearSynergyHighlights = () => {
  appEl
    .querySelectorAll(".tile-synergy-highlight")
    .forEach((el) => el.classList.remove("tile-synergy-highlight"));
};

/* ==========================================================================
  6. DELEGATED EVENT LISTENERS
  ========================================================================== */
render();

const copyShareInput = async () => {
  const shareInput = document.getElementById("share-url");
  if (!shareInput || !(await copyShareUrl(shareInput.value))) return;
  state.copied = true;
  render();
  setTimeout(() => {
    state.copied = false;
    if (state.shareOpen) render();
  }, 2500);
};

const closeWeaponPicker = () => {
  const slot = state.weaponPickerFocusSlot;
  state.weaponPickerOpen = false;
  state.weaponPickerSlot = null;
  state.weaponPickerFocusSlot = null;
  state.weaponPickerGrant = null;
  render();
  if (slot !== null)
    appEl
      .querySelector(`#weapon-slots [data-slot="${slot}"]`)
      ?.focus({ preventScroll: true });
};

const closePassivePicker = () => {
  const slot = state.passivePickerSlot;
  state.passivePickerOpen = false;
  state.passivePickerSlot = null;
  render();
  if (slot !== null)
    appEl
      .querySelector(`#passive-slots [data-slot="${slot}"]`)
      ?.focus({ preventScroll: true });
};

const positionCharacterPicker = () => {
  const picker = document.getElementById("char-dropdown");
  const trigger = document.getElementById("char-trigger");
  if (!state.charOpen || !picker || !trigger) return;

  const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
  const left = Math.max(
    0,
    Math.min(trigger.getBoundingClientRect().right, viewportWidth),
  );
  picker.style.left = `${left}px`;
};

appEl.addEventListener("click", async (e) => {
  if (e.target.id === "weapon-picker-modal") {
    closeWeaponPicker();
    return;
  }
  if (e.target.id === "passive-picker-modal") {
    closePassivePicker();
    return;
  }
  if (e.target.id === "bitbox-modal") {
    state.bitboxOpen = false;
    render();
    return;
  }
  const target = e.target.closest("[data-action]");
  if (!target) return;
  const { action, val, name } = target.dataset;

  if (action === "switch-universe" && val !== state.universe) {
    state.universe = val;
    state.weaponPickerOpen = false;
    state.weaponPickerSlot = null;
    state.weaponPickerFocusSlot = null;
    state.weaponPickerGrant = null;
    state.passivePickerOpen = false;
    state.passivePickerSlot = null;
    state.charQuery = currentBuild().character
      ? (CHARACTERS[currentBuild().character] || {}).name || ""
      : "";
    state.charOpen = false;
    state.charPreview = null;
    render();
  } else if (action === "open-char") {
    state.charQuery = "";
    state.charPreview = currentBuild().character;
    state.charOpen = true;
    render();
    positionCharacterPicker();
    document
      .querySelector(".character-option[data-active='true']")
      ?.focus({ preventScroll: true });
  } else if (action === "reset-build") {
    state.builds[state.universe] = emptyBuild();
    state.charQuery = "";
    state.charOpen = false;
    state.charPreview = null;
    state.weaponPickerOpen = false;
    state.weaponPickerSlot = null;
    state.weaponPickerFocusSlot = null;
    state.weaponPickerGrant = null;
    state.passivePickerOpen = false;
    state.passivePickerSlot = null;
    state.weaponSelectionSearch = "";
    state.passiveSelectionSearch = "";
    render();
  } else if (action === "select-char") {
    const charKey = target.dataset.key || null;
    selectCharacter(charKey);
    render();
    document.getElementById("char-trigger")?.focus({ preventScroll: true });
  } else if (action === "open-weapon-picker") {
    state.weaponPickerFocusSlot = Number(target.dataset.slot);
    state.weaponPickerSlot = target.dataset.grantType
      ? null
      : Number(target.dataset.weaponIndex ?? target.dataset.slot);
    state.weaponPickerGrant = target.dataset.grantType || null;
    state.weaponPickerOpen = true;
    render();
    document.getElementById("weapon-search")?.focus({ preventScroll: true });
  } else if (action === "close-weapon-picker") {
    closeWeaponPicker();
  } else if (action === "clear-weapon-slot") {
    const weapon = currentBuild().weapons?.[state.weaponPickerSlot];
    if (weapon) toggleWeapon(weapon.name);
    closeWeaponPicker();
  } else if (
    action === "select-grant-weapon" ||
    action === "clear-grant-weapon"
  ) {
    const field = state.weaponPickerGrant === "base" ? "grantBase" : "grantEvo";
    updateBuild({ [field]: action === "select-grant-weapon" ? name : "" });
    closeWeaponPicker();
  } else if (action === "open-passive-picker") {
    state.passivePickerSlot = Number(target.dataset.slot);
    state.passivePickerOpen = true;
    render();
    document.getElementById("passive-search")?.focus({ preventScroll: true });
  } else if (action === "close-passive-picker") {
    closePassivePicker();
  } else if (action === "clear-passive-slot") {
    const passive = currentBuild().passives?.[state.passivePickerSlot];
    if (passive) togglePassive(passive);
    closePassivePicker();
  } else if (action === "toggle") {
    if (WEAPONS[name]) {
      toggleWeapon(name);
      if (state.weaponPickerOpen) closeWeaponPicker();
      else render();
    } else if (PASSIVES[name]) {
      togglePassive(name);
      if (state.passivePickerOpen) closePassivePicker();
      else render();
    }
  } else if (action === "open-bitbox") {
    state.bitboxOpen = true;
    render();
    document.getElementById("close-bitbox")?.focus({ preventScroll: true });
  } else if (action === "close-bitbox") {
    state.bitboxOpen = false;
    render();
    appEl.querySelector('[data-action="open-bitbox"]')?.focus({ preventScroll: true });
  } else if (action === "open-share") {
    state.importError = "";
    state.shareOpen = true;
    render();
    await copyShareInput();
  } else if (action === "close-share") {
    state.shareOpen = false;
    render();
  } else if (action === "copy-share") {
    await copyShareInput();
  } else if (action === "load-share") {
    const decoded = decodeBuildInput(state.importText);
    if (!decoded) {
      state.importError =
        "Invalid link or #build= code. Paste a full planner URL or #build=... hash.";
      render();
      return;
    }
    state.universe = decoded.universe;
    state.builds[decoded.universe] = decoded.build;
    state.charQuery = decoded.build.character
      ? (CHARACTERS[decoded.build.character] || {}).name || ""
      : "";
    state.importText = "";
    state.importError = "";
    state.shareOpen = false;
    state.charOpen = false;
    state.charPreview = null;
    render();
  }
});

appEl.addEventListener("change", (e) => {
  if (e.target.id === "stage-select") {
    selectMap(e.target.value || null);
    render();
  }
});

appEl.addEventListener("input", (e) => {
  const id = e.target.id;
  if (id === "char-input") {
    const selectionStart = e.target.selectionStart;
    state.charQuery = e.target.value;
    render();
    const charInput = document.getElementById("char-input");
    charInput?.focus({ preventScroll: true });
    if (typeof selectionStart === "number")
      charInput?.setSelectionRange(selectionStart, selectionStart);
    positionCharacterPicker();
  } else if (id === "weapon-search") {
    state.weaponSelectionSearch = e.target.value;
    render();
  } else if (id === "passive-search") {
    state.passiveSelectionSearch = e.target.value;
    render();
  } else if (id === "site-url") {
    state.publicSiteUrl = e.target.value;
    try {
      localStorage.setItem("ws_planner_site_url", e.target.value);
    } catch {}
    const hash = encodeBuildHash(state.universe, currentBuild());
    const cleanBase = (state.publicSiteUrl || CONFIG.URLS.DEFAULT_SITES)
      .split("#")[0]
      .trim();
    const shareInput = document.getElementById("share-url");
    if (shareInput)
      shareInput.value = hash ? `${cleanBase}#${hash}` : cleanBase;
  } else if (id === "import-input") {
    state.importText = e.target.value;
    state.importError = "";
  }
});

appEl.addEventListener("focusin", (e) => {
  const option = e.target.closest(".character-option");
  if (option) {
    updateCharacterPreview(option.dataset.key, Number(option.dataset.idx));
  } else if (e.target.id === "share-url") {
    e.target.select();
  }
});

appEl.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && state.weaponPickerOpen) {
    e.preventDefault();
    closeWeaponPicker();
    return;
  }
  if (e.key === "Escape" && state.passivePickerOpen) {
    e.preventDefault();
    closePassivePicker();
    return;
  }
  if (e.key === "Escape" && state.bitboxOpen) {
    state.bitboxOpen = false;
    render();
    appEl.querySelector('[data-action="open-bitbox"]')?.focus({ preventScroll: true });
    return;
  }
  if (e.key === "Escape" && state.charOpen) {
    e.preventDefault();
    state.charOpen = false;
    state.charPreview = null;
    render();
    document.getElementById("char-trigger")?.focus({ preventScroll: true });
    return;
  }
  const option = e.target.closest(".character-option");
  if (!state.charOpen || !option) return;
  const options = [...appEl.querySelectorAll(".character-option")];
  const index = options.indexOf(option);
  const grid = option.parentElement;
  const templateColumns = grid
    ? window.getComputedStyle(grid).gridTemplateColumns.trim()
    : "";
  const columnCount =
    templateColumns && templateColumns !== "none"
      ? templateColumns.split(/\s+/).length
      : 4;
  let nextIndex = index;
  if (e.key === "ArrowRight") nextIndex = (index + 1) % options.length;
  else if (e.key === "ArrowLeft")
    nextIndex = (index - 1 + options.length) % options.length;
  else if (e.key === "ArrowDown")
    nextIndex = (index + columnCount) % options.length;
  else if (e.key === "ArrowUp")
    nextIndex = (index - columnCount + options.length) % options.length;
  else if (e.key === "Home") nextIndex = 0;
  else if (e.key === "End") nextIndex = options.length - 1;
  if (nextIndex !== index) {
    e.preventDefault();
    const nextOption = options[nextIndex];
    updateCharacterPreview(nextOption.dataset.key, Number(nextOption.dataset.idx));
    nextOption.focus({ preventScroll: true });
    nextOption.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }
});

appEl.addEventListener("mouseover", (e) => {
  const tileEl = e.target.closest("[data-tile-id]");
  if (tileEl) {
    if (tileEl.closest("#bitbox-modal")) return;
    if (!tileEl.contains(e.relatedTarget)) updateSynergyHighlights(tileEl);
    return;
  }
  const charOption = e.target.closest(".character-option");
  if (charOption && !charOption.contains(e.relatedTarget)) {
    updateCharacterPreview(
      charOption.dataset.key,
      Number(charOption.dataset.idx),
    );
  }
});

appEl.addEventListener("mouseout", (e) => {
  const tileEl = e.target.closest("[data-tile-id]");
  if (
    tileEl &&
    !tileEl.closest("#bitbox-modal") &&
    !tileEl.contains(e.relatedTarget)
  ) {
    clearSynergyHighlights();
  }
});

document.addEventListener("mousedown", (e) => {
  if (state.charOpen && !e.target.closest("#char-box")) {
    state.charOpen = false;
    state.charPreview = null;
    render();
  }
});

window.addEventListener("resize", positionCharacterPicker);
window.addEventListener("scroll", positionCharacterPicker, true);

window.addEventListener("hashchange", () => {
  const decoded = decodeBuildInput(location.hash);
  if (decoded) {
    state.universe = decoded.universe;
    state.builds[decoded.universe] = decoded.build;
    state.charQuery = decoded.build.character
      ? (CHARACTERS[decoded.build.character] || {}).name || ""
      : "";
    state.charOpen = false;
    state.charPreview = null;
    render();
  }
});
