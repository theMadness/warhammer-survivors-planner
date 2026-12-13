import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  CHARACTERS,
  NON_ROSTER_CHARACTER_ART,
  NON_ROSTER_WEAPON_ART,
  PASSIVES,
  WEAPONS,
} from "../js/data.js";

const characterArtMap = readFileSync(
  "js/features/character-selection/characterPicker.js",
  "utf8",
).match(/const CHARACTER_ART_CLASSES = \{([\s\S]*?)\n\};/)[1];
const characterArtCss = readFileSync("css/character-art.css", "utf8");
const itemArtCss = readFileSync("css/item-art.css", "utf8");
const characterArtEntries = [
  ...characterArtMap.matchAll(/^\s*([a-z0-9_]+):\s*"([^"]+)",?\s*$/gm),
].map(([, id, folder]) => [id, folder]);

const webpsUnder = (directory) =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory()
      ? webpsUnder(path)
      : entry.name.endsWith(".webp")
        ? [path]
        : [];
  });

describe("short-name WebP assets", () => {
  it("uses compact IDs for weapon, passive, and character data", () => {
    for (const table of [
      WEAPONS,
      PASSIVES,
      CHARACTERS,
      NON_ROSTER_WEAPON_ART,
      NON_ROSTER_CHARACTER_ART,
    ]) {
      expect(Object.keys(table).every((id) => id.length <= 3)).toBe(true);
    }
  });

  it("uses weapon and passive IDs as filenames", () => {
    for (const [folder, ids] of [
      [
        "i/weapons",
        [...Object.keys(WEAPONS), ...Object.keys(NON_ROSTER_WEAPON_ART)],
      ],
      ["i/passives", Object.keys(PASSIVES)],
    ]) {
      const actual = webpsUnder(folder)
        .map((path) => basename(path))
        .sort();
      const expected = ids.map((id) => `${id}.webp`).sort();

      expect(actual).toEqual(expected);
    }
  });

  it("maps weapon and passive IDs to CSS item-art classes", () => {
    for (const [folder, items] of [
      ["weapons", WEAPONS],
      ["passives", PASSIVES],
    ]) {
      for (const id of Object.keys(items)) {
        const classRule = itemArtCss.match(
          new RegExp(`\\.item-${id}\\s*\\{([^}]*)\\}`),
        )?.[1];

        expect(classRule).toContain(`url("../i/${folder}/${id}.webp")`);
      }
    }
  });

  it("uses character data IDs for sprite and portrait filenames", () => {
    const sprites = webpsUnder("i/characters/sprites");
    const portraits = webpsUnder("i/characters/portraits");

    expect(characterArtEntries).toContainEqual(["cav", "character_veyrath"]);
    expect(sprites).toHaveLength(49);
    expect(portraits).toHaveLength(48);
    for (const path of [...sprites, ...portraits]) {
      const id = basename(path, ".webp");
      expect(
        Object.hasOwn(CHARACTERS, id) ||
          Object.hasOwn(NON_ROSTER_CHARACTER_ART, id),
      ).toBe(true);
    }
    for (const kind of ["sprites", "portraits"]) {
      expect(
        readdirSync(join("i", "characters", kind), {
          withFileTypes: true,
        }).every((entry) => entry.isFile() && entry.name.endsWith(".webp")),
      ).toBe(true);
    }
    for (const [id, folder] of characterArtEntries) {
      const classRule = characterArtCss.match(
        new RegExp(`\\.char-${id}\\s*\\{([^}]*)\\}`),
      )?.[1];

      expect(classRule).toContain(`url("../i/characters/sprites/${id}.webp")`);
      expect(classRule).toContain(
        `url("../i/characters/portraits/${id}.webp")`,
      );
      for (const kind of ["sprites", "portraits"]) {
        expect(existsSync(join("i", "characters", kind, `${id}.webp`))).toBe(
          true,
        );
        expect(existsSync(join("i", "characters", kind, folder))).toBe(false);
      }
    }
  });

  it("includes the documented Free Update 1 character data", () => {
    expect(CHARACTERS.agv).toMatchObject({
      name: "Apothecary Gallan Vesparin",
      weapons: ["na"],
      universe: "40k",
    });
    expect(CHARACTERS.ikg).toMatchObject({
      name: "Inquisitor Katarinya Greyfax",
      weapons: ["cb"],
      universe: "40k",
    });
    expect(CHARACTERS.kyr).toMatchObject({
      weapons: ["hsb"],
      universe: "aos",
    });
    expect(CHARACTERS.lug).toMatchObject({
      weapons: ["wi"],
      universe: "aos",
    });
  });
});
