import { PASSIVES, STAGES, Utils, WEAPONS } from "./core.js";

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

const renderStageCallout = (stage) => {
  const callout = document.getElementById("stage-callout");
  if (!callout) return;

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
        ? `<p class="meta meta-tight">Free ground pickups</p><div class="row-wrap stage-pickups">${stageItems.map(renderSprite).join("")}</div>`
        : `<p class="meta meta-tight">No free ground pickups.</p>`) +
      (stage.note
        ? `<p class="meta meta-tight">${Utils.esc(stage.note)}</p>`
        : "") +
      `</div>`
    : "";
};

const ensureStylesheet = (href) => {
  if (
    [...document.querySelectorAll('link[rel="stylesheet"]')].some(
      (link) => link.getAttribute("href") === href,
    )
  ) {
    return;
  }

  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = href;
  document.head.append(link);
};

const ensurePickerMarkup = (app, stageSelect) => {
  if (document.getElementById("stage-trigger")) return;

  stageSelect.classList.add("stage-select-source");
  stageSelect.setAttribute("aria-hidden", "true");
  stageSelect.tabIndex = -1;

  const label = document.querySelector('label[for="stage-select"]');
  if (label) label.htmlFor = "stage-trigger";

  const trigger = document.createElement("button");
  trigger.id = "stage-trigger";
  trigger.type = "button";
  trigger.className = "stage-trigger";
  trigger.setAttribute("aria-haspopup", "dialog");
  trigger.setAttribute("aria-controls", "stage-picker-modal");
  trigger.setAttribute("aria-expanded", "false");
  trigger.innerHTML =
    '<span id="stage-art" class="stage-art" aria-hidden="true"></span>' +
    '<span id="stage-trigger-name" class="stage-trigger-name">Select Stage</span>' +
    '<span class="stage-trigger-cue" aria-hidden="true">⌄</span>';
  stageSelect.insertAdjacentElement("afterend", trigger);

  const modal = document.createElement("div");
  modal.id = "stage-picker-modal";
  modal.className = "modal-backdrop";
  modal.hidden = true;
  modal.innerHTML =
    '<section class="modal stage-picker-dialog" role="dialog" aria-modal="true" aria-label="Stage selection">' +
    '<div id="stage-picker-options" class="stage-picker-options" role="group" aria-label="Available stages"></div>' +
    "</section>";
  app.append(modal);
};

export const initializeMissionPicker = () => {
  const app = document.getElementById("app");
  const stageSelect = document.getElementById("stage-select");
  if (!app || !stageSelect) return;

  ensureStylesheet("css/mission-art.css");
  ensureStylesheet("css/mission-picker.css");
  ensurePickerMarkup(app, stageSelect);

  const trigger = document.getElementById("stage-trigger");
  const triggerName = document.getElementById("stage-trigger-name");
  const stageArt = document.getElementById("stage-art");
  const modal = document.getElementById("stage-picker-modal");
  const options = document.getElementById("stage-picker-options");

  if (!trigger || !triggerName || !stageArt || !modal || !options) {
    return;
  }

  let open = false;
  let currentUniverse = app.dataset.universe;

  const getDefaultMission = () =>
    app.dataset.universe === "aos" ? "0aos" : "040k";
  const getSelectedStage = () => {
    const stage = STAGES[stageSelect.value];
    return stage?.universe === app.dataset.universe ? stage : null;
  };

  const renderOptions = () => {
    const universe = app.dataset.universe;
    const stageOptions = [
      { key: "", name: "No Stage Selected" },
      ...Object.entries(STAGES)
        .filter(([, stage]) => stage.universe === universe)
        .map(([key, stage]) => ({ key, name: stage.name })),
    ];

    options.replaceChildren(
      ...stageOptions.map(({ key, name }) => {
        const option = document.createElement("button");
        const mission = key || getDefaultMission();
        const selected = key === stageSelect.value;
        const label = document.createElement("span");

        option.type = "button";
        option.className = `stage-option mission-${mission}`;
        option.dataset.key = key;
        option.dataset.selected = String(selected);
        option.setAttribute("aria-pressed", String(selected));
        option.setAttribute("aria-label", name);
        label.className = "stage-option-name";
        label.textContent = name;
        option.append(label);
        return option;
      }),
    );
  };

  const syncTrigger = () => {
    const selectedStage = getSelectedStage();
    const mission = selectedStage ? stageSelect.value : getDefaultMission();

    stageArt.className = `stage-art mission-${mission}`;
    triggerName.textContent = selectedStage?.name || "Select Stage";
    trigger.setAttribute(
      "aria-label",
      selectedStage
        ? `${selectedStage.name}. Open stage selection.`
        : "Select Stage. Open stage selection.",
    );

    if (open) renderOptions();
  };

  const positionPicker = () => {
    const picker = modal.querySelector(".stage-picker-dialog");
    if (!open || !picker) return;

    const viewportWidth =
      document.documentElement.clientWidth || window.innerWidth;
    const left = Math.max(
      0,
      Math.min(trigger.getBoundingClientRect().right, viewportWidth),
    );
    picker.style.setProperty("--stage-picker-left", `${left}px`);
  };

  const closePicker = (restoreFocus = true) => {
    open = false;
    modal.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    syncTrigger();
    renderStageCallout(getSelectedStage());
    if (restoreFocus) trigger.focus({ preventScroll: true });
  };

  const openPicker = () => {
    open = true;
    renderOptions();
    modal.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    positionPicker();
    (
      options.querySelector('[aria-pressed="true"]') ||
      options.firstElementChild
    )?.focus({ preventScroll: true });
  };

  trigger.addEventListener("click", () => {
    if (open) closePicker();
    else openPicker();
  });

  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      closePicker();
      return;
    }

    const option = event.target.closest(".stage-option");
    if (!option) return;

    stageSelect.value = option.dataset.key;
    stageSelect.dispatchEvent(new Event("change", { bubbles: true }));
    closePicker();
  });

  const previewOption = (event) => {
    const option = event.target.closest(".stage-option");
    if (!option) return;
    renderStageCallout(option?.dataset.key ? STAGES[option.dataset.key] : null);
  };

  options.addEventListener("focusin", previewOption);
  options.addEventListener("mouseover", (event) => {
    const option = event.target.closest(".stage-option");
    if (option && !option.contains(event.relatedTarget)) previewOption(event);
  });
  stageSelect.addEventListener("change", syncTrigger);
  app.addEventListener("click", (event) => {
    const action = event.target.closest("[data-action]")?.dataset.action;
    if (["load-share", "reset-build", "switch-universe"].includes(action)) {
      if (currentUniverse !== app.dataset.universe) {
        currentUniverse = app.dataset.universe;
        closePicker(false);
      }
      syncTrigger();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (open && event.key === "Escape") {
      event.preventDefault();
      closePicker();
    }
  });
  window.addEventListener("resize", positionPicker);
  window.addEventListener("scroll", positionPicker, true);

  const observer = new MutationObserver(() => {
    if (currentUniverse !== app.dataset.universe) {
      currentUniverse = app.dataset.universe;
      closePicker(false);
    }
    syncTrigger();
  });
  observer.observe(app, {
    attributes: true,
    attributeFilter: ["data-universe"],
  });
  observer.observe(stageSelect, { childList: true });

  syncTrigger();
};

initializeMissionPicker();
