import { STAGES } from "../../core.js";
import { createPickerController } from "../pickerController.js";
import { renderStageCallout } from "./stageCallout.js";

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
    '<span id="stage-trigger-name" class="stage-trigger-name">Select Stage</span>';
  stageSelect.insertAdjacentElement("afterend", trigger);

  const modal = document.createElement("div");
  modal.id = "stage-picker-modal";
  modal.className = "modal-backdrop";
  modal.hidden = true;
  modal.innerHTML =
    '<section class="modal picker-dialog stage-picker-dialog" role="dialog" aria-modal="true" aria-label="Stage selection">' +
    '<div id="stage-picker-options" class="stage-picker-options" role="group" aria-label="Available stages"></div>' +
    "</section>";
  app.append(modal);
};

const initializeMissionPicker = () => {
  const app = document.getElementById("app");
  const stageSelect = document.getElementById("stage-select");
  if (!app || !stageSelect) return;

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
        if (!key) {
          option.classList.add("stage-option-none");
        }
        label.className = "stage-option-name";
        label.textContent = name;
        option.append(label);
        return option;
      }),
    );
  };

  const renderTrigger = (stage, key) => {
    const mission = stage ? key : getDefaultMission();

    stageArt.className = `stage-art mission-${mission}`;
    triggerName.textContent = stage?.name || "Select Stage";
    trigger.setAttribute(
      "aria-label",
      stage
        ? `${stage.name}. Open stage selection.`
        : "Select Stage. Open stage selection.",
    );
  };

  const syncTrigger = () => {
    renderTrigger(getSelectedStage(), stageSelect.value);
    if (open) renderOptions();
  };

  const closePicker = ({ restoreFocus = true } = {}) => {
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
    pickerController.position();
    (
      options.querySelector('[aria-pressed="true"]') ||
      options.firstElementChild
    )?.focus({ preventScroll: true });
  };

  const pickerController = createPickerController({
    trigger,
    picker: modal.querySelector(".stage-picker-dialog"),
    isOpen: () => open,
    onOpen: openPicker,
    onClose: closePicker,
    positionInDocument: true,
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
    const key = option.dataset.key;
    const stage = key ? STAGES[key] : null;
    renderTrigger(stage, key);
    renderStageCallout(stage);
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
        closePicker({ restoreFocus: false });
      }
      syncTrigger();
    }
  });
  const observer = new MutationObserver(() => {
    if (currentUniverse !== app.dataset.universe) {
      currentUniverse = app.dataset.universe;
      closePicker({ restoreFocus: false });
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
