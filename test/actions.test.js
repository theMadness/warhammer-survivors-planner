import { describe, it, expect } from "vitest";
import computeBuildAnalysis, {
  canToggleItem,
  computeToggleItemPatch,
  computeCharacterSelection,
  computeMapSelection,
  getFilteredChars,
  CHARACTERS,
  WEAPONS,
  CONFIG,
  emptyBuild,
} from "../js/core.js";

// Build weapon objects from WEAPONS directly (replaces HYDRATED_DATA weaponLookup)
const makeWeaponObj = (id) => {
  const w = WEAPONS[id];
  if (!w) return null;
  return {
    name: id,
    passive: w.passive ?? null,
    evolution: w.evolution ?? null,
    type: w.type,
  };
};

describe("canToggleItem", () => {
  it("allows adding a weapon when slots are available", () => {
    const build = emptyBuild();
    const readiness = computeBuildAnalysis(build);
    const result = canToggleItem("weapon", "lg", build, readiness);
    expect(result.canToggle).toBe(true);
    expect(result.action).toBe("add");
  });

  it("allows removing an equipped weapon", () => {
    const build = emptyBuild();
    const lg = makeWeaponObj("lg");
    build.weapons = [lg];
    const readiness = computeBuildAnalysis(build);
    const result = canToggleItem("weapon", "lg", build, readiness);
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
    const readiness = computeBuildAnalysis(build);
    const result = canToggleItem("weapon", "fg", build, readiness);
    expect(result.canToggle).toBe(false);
    expect(result.action).toBe(null);
  });

  it("blocks toggling character-locked weapons", () => {
    const build = emptyBuild();
    build.character = "mc"; // locks 'cs'
    const readiness = computeBuildAnalysis(build);
    const result = canToggleItem("weapon", "cs", build, readiness);
    expect(result.canToggle).toBe(false);
  });

  it("blocks toggling stage-bonus weapons", () => {
    const build = emptyBuild();
    build.map = "ib"; // gives 'no' as bonus
    const readiness = computeBuildAnalysis(build);
    const result = canToggleItem("weapon", "no", build, readiness);
    expect(result.canToggle).toBe(false);
  });

  it("blocks toggling grant weapons", () => {
    const build = emptyBuild();
    const readiness = computeBuildAnalysis(build);
    const result = canToggleItem("weapon", "at", build, readiness);
    expect(result.canToggle).toBe(false);
  });

  it("returns false for unknown weapon IDs", () => {
    const build = emptyBuild();
    const readiness = computeBuildAnalysis(build);
    const result = canToggleItem("weapon", "nonexistent", build, readiness);
    expect(result.canToggle).toBe(false);
  });

  it("allows adding a passive when slots are available", () => {
    const build = emptyBuild();
    const readiness = computeBuildAnalysis(build);
    const result = canToggleItem("passive", "wd", build, readiness);
    expect(result.canToggle).toBe(true);
    expect(result.action).toBe("add");
  });

  it("allows removing an equipped passive", () => {
    const build = emptyBuild();
    build.passives = ["wd"];
    const readiness = computeBuildAnalysis(build);
    const result = canToggleItem("passive", "wd", build, readiness);
    expect(result.canToggle).toBe(true);
    expect(result.action).toBe("remove");
  });

  it("blocks adding when passive slots are full", () => {
    const build = emptyBuild();
    build.passives = ["wd", "gn", "gl", "bd", "lgs", "bt"];
    const readiness = computeBuildAnalysis(build);
    const result = canToggleItem("passive", "tm", build, readiness);
    expect(result.canToggle).toBe(false);
  });

  it("blocks toggling stage-bonus passives", () => {
    const build = emptyBuild();
    build.map = "ib"; // gives 'hg' and 'mt' as bonus
    const readiness = computeBuildAnalysis(build);
    const result = canToggleItem("passive", "hg", build, readiness);
    expect(result.canToggle).toBe(false);
  });

  it("returns false for null/empty passive name", () => {
    const build = emptyBuild();
    const readiness = computeBuildAnalysis(build);
    expect(canToggleItem("passive", null, build, readiness).canToggle).toBe(
      false,
    );
    expect(canToggleItem("passive", "", build, readiness).canToggle).toBe(
      false,
    );
  });
});

describe("computeToggleItemPatch", () => {
  it("returns a weapon addition patch without mutating the build", () => {
    const build = emptyBuild();
    const readiness = computeBuildAnalysis(build);

    const patch = computeToggleItemPatch("weapon", "lg", build, readiness);

    expect(patch.weapons).toEqual([
      {
        name: "lg",
        passive: WEAPONS.lg.passive ?? null,
        evolution: WEAPONS.lg.evolution ?? null,
        type: WEAPONS.lg.type ?? "base",
        description: WEAPONS.lg.description ?? null,
      },
    ]);
    expect(build.weapons).toEqual([]);
  });

  it("returns a weapon removal patch without mutating the build", () => {
    const build = emptyBuild();
    build.weapons = [makeWeaponObj("lg"), makeWeaponObj("bg")];
    const readiness = computeBuildAnalysis(build);

    expect(computeToggleItemPatch("weapon", "lg", build, readiness)).toEqual({
      weapons: [makeWeaponObj("bg")],
    });
    expect(build.weapons).toEqual([makeWeaponObj("lg"), makeWeaponObj("bg")]);
  });

  it("returns a removal patch when toggling a ready manual base weapon", () => {
    const build = emptyBuild();
    build.weapons = [makeWeaponObj("cs")];
    build.passives = ["tm"];
    const readiness = computeBuildAnalysis(build);

    expect(readiness.items.evolvedBases).toContain("cs");
    expect(computeToggleItemPatch("weapon", "cs", build, readiness)).toEqual({
      weapons: [],
    });
  });

  it("returns a passive addition patch without mutating the build", () => {
    const build = emptyBuild();
    const readiness = computeBuildAnalysis(build);

    expect(computeToggleItemPatch("passive", "wd", build, readiness)).toEqual({
      passives: ["wd"],
    });
    expect(build.passives).toEqual([]);
  });

  it("returns removal patches and preserves other selected items", () => {
    const build = emptyBuild();
    build.passives = ["wd", "gn"];
    const readiness = computeBuildAnalysis(build);

    expect(computeToggleItemPatch("passive", "wd", build, readiness)).toEqual({
      passives: ["gn"],
    });
    expect(build.passives).toEqual(["wd", "gn"]);
  });

  it("returns null when the requested item cannot be toggled", () => {
    const build = emptyBuild();
    build.map = "ib";
    const readiness = computeBuildAnalysis(build);

    expect(computeToggleItemPatch("weapon", "no", build, readiness)).toBeNull();
  });
});

