import { describe, expect, it } from "vitest";
import computeBuildAnalysis, {
  canToggleItem,
  computeCharacterSelection,
  CONFIG,
  deriveItemTileData,
  emptyBuild,
} from "../js/core.js";

describe("weapon evolution build analysis", () => {
  it("does not make Exotic Weaponry toggleable", () => {
    const tile = deriveItemTileData(
      "weapon",
      "ex",
      computeBuildAnalysis(emptyBuild()),
    );

    expect(tile.selected).toBe("no");
    expect(tile.toggleable).toBe(false);
  });

  it("returns the render model for an unselected base weapon", () => {
    const emptyBuildAnalysis = computeBuildAnalysis(emptyBuild());
    expect(deriveItemTileData("weapon", "cs", emptyBuildAnalysis)).toEqual({
      id: "cs",
      selected: "no",
      toggleable: true,
      hinted: false,
      surpassed: false,
      upgradeType: null,
      isSealed: false,
    });
    expect(deriveItemTileData("weapon", "unknown", emptyBuildAnalysis)).toBe(
      null,
    );
  });

  it("hints a passive that completes an active weapon's evolution", () => {
    const build = emptyBuild();
    build.weapons = ["cs"];

    const tile = deriveItemTileData(
      "passive",
      "tm",
      computeBuildAnalysis(build),
    );

    expect(tile.selected).toBe("no");
    expect(tile.toggleable).toBe(true);
    expect(tile.hinted).toBe(true);
  });

  it("does not hint Chaos Sigil for Spear of the Faithful with Reliquary's Thorn", () => {
    const build = emptyBuild();
    build.character = "bva";
    build.grantEvo = "tr";
    build.weapons = ["sp"];

    const tile = deriveItemTileData(
      "passive",
      "co",
      computeBuildAnalysis(build),
    );

    expect(tile.hinted).toBe(false);
  });

  it("makes sealed unselected items non-toggleable", () => {
    const buildAnalysis = {
      ...computeBuildAnalysis(emptyBuild()),
      weaponsUsed: CONFIG.SLOTS.MAX_WEAPONS,
      passivesUsed: CONFIG.SLOTS.MAX_PASSIVES,
    };

    const weaponTile = deriveItemTileData("weapon", "cs", buildAnalysis);
    expect(weaponTile.selected).toBe("no");
    expect(weaponTile.isSealed).toBe(true);
    expect(weaponTile.toggleable).toBe(false);

    const passiveTile = deriveItemTileData("passive", "tm", buildAnalysis);
    expect(passiveTile.selected).toBe("no");
    expect(passiveTile.isSealed).toBe(true);
    expect(passiveTile.toggleable).toBe(false);
  });

  it("marks a manual base as surpassed when its evolution is active", () => {
    const build = emptyBuild();
    build.weapons = ["cs"];
    build.passives = ["tm"];

    const buildAnalysis = computeBuildAnalysis(build);

    expect(buildAnalysis.items.upgradedActive).toContain("ec");
    expect(buildAnalysis.items.evolvedBases).toContain("cs");
    expect(buildAnalysis.items.manualActive).toContain("cs");
    expect(buildAnalysis.weaponsUsed).toBe(1);

    const tile = deriveItemTileData("weapon", "cs", buildAnalysis);
    expect(tile).toEqual({
      id: "cs",
      selected: "manual",
      toggleable: true,
      hinted: false,
      surpassed: true,
      upgradeType: null,
      isSealed: false,
    });

    const evolutionTile = deriveItemTileData("weapon", "ec", buildAnalysis);
    expect(evolutionTile.selected).toBe("upgrade");
    expect(evolutionTile.toggleable).toBe(false);
    expect(evolutionTile.upgradeType).toBe("evolution");
  });

  it("keeps a character-provided evolved base non-toggleable", () => {
    const build = emptyBuild();
    build.character = "mc";
    build.passives = ["tm"];
    const buildAnalysis = computeBuildAnalysis(build);

    expect(buildAnalysis.items.upgradedActive).toContain("ec");
    expect(buildAnalysis.items.charActive).toContain("cs");

    const tile = deriveItemTileData("weapon", "cs", buildAnalysis);
    expect(tile.selected).toBe("char");
    expect(tile.surpassed).toBe(true);
    expect(tile.toggleable).toBe(false);
  });

  it("keeps character- and stage-locked items non-clickable", () => {
    const characterBuild = emptyBuild();
    characterBuild.character = "mc";

    const characterWeapon = deriveItemTileData(
      "weapon",
      "cs",
      computeBuildAnalysis(characterBuild),
    );

    expect(characterWeapon.selected).toBe("char");
    expect(characterWeapon.toggleable).toBe(false);

    const emptyBuildAnalysis = computeBuildAnalysis(emptyBuild());
    const stageBuildAnalysis = {
      ...emptyBuildAnalysis,
      items: {
        ...emptyBuildAnalysis.items,
        stageActive: new Set(["lg", "hg"]),
      },
    };
    const stageWeapon = deriveItemTileData("weapon", "lg", stageBuildAnalysis);
    const stagePassive = deriveItemTileData(
      "passive",
      "hg",
      stageBuildAnalysis,
    );

    expect(stageWeapon.selected).toBe("stage");
    expect(stageWeapon.toggleable).toBe(false);
    expect(stagePassive.selected).toBe("stage");
    expect(stagePassive.toggleable).toBe(false);
  });

  it("keeps the base selected for a gift evolution without consuming another slot", () => {
    const build = emptyBuild();
    build.weapons = ["fg"];
    build.passives = ["bd"];

    const buildAnalysis = computeBuildAnalysis(build);

    expect(buildAnalysis.items.upgradedActive).toContain("rp");
    expect(buildAnalysis.items.evolvedBases).not.toContain("fg");
    expect(buildAnalysis.items.manualActive).toContain("fg");
    expect(buildAnalysis.weaponsUsed).toBe(1);

    const baseTile = deriveItemTileData("weapon", "fg", buildAnalysis);
    const giftTile = deriveItemTileData("weapon", "rp", buildAnalysis);
    expect(baseTile.selected).toBe("manual");
    expect(baseTile.toggleable).toBe(true);
    expect(baseTile.surpassed).toBe(false);
    expect(giftTile.selected).toBe("upgrade");
    expect(giftTile.toggleable).toBe(false);
    expect(giftTile.upgradeType).toBe("gift");
    expect(buildAnalysis.weaponsUsed).toBe(1);
  });

  it("allows a weapon to evolve into a weapon already granted by the character", () => {
    const build = {
      ...emptyBuild(),
      ...computeCharacterSelection(emptyBuild(), "mdc"),
    };
    const initialBuildAnalysis = computeBuildAnalysis(build);

    expect(build.weapons.map(({ name }) => name)).toContain("lf");
    expect(canToggleItem("weapon", "fc", build, initialBuildAnalysis)).toEqual({
      canToggle: true,
      action: "add",
    });
    expect(
      deriveItemTileData("weapon", "fc", initialBuildAnalysis).toggleable,
    ).toBe(true);

    build.weapons.push("fc");
    const buildAnalysis = computeBuildAnalysis(build);

    expect(buildAnalysis.items.charActive).toContain("lf");
    expect(buildAnalysis.items.upgradedActive).toContain("lf");
    expect(buildAnalysis.items.evolvedBases).toContain("fc");
    expect(buildAnalysis.weaponsUsed).toBe(2);
    const tile = deriveItemTileData("weapon", "fc", buildAnalysis);
    expect(tile.selected).toBe("manual");
    expect(tile.surpassed).toBe(false);
    expect(tile.toggleable).toBe(true);
  });
});
