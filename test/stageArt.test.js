import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("stage artwork", () => {
  it("uses CSS mission-art classes in the dialog selector", async () => {
    const html = await readFile("index.html", "utf8");
    const missionArtCss = (
      await readFile("css/features/mission-selection/mission-art.css", "utf8")
    ).replace(/\r\n/g, "\n");
    const missionPickerCss = await readFile(
      "css/features/mission-selection/mission-picker.css",
      "utf8",
    );
    expect(html).toContain('src="js/main.js"');
    localStorage.clear();
    document.open();
    document.write(html);
    document.close();
    await import("../js/app.js?stage-art");
    await import("../js/features/mission-selection/missionPicker.js?stage-art");
    expect(document.querySelector('link[href="css/main.css"]')).not.toBeNull();
    expect(document.querySelectorAll('link[rel="stylesheet"]')).toHaveLength(1);

    const stageTrigger = document.getElementById("stage-trigger");
    const stageArt = stageTrigger.querySelector("#stage-art");
    expect(stageArt.tagName).toBe("SPAN");
    expect(stageArt.classList.contains("mission-040k")).toBe(true);
    expect(stageArt.hidden).toBe(false);
    expect(stageTrigger.querySelector(".stage-trigger-cue")).toBeNull();
    expect(stageTrigger.getAttribute("aria-haspopup")).toBe("dialog");
    expect(stageTrigger.textContent).not.toContain("Optional");
    expect(stageTrigger.getAttribute("aria-label")).not.toContain("Optional");
    expect(missionArtCss).toContain(
      '.mission-040k {\n  --mission-image: url("../../../i/mission/040k.webp");',
    );
    expect(missionPickerCss).toContain("background-size: auto 100%;");
    expect(missionPickerCss).toMatch(
      /\.stage-trigger\s*\{[^}]*isolation:\s*isolate;/s,
    );
    expect(missionPickerCss).toMatch(/\.stage-art\s*\{[^}]*z-index:\s*0;/s);
    expect(missionPickerCss).toMatch(
      /\.stage-art\s*\{[^}]*filter:\s*brightness\(0\.55\);/s,
    );
    expect(missionPickerCss).toMatch(
      /\.stage-trigger::before\s*\{[^}]*z-index:\s*2;/s,
    );
    expect(missionPickerCss).toMatch(
      /\.stage-trigger-name\s*\{[^}]*z-index:\s*3;/s,
    );
    expect(missionPickerCss).toContain(
      "--stage-overlay-strong: color-mix(in srgb, var(--accent-1) 20%, transparent);",
    );
    expect(missionPickerCss).toContain(
      "--stage-overlay-soft: color-mix(in srgb, var(--accent-1) 4%, transparent);",
    );
    expect(missionPickerCss).toMatch(
      /\.modal\.stage-picker-dialog\s*\{[^}]*top:\s*0;[^}]*bottom:\s*0;[^}]*max-height:\s*none;[^}]*transform:\s*none;/s,
    );

    const stageModal = document.getElementById("stage-picker-modal");
    const stageDialog = stageModal.querySelector(".stage-picker-dialog");
    expect(stageDialog.getAttribute("aria-label")).toBe("Stage selection");
    expect(stageDialog.querySelector(".selection-modal-head")).toBeNull();
    expect(stageDialog.querySelector(".modal-close-btn")).toBeNull();
    stageTrigger.getBoundingClientRect = () => ({ right: 320 });
    stageTrigger.click();
    expect(stageModal.hidden).toBe(false);
    expect(
      stageModal
        .querySelector(".stage-picker-dialog")
        .style.getPropertyValue("--stage-picker-left"),
    ).toBe("320px");
    stageTrigger.getBoundingClientRect = () => ({ right: 480 });
    window.dispatchEvent(new Event("resize"));
    expect(
      stageModal
        .querySelector(".stage-picker-dialog")
        .style.getPropertyValue("--stage-picker-left"),
    ).toBe("480px");

    stageTrigger.getBoundingClientRect = () => ({ right: 560 });
    window.dispatchEvent(new Event("scroll"));
    expect(
      stageModal
        .querySelector(".stage-picker-dialog")
        .style.getPropertyValue("--stage-picker-left"),
    ).toBe("560px");

    document.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(stageModal.hidden).toBe(true);
    expect(document.activeElement).toBe(stageTrigger);
    stageTrigger.click();
    expect(stageModal.hidden).toBe(false);

    const noStageOption = stageModal.querySelector('[data-key=""]');
    expect(noStageOption.querySelector(".null-selection-icon")).toBeNull();
    const stageOption = stageModal.querySelector('[data-key="ib"]');
    expect(stageOption.classList.contains("mission-ib")).toBe(true);
    expect(stageOption.querySelector("img")).toBeNull();
    expect(stageOption.querySelector(".stage-option-items")).toBeNull();
    expect(stageOption.querySelector(".sprite-icon")).toBeNull();
    expect(stageOption.getAttribute("aria-label")).not.toContain(
      "ground pickups",
    );
    expect(stageTrigger.textContent).toContain("Select Stage");
    stageOption.focus();
    expect(
      [
        ...document.querySelectorAll(
          "#stage-callout .stage-pickups .sprite-icon",
        ),
      ].map((icon) =>
        [...icon.classList].find((name) => name.startsWith("item-")),
      ),
    ).toEqual(["item-no", "item-hg", "item-mt"]);
    stageOption.dispatchEvent(
      new MouseEvent("mouseover", { bubbles: true, relatedTarget: null }),
    );
    expect(
      [
        ...document.querySelectorAll(
          "#stage-callout .stage-pickups .sprite-icon",
        ),
      ].map((icon) =>
        [...icon.classList].find((name) => name.startsWith("item-")),
      ),
    ).toEqual(["item-no", "item-hg", "item-mt"]);
    stageOption.click();
    expect(stageArt.classList.contains("mission-ib")).toBe(true);
    expect(missionArtCss).toContain(
      '.mission-ib {\n  --mission-image: url("../../../i/mission/ib.webp");',
    );
    expect(stageTrigger.textContent).toContain("Imperial Bastion");
    expect(stageModal.hidden).toBe(true);
    expect(document.getElementById("stage-callout").textContent).toContain(
      "Free ground pickups",
    );

    const selectedPickupClasses = [
      ...document.querySelectorAll(
        "#stage-callout .stage-pickups .sprite-icon",
      ),
    ].map((icon) =>
      [...icon.classList].find((name) => name.startsWith("item-")),
    );
    stageTrigger.click();
    const previewOption = [
      ...stageModal.querySelectorAll(".stage-option"),
    ].find((option) => option.dataset.key && option.dataset.key !== "ib");
    previewOption.dispatchEvent(
      new MouseEvent("mouseover", { bubbles: true, relatedTarget: null }),
    );
    stageModal.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    expect(stageModal.hidden).toBe(true);
    expect(
      [
        ...document.querySelectorAll(
          "#stage-callout .stage-pickups .sprite-icon",
        ),
      ].map((icon) =>
        [...icon.classList].find((name) => name.startsWith("item-")),
      ),
    ).toEqual(selectedPickupClasses);

    stageTrigger.click();
    const desertWastelandOption = stageModal.querySelector('[data-key="dwt"]');
    desertWastelandOption.dispatchEvent(
      new MouseEvent("mouseover", { bubbles: true, relatedTarget: null }),
    );
    const stageCalloutText =
      document.getElementById("stage-callout").textContent;
    expect(stageCalloutText).toContain("Challenge");
    expect(stageCalloutText).toContain("No healing items can be found here.");
    expect(stageCalloutText).toContain(
      "No health drops. Enemies get stronger and faster over time.",
    );
    expect(stageCalloutText).toContain("25 min");
    expect(stageCalloutText).toContain("Enemy speed +25%");
    expect(stageCalloutText).toContain("Gold +25%");
    stageModal.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    expect(stageModal.hidden).toBe(true);

    document
      .querySelector('[data-action="switch-universe"][data-val="aos"]')
      .click();
    expect(stageArt.hidden).toBe(false);
    expect(stageArt.classList.contains("mission-0aos")).toBe(true);
    stageTrigger.click();
    expect(stageModal.hidden).toBe(false);
    const greatParchOption = stageModal.querySelector('[data-key="tgp"]');
    expect(greatParchOption).not.toBeNull();
    expect(greatParchOption.classList.contains("mission-tgp")).toBe(true);
    stageModal
      .querySelector('[data-key="ttc"]')
      .dispatchEvent(
        new MouseEvent("mouseover", { bubbles: true, relatedTarget: null }),
      );
    const twinTailedCityText =
      document.getElementById("stage-callout").textContent;
    expect(twinTailedCityText).toContain("Stage 5");
    expect(twinTailedCityText).toContain(
      "The Twin-Tailed City is centered around the Stormrift Realmgate",
    );
    expect(twinTailedCityText).toContain(
      "Travel by Realmgate between Aqshan and Ghyran",
    );
    expect(twinTailedCityText).toContain("Enemy speed +40%");
    expect(twinTailedCityText).toContain("Gold +40%");
    expect(stageArt.classList.contains("mission-0aos")).toBe(true);
    stageModal.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    stageTrigger.click();
    stageModal.querySelector('[data-key="tgp"]').click();
    expect(stageArt.classList.contains("mission-tgp")).toBe(true);
    expect(stageArt.hidden).toBe(false);
  });

  it("maps AoS mission artwork classes to existing images", async () => {
    const missionArtCss = (
      await readFile("css/features/mission-selection/mission-art.css", "utf8")
    ).replace(/\r\n/g, "\n");

    for (const id of [
      "0aos",
      "tgp",
      "ssp",
      "bws",
      "ue",
      "ttc",
      "gnw",
      "htaos",
      "nec",
    ]) {
      expect(missionArtCss).toContain(
        `.mission-${id} {\n  --mission-image: url("../../../i/mission/${id}.webp");`,
      );
      expect(existsSync(`i/mission/${id}.webp`)).toBe(true);
      expect(
        existsSync(
          `css/features/mission-selection/../../../i/mission/${id}.webp`,
        ),
      ).toBe(true);
    }
  });

  it("keeps stage-option text readable on hover", async () => {
    const pickerCss = await readFile(
      "css/features/mission-selection/mission-picker.css",
      "utf8",
    );
    expect(pickerCss).toMatch(
      /\.stage-option:hover\s*\{[^}]*background-color:\s*transparent;[^}]*color:\s*var\(--zinc-100\);/s,
    );
  });

  it("fills the stage dialog with scrollable stage options", async () => {
    const pickerCss = await readFile(
      "css/features/mission-selection/mission-picker.css",
      "utf8",
    );
    expect(pickerCss).toMatch(
      /\.stage-picker-options\s*\{[^}]*flex:\s*1 1 auto;[^}]*min-height:\s*0;[^}]*max-height:\s*none;[^}]*overflow-y:\s*auto;/s,
    );
  });

  it("caps the stage dialog width at 565px", async () => {
    const pickerCss = await readFile(
      "css/features/mission-selection/mission-picker.css",
      "utf8",
    );
    expect(pickerCss).toMatch(
      /\.modal\.stage-picker-dialog\s*\{[^}]*width:\s*min\(565px,/s,
    );
    expect(pickerCss).toMatch(
      /\.modal\.stage-picker-dialog\s*\{[^}]*max-width:\s*min\(94vw,\s*565px\);/s,
    );
  });

  it("does not dim or blur the page behind the stage picker", async () => {
    const pickerCss = await readFile(
      "css/features/mission-selection/mission-picker.css",
      "utf8",
    );
    expect(pickerCss).toMatch(
      /#stage-picker-modal\s*\{[^}]*background:\s*transparent;[^}]*backdrop-filter:\s*none;/s,
    );
  });

  it("removes picker pickup styling and highlights the selected stage", async () => {
    const pickerCss = await readFile(
      "css/features/mission-selection/mission-picker.css",
      "utf8",
    );
    expect(pickerCss).not.toMatch(/\.stage-option-items/);
    expect(pickerCss).toMatch(
      /\.stage-option\[data-selected="true"\]\s*\{[^}]*color:\s*var\(--accent-1\);/s,
    );
  });

  it("paints stage artwork beneath the border image", async () => {
    const pickerCss = await readFile(
      "css/features/mission-selection/mission-picker.css",
      "utf8",
    );
    const tileFrameCss = await readFile("css/tile-frame-art.css", "utf8");
    expect(pickerCss).toMatch(
      /\.stage-option\s*\{[^}]*background-image:[^}]*var\(--mission-image, none\);/s,
    );
    expect(pickerCss).not.toMatch(/\.stage-option::before\s*\{/);
    expect(tileFrameCss).toMatch(
      /\.stage-option:active:not\(\[data-selected="true"\]\),[\s\S]*?\.stage-trigger:active::before\s*\{[^}]*border-image-source:\s*var\(--select-frame-active\);/s,
    );
    expect(tileFrameCss).toMatch(
      /\[data-universe="40k"\]\s*\{[^}]*--select-frame-active:\s*url\("\.\.\/i\/tile\/40k\/select-active\.webp"\);/s,
    );
  });
});
