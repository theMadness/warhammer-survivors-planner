import { CHARACTERS, getFilteredChars, Utils } from "../../core.js";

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

const esc = Utils.esc;

export const computeCharacterGridLayout = ({
  width,
  height,
  count,
  gap = 8,
  minSize = 72,
  maxSize = 140,
}) => {
  const optionCount = Math.max(1, Math.floor(count));
  const maxColumns = Math.min(
    optionCount,
    Math.max(1, Math.floor((Math.max(0, width) + gap) / (minSize + gap))),
  );
  let bestSize = 0;
  let bestColumns = 1;

  for (let columns = 1; columns <= maxColumns; columns += 1) {
    const rows = Math.ceil(optionCount / columns);
    const tileWidth = (width - gap * (columns - 1)) / columns;
    const tileHeight = (height - gap * (rows - 1)) / rows;
    const size = Math.max(0, Math.min(maxSize, tileWidth, tileHeight));

    if (size > bestSize || (size === bestSize && columns > bestColumns)) {
      bestSize = size;
      bestColumns = columns;
    }
  }

  return {
    columns: bestColumns,
    size: Math.max(minSize, Math.floor(bestSize)),
  };
};

const getCharacterArtKeys = (charKey) =>
  CHARACTER_ART_PAIRS[charKey] ||
  (CHARACTER_ART_CLASSES[charKey] ? [charKey] : []);

const renderCharacterArtParts = (charKey, artClass) =>
  getCharacterArtKeys(charKey)
    .map((key) => `<span class="${artClass} char-${key}"></span>`)
    .join("");

export const renderCharacterSummary = (charKey, spriteHtml, universe) => {
  const character = charKey ? CHARACTERS[charKey] || null : null;
  if (!character) {
    const emptyPortraitKey = universe === "aos" ? "nbt" : "mc";
    return (
      `<span class="character-profile">` +
      `<span class="character-profile-portrait character-profile-empty" aria-hidden="true"><span class="character-art-portrait char-${emptyPortraitKey}"></span></span>` +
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
  const portrait =
    artKeys.length > 1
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

export const renderCharacterPicker = ({
  universe,
  query,
  selectedCharacter,
  preview,
  highlight,
  spriteHtml,
}) => {
  const list = getFilteredChars(universe, query, selectedCharacter);
  let previewKey = preview;
  let highlightIndex = highlight;

  if (!list.some(([key]) => key === previewKey)) {
    const selectedIndex = list.findIndex(([key]) => key === selectedCharacter);
    highlightIndex = selectedIndex >= 0 ? selectedIndex + 1 : 0;
    previewKey = selectedIndex >= 0 ? list[selectedIndex][0] : null;
  } else {
    highlightIndex = previewKey
      ? list.findIndex(([key]) => key === previewKey) + 1
      : 0;
  }

  const options = list
    .map(([key, character], idx) => {
      const weapons = character.weapons || [];
      const weaponNames = weapons.map((id) => Utils.resolveName(id));
      const charName = `${character.name}${character.alt ? " (Alt Skin)" : ""}`;
      const description = character.passive
        ? `${charName}. ${character.passive}`
        : `${charName}. Ability not documented.`;
      const artKeys = getCharacterArtKeys(key);
      const portraitMarkup =
        artKeys.length > 1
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
        `<button type="button" class="character-option" data-action="select-char" data-key="${esc(key)}" data-idx="${idx + 1}" data-selected="${key === selectedCharacter}" data-active="${idx + 1 === highlightIndex}" aria-pressed="${key === selectedCharacter}" aria-label="${esc(`${description} ${weaponHint}Click to select.`)}">` +
        weaponMarkup +
        portraitMarkup +
        `<span class="sr-only character-option-name">${esc(charName)}</span>` +
        `</button>`
      );
    })
    .join("");

  return {
    preview: previewKey,
    highlight: highlightIndex,
    markup:
      `<div class="char-picker-panel" role="dialog" aria-labelledby="char-picker-title">` +
      `<span id="char-picker-title" class="sr-only">Choose a survivor</span>` +
      `<div class="char-picker-layout">` +
      `<label class="sr-only" for="char-input">Search survivors</label>` +
      `<input id="char-input" type="search" class="input char-picker-search" placeholder="Find a survivor..." value="${esc(query)}" autocomplete="off" />` +
      `<div class="char-picker-options" role="group" aria-label="Survivors">` +
      `<button type="button" class="character-option character-option-none" data-action="select-char" data-key="" data-idx="0" data-selected="${!selectedCharacter}" data-active="${highlightIndex === 0}" aria-pressed="${!selectedCharacter}" aria-label="No character. Click to clear the selection."><span class="null-selection-icon" aria-hidden="true"></span></button>` +
      (list.length
        ? options
        : `<div class="char-picker-empty">No survivors match “${esc(query)}”.</div>`) +
      `</div>` +
      `</div>` +
      `</div>`,
  };
};
