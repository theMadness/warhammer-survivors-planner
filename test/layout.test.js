import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("build layout", () => {
  it("keeps mission deployment and loadout selection in one left panel", async () => {
    const html = await readFile("index.html", "utf8");
    document.open();
    document.write(html);
    document.close();

    const leftColumn = document.querySelector(".col-left");
    const leftPanel = leftColumn?.querySelector(":scope > .panel");
    expect(leftColumn?.querySelectorAll(":scope > .panel")).toHaveLength(1);
    expect(leftPanel?.querySelector(".selection-panel")).toBeNull();
    expect(leftPanel?.textContent).toContain("Mission Deployment");
    expect(leftPanel?.textContent).not.toContain("Loadout Selection");
  });

  it("places weapons and passives in adjacent 3-by-2 grids without left-panel dividers", async () => {
    const html = await readFile("index.html", "utf8");
    const stylesheet = await readFile(
      "css/features/item-selection/item-picker.css",
      "utf8",
    );
    document.open();
    document.write(html);
    document.close();

    const leftPanel = document.querySelector(".col-left > .panel");
    const loadout = leftPanel?.querySelector(".loadout-slots");
    expect(loadout).not.toBeNull();
    expect(loadout?.querySelectorAll(":scope > .selection-group")).toHaveLength(
      2,
    );
    expect(
      loadout?.querySelector(":scope > .selection-group #weapon-slots"),
    ).not.toBeNull();
    expect(
      loadout?.querySelector(":scope > .selection-group #passive-slots"),
    ).not.toBeNull();
    expect(leftPanel?.querySelectorAll(".divider-top")).toHaveLength(1);
    expect(stylesheet).toMatch(
      /\.loadout-slots\s*\{[^}]*display:\s*grid\s*;[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)\s*;/s,
    );
    expect(stylesheet).toMatch(
      /\.weapon-slots,\s*\.passive-slots\s*\{[^}]*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)\s*;/s,
    );
    expect(stylesheet).toMatch(
      /\.weapon-slots,\s*\.passive-slots\s*\{[^}]*max-width:\s*12rem\s*;[^}]*margin-inline:\s*auto\s*;/s,
    );
    expect(stylesheet).toMatch(
      /\.col-left\s*>\s*\.panel\s*>\s*\.panel-head\s*\{[^}]*border-bottom:\s*0\s*;/s,
    );
    expect(stylesheet).toMatch(
      /\.col-left\s*>\s*\.panel\s*>\s*\.divider-top\s*\{[^}]*border-top:\s*0\s*;/s,
    );
  });

  it("uses the frameborder image with a filled, auto-sized repeating border on the 40K left panel", async () => {
    const stylesheet = await readFile("css/styles.css", "utf8");
    expect(stylesheet).toMatch(
      /\[data-universe="40k"\]\s+\.col-left\s*>\s*\.panel\s*\{[^}]*border-image-source:\s*url\("\.\.\/i\/tile\/40k\/frameborder\.webp"\)\s*;[^}]*border-image-slice:\s*96\s+95\s+fill\s*;[^}]*border-image-width:\s*auto\s*;[^}]*border-image-repeat:\s*repeat\s*;/s,
    );
  });

  it("removes the frame, padding, and background from the right column summary", async () => {
    const html = await readFile("index.html", "utf8");
    const stylesheet = await readFile("css/styles.css", "utf8");
    document.open();
    document.write(html);
    document.close();

    expect(document.querySelector(".col-right > .summary-panel")).not.toBeNull();
    expect(stylesheet).toMatch(
      /\.col-right > \.summary-panel\s*\{[^}]*padding:\s*0\s*;[^}]*border:\s*0\s*;[^}]*box-shadow:\s*none\s*;[^}]*background:\s*transparent\s*;/s,
    );
  });

  it("caps the left column at 644px on desktop", async () => {
    const stylesheet = await readFile("css/styles.css", "utf8");
    expect(stylesheet).toMatch(
      /@media \(min-width: 1024px\)\s*\{\s*\.layout\s*\{[^}]*grid-template-columns:\s*minmax\(0, 644px\) minmax\(19rem, 1fr\);/s,
    );
  });

  it("uses balanced nine-column grids in the bit box reference", async () => {
    const stylesheet = await readFile(
      "css/features/share-reference/dialogs.css",
      "utf8",
    );
    expect(stylesheet).toMatch(
      /\.bitbox-modal\s+\.grid\s*\{[^}]*--grid-cols:\s*9\s*;[^}]*--grid-gap:\s*0\.5rem\s*;[^}]*--max-cell-size:\s*4rem\s*;[^}]*margin-inline:\s*auto\s*;/s,
    );
  });

  it("places Bit Box reference sections in two columns on wider screens", async () => {
    const html = await readFile("index.html", "utf8");
    const stylesheet = await readFile(
      "css/features/share-reference/dialogs.css",
      "utf8",
    );
    document.open();
    document.write(html);
    document.close();

    const referenceColumns = document.querySelector(
      ".bitbox-reference-columns",
    );
    expect(referenceColumns?.querySelector("#weapons-grid")).not.toBeNull();
    expect(referenceColumns?.querySelector("#passives-grid")).not.toBeNull();
    expect(stylesheet).toMatch(
      /\.bitbox-reference-columns\s*\{[^}]*grid-template-columns:\s*1fr\s*;/s,
    );
    expect(stylesheet).toMatch(
      /@media \(min-width: 768px\)\s*\{\s*\.bitbox-reference-columns\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)\s*;/s,
    );
  });

  it("shows evolved weapons in the summary and keeps the reference grid read-only", async () => {
    const html = await readFile("index.html", "utf8");
    document.open();
    document.write(html);
    document.close();
    await import("../js/app.js");

    const buildSummary = document.getElementById("build-summary");
    expect(buildSummary?.querySelector(".summary-context")).toBeNull();
    expect(buildSummary?.querySelector(".summary-slots")).not.toBeNull();

    expect(document.getElementById("selection-search")).toBeNull();
    expect(document.getElementById("weapons-meta")).toBeNull();
    expect(document.getElementById("passives-meta")).toBeNull();
    expect(
      document.querySelector("#weapon-slots").previousElementSibling,
    ).toBeNull();
    expect(
      document.querySelector("#passive-slots").previousElementSibling,
    ).toBeNull();
    expect(document.querySelector(".loadout-slots")).not.toBeNull();
    expect(
      document
        .getElementById("weapon-picker-modal")
        .contains(document.getElementById("weapon-search")),
    ).toBe(true);
    expect(
      document
        .getElementById("passive-picker-modal")
        .contains(document.getElementById("passive-search")),
    ).toBe(true);

    document.querySelector('[data-action="open-bitbox"]').click();
    expect(
      document.querySelector('#weapons-grid [data-tile-id="weapon:lg"]').dataset
        .isSealed,
    ).toBe("true");
    expect(
      document.querySelector('#passives-grid [data-tile-id="passive:gn"]')
        .dataset.isSealed,
    ).toBe("true");
    expect(
      document.querySelector("#reference-weapons-meta .slot-bar"),
    ).toBeNull();
    expect(
      document.querySelector("#reference-passives-meta .slot-bar"),
    ).toBeNull();
    document.getElementById("close-bitbox").click();

    const weaponSlots = document.querySelectorAll("#weapon-slots .weapon-slot");
    expect(weaponSlots).toHaveLength(6);
    expect(
      document.querySelectorAll("#weapon-slots .weapon-slot-empty"),
    ).toHaveLength(6);
    expect(weaponSlots[0].textContent).toBe("");
    expect(weaponSlots[0].getAttribute("aria-label")).toBe(
      "Choose a weapon for slot 1",
    );
    expect(
      document.querySelector("#weapon-slots .weapon-slot-remove"),
    ).toBeNull();
    expect(document.getElementById("weapon-picker-modal").hidden).toBe(true);

    const passiveSlots = document.querySelectorAll(
      "#passive-slots .passive-slot",
    );
    expect(passiveSlots).toHaveLength(6);
    expect(
      document.querySelectorAll("#passive-slots .passive-slot-empty"),
    ).toHaveLength(6);
    expect(passiveSlots[0].textContent).toBe("");
    expect(passiveSlots[0].getAttribute("aria-label")).toBe(
      "Choose a passive for slot 1",
    );
    expect(
      document.querySelector("#passive-slots .passive-slot-remove"),
    ).toBeNull();
    expect(document.getElementById("passive-picker-modal").hidden).toBe(true);

    weaponSlots[0].click();
    expect(document.getElementById("weapon-picker-modal").hidden).toBe(false);
    expect(
      document.querySelector(
        '#weapon-picker [data-action="clear-weapon-slot"]',
      ),
    ).not.toBeNull();
    expect(
      document
        .querySelector('#weapon-picker [data-action="clear-weapon-slot"]')
        .querySelector(".null-selection-icon"),
    ).not.toBeNull();
    const initialWeaponOptions = document.querySelectorAll(
      "#weapon-picker [data-name]",
    ).length;
    const weaponSearch = document.getElementById("weapon-search");
    weaponSearch.value = "Lasgun";
    weaponSearch.dispatchEvent(new Event("input", { bubbles: true }));
    expect(
      document.querySelectorAll("#weapon-picker [data-name]").length,
    ).toBeLessThan(initialWeaponOptions);
    expect(
      document.querySelector('#weapon-picker [data-name="lg"]'),
    ).not.toBeNull();
    document.querySelector('#weapon-picker [data-name="lg"]').click();
    expect(document.getElementById("weapon-picker-modal").hidden).toBe(true);
    const pickedWeapon = document.querySelector(
      "#weapon-slots .weapon-slot-item",
    );
    expect(pickedWeapon.querySelector(".weapon-slot-name")).toBeNull();
    expect(pickedWeapon.getAttribute("aria-label")).toBe("Change Lasgun");

    document.querySelector("#passive-slots .passive-slot-empty").click();
    expect(document.getElementById("passive-picker-modal").hidden).toBe(false);
    const initialPassiveOptions = document.querySelectorAll(
      "#passive-picker [data-name]",
    ).length;
    const passiveSearch = document.getElementById("passive-search");
    expect(passiveSearch.value).toBe("");
    passiveSearch.value = "Gauntlet";
    passiveSearch.dispatchEvent(new Event("input", { bubbles: true }));
    expect(
      document.querySelectorAll("#passive-picker [data-name]").length,
    ).toBeLessThan(initialPassiveOptions);
    expect(
      document.querySelector('#passive-picker [data-name="gn"]'),
    ).not.toBeNull();
    document.querySelector('#passive-picker [data-name="gn"]').click();
    expect(document.getElementById("passive-picker-modal").hidden).toBe(true);
    const pickedPassive = document.querySelector(
      "#passive-slots .passive-slot-item",
    );
    expect(pickedPassive.querySelector(".passive-slot-name")).toBeNull();
    expect(pickedPassive.getAttribute("aria-label")).toBe("Change Gauntlet");
    expect(
      document.querySelector("#passive-slots .passive-slot-remove"),
    ).toBeNull();

    const activeWeapons = document.querySelector(".active-weapon-list");
    expect(activeWeapons.textContent).toContain("Meltagun");
    expect(activeWeapons.textContent).not.toContain("Lasgun");

    const openGuideButton = document.querySelector(
      '[data-action="open-bitbox"]',
    );
    expect(openGuideButton.textContent.trim()).toBe("View Seal Guide");
    expect(openGuideButton.classList.contains("btn-danger")).toBe(true);
    openGuideButton.click();
    const reference = document.getElementById("bitbox-modal");
    expect(reference.hidden).toBe(false);
    expect(document.querySelector("#bitbox-title span").textContent).toBe(
      "Seal Guide",
    );
    expect(
      document.getElementById("close-bitbox").getAttribute("aria-label"),
    ).toBe("Close Seal Guide");
    expect(document.getElementById("inspector")).toBeNull();
    const lasgunTile = document.querySelector(
      '#weapons-grid [data-tile-id="weapon:lg"]',
    );
    expect(lasgunTile.getAttribute("title")).toContain("Lasgun");
    lasgunTile.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
    expect(document.querySelector(".tile-synergy-highlight")).toBeNull();
    expect(document.getElementById("grid-search")).toBeNull();
    expect(document.getElementById("filter-tabs")).toBeNull();
    expect(
      [
        ...document.querySelectorAll(
          "#weapons-grid [data-tile-id], #passives-grid [data-tile-id]",
        ),
      ].every((tile) => tile.dataset.selected === "no"),
    ).toBe(true);
    const weaponIds = [
      ...document.querySelectorAll("#weapons-grid [data-tile-id]"),
    ].map((tile) => tile.dataset.tileId);
    const expansionWeaponIds = [
      "weapon:na",
      "weapon:vs",
      "weapon:cb",
      "weapon:vgr",
    ];
    const expansionIndexes = expansionWeaponIds.map((id) =>
      weaponIds.indexOf(id),
    );
    const generalWeaponIndexes = weaponIds
      .map((id, index) => (expansionWeaponIds.includes(id) ? -1 : index))
      .filter((index) => index >= 0);
    expect(expansionIndexes.every((index) => index >= 0)).toBe(true);
    expect(Math.min(...expansionIndexes)).toBeGreaterThan(
      Math.max(...generalWeaponIndexes),
    );

    expect(lasgunTile.tagName).toBe("DIV");
    lasgunTile.click();
    const activeWeaponsAfterReferenceClick = document.querySelector(
      ".active-weapon-list",
    );
    expect(activeWeaponsAfterReferenceClick.textContent).toContain("Meltagun");
    expect(activeWeaponsAfterReferenceClick.textContent).not.toContain(
      "Lasgun",
    );

    document.getElementById("close-bitbox").click();
    expect(reference.hidden).toBe(true);

    document.querySelector("#weapon-slots .weapon-slot-item").click();
    document
      .querySelector('#weapon-picker [data-action="clear-weapon-slot"]')
      .click();
    expect(document.getElementById("weapon-picker-modal").hidden).toBe(true);
    expect(document.querySelector("#weapon-slots").textContent).not.toContain(
      "Lasgun",
    );

    document.querySelector("#passive-slots .passive-slot-item").click();
    expect(
      document.querySelector(
        '#passive-picker [data-action="clear-passive-slot"]',
      ),
    ).not.toBeNull();
    expect(
      document
        .querySelector('#passive-picker [data-action="clear-passive-slot"]')
        .querySelector(".null-selection-icon"),
    ).not.toBeNull();
    document
      .querySelector('#passive-picker [data-action="clear-passive-slot"]')
      .click();
    expect(document.getElementById("passive-picker-modal").hidden).toBe(true);
    expect(
      document.querySelectorAll("#passive-slots .passive-slot-empty"),
    ).toHaveLength(6);

    document.getElementById("char-trigger").click();
    document.querySelector('#char-dropdown [data-key="mmk"]').click();
    const characterLockedSlots = document.querySelectorAll(
      "#weapon-slots .weapon-slot-filled",
    );
    expect(characterLockedSlots).toHaveLength(2);
    expect(characterLockedSlots[0].querySelector("button").disabled).toBe(true);
    expect(characterLockedSlots[1].querySelector("button").disabled).toBe(true);
    characterLockedSlots[0].querySelector("button").click();
    expect(document.getElementById("weapon-picker-modal").hidden).toBe(true);
    document.querySelectorAll("#weapon-slots .weapon-slot")[2].click();
    expect(document.getElementById("weapon-picker-modal").hidden).toBe(false);

    document.getElementById("char-trigger").click();
    document.querySelector('#char-dropdown [data-key="tda"]').click();
    expect(document.getElementById("grant-base")).toBeNull();
    const grantBaseSlot = document.querySelector(
      '#weapon-slots [data-grant-type="base"]',
    );
    expect(grantBaseSlot).not.toBeNull();
    grantBaseSlot.click();
    expect(document.getElementById("weapon-picker-modal").hidden).toBe(false);
    expect(
      document
        .querySelector('#weapon-picker [data-action="clear-grant-weapon"]')
        .querySelector(".null-selection-icon"),
    ).not.toBeNull();
    const { WEAPONS } = await import("../js/core.js");
    const grantWeaponSearch = document.getElementById("weapon-search");
    grantWeaponSearch.value = "";
    grantWeaponSearch.dispatchEvent(new Event("input", { bubbles: true }));
    const grantBaseOptions = [
      ...document.querySelectorAll(
        '#weapon-picker [data-action="select-grant-weapon"]',
      ),
    ];
    expect(grantBaseOptions.length).toBeGreaterThan(0);
    expect(
      grantBaseOptions.every(
        (option) => WEAPONS[option.dataset.name]?.type === "base",
      ),
    ).toBe(true);
    expect(
      document.querySelector('#weapon-picker [data-name="lg"]'),
    ).not.toBeNull();
    document.querySelector('#weapon-picker [data-name="lg"]').click();
    expect(document.getElementById("weapon-picker-modal").hidden).toBe(true);
    expect(
      document
        .querySelector('#weapon-slots [data-grant-type="base"]')
        .getAttribute("aria-label"),
    ).toBe("Change starting weapon Lasgun");

    document.getElementById("char-trigger").click();
    document.querySelector('#char-dropdown [data-key="bva"]').click();
    expect(document.getElementById("grant-evo")).toBeNull();
    const grantEvoSlot = document.querySelector(
      '#weapon-slots [data-grant-type="evo"]',
    );
    expect(grantEvoSlot).not.toBeNull();
    grantEvoSlot.click();
    const grantEvoOptions = [
      ...document.querySelectorAll(
        '#weapon-picker [data-action="select-grant-weapon"]',
      ),
    ];
    expect(grantEvoOptions.length).toBeGreaterThan(0);
    expect(
      grantEvoOptions.every((option) =>
        ["evol", "grant_evolved"].includes(WEAPONS[option.dataset.name]?.type),
      ),
    ).toBe(true);

    document
      .querySelector('[data-action="switch-universe"][data-val="aos"]')
      .click();
    document.getElementById("char-trigger").click();
    document.querySelector('#char-dropdown [data-key="dfl"]').click();
    const drekkiGrantSlot = document.querySelector(
      '#weapon-slots [data-grant-type="evo"]',
    );
    expect(
      drekkiGrantSlot.querySelector(".weapon-slot-bestower-neutral .item-ap"),
    ).not.toBeNull();

    drekkiGrantSlot.click();
    const grantChoice = document.querySelector(
      '#weapon-picker [data-action="select-grant-weapon"]:not([data-name="ap"])',
    );
    const selectedGrantId = grantChoice.dataset.name;
    grantChoice.click();
    const selectedDrekkiGrantSlot = document.querySelector(
      "#weapon-slots .weapon-slot-grant",
    );
    expect(
      selectedDrekkiGrantSlot.querySelector(
        ".weapon-slot-bestower-background .item-ap",
      ),
    ).not.toBeNull();
    expect(
      selectedDrekkiGrantSlot.querySelector(
        `.weapon-slot-item .item-${selectedGrantId}`,
      ),
    ).not.toBeNull();
  });
});
