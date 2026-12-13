import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const styles = readFileSync("css/tile-frame-art.css", "utf8");
const styleEntry = readFileSync("css/main.css", "utf8");
const itemPickerStyles = readFileSync(
  "css/features/item-selection/item-picker.css",
  "utf8",
);
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const frameRules = [
  [".stage-option", "select"],
  [".character-trigger", "select"],
  [".stage-trigger::before", "select"],
  ['.stage-option:hover:not([data-selected="true"])', "select-hover"],
  ['.stage-option:active:not([data-selected="true"])', "select-active"],
  ['.stage-option[data-selected="true"]', "select-selected"],
  [".character-option", "character-frame"],
  [
    '.character-option:hover:not([data-selected="true"])',
    "character-frame-hover",
  ],
  [
    '.character-option:active:not([data-selected="true"])',
    "character-frame-active",
  ],
  ['.character-option[data-selected="true"]', "character-frame-selected"],
];
const loadoutFrameRules = [
  [".weapon-slot:not(.weapon-slot-empty):not(.weapon-slot-grant)", "weapon"],
  [".weapon-slot-empty:not(.weapon-slot-grant)", "weapon-off"],
  [".passive-slot:not(.passive-slot-empty)", "passive"],
  [".passive-slot-empty", "passive-off"],
];

describe("universe selection frames", () => {
  it("loads the frame stylesheet", () => {
    expect(styleEntry).toMatch(
      /^@import "\.\/tile-frame-art\.css" layer\(theme\);$/m,
    );
  });

  it("keeps AoS weapon and passive slot fills transparent over frame artwork", () => {
    expect(itemPickerStyles.replace(/\s+/g, " ")).toContain(
      '[data-universe="aos"] :is( .weapon-slot, .passive-slot, .weapon-slot-item, .passive-slot-item ) { background-color: transparent; }',
    );
  });

  it.each(["40k", "aos"])(
    "uses %s frame assets for each selection state",
    (universe) => {
      for (const [selector, asset] of frameRules) {
        const rule = styles.match(
          new RegExp(
            `\\[data-universe="${universe}"\\]\\s*${escapeRegExp(selector)}\\s*\\{([^}]*)\\}`,
            "s",
          ),
        )?.[1];
        const assetPath = `../i/tile/${universe}/${asset}.webp`;

        expect(rule).toContain(`url("${assetPath}")`);
        expect(existsSync(`i/tile/${universe}/${asset}.webp`)).toBe(true);
      }
    },
  );

  it.each(["40k", "aos"])(
    "uses %s hover and active frames for both picker triggers",
    (universe) => {
      for (const trigger of [".character-trigger", ".stage-trigger"]) {
        const frame = trigger === ".stage-trigger" ? "::before" : "";
        expect(styles).toContain(
          `[data-universe="${universe}"] ${trigger}:hover${frame}`,
        );
        expect(styles).toContain(
          `url("../i/tile/${universe}/select-hover.webp")`,
        );
        expect(styles).toContain(
          `[data-universe="${universe}"] ${trigger}:active${frame}`,
        );
        expect(styles).toContain(
          `url("../i/tile/${universe}/select-active.webp")`,
        );
      }
    },
  );

  it.each(["40k", "aos"])(
    "uses %s weapon and passive frames for filled and empty slots",
    (universe) => {
      for (const [selector, asset] of loadoutFrameRules) {
        const rule = styles.match(
          new RegExp(
            `\\[data-universe="${universe}"\\]\\s*${escapeRegExp(selector)}\\s*\\{([^}]*)\\}`,
            "s",
          ),
        )?.[1];
        const assetPath = `../i/tile/${universe}/${asset}.webp`;

        expect(rule).toContain(`background-image: url("${assetPath}")`);
        expect(existsSync(`i/tile/${universe}/${asset}.webp`)).toBe(true);
      }
    },
  );
});
