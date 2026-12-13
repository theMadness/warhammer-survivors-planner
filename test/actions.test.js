import { describe, it, expect } from "vitest";
import computeBuildAnalysis, {
  canToggleItem,
  computeToggleItemPatch,
  computeCharacterSelection,
  computeMapSelection,
  getFilteredChars,
  decodeBuildInput,
  encodeBuildHash,
  CHARACTERS,
  CONFIG,
  emptyBuild,
} from "../js/core.js";

const makeWeaponObj = (id) => ({ name: id });

describe("build weapon serialization", () => {
  it("restores selected weapons without copied metadata", () => {
    const build = emptyBuild();
    build.weapons = [
      {
        name: "lg",
        passive: "gn",
        evolution: "mg",
        type: "base",
        description: "Redundant weapon metadata",
      },
    ];

    const decoded = decodeBuildInput(encodeBuildHash("40k", build));

    expect(decoded.build.weapons).toEqual([{ name: "lg" }]);
  });
});

describe("canToggleItem", () => {
  it("allows adding a weapon when slots are available", () => {
    const build = emptyBuild();
    const result = canToggleItem(
      "weapon",
      "lg",
      build,
      computeBuildAnalysis(build),
    );
    expect(result.canToggle).toBe(true);
    expect(result.action).toBe("add");
  });

  it("allows removing an equipped weapon", () => {
    const build = emptyBuild();
    build.weapons = [makeWeaponObj("lg")];
    const result = canToggleItem(
      "weapon",
      "lg",
      build,
      computeBuildAnalysis(build),
    );
    expect(result.canToggle).toBe(true);
    expect(result.action).toBe("remove");
  });

  it("blocks adding when weapon slots are full", () => {
    const build = emptyBuild();
    build.weapons = [
      makeWeaponObj("lg"),
      makeWeaponObj("bg"),
      makeWeaponObj("sf"),
      makeWeaponObj("fl"),
      makeWeaponObj("cg"),
      makeWeaponObj("wb"),
    ];
    const result = canToggleItem(
      "weapon",
      "fg",
      build,
      computeBuildAnalysis(build),
    );
    expect(result.canToggle).toBe(false);
    expect(result.action).toBe(null);
  });

  it("blocks toggling character-locked weapons", () => {
    const build = emptyBuild();
    build.character = "mc"; // locks 'cs'
    expect(
      canToggleItem("weapon", "cs", build, computeBuildAnalysis(build))
        .canToggle,
    ).toBe(false);
  });

  it("blocks toggling stage-bonus weapons", () => {
    const build = emptyBuild();
    build.map = "ib"; // gives 'no' as bonus
    expect(
      canToggleItem("weapon", "no", build, computeBuildAnalysis(build))
        .canToggle,
    ).toBe(false);
  });

  it("blocks toggling grant weapons", () => {
    const build = emptyBuild();
    expect(
      canToggleItem("weapon", "at", build, computeBuildAnalysis(build))
        .canToggle,
    ).toBe(false);
  });

  it("returns false for unknown weapon IDs", () => {
    const build = emptyBuild();
    expect(
      canToggleItem("weapon", "nonexistent", build, computeBuildAnalysis(build))
        .canToggle,
    ).toBe(false);
  });

  it("allows adding a passive when slots are available", () => {
    const build = emptyBuild();
    const result = canToggleItem(
      "passive",
      "wd",
      build,
      computeBuildAnalysis(build),
    );
    expect(result.canToggle).toBe(true);
    expect(result.action).toBe("add");
  });

  it("allows removing an equipped passive", () => {
    const build = emptyBuild();
    build.passives = ["wd"];
    const result = canToggleItem(
      "passive",
      "wd",
      build,
      computeBuildAnalysis(build),
    );
    expect(result.canToggle).toBe(true);
    expect(result.action).toBe("remove");
  });

  it("blocks adding when passive slots are full", () => {
    const build = emptyBuild();
    build.passives = ["wd", "gn", "gl", "bd", "lgs", "bt"];
    expect(
      canToggleItem("passive", "tm", build, computeBuildAnalysis(build))
        .canToggle,
    ).toBe(false);
  });

  it("blocks toggling stage-bonus passives", () => {
    const build = emptyBuild();
    build.map = "ib"; // gives 'hg' and 'mt' as bonus
    expect(
      canToggleItem("passive", "hg", build, computeBuildAnalysis(build))
        .canToggle,
    ).toBe(false);
  });

  it("returns false for null/empty passive name", () => {
    const build = emptyBuild();
    const buildAnalysis = computeBuildAnalysis(build);
    expect(canToggleItem("passive", null, build, buildAnalysis).canToggle).toBe(
      false,
    );
    expect(canToggleItem("passive", "", build, buildAnalysis).canToggle).toBe(
      false,
    );
  });
});

