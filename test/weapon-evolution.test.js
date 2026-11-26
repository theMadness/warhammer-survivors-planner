import { describe, expect, it } from "vitest";
import computeBuildAnalysis, {
  canToggleItem,
  computeCharacterSelection,
  deriveItemTileData,
  emptyBuild,
} from "../js/core.js";

describe("weapon evolution readiness", () => {
  it("marks a normal evolution as ready while consuming its selected base", () => {
    const build = emptyBuild();
    build.weapons = ["cs"];
    build.passives = ["tm"];

    const readiness = computeBuildAnalysis(build);

    expect(readiness.items.upgradedActive).toContain("ec");
    expect(readiness.items.evolvedBases).toContain("cs");
    expect(readiness.items.manualActive).toContain("cs");
    expect(readiness.weaponsUsed).toBe(1);

    const tile = deriveItemTileData("weapon", "cs", readiness);
    expect(tile.state).toBe("evolved");
    expect(tile.disabled).toBe(false);
    expect(tile.clickable).toBe(true);
    expect(tile).not.toHaveProperty("tag");
  });

  it("keeps non-manual and character- or stage-locked evolved bases disabled", () => {
    const build = emptyBuild();
    build.weapons = ["cs"];
    build.passives = ["tm"];
    const readiness = computeBuildAnalysis(build);

    const nonManualReadiness = {
      ...readiness,
      items: { ...readiness.items, manualActive: [] },
    };
    expect(
      deriveItemTileData("weapon", "cs", nonManualReadiness).disabled,
    ).toBe(true);
    expect(
      deriveItemTileData("weapon", "cs", nonManualReadiness).clickable,
    ).toBe(false);

    for (const owner of ["charActive", "stageActive"]) {
      const lockedReadiness = {
        ...readiness,
        items: {
          ...readiness.items,
          [owner]: [...readiness.items[owner], "cs"],
        },
      };
      const tile = deriveItemTileData("weapon", "cs", lockedReadiness);
      expect(tile.disabled).toBe(true);
      expect(tile.clickable).toBe(false);
    }
  });

  it("keeps character- and stage-locked items non-clickable", () => {
    const characterBuild = emptyBuild();
    characterBuild.character = "mc";
    const characterReadiness = computeBuildAnalysis(characterBuild);
    const characterWeapon = deriveItemTileData(
      "weapon",
      "cs",
      characterReadiness,
    );

    expect(characterWeapon.state).toBe("auto");
    expect(characterWeapon.clickable).toBe(false);

    const emptyReadiness = computeBuildAnalysis(emptyBuild());
    const stageReadiness = {
      ...emptyReadiness,
      items: { ...emptyReadiness.items, stageActive: ["lg", "hg"] },
    };
    const stageWeapon = deriveItemTileData("weapon", "lg", stageReadiness);
    const stagePassive = deriveItemTileData("passive", "hg", stageReadiness);

    expect(stageWeapon.state).toBe("stage");
    expect(stageWeapon.clickable).toBe(false);
    expect(stagePassive.state).toBe("stage");
    expect(stagePassive.clickable).toBe(false);
  });

  it("keeps the base selected for a gift evolution without consuming another slot", () => {
    const build = emptyBuild();
    build.weapons = ["fg"];
    build.passives = ["bd"];

    const readiness = computeBuildAnalysis(build);

    expect(readiness.items.upgradedActive).toContain("rp");
    expect(readiness.items.evolvedBases).not.toContain("fg");
    expect(readiness.items.manualActive).toContain("fg");
    expect(readiness.weaponsUsed).toBe(1);

    const baseTile = deriveItemTileData("weapon", "fg", readiness);
    const giftTile = deriveItemTileData("weapon", "rp", readiness);
    expect(baseTile.state).toBe("selected");
    expect(baseTile.disabled).toBe(false);
    expect(baseTile.clickable).toBe(true);
    expect(giftTile.state).toBe("job-done");
    expect(giftTile.clickable).toBe(false);
    expect(readiness.weaponsUsed).toBe(1);
  });

  it("allows a weapon to evolve into a weapon already granted by the character", () => {
    const build = {
      ...emptyBuild(),
      ...computeCharacterSelection("aos", emptyBuild(), "mdc"),
    };
    const initialReadiness = computeBuildAnalysis(build);

    expect(build.weapons.map(({ name }) => name)).toContain("lf");
    expect(canToggleItem("weapon", "fc", build, initialReadiness)).toEqual({
      canToggle: true,
      action: "add",
    });
    expect(deriveItemTileData("weapon", "fc", initialReadiness).disabled).toBe(
      false,
    );

    build.weapons.push("fc");
    const readiness = computeBuildAnalysis(build);

    expect(readiness.items.charActive).toContain("lf");
    expect(readiness.items.upgradedActive).toContain("lf");
    expect(readiness.items.evolvedBases).toContain("fc");
    expect(readiness.weaponsUsed).toBe(2);
    const tile = deriveItemTileData("weapon", "fc", readiness);
    expect(tile.state).toBe("evolved");
    expect(tile.disabled).toBe(false);
    expect(tile.clickable).toBe(true);
  });
});
