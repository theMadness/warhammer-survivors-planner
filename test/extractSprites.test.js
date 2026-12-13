import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  findAtlasForTexture,
  globToRegExp,
  readSpriteDescriptors,
  unityRectToImageGeometry,
} from "../scripts/extract-sprites.js";

describe("sprite extraction helpers", () => {
  it("matches wildcard globs and treats other characters literally", () => {
    const matcher = globToRegExp("Frame_WeaponSlots_Evo_*");

    expect(matcher.test("Frame_WeaponSlots_Evo_00")).toBe(true);
    expect(matcher.test("Frame_WeaponSlots_Evo_17_0")).toBe(true);
    expect(matcher.test("Frame_WeaponSlots_Evo")).toBe(false);
    expect(globToRegExp("UI_New.png").test("UI_New.png")).toBe(true);
    expect(globToRegExp("UI_New.png").test("UI_NewXpng")).toBe(false);
  });

  it("converts Unity bottom-left coordinates to ImageMagick top-left crop geometry", () => {
    expect(
      unityRectToImageGeometry(
        { m_X: 103, m_Y: 1132, m_Width: 24, m_Height: 24 },
        2048,
      ),
    ).toBe("24x24+103+892");
  });

  it("searches nested descriptors across multiple source roots", () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "extract-sprites-"));
    const baseDir = path.join(tempDir, "base", "spritesheets");
    const dlcDir = path.join(tempDir, "dlc", "persistent", "sprites");
    fs.mkdirSync(baseDir, { recursive: true });
    fs.mkdirSync(dlcDir, { recursive: true });
    fs.writeFileSync(
      path.join(baseDir, "W_Base.json"),
      JSON.stringify({ m_Name: "W_Base" }),
    );
    fs.writeFileSync(
      path.join(dlcDir, "W_Dlc.json"),
      JSON.stringify({ m_Name: "W_Dlc" }),
    );

    try {
      const matches = readSpriteDescriptors(
        [path.join(tempDir, "base"), path.join(tempDir, "dlc")],
        "W_*",
      );
      expect(matches.map(({ descriptor }) => descriptor.m_Name).sort()).toEqual(
        ["W_Base", "W_Dlc"],
      );
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it("resolves atlas maps by texture collection before falling back to PathID", () => {
    const atlasMap = new Map([
      ["cab-dlc-collection", "40K_Items_Broncos.png"],
      ["164", "AOS_Items.png"],
    ]);

    expect(
      findAtlasForTexture(
        { m_Collection: "cab-dlc-collection", m_PathID: 164 },
        atlasMap,
      ),
    ).toBe("40K_Items_Broncos.png");
    expect(
      findAtlasForTexture(
        { m_Collection: "cab-base", m_PathID: 164 },
        atlasMap,
      ),
    ).toBe("AOS_Items.png");
  });
});
