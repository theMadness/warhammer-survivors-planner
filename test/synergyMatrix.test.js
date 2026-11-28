import { describe, it, expect } from "vitest";
import computeBuildAnalysis, {
  deriveItemTileData,
  deriveSynergyItemIds,
  deriveSynergyMatrixData,
  emptyBuild,
} from "../js/core.js";

describe("deriveSynergyItemIds", () => {
  it("returns the other items in a matching evolution recipe", () => {
    expect(deriveSynergyItemIds("weapon:cs", "40k")).toEqual([
      "passive:tm",
      "weapon:ec",
    ]);
  });

  it("limits passive partners to the active universe", () => {
    const partners = deriveSynergyItemIds("passive:wd", "40k");

    expect(partners).toContain("weapon:se");
    expect(partners).not.toContain("weapon:rg");
  });

  it("excludes grant and grant-evolved weapons from synergy partners", () => {
    expect(deriveSynergyItemIds("weapon:at", "40k")).toEqual([]);
    expect(deriveSynergyItemIds("weapon:rl", "40k")).toEqual([]);
    expect(deriveSynergyItemIds("weapon:ex", "aos")).toEqual([]);
    expect(deriveSynergyItemIds("weapon:ap", "aos")).toEqual([]);
  });
});

describe("deriveSynergyMatrixData", () => {
  it("includes character-granted weapons that are missing their passive", () => {
    const build = emptyBuild();
    build.character = "mc";

    const matrix = deriveSynergyMatrixData({
      build,
      buildAnalysis: computeBuildAnalysis(build),
    });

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

    const matrix = deriveSynergyMatrixData({
      build,
      buildAnalysis: computeBuildAnalysis(build),
    });

    expect(matrix.complete.map(({ evolution }) => evolution)).toContain("me");
  });

  it("includes the next missing passive for a multi-step evolution", () => {
    const build = emptyBuild();
    build.character = "rox";
    build.passives = ["tk"];

    const matrix = deriveSynergyMatrixData({
      build,
      buildAnalysis: computeBuildAnalysis(build),
    });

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

    const matrix = deriveSynergyMatrixData({
      build,
      buildAnalysis: computeBuildAnalysis(build),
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
    const buildAnalysis = computeBuildAnalysis(build);

    const matrix40k = deriveSynergyMatrixData({
      build,
      buildAnalysis,
      universe: "40k",
    });
    const matrixAos = deriveSynergyMatrixData({
      build,
      buildAnalysis,
      universe: "aos",
    });

    expect(matrix40k.missingWeapon.map(({ weapon }) => weapon)).toEqual(["se"]);
    expect(matrixAos.missingWeapon.map(({ weapon }) => weapon)).toEqual(["rg"]);
  });

  it("accepts set-backed build analysis entries", () => {
    const matrix = deriveSynergyMatrixData({
      buildAnalysis: {
        items: {
          manualActive: new Set(),
          charActive: new Set(),
          stageActive: new Set(),
          upgradedActive: new Set(["me"]),
        },
        upgradeableWeapons: new Set(["cs"]),
        upgradesReadyForWeapons: new Set(),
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
      buildAnalysis: computeBuildAnalysis(pairedBuild),
      universe: "40k",
    });
    const direct = deriveSynergyMatrixData({
      build: directBuild,
      buildAnalysis: computeBuildAnalysis(directBuild),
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

    const matrix = deriveSynergyMatrixData({
      build,
      buildAnalysis: computeBuildAnalysis(build),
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
      buildAnalysis: computeBuildAnalysis(weaponBuild),
      universe: "40k",
    });
    const missingWeapon = deriveSynergyMatrixData({
      build: passiveBuild,
      buildAnalysis: computeBuildAnalysis(passiveBuild),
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
    const buildAnalysis = computeBuildAnalysis(build);

    const matrix = deriveSynergyMatrixData({
      build,
      buildAnalysis,
      universe: "aos",
    });

    expect(buildAnalysis.items.upgradedActive).toContain("us");
    expect(buildAnalysis.items.charActive).toContain("gm");
    const passiveTile = deriveItemTileData("passive", "np", buildAnalysis);
    expect(passiveTile.selected).toBe("no");
    expect(passiveTile.toggleable).toBe(true);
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
