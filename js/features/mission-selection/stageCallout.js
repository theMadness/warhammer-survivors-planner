import { PASSIVES, STAGES, Utils, WEAPONS } from "../../core.js";

const renderSprite = (id) => {
  const assetType = WEAPONS[id] ? "weapons" : PASSIVES[id] ? "passives" : null;
  return assetType
    ? `<span role="img" aria-label="${Utils.esc(Utils.resolveName(id))}" class="sprite-icon item-${id}"></span>`
    : `<span class="mono sprite-fallback">${Utils.esc(
        Utils.resolveName(id)
          .split(/[\s&-]+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((part) => part[0].toUpperCase())
          .join(""),
      )}</span>`;
};

/** @param {object|null} stage Stage whose details, pickups, and note should be shown. */
export const renderStageCallout = (stage) => {
  const callout = document.getElementById("stage-callout");
  if (!callout) return;

  const stageItems = stage ? stage.weapons.concat(stage.passives) : [];
  const singleRowPickups = stage === STAGES.dwt || stage === STAGES.gnw;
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

  callout.innerHTML = stage
    ? `<div class="callout" data-tone="stage">` +
      (details
        ? `<p class="meta meta-tight">${Utils.esc(details.stageNumber)} · ${Math.round(details.timeLimit / 60)} min</p>` +
          (details.description
            ? `<p class="meta meta-tight">${Utils.esc(details.description)}</p>`
            : "") +
          (details.tips
            ? `<p class="meta meta-tight">${Utils.esc(details.tips)}</p>`
            : "") +
          (details.hyperTips
            ? `<p class="meta meta-tight">Hyper: ${Utils.esc(details.hyperTips)}</p>`
            : "") +
          (modifiers.length
            ? `<p class="meta meta-tight">${modifiers.map(Utils.esc).join(" · ")}</p>`
            : "")
        : "") +
      (stageItems.length
        ? `<p class="meta meta-tight">Free ground pickups</p><div class="row-wrap stage-pickups${singleRowPickups ? " stage-pickups--single-row" : ""}">${stageItems.map(renderSprite).join("")}</div>`
        : `<p class="meta meta-tight">No free ground pickups.</p>`) +
      (stage.note
        ? `<p class="meta meta-tight">${Utils.esc(stage.note)}</p>`
        : "") +
      `</div>`
    : "";
};