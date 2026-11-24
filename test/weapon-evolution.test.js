import { describe, expect, it } from "vitest";
import computeBuildReadiness, {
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

    const readiness = computeBuildReadiness(build, "40k");

    expect(readiness.items.upgradedActive).toContain("ec");
    expect(readiness.items.evolvedBases).toContain("cs");
    expect(readiness.items.manualActive).toContain("cs");
    expect(readiness.weaponsUsed).toBe(1);

    const tile = deriveItemTileData("weapon", "cs", readiness);
    expect(tile.state).toBe("evolved");
    expect(tile.disabled).toBe(true);
    expect(tile.tag).toBe("✓");
  });

  it("keeps the base selected for a gift evolution without consuming another slot", () => {
    const build = emptyBuild();
    build.weapons = ["fg"];
    build.passives = ["bd"];

    const readiness = computeBuildReadiness(build, "40k");

    expect(readiness.items.upgradedActive).toContain("rp");
    expect(readiness.items.evolvedBases).not.toContain("fg");
    expect(readiness.items.manualActive).toContain("fg");
    expect(readiness.weaponsUsed).toBe(1);

    const baseTile = deriveItemTileData("weapon", "fg", readiness);
    const giftTile = deriveItemTileData("weapon", "rp", readiness);
    expect(baseTile.state).toBe("selected");
    expect(baseTile.disabled).toBe(false);
    expect(giftTile.state).toBe("job-done");
    expect(readiness.weaponsUsed).toBe(1);
  });

  it("allows a weapon to evolve into a weapon already granted by the character", () => {
    const build = {
      ...emptyBuild(),
      ...computeCharacterSelection("aos", emptyBuild(), "mdc"),
    };
    const initialReadiness = computeBuildReadiness(build, "aos");

    expect(build.weapons.map(({ name }) => name)).toContain("lf");
    expect(canToggleItem("weapon", "fc", build, initialReadiness)).toEqual({
      canToggle: true,
      action: "add",
    });
    expect(deriveItemTileData("weapon", "fc", initialReadiness).disabled).toBe(
      false,
    );

    build.weapons.push("fc");
    const readiness = computeBuildReadiness(build, "aos");

    expect(readiness.items.charActive).toContain("lf");
    expect(readiness.items.upgradedActive).toContain("lf");
    expect(readiness.items.evolvedBases).toContain("fc");
    expect(readiness.weaponsUsed).toBe(2);
    expect(deriveItemTileData("weapon", "fc", readiness).disabled).toBe(true);
  });
});