describe("computeToggleItemPatch", () => {
  it("returns a weapon addition patch without mutating the build", () => {
    const build = emptyBuild();
    expect(
      computeToggleItemPatch("weapon", "lg", build, computeBuildAnalysis(build))
        .weapons,
    ).toEqual([{ name: "lg" }]);
    expect(build.weapons).toEqual([]);
  });

  it("returns a weapon removal patch without mutating the build", () => {
    const build = emptyBuild();
    build.weapons = [makeWeaponObj("lg"), makeWeaponObj("bg")];

    expect(
      computeToggleItemPatch(
        "weapon",
        "lg",
        build,
        computeBuildAnalysis(build),
      ),
    ).toEqual({ weapons: [makeWeaponObj("bg")] });
    expect(build.weapons).toEqual([makeWeaponObj("lg"), makeWeaponObj("bg")]);
  });

  it("returns a removal patch when toggling a ready manual base weapon", () => {
    const build = emptyBuild();
    build.weapons = [makeWeaponObj("cs")];
    build.passives = ["tm"];
    const buildAnalysis = computeBuildAnalysis(build);

    expect(buildAnalysis.items.evolvedBases).toContain("cs");
    expect(
      computeToggleItemPatch("weapon", "cs", build, buildAnalysis),
    ).toEqual({
      weapons: [],
    });
  });

  it("returns a passive addition patch without mutating the build", () => {
    const build = emptyBuild();

    expect(
      computeToggleItemPatch(
        "passive",
        "wd",
        build,
        computeBuildAnalysis(build),
      ),
    ).toEqual({ passives: ["wd"] });
    expect(build.passives).toEqual([]);
  });

  it("returns removal patches and preserves other selected items", () => {
    const build = emptyBuild();
    build.passives = ["wd", "gn"];

    expect(
      computeToggleItemPatch(
        "passive",
        "wd",
        build,
        computeBuildAnalysis(build),
      ),
    ).toEqual({ passives: ["gn"] });
    expect(build.passives).toEqual(["wd", "gn"]);
  });

  it("returns null when the requested item cannot be toggled", () => {
    const build = emptyBuild();
    build.map = "ib";

    expect(
      computeToggleItemPatch(
        "weapon",
        "no",
        build,
        computeBuildAnalysis(build),
      ),
    ).toBeNull();
  });
});

describe("computeCharacterSelection", () => {
  it("selects a character and adds their locked weapons", () => {
    const build = emptyBuild();
    const result = computeCharacterSelection(build, "mc");
    expect(result.character).toBe("mc");
    expect(result.weapons).toEqual([{ name: "cs" }]);
  });

  it("selects both starting weapons for the Celestine and Greyfax combo", () => {
    const result = computeCharacterSelection(emptyBuild(), "cig");

    expect(result.character).toBe("cig");
    expect(result.weapons.map((weapon) => weapon.name)).toEqual(["ab", "cb"]);
  });

  it("selects both starting weapons for the Greyfax and Celestine combo", () => {
    const result = computeCharacterSelection(emptyBuild(), "igc");

    expect(result.character).toBe("igc");
    expect(result.weapons.map((weapon) => weapon.name)).toEqual(["cb", "ab"]);
  });

  it("removes old character weapons when switching", () => {
    const build = emptyBuild();
    build.character = "mc";
    build.weapons = [makeWeaponObj("cs")];
    const result = computeCharacterSelection(build, "tbk");
    expect(result.character).toBe("tbk");
    const weaponNames = result.weapons.map((w) => w.name);
    expect(weaponNames).not.toContain("cs");
    expect(weaponNames).toContain("lg");
  });

  it("clears character when name is null", () => {
    const build = emptyBuild();
    build.character = "mc";
    build.weapons = [makeWeaponObj("cs"), makeWeaponObj("lg")];
    const result = computeCharacterSelection(build, null);
    expect(result.character).toBeNull();
    const weaponNames = result.weapons.map((w) => w.name);
    expect(weaponNames).not.toContain("cs");
    expect(weaponNames).toContain("lg");
  });

  it("clears grant weapons for non-grant characters", () => {
    const build = emptyBuild();
    build.grantBase = "cs";
    expect(computeCharacterSelection(build, "mc").grantBase).toBe("");
  });

  it("preserves grant weapons for grant characters", () => {
    const build = emptyBuild();
    build.grantBase = "lg";
    build.grantUnlocked = true;
    expect(computeCharacterSelection(build, "tda").grantBase).toBe("lg");
  });

  it("keeps evolved grant weapons in the variable starting-weapon picker", () => {
    const build = emptyBuild();
    build.weapons = [makeWeaponObj("rl")];
    const result = computeCharacterSelection(build, "bva");
    expect(result.weapons).toEqual([]);
    expect(result.grantEvo).toBe("");
  });

  it("handles character with multiple locked weapons", () => {
    const build = emptyBuild();
    build.weapons = [makeWeaponObj("lg"), makeWeaponObj("bg")];
    const result = computeCharacterSelection(build, "mmk");
    expect(result.character).toBe("mmk");
    const weaponNames = result.weapons.map((w) => w.name);
    expect(weaponNames).toContain("cg");
    expect(weaponNames).toContain("mb");
    // Should keep remaining slots for existing weapons
    expect(result.weapons.length).toBeLessThanOrEqual(CONFIG.SLOTS.MAX_WEAPONS);
  });

  it("enforces slot limit when character has locked weapons", () => {
    const build = emptyBuild();
    build.weapons = [
      makeWeaponObj("lg"),
      makeWeaponObj("bg"),
      makeWeaponObj("sf"),
      makeWeaponObj("fl"),
      makeWeaponObj("cg"),
      makeWeaponObj("wb"),
    ];
    // Max Mahon & K9 Mastiff has 2 locked weapons, so only 4 extra slots
    const result = computeCharacterSelection(build, "mmk");
    expect(result.weapons.length).toBeLessThanOrEqual(CONFIG.SLOTS.MAX_WEAPONS);
  });
});

