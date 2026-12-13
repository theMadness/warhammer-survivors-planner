import { readFile } from "node:fs/promises";
import { describe, expect, it, vi } from "vitest";

describe("character picker", () => {
  it("fills the viewport edge and uses responsive grid columns", async () => {
    const pickerStylesheet = await readFile(
      "css/features/character-selection/character-picker.css",
      "utf8",
    );
    const characterArtStylesheet = await readFile(
      "css/character-art.css",
      "utf8",
    );
    const portraitStyles = characterArtStylesheet.match(
      /\.character-art-portrait\s*\{([^}]*)\}/,
    )?.[1];
    const pickerStyles = pickerStylesheet.match(
      /\.char-picker\s*\{([^}]*)\}/,
    )?.[1];
    const cardStyles = pickerStylesheet.match(
      /\.character-option\s*\{([^}]*)\}/,
    )?.[1];
    const weaponStyles = pickerStylesheet.match(
      /\.character-option-weapons\s*\{([^}]*)\}/,
    )?.[1];
    const secondPortraitStyles = pickerStylesheet.match(
      /\.character-art-stack-portrait\s+\.character-art-portrait\s+\+\s+\.character-art-portrait\s*\{([^}]*)\}/,
    )?.[1];
    const primaryPortraitStyles = pickerStylesheet.match(
      /\.character-art-stack-portrait \.character-art-portrait:first-child\s*\{([^}]*)\}/,
    )?.[1];
    const secondSpriteStyles = pickerStylesheet.match(
      /\.character-art-stack-sprite \.character-art-sprite \+ \.character-art-sprite\s*\{([^}]*)\}/,
    )?.[1];
    const primarySpriteStyles = pickerStylesheet.match(
      /\.character-art-stack-sprite \.character-art-sprite:first-child\s*\{([^}]*)\}/,
    )?.[1];
    const optionStyles = pickerStylesheet.match(
      /\.char-picker-options\s*\{([^}]*)\}/,
    )?.[1];

    expect(pickerStyles).toContain("top: 0;");
    expect(pickerStyles).toContain("right: 0;");
    expect(pickerStyles).toContain("bottom: 0;");
    expect(optionStyles).toContain("repeat(auto-fill,");
    expect(optionStyles).toContain("140px");
    expect(cardStyles).toContain("max-width: 140px;");
    expect(cardStyles).toContain("border: 8px solid");
    expect(cardStyles).toContain("padding: 8px;");
    expect(weaponStyles).toContain("right: -3px;");
    expect(weaponStyles).toContain("bottom: -3px;");
    expect(primaryPortraitStyles).toContain("right: 0;");
    expect(primaryPortraitStyles).toContain("bottom: 0;");
    expect(secondPortraitStyles).toContain("left: 0;");
    expect(secondPortraitStyles).toContain("bottom: 8%;");
    expect(secondPortraitStyles).toContain("transform: scaleX(-1);");
    expect(primarySpriteStyles).toContain("right: 0;");
    expect(primarySpriteStyles).toContain("bottom: 0;");
    expect(secondSpriteStyles).toContain("left: 0;");
    expect(secondSpriteStyles).toContain("bottom: 0.25rem;");
    expect(secondSpriteStyles).toContain("transform: scaleX(-1);");
    expect(portraitStyles).toContain("background-size: min(96px, 100%) auto;");
    expect(portraitStyles).toContain("background-position: center bottom;");
  });

  it("uses the wax seal asset for null-selection markers", async () => {
    const styles = await readFile("css/styles.css", "utf8");
    const characterPickerStyles = await readFile(
      "css/features/character-selection/character-picker.css",
      "utf8",
    );
    const itemPickerStyles = await readFile(
      "css/features/item-selection/item-picker.css",
      "utf8",
    );
    const iconStyles = styles.match(
      /\.null-selection-icon\s*\{([^}]*)\}/,
    )?.[1];
    const characterNullIconStyles = characterPickerStyles.match(
      /\.character-option-none \.null-selection-icon\s*\{([^}]*)\}/,
    )?.[1];
    const itemNullIconStyles = itemPickerStyles.match(
      /\.pick-option \.null-selection-icon\s*\{([^}]*)\}/,
    )?.[1];

    expect(iconStyles).toContain('url("../i/tile/waxseal.webp")');
    expect(iconStyles).toContain("left top / 200% 200% no-repeat");
    expect(characterNullIconStyles).toContain("width: 6rem;");
    expect(characterNullIconStyles).toContain("height: 6rem;");
    expect(itemNullIconStyles).toContain("width: 2rem;");
    expect(itemNullIconStyles).toContain("height: 2rem;");
  });

  it("previews on hover and only changes the build after a click", async () => {
    const html = await readFile("index.html", "utf8");
    document.open();
    document.write(html);
    document.close();
    await import("../js/app.js");

    const trigger = document.getElementById("char-trigger");
    const dropdown = document.getElementById("char-dropdown");
    expect(document.getElementById("char-clear")).toBeNull();
    expect(trigger.querySelector(".character-trigger-cue")).toBeNull();
    expect(
      trigger.querySelector(
        ".character-profile-empty .character-art-portrait.char-mc",
      ),
    ).not.toBeNull();
    vi.spyOn(trigger, "getBoundingClientRect").mockReturnValue({ right: 320 });
    trigger.click();

    expect(dropdown.hidden).toBe(false);
    expect(dropdown.style.left).toBe("320px");
    document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    expect(dropdown.hidden).toBe(true);
    trigger.click();
    expect(dropdown.hidden).toBe(false);
    const noneOption = dropdown.querySelector(".character-option-none");
    expect(noneOption).not.toBeNull();
    expect(noneOption.querySelector(".null-selection-icon")).not.toBeNull();
    expect(noneOption.textContent.trim()).toBe("");
    expect(noneOption.getAttribute("aria-label")).toContain("No character");
    expect(dropdown.querySelector("#char-picker-preview")).toBeNull();
    expect(dropdown.querySelector(".char-picker-header")).toBeNull();
    const search = dropdown.querySelector("#char-input");
    expect(search).not.toBeNull();
    search.value = "malum";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    expect(
      dropdown.querySelectorAll(
        ".character-option:not(.character-option-none)",
      ),
    ).toHaveLength(1);
    expect(dropdown.querySelector('[data-key="mc"]').dataset.key).toBe("mc");
    expect(document.activeElement).toBe(dropdown.querySelector("#char-input"));
    const clearedSearch = dropdown.querySelector("#char-input");
    clearedSearch.value = "";
    clearedSearch.dispatchEvent(new Event("input", { bubbles: true }));
    const options = dropdown.querySelectorAll(
      ".character-option:not(.character-option-none)",
    );
    expect(options.length).toBeGreaterThan(1);
    const previewOption = options[0];
    const previewName = previewOption.querySelector(
      ".character-option-name",
    ).textContent;

    previewOption.dispatchEvent(
      new MouseEvent("mouseover", { bubbles: true, relatedTarget: null }),
    );
    expect(trigger.textContent).toContain(previewName);
    expect(previewOption.getAttribute("aria-pressed")).toBe("false");

    previewOption.click();
    expect(dropdown.hidden).toBe(true);
    expect(trigger.textContent).toContain(previewName);

    trigger.click();
    const otherOption = dropdown.querySelectorAll(
      ".character-option:not(.character-option-none)",
    )[1];
    const selectedName = trigger.querySelector(
      ".character-profile-name",
    ).textContent;
    const otherName = otherOption.querySelector(
      ".character-option-name",
    ).textContent;
    otherOption.dispatchEvent(
      new MouseEvent("mouseover", { bubbles: true, relatedTarget: null }),
    );
    expect(trigger.textContent).toContain(otherName);

    otherOption.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(dropdown.hidden).toBe(true);
    expect(trigger.textContent).toContain(selectedName);

    trigger.click();
    const keyboardOption = dropdown.querySelectorAll(
      ".character-option:not(.character-option-none)",
    )[1];
    document.activeElement.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowRight",
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(document.activeElement).toBe(keyboardOption);
    expect(trigger.textContent).toContain(otherName);
    const gridStyle = vi.spyOn(window, "getComputedStyle").mockReturnValue({
      gridTemplateColumns: "100px 100px 100px 100px 100px",
    });
    const allOptions = [...dropdown.querySelectorAll(".character-option")];
    keyboardOption.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowDown",
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(document.activeElement).toBe(
      allOptions[(allOptions.indexOf(keyboardOption) + 5) % allOptions.length],
    );
    document.activeElement.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowUp",
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(document.activeElement).toBe(keyboardOption);
    gridStyle.mockRestore();
    keyboardOption.click();

    expect(dropdown.hidden).toBe(true);
    expect(trigger.textContent).toContain(otherName);
    expect(document.activeElement).toBe(trigger);

    trigger.click();
    const malumOption = dropdown.querySelector('[data-key="mc"]');
    const malumPortrait = malumOption.querySelector(".character-art-portrait");
    expect(malumPortrait).not.toBeNull();
    expect(malumPortrait.classList.contains("char-mc")).toBe(true);
    expect(malumPortrait.hasAttribute("style")).toBe(false);
    expect(malumPortrait.classList.contains("character-art-sprite")).toBe(
      false,
    );
    expect(malumOption.querySelector(".character-art-sprite")).toBeNull();
    const itemIcon = malumOption.querySelector(
      ".character-option-weapons .sprite-icon",
    );
    expect(itemIcon).not.toBeNull();
    expect(
      [...itemIcon.classList].some((name) => name.startsWith("item-")),
    ).toBe(true);
    expect(itemIcon.hasAttribute("style")).toBe(false);
    expect(
      malumOption.querySelector(".character-option-weapons").nextElementSibling,
    ).toBe(malumOption.querySelector(".character-option-portrait"));
    malumOption.click();
    expect(
      trigger
        .querySelector(".character-profile-sprite")
        .classList.contains("char-mc"),
    ).toBe(true);
    expect(
      trigger.querySelector(".character-profile-sprite").hasAttribute("style"),
    ).toBe(false);

    trigger.click();
    const noCharacterOption = dropdown.querySelector(".character-option-none");
    expect(noCharacterOption.dataset.selected).toBe("false");
    noCharacterOption.click();
    expect(dropdown.hidden).toBe(true);
    expect(trigger.querySelector(".character-profile-name").textContent).toBe(
      "Choose a survivor",
    );

    const verifyDualCharacterArt = (key, firstKey, secondKey) => {
      trigger.click();
      const option = dropdown.querySelector(`[data-key="${key}"]`);
      const portraits = [...option.querySelectorAll(".character-art-portrait")];
      expect(portraits).toHaveLength(2);
      expect(
        portraits.map((portrait) =>
          [...portrait.classList].find((className) =>
            className.startsWith("char-"),
          ),
        ),
      ).toEqual([`char-${firstKey}`, `char-${secondKey}`]);

      option.click();
      const sprites = [...trigger.querySelectorAll(".character-art-sprite")];
      expect(sprites).toHaveLength(2);
      expect(
        sprites.map((sprite) =>
          [...sprite.classList].find((className) =>
            className.startsWith("char-"),
          ),
        ),
      ).toEqual([`char-${firstKey}`, `char-${secondKey}`]);
    };

    verifyDualCharacterArt("mmk", "mm", "k9");
    verifyDualCharacterArt("k9m", "k9", "mm");

    trigger.click();
    const characterKeys = [
      ...dropdown.querySelectorAll(
        ".character-option:not(.character-option-none)",
      ),
    ].map((option) => option.dataset.key);
    expect(characterKeys[characterKeys.indexOf("cel") + 1]).toBe("cig");
    expect(characterKeys[characterKeys.indexOf("ikg") + 1]).toBe("igc");
    const celestineGreyfaxOption = dropdown.querySelector('[data-key="cig"]');
    expect(
      [
        ...celestineGreyfaxOption.querySelectorAll(".character-art-portrait"),
      ].map((portrait) =>
        [...portrait.classList].find((className) =>
          className.startsWith("char-"),
        ),
      ),
    ).toEqual(["char-cel", "char-ikg"]);
    const celestineGreyfaxWeapons = [
      ...celestineGreyfaxOption.querySelectorAll(
        ".character-option-weapons .sprite-icon",
      ),
    ].map((icon) =>
      [...icon.classList].find((className) => className.startsWith("item-")),
    );
    expect(celestineGreyfaxWeapons).toEqual(["item-ab", "item-cb"]);
    celestineGreyfaxOption.click();
    expect(
      [...trigger.querySelectorAll(".character-art-sprite")].map((sprite) =>
        [...sprite.classList].find((className) =>
          className.startsWith("char-"),
        ),
      ),
    ).toEqual(["char-cel", "char-ikg"]);

    verifyDualCharacterArt("igc", "ikg", "cel");

    document
      .querySelector('[data-action="switch-universe"][data-val="aos"]')
      .click();
    expect(
      trigger.querySelector(
        ".character-profile-empty .character-art-portrait.char-nbt",
      ),
    ).not.toBeNull();
    verifyDualCharacterArt("ach", "acl", "htl");
    verifyDualCharacterArt("hta", "htl", "acl");
    verifyDualCharacterArt("ggm", "ggr", "mwc");
    verifyDualCharacterArt("mwg", "mwc", "ggr");
  });
});
