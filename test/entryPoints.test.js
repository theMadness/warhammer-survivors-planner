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
    const stylesheetImports = [
      ...stylesheetEntry.matchAll(/^@import "([^"]+)";$/gm),
    ].map(([, href]) => href);
    const moduleImports = [
      ...moduleEntry.matchAll(/^import "([^"]+)";$/gm),
    ].map(([, src]) => src);

    expect(stylesheetImports).toEqual([
      "./tile-frame-art.css",
      "./styles.css",
      "./features/character-selection/character-picker.css",
      "./features/item-selection/item-picker.css",
      "./features/share-reference/dialogs.css",
      "./item-art.css",
      "./character-art.css",
      "./features/mission-selection/mission-art.css",
      "./features/mission-selection/mission-picker.css",
    ]);
    expect(moduleImports).toEqual([
      "./app.js",
      "./features/mission-selection/missionPicker.js",
    ]);
  });
});
