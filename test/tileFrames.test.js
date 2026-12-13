import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const styles = readFileSync("css/tile-frame-art.css", "utf8");
const styleEntry = readFileSync("css/styles.css", "utf8");
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const frameRules = [
  [".stage-option", "select"],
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

describe("universe selection frames", () => {
  it("loads the frame stylesheet", () => {
    expect(styleEntry).toMatch(/^@import "\.\/tile-frame-art\.css";/);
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
});
