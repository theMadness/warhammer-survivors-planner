import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("browser entry points", () => {
  it("loads one canonical stylesheet and module entry from the document", async () => {
    const html = await readFile("index.html", "utf8");
    const stylesheetLinks = [
      ...html.matchAll(/<link rel="stylesheet" href="([^"]+)"\s*\/>/g),
    ].map(([, href]) => href);
    const moduleScripts = [
      ...html.matchAll(/<script type="module" src="([^"]+)"><\/script>/g),
    ].map(([, src]) => src);

    expect(stylesheetLinks).toEqual(["css/main.css"]);
    expect(moduleScripts).toEqual(["js/main.js"]);
  });

  it("preserves stylesheet cascade and module initialization order", async () => {
    const stylesheetEntry = await readFile("css/main.css", "utf8");
    const moduleEntry = await readFile("js/main.js", "utf8");
    const cascadeLayers = stylesheetEntry
      .match(/^@layer ([^;]+);$/m)[1]
      .split(", ");
    const stylesheetImports = [
      ...stylesheetEntry.matchAll(/^@import "([^"]+)" layer\(([^)]+)\);$/gm),
    ].map(([, href, layer]) => [href, layer]);
    const moduleImports = [
      ...moduleEntry.matchAll(/^import "([^"]+)";$/gm),
    ].map(([, src]) => src);

    expect(cascadeLayers).toEqual(["base", "artwork", "components", "theme"]);
    expect(stylesheetImports).toEqual([
      ["./styles.css", "base"],
      ["./item-art.css", "artwork"],
      ["./character-art.css", "artwork"],
      ["./features/mission-selection/mission-art.css", "artwork"],
      ["./features/character-selection/character-picker.css", "components"],
      ["./features/item-selection/item-picker.css", "components"],
      ["./features/share-reference/dialogs.css", "components"],
      ["./features/mission-selection/mission-picker.css", "components"],
      ["./tile-frame-art.css", "theme"],
    ]);
    expect(moduleImports).toEqual([
      "./app.js",
      "./features/mission-selection/missionPicker.js",
    ]);
  });
});
