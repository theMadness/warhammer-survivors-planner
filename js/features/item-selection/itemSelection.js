import { deriveItemTileData, PASSIVES, Utils, WEAPONS } from "../../core.js";

const esc = Utils.esc;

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

export const renderSelectionOption = ({
  type,
  id,
  bossIds = new Set(),
  buildAnalysis,
  spriteHtml,
}) => {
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