describe("computeCharacterSelection", () => {
  it("selects a character and adds their locked weapons", () => {
    const build = emptyBuild();
    const result = computeCharacterSelection("40k", build, "mc");
    expect(result.character).toBe("mc");
    expect(result.weapons).toHaveLength(1);
    expect(result.weapons[0].name).toBe("cs");
  });

  it("removes old character weapons when switching", () => {
    const build = emptyBuild();
    build.character = "mc";
    build.weapons = [makeWeaponObj("cs")];
    const result = computeCharacterSelection("40k", build, "tbk");
    expect(result.character).toBe("tbk");
    const weaponNames = result.weapons.map((w) => w.name);
    expect(weaponNames).not.toContain("cs");
    expect(weaponNames).toContain("lg");
  });

  it("clears character when name is null", () => {
    const build = emptyBuild();
    build.character = "mc";
    build.weapons = [makeWeaponObj("cs"), makeWeaponObj("lg")];
    const result = computeCharacterSelection("40k", build, null);
    expect(result.character).toBeNull();
    const weaponNames = result.weapons.map((w) => w.name);
    expect(weaponNames).not.toContain("cs");
    expect(weaponNames).toContain("lg");
  });

  it("clears grant weapons for non-grant characters", () => {
    const build = emptyBuild();
    build.grantBase = "cs";
    const result = computeCharacterSelection("40k", build, "mc");
    expect(result.grantBase).toBe("");
  });

  it("preserves grant weapons for grant characters", () => {
    const build = emptyBuild();
    build.grantBase = "lg";
    build.grantUnlocked = true;
    const result = computeCharacterSelection("40k", build, "tda");
    expect(result.grantBase).toBe("lg");
  });

  it("handles character with multiple locked weapons", () => {
    const build = emptyBuild();
    build.weapons = [makeWeaponObj("lg"), makeWeaponObj("bg")];
    const result = computeCharacterSelection("40k", build, "mmk");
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
    const result = computeCharacterSelection("40k", build, "mmk");
    expect(result.weapons.length).toBeLessThanOrEqual(CONFIG.SLOTS.MAX_WEAPONS);
  });
});

describe("computeMapSelection", () => {
  it("selects a map and removes conflicting weapons", () => {
    const build = emptyBuild();
    build.character = "mc";
    build.weapons = [makeWeaponObj("cs"), makeWeaponObj("no")];
    const result = computeMapSelection("40k", build, "ib");
    expect(result.map).toBe("ib");
    const weaponNames = result.weapons.map((w) => w.name);
    expect(weaponNames).toContain("cs"); // character-locked, kept
    expect(weaponNames).not.toContain("no"); // stage bonus, removed
  });

  it("removes conflicting passives", () => {
    const build = emptyBuild();
    build.passives = ["hg", "wd", "mt"];
    const result = computeMapSelection("40k", build, "ib");
    expect(result.passives).toEqual(["wd"]); // hg and mt are stage bonuses
  });

  it("returns null map for empty name", () => {
    const build = emptyBuild();
    const result = computeMapSelection("40k", build, "");
    expect(result.map).toBeNull();
  });
});

describe("getFilteredChars", () => {
  it("returns all characters for empty query", () => {
    const result = getFilteredChars("40k", "", null);
    const expected = Object.entries(CHARACTERS).filter(
      ([, c]) => c.universe === "40k",
    );
    expect(result).toEqual(expected);
  });

  it("returns all characters when query matches selected character", () => {
    const result = getFilteredChars("40k", "Malum Caedo", "mc");
    const expected = Object.entries(CHARACTERS).filter(
      ([, c]) => c.universe === "40k",
    );
    expect(result).toEqual(expected);
  });

  it("filters by character name", () => {
    const result = getFilteredChars("40k", "malum", null);
    expect(result).toHaveLength(1);
    expect(result[0][1].name).toBe("Malum Caedo");
  });

  it("filters by character name (case insensitive)", () => {
    const result = getFilteredChars("40k", "MALUM", null);
    expect(result).toHaveLength(1);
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
    const names = result.map(([, c]) => c.name);
    expect(names).toContain("Malum Caedo");
  });

  it("returns no results for non-matching query", () => {
    const result = getFilteredChars("40k", "nonexistentcharacter123", null);
    expect(result).toHaveLength(0);
  });

  it("filters AOS characters", () => {
    const result = getFilteredChars("aos", "gotrek", null);
    expect(result.length).toBeGreaterThan(0);
    const names = result.map(([, c]) => c.name);
    expect(names).toContain("Gotrek Gurnisson");
  });
});
