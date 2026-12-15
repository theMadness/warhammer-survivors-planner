import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readMappedSpriteDescriptors } from "../scripts/extract-sprites.js";

let sourceDir;

beforeEach(() => {
  sourceDir = fs.mkdtempSync(
    path.join(process.cwd(), "test", ".extract-sprites-"),
  );
});

afterEach(() => {
  fs.rmSync(sourceDir, { recursive: true, force: true });
});

function writeDescriptor(fileName, texture) {
  fs.writeFileSync(
    path.join(sourceDir, `${fileName}.json`),
    JSON.stringify({
      m_Name: fileName,
      m_RD: { m_Texture: texture },
    }),
  );
}

describe("readMappedSpriteDescriptors", () => {
  it("returns descriptors that reference mapped PathIDs or collections", () => {
    writeDescriptor("PathIdSprite", { m_PathID: 171 });
    writeDescriptor("CollectionSprite", {
      m_Collection: "cab-7f04426d1b84a81b028e9823315c57df",
    });
    writeDescriptor("UnmappedSprite", { m_PathID: 202 });

    const descriptors = readMappedSpriteDescriptors(
      [sourceDir],
      new Map([
        ["171", "AOS_UI_New.png"],
        ["cab-7f04426d1b84a81b028e9823315c57df", "AOS_VFX_Broncos.png"],
      ]),
    );

    const spriteNames = descriptors
      .map(({ descriptor }) => descriptor.m_Name)
      .sort();
    expect(spriteNames).toEqual(["CollectionSprite", "PathIdSprite"]);
  });
});