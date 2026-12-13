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

  it("shares border-image styling across all selection frame targets", () => {
    const sharedRule = styles.match(
      /\.stage-option,\s*\.character-trigger,\s*\.stage-trigger::before\s*\{([^}]*)\}/s,
    )?.[1];

    expect(sharedRule).toContain("border-image-slice: 17 fill;");
    expect(sharedRule).toContain("border-image-width: auto;");
    expect(sharedRule).toContain("border-image-repeat: repeat repeat;");
    expect(styles.match(/border-image-slice:\s*17 fill;/g)).toHaveLength(1);
  });

  it.each(["40k", "aos"])(
    "maps %s selection frame assets to shared state variables",
    (universe) => {
      const frameVariables = styles.match(
        new RegExp(`\\[data-universe="${universe}"\\]\\s*\\{([^}]*)\\}`, "s"),
      )?.[1];
      const frameAssets = [
        ["", "select"],
        ["-hover", "select-hover"],
        ["-active", "select-active"],
        ["-selected", "select-selected"],
      ];

      for (const [state, asset] of frameAssets) {
        const assetPath = `../i/tile/${universe}/${asset}.webp`;
        expect(frameVariables).toContain(
          `--select-frame${state}: url("${assetPath}")`,
        );
        expect(existsSync(`i/tile/${universe}/${asset}.webp`)).toBe(true);
      }
    },
  );

  it("groups hover, active, and selected states across selection frame targets", () => {
    const hoverRule = styles.match(
      /\.stage-option:hover:not\(\[data-selected="true"\]\),\s*\.character-trigger:hover,\s*\.character-trigger\[aria-expanded="true"\],\s*\.stage-trigger:hover::before,\s*\.stage-trigger\[aria-expanded="true"\]::before\s*\{([^}]*)\}/s,
    )?.[1];
    const activeRule = styles.match(
      /\.stage-option:active:not\(\[data-selected="true"\]\),\s*\.character-trigger:active,\s*\.stage-trigger:active::before\s*\{([^}]*)\}/s,
    )?.[1];
    const selectedRule = styles.match(
      /\.stage-option\[data-selected="true"\]\s*\{([^}]*)\}/s,
    )?.[1];

    expect(hoverRule).toContain(
      "border-image-source: var(--select-frame-hover);",
    );
    expect(activeRule).toContain(
      "border-image-source: var(--select-frame-active);",
    );
    expect(selectedRule).toContain(
      "border-image-source: var(--select-frame-selected);",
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
