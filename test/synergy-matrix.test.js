import { describe, it, expect } from "vitest";
import computeBuildAnalysis, {
  deriveItemTileData,
  deriveSynergyMatrixData,
  emptyBuild,
} from "../js/core.js";

describe("deriveSynergyMatrixData", () => {
  it("includes character-granted weapons that are missing their passive", () => {
    const build = emptyBuild();
    build.character = "mc";
    const readiness = computeBuildAnalysis(build);

    const matrix = deriveSynergyMatrixData({ build, readiness });

    expect(matrix.missingPassive).toContainEqual(
      expect.objectContaining({
        weapon: "cs",
        passive: "tm",
        evolution: "ec",
      }),
    );
  });

  it("includes stage-granted completed evolutions", () => {
    const build = emptyBuild();
    build.map = "ib";
    build.passives = ["hg"];
    const readiness = computeBuildAnalysis(build);

    const matrix = deriveSynergyMatrixData({ build, readiness });

    expect(matrix.complete.map(({ evolution }) => evolution)).toContain("me");
  });

  it("includes the next missing passive for a multi-step evolution", () => {
    const build = emptyBuild();
    build.character = "rox";
    build.passives = ["tk"];
    const readiness = computeBuildAnalysis(build);

    const matrix = deriveSynergyMatrixData({ build, readiness });

    expect(matrix.complete.map(({ evolution }) => evolution)).toContain("us");
    expect(matrix.missingPassive).toContainEqual(
      expect.objectContaining({
        weapon: "us",
        passive: "np",
        evolution: "gm",
      }),
    );
  });

  it("includes matching weapons for selected passives without active weapons", () => {
    const build = emptyBuild();
    build.weapons = ["lg"];
    build.passives = ["tm"];
    const readiness = computeBuildAnalysis(build);

    const matrix = deriveSynergyMatrixData({
      build,
      readiness,
      universe: "40k",
    });

    expect(matrix.missingWeapon).toContainEqual(
      expect.objectContaining({
        weapon: "cs",
        passive: "tm",
        evolution: "ec",
      }),
    );
    expect(matrix.missingWeapon).not.toContainEqual(
      expect.objectContaining({
        weapon: "gb",
        passive: "tm",
        evolution: "cg2",
      }),
    );
  });

  it("limits selected-passive weapon suggestions to the active universe and shared weapons", () => {
    const build = emptyBuild();
    build.passives = ["wd"];
    const readiness = computeBuildAnalysis(build);

    const matrix40k = deriveSynergyMatrixData({
      build,
      readiness,
      universe: "40k",
    });
    const matrixAos = deriveSynergyMatrixData({
      build,
      readiness,
      universe: "aos",
    });

    expect(matrix40k.missingWeapon.map(({ weapon }) => weapon)).toEqual(["se"]);
    expect(matrixAos.missingWeapon.map(({ weapon }) => weapon)).toEqual(["rg"]);
  });

  it("deduplicates repeated readiness entries", () => {
    const matrix = deriveSynergyMatrixData({
      readiness: {
        items: { upgradedActive: ["me", "me"] },
        upgradeableWeapons: ["cs", "cs"],
      },
    });

    expect(matrix.complete).toContainEqual(
      expect.objectContaining({ evolution: "me" }),
    );
    expect(matrix.missingPassive).toHaveLength(1);
    expect(matrix.missingPassive[0]).toEqual(
      expect.objectContaining({
        weapon: "cs",
        passive: "tm",
        evolution: "ec",
      }),
    );
  });
});

describe("deriveSynergyMatrixData", () => {
  it("derives complete paired and direct recipes with composition details", () => {
    const pairedBuild = emptyBuild();
    pairedBuild.weapons = ["cs"];
    pairedBuild.passives = ["tm"];
    const directBuild = {
      ...emptyBuild(),
      character: "mdc",
      weapons: ["fc"],
    };

    const paired = deriveSynergyMatrixData({
      build: pairedBuild,
      readiness: computeBuildAnalysis(pairedBuild),
      universe: "40k",
    });
    const direct = deriveSynergyMatrixData({
      build: directBuild,
      readiness: computeBuildAnalysis(directBuild),
      universe: "aos",
    });

    expect(paired.complete).toContainEqual(
      expect.objectContaining({
        weapon: "cs",
        passive: "tm",
        evolution: "ec",
        kind: "paired",
        composition: ["cs", "tm", "ec"],
        missing: [],
      }),
    );
    expect(direct.complete).toContainEqual(
      expect.objectContaining({
        weapon: "fc",
        passive: null,
        evolution: "lf",
        kind: "direct",
        composition: ["fc", "lf"],
        missing: [],
      }),
    );
  });

  it("does not report character-granted evolutions as assembled results", () => {
    const build = emptyBuild();
    build.character = "mdc";
    const readiness = computeBuildAnalysis(build);

    const matrix = deriveSynergyMatrixData({
      build,
      readiness,
      universe: "aos",
    });

    expect(matrix.complete).not.toContainEqual(
      expect.objectContaining({ evolution: "lf" }),
    );
  });

  it("describes incomplete recipes as missing their passive or weapon", () => {
    const weaponBuild = emptyBuild();
    weaponBuild.weapons = ["cs"];
    const passiveBuild = emptyBuild();
    passiveBuild.passives = ["tm"];

    const missingPassive = deriveSynergyMatrixData({
      build: weaponBuild,
      readiness: computeBuildAnalysis(weaponBuild),
      universe: "40k",
    });
    const missingWeapon = deriveSynergyMatrixData({
      build: passiveBuild,
      readiness: computeBuildAnalysis(passiveBuild),
      universe: "40k",
    });

    expect(missingPassive.missingPassive).toContainEqual(
      expect.objectContaining({
        weapon: "cs",
        passive: "tm",
        evolution: "ec",
        composition: ["cs", "tm", "ec"],
        missing: ["passive"],
      }),
    );
    expect(missingWeapon.missingWeapon).toContainEqual(
      expect.objectContaining({
        weapon: "cs",
        passive: "tm",
        evolution: "ec",
        composition: ["cs", "tm", "ec"],
        missing: ["weapon"],
      }),
    );
  });

  it("does not suggest a second Ghal Maraz for Celestant-Prime", () => {
    const build = emptyBuild();
    build.character = "cph";
    build.weapons = ["sw"];
    build.passives = ["tk"];
    const readiness = computeBuildAnalysis(build);

    const matrix = deriveSynergyMatrixData({
      build,
      readiness,
      universe: "aos",
    });

    expect(readiness.items.upgradedActive).toContain("us");
    expect(readiness.items.charActive).toContain("gm");
    expect(deriveItemTileData("passive", "np", readiness).state).toBe(
      "selectable",
    );
    expect(matrix.complete).not.toContainEqual(
      expect.objectContaining({
        weapon: "us",
        passive: "np",
        evolution: "gm",
      }),
    );
    expect(matrix.missingPassive).not.toContainEqual(
      expect.objectContaining({
        weapon: "us",
        passive: "np",
        evolution: "gm",
      }),
    );
  });
});