describe("computeMapSelection", () => {
  it("selects a map and removes conflicting weapons", () => {
    const build = emptyBuild();
    build.character = "mc";
    build.weapons = [makeWeaponObj("cs"), makeWeaponObj("no")];
    const result = computeMapSelection(build, "ib");
    expect(result.map).toBe("ib");
    const weaponNames = result.weapons.map((w) => w.name);
    expect(weaponNames).toContain("cs"); // character-locked, kept
    expect(weaponNames).not.toContain("no"); // stage bonus, removed
  });

  it("removes conflicting passives", () => {
    const build = emptyBuild();
    build.passives = ["hg", "wd", "mt"];
    expect(computeMapSelection(build, "ib").passives).toEqual(["wd"]); // hg and mt are stage bonuses
  });

  it("returns null map for empty name", () => {
    const build = emptyBuild();
    expect(computeMapSelection(build, "").map).toBeNull();
  });
});

describe("getFilteredChars", () => {
  it("returns all characters for empty query", () => {
    expect(getFilteredChars("40k", "", null)).toEqual(
      Object.entries(CHARACTERS).filter(([, c]) => c.universe === "40k"),
    );
  });

  it("returns all characters when query matches selected character", () => {
    expect(getFilteredChars("40k", "Malum Caedo", "mc")).toEqual(
      Object.entries(CHARACTERS).filter(([, c]) => c.universe === "40k"),
    );
  });

  it("filters by character name", () => {
    const result = getFilteredChars("40k", "malum", null);
    expect(result).toHaveLength(1);
    expect(result[0][1].name).toBe("Malum Caedo");
  });

  it("filters by character name (case insensitive)", () => {
    expect(getFilteredChars("40k", "MALUM", null)).toHaveLength(1);
  });

  it("filters by passive description", () => {
    const result = getFilteredChars("40k", "cooldown", null);
    expect(result.length).toBeGreaterThan(0);
    expect(result[0][1].name).toBe("Brother Luca Amasius");
  });

  it("filters by weapon name", () => {
    const result = getFilteredChars("40k", "chainsword", null);
    expect(result.length).toBeGreaterThan(0);
    // Both Malum Caedo and Lieutenant Demetrian Titus have Chainsword
    expect(result.map(([, c]) => c.name)).toContain("Malum Caedo");
  });

  it("returns no results for non-matching query", () => {
    expect(
      getFilteredChars("40k", "nonexistentcharacter123", null),
    ).toHaveLength(0);
  });

  it("filters AOS characters", () => {
    const result = getFilteredChars("aos", "gotrek", null);
    expect(result.length).toBeGreaterThan(0);
    expect(result.map(([, c]) => c.name)).toContain("Gotrek Gurnisson");
  });
});
