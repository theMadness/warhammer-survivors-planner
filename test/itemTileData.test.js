import { describe, expect, it } from "vitest";
import computeBuildAnalysis, {
  deriveItemTileData,
  emptyBuild,
  PASSIVES,
  WEAPONS,
} from "../js/core.js";

describe("deriveItemTileData", () => {
  it("seals only items that were pickable before their selection limit was reached", () => {
    const belowLimitAnalysis = computeBuildAnalysis(emptyBuild());
    const cappedBuild = emptyBuild();
    cappedBuild.weapons = ["cs", "lg", "bg", "sf", "fl", "cg"];
    cappedBuild.passives = ["wd", "gn", "gl", "bd", "lgs", "bt"];
    const cappedAnalysis = computeBuildAnalysis(cappedBuild);

    for (const [type, items] of [
      ["weapon", WEAPONS],
      ["passive", PASSIVES],
    ]) {
      for (const id of Object.keys(items)) {
        const wasPickable = deriveItemTileData(
          type,
          id,
          belowLimitAnalysis,
        ).toggleable;
        const tileAtLimit = deriveItemTileData(type, id, cappedAnalysis);

        expect(tileAtLimit.isSealed, `${type} ${id}`).toBe(
          tileAtLimit.selected === "no" && wasPickable,
        );
      }
    }
  });
});
