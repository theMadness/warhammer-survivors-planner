import { describe, expect, it } from "vitest";
import computeBuildAnalysis, {
  CHARACTERS,
  deriveBaneListData,
  emptyBuild,
  PASSIVES,
  STAGES,
  WEAPONS,
} from "../js/core.js";

describe("computeBuildAnalysis", () => {
  /* === Empty build === */

  describe("empty build", () => {
    it("returns empty sets and zero slot counts", () => {
      const build = emptyBuild();
      const report = computeBuildAnalysis(build);

      expect(report.items.manualActive).toEqual(new Set());
      expect(report.items.charActive).toEqual(new Set());
      expect(report.items.stageActive).toEqual(new Set());
      expect(report.items.upgradedActive).toEqual(new Set());
      expect(report.items.evolvedBases).toEqual(new Set());
      expect(report.items.available).toEqual(new Set());
      expect(report.weaponsUsed).toBe(0);
      expect(report.passivesUsed).toBe(0);
      expect(report.bane.covered).toEqual(new Set());
      expect(report.bane.missing).toEqual(new Set());
      expect(report.upgradeableWeapons).toEqual(new Set());
      expect(report.upgradesReadyForWeapons).toEqual(new Set());
    });
  });

  /* === Character-granted weapons === */

  describe("character-granted weapons", () => {
    it("includes locked weapon in charActive", () => {
      // Malum Caedo starts with Chainsword (cs)
      const build = emptyBuild();
      build.character = "mc";

      expect(computeBuildAnalysis(build).items.charActive).toContain("cs");
    });

    it("includes two locked weapons for alt characters", () => {
      // Max Mahon & K9 Mastiff starts with Combat Shotgun (cg) and Mechanical Bite (mb)
      const build = emptyBuild();
      build.character = "mmk";
      const report = computeBuildAnalysis(build);

      expect(report.items.charActive).toContain("cg");
      expect(report.items.charActive).toContain("mb");
    });

    it("includes grant weapon for Archeotech character", () => {
      // Technoarcheologist Daedalosus starts with Archeotech (at)
      const build = emptyBuild();
      build.character = "tda";
      build.grantBase = "at";

      expect(computeBuildAnalysis(build).items.charActive).toContain("at");
    });

    it("includes grant weapon for Exotic character (AoS)", () => {
      // Lord-Magnate Brokk Grungsson starts with Exotic Weaponry (ex)
      const build = emptyBuild();
      build.character = "lmb";
      build.grantBase = "ex";

      expect(computeBuildAnalysis(build).items.charActive).toContain("ex");
    });

    it("includes Reliquary for Balphamus Vaulk", () => {
      // Balphamus Vaulk starts with Reliquary (rl) — grant_evo type
      const build = emptyBuild();
      build.character = "bva";
      build.grantEvo = "rl";

      expect(computeBuildAnalysis(build).items.charActive).toContain("rl");
    });
  });

  /* === Stage bonuses === */

  describe("stage bonuses", () => {
    it("only lists pickup IDs from the correct item table and universe", () => {
      for (const stage of Object.values(STAGES)) {
        for (const id of stage.weapons) {
          expect(WEAPONS[id]).toBeDefined();
          expect([stage.universe, "shared"]).toContain(WEAPONS[id].universe);
        }
        for (const id of stage.passives) {
          expect(PASSIVES[id]).toBeDefined();
          expect([stage.universe, "shared"]).toContain(PASSIVES[id].universe);
        }
      }
    });

    it("includes stage bonus weapons and passives in stageActive", () => {
      // Imperial Bastion has weapons: ["no"], passives: ["hg", "mt"]
      const build = emptyBuild();
      build.map = "ib";
      const report = computeBuildAnalysis(build);

      expect(report.items.stageActive).toContain("no");
      expect(report.items.stageActive).toContain("hg");
      expect(report.items.stageActive).toContain("mt");
    });

    it("includes empty stage bonuses for stages with no bonuses", () => {
      // Perils of the Warp has no bonus weapons or passives
      const build = emptyBuild();
      build.map = "ptw";

      expect(computeBuildAnalysis(build).items.stageActive).toEqual(new Set());
    });
  });

  /* === Manual active items === */

  describe("manual active items", () => {
    it("includes selected weapons and passives in manualActive", () => {
      const build = emptyBuild();
      build.weapons = ["cs", "lg"];
      build.passives = ["tm", "gn"];
      const report = computeBuildAnalysis(build);

      expect(report.items.manualActive).toContain("cs");
      expect(report.items.manualActive).toContain("lg");
      expect(report.items.manualActive).toContain("tm");
      expect(report.items.manualActive).toContain("gn");
    });

    it("returns unique active and evolution IDs", () => {
      const build = emptyBuild();
      build.weapons = ["cs", "cs"];
      build.passives = ["tm", "tm"];
      const report = computeBuildAnalysis(build);

      expect(report.items.manualActive).toEqual(new Set(["cs", "tm"]));
      expect(report.items.upgradedActive).toEqual(new Set(["ec"]));
      expect(report.items.evolvedBases).toEqual(new Set(["cs"]));
      expect(report.weaponsUsed).toBe(1);
      expect(report.passivesUsed).toBe(1);
    });
  });

  /* === Slot counting === */

  describe("slot counting", () => {
    it("counts manually selected weapons excluding grant types", () => {
      const build = emptyBuild();
      build.weapons = ["cs", "lg", "bg"];
      build.passives = ["tm", "gn"];
      const report = computeBuildAnalysis(build);

      expect(report.weaponsUsed).toBe(3);
      expect(report.passivesUsed).toBe(2);
    });

    it("counts grantBase toward slot limit when selected", () => {
      const build = emptyBuild();
      build.character = "tda";
      build.grantBase = "at";
      build.weapons = ["cs", "lg"];
      build.passives = ["tm"];
      const report = computeBuildAnalysis(build);

      // at (grantBase selected) counts as 1, cs and lg count as 2 = 3 total
      expect(report.weaponsUsed).toBe(3);
      expect(report.passivesUsed).toBe(1);
    });

    it("does not count grant weapon toward slot when grantBase is not selected", () => {
      // Technoarcheologist Daedalosus has 'at' as a locked grant weapon
      // Without picking grantBase, the locked 'at' should not use a slot
      const build = emptyBuild();
      build.character = "tda";
      build.weapons = ["cs", "lg"];
      const report = computeBuildAnalysis(build);

      // at is in charActive but doesn't count, cs and lg = 2
      expect(report.weaponsUsed).toBe(2);
      expect(report.items.charActive).toContain("at");
    });

    it("counts passives correctly", () => {
      const build = emptyBuild();
      build.weapons = ["cs"];
      build.passives = ["tm", "gn", "gl", "bd", "lgs", "bt"];
      const report = computeBuildAnalysis(build);

      expect(report.weaponsUsed).toBe(1);
      expect(report.passivesUsed).toBe(6);
    });
  });

  /* === Evolution build analysis === */

  describe("evolution build analysis", () => {
    it("marks weapon as upgradedActive when base and passive are both active", () => {
      // Chainsword (cs) + Tape Measure (tm) -> Eviscerator Chainsword (ec)
      const build = emptyBuild();
      build.weapons = ["cs"];
      build.passives = ["tm"];

      expect(computeBuildAnalysis(build).items.upgradedActive).toContain("ec");
    });

    it("marks weapon as upgradeable when base active but passive missing", () => {
      // Chainsword (cs) selected, but Tape Measure (tm) not equipped
      const build = emptyBuild();
      build.weapons = ["cs"];
      build.passives = [];
      const report = computeBuildAnalysis(build);

      expect(report.upgradeableWeapons).toContain("cs");
      expect(report.items.upgradedActive).not.toContain("ec");
    });

    it("marks multiple weapons as upgradedActive", () => {
      // Chainsword (cs) + tm -> ec, Lasgun (lg) + gn -> mg
      const build = emptyBuild();
      build.weapons = ["cs", "lg"];
      build.passives = ["tm", "gn"];
      const report = computeBuildAnalysis(build);

      expect(report.items.upgradedActive).toContain("ec");
      expect(report.items.upgradedActive).toContain("mg");
    });

    it("handles character-granted weapon evolution", () => {
      // Malum Caedo has cs; if tm is selected, ec should be upgradedActive
      const build = emptyBuild();
      build.character = "mc";
      build.passives = ["tm"];

      expect(computeBuildAnalysis(build).items.upgradedActive).toContain("ec");
    });

    it("handles stage-bonus weapon evolution", () => {
      // Imperial Bastion gives Nuln Oil (no); if hg is selected, me should be upgradedActive
      const build = emptyBuild();
      build.map = "ib";
      build.passives = ["hg"];

      expect(computeBuildAnalysis(build).items.upgradedActive).toContain("me");
    });
  });

  /* === Multi-step evolution === */

  describe("multi-step evolution", () => {
    it("handles first step of multi-step evolution", () => {
      // Stormcharged Warhammer (sw) + Token (tk) -> Uskavar (us)
      // Uskavar needs Null Pendant (np) for Ghal Maraz (gm)
      const build = emptyBuild();
      build.character = "rox"; // starts with sw
      build.passives = ["tk"];
      const report = computeBuildAnalysis(build);

      expect(report.items.upgradedActive).toContain("us");
      // Second step not ready — np not equipped
      expect(report.items.upgradedActive).not.toContain("gm");
      expect(report.upgradeableWeapons).toContain("us");
    });

    it("handles full multi-step evolution chain", () => {
      // sw + tk -> us, us + np -> gm
      const build = emptyBuild();
      build.character = "rox";
      build.passives = ["tk", "np"];
      const report = computeBuildAnalysis(build);

      expect(report.items.upgradedActive).toContain("us");
      expect(report.items.upgradedActive).toContain("gm");
    });

    it("marks intermediate evolution as upgradeable when second passive missing", () => {
      // sw + tk -> us ready, but np missing for gm
      const build = emptyBuild();
      build.character = "rox";
      build.passives = ["tk"];

      expect(computeBuildAnalysis(build).upgradeableWeapons).toContain("us");
    });
  });

  /* === Bane coverage === */

  describe("bane coverage", () => {
    it("marks bane as covered when evolved bane weapon is ready", () => {
      // Desert Wasteland has endboss "norn", bane is Gauntlets of Ultramar (gu)
      // gu evolves from Power Fist (pf) + Codex Astartes (ca)
      const build = emptyBuild();
      build.map = "dwt";
      build.weapons = ["pf"];
      build.passives = ["ca"];
      const report = computeBuildAnalysis(build);

      expect(report.bane.covered).toContain("gu");
      expect(report.bane.missing).not.toContain("gu");
    });

    it("marks bane as missing when not ready", () => {
      // Desert Wasteland has endboss "norn", bane is gu
      const build = emptyBuild();
      build.map = "dwt";
      build.weapons = ["pf"];
      build.passives = [];
      const report = computeBuildAnalysis(build);

      expect(report.bane.missing).toContain("gu");
      expect(report.bane.covered).not.toContain("gu");
    });

    it("covers the stage boss with a Reliquary-granted bane evolution", () => {
      const build = emptyBuild();
      build.character = "bva";
      build.map = "dwi";
      build.grantEvo = "gu";
      const report = computeBuildAnalysis(build);

      expect(report.bane.covered).toContain("gu");
      expect(
        deriveBaneListData(build, { endboss: ["norn"] }, report).find(
          ({ weaponId }) => weaponId === "gu",
        )?.selected,
      ).toBe(true);
    });

    it("returns empty bane for stage with no bane boss", () => {
      // Perils of the Warp has endboss "mort" (Mortarion) — no bane weapon
      const build = emptyBuild();
      build.map = "ptw";
      build.weapons = ["pf"];
      build.passives = ["ca"];
      const report = computeBuildAnalysis(build);

      expect(report.bane.covered).toEqual(new Set());
      expect(report.bane.missing).toEqual(new Set());
    });

    it("handles Hobby Table with multiple bosses", () => {
      // Hobby Table (40K) has endboss: ["norn", "guo", "ghaz"]
      // norn -> gu, guo -> wm, ghaz -> be
      const build = emptyBuild();
      build.map = "ht40";
      build.weapons = ["pf"];
      build.passives = ["ca"];
      const report = computeBuildAnalysis(build);

      expect(report.bane.covered).toContain("gu");
      expect(report.bane.missing).toContain("wm");
      expect(report.bane.missing).toContain("be");
    });

    it("covers all banes when all are ready on Hobby Table", () => {
      // pf + ca -> gu (norn), ab + tk -> wm (guo), pk + dls -> be (ghaz)
      const build = emptyBuild();
      build.map = "ht40";
      build.weapons = ["pf", "ab", "pk"];
      build.passives = ["ca", "tk", "dls"];
      const report = computeBuildAnalysis(build);

      expect(report.bane.covered).toContain("gu");
      expect(report.bane.covered).toContain("wm");
      expect(report.bane.covered).toContain("be");
      expect(report.bane.missing).toEqual(new Set());
    });

    it("handles AoS bane coverage", () => {
      // Gnarlwood has endboss "trug", bane is Zangrom-Thaz (zt)
      // zt evolves from Fyrestorm Greataxe (fg2) + Kragg Rune (kmr)
      const build = emptyBuild();
      build.map = "gnw";
      build.weapons = ["fg2"];
      build.passives = ["kmr"];

      expect(computeBuildAnalysis(build).bane.covered).toContain("zt");
    });

    it("handles AoS boss with no bane (Nagash)", () => {
      // Necropolis has endboss "nag" — no bane weapon
      const build = emptyBuild();
      build.map = "nec";
      build.weapons = ["fg2"];
      build.passives = ["kmr"];
      const report = computeBuildAnalysis(build);

      expect(report.bane.covered).toEqual(new Set());
      expect(report.bane.missing).toEqual(new Set());
    });
  });

  /* === upgradesReadyForWeapons === */

  describe("upgradesReadyForWeapons", () => {
    it("lists passive when equipped but no matching weapon selected", () => {
      // Tape Measure (tm) is for Chainsword (cs), but cs not selected
      const build = emptyBuild();
      build.weapons = ["lg"];
      build.passives = ["tm"];

      expect(computeBuildAnalysis(build).upgradesReadyForWeapons).toContain(
        "tm",
      );
    });

    it("does not list passive when matching weapon is active", () => {
      // tm + cs both active — tm is used
      const build = emptyBuild();
      build.weapons = ["cs"];
      build.passives = ["tm"];

      expect(computeBuildAnalysis(build).upgradesReadyForWeapons).not.toContain(
        "tm",
      );
    });

    it("lists passive for multi-step evolution when ancestor is active", () => {
      // Null Pendant (np) is for Uskavar (us), which evolves from Stormcharged Warhammer (sw)
      // If sw is active and np is equipped, np should NOT be in upgradesReadyForWeapons
      const build = emptyBuild();
      build.character = "rox"; // starts with sw
      build.passives = ["tk", "np"];

      // np matches us (evolution of sw), and sw is active via character
      expect(computeBuildAnalysis(build).upgradesReadyForWeapons).not.toContain(
        "np",
      );
    });

    it("lists passive for multi-step evolution when no matching weapon", () => {
      // np equipped but sw not selected
      const build = emptyBuild();
      build.weapons = ["fg2"];
      build.passives = ["np"];

      expect(computeBuildAnalysis(build).upgradesReadyForWeapons).toContain(
        "np",
      );
    });

    it("lists multiple unused passives", () => {
      const build = emptyBuild();
      build.weapons = ["cs"];
      build.passives = ["tm", "gn", "gl"];
      const report = computeBuildAnalysis(build);

      // tm is used by cs; gn and gl are not used
      expect(report.upgradesReadyForWeapons).toContain("gn");
      expect(report.upgradesReadyForWeapons).toContain("gl");
      expect(report.upgradesReadyForWeapons).not.toContain("tm");
    });

    it("handles passives with no weapon match at all", () => {
      // Some passives may not correspond to any weapon in the universe
      // They should appear in upgradesReadyForWeapons if equipped
      const build = emptyBuild();
      build.weapons = [];
      build.passives = ["wd"]; // White Dwarf — shared passive

      // wd is used by se (Storm Eagle Rocket) and rg (Rope & Grapnel)
      // Since neither is active, wd should be in upgradesReadyForWeapons
      expect(computeBuildAnalysis(build).upgradesReadyForWeapons).toContain(
        "wd",
      );
    });
  });

  /* === Grant evolved weapons (character starts with evolved grant) === */

  describe("grant evolved weapons", () => {
    it("includes Reliquary in charActive for Balphamus Vaulk", () => {
      // Balphamus Vaulk starts with rl (Reliquary, grant_evolved type)
      const build = emptyBuild();
      build.character = "bva";
      const report = computeBuildAnalysis(build);

      // rl is in the character's weapons array, so it should be in charActive
      expect(report.items.charActive).toContain("rl");
    });

    it("includes Artefacts of Power in charActive for Drekki Flynt", () => {
      // Drekki Flynt starts with ap (Artefacts of Power, grant_evolved type)
      const build = emptyBuild();
      build.character = "dfl";
      const report = computeBuildAnalysis(build);

      expect(report.items.charActive).toContain("ap");
    });

    it("includes Ghal Maraz in charActive for Celestant-Prime", () => {
      // Celestant-Prime starts with gm (Ghal Maraz, gift type)
      const build = emptyBuild();
      build.character = "cph";
      const report = computeBuildAnalysis(build);

      expect(report.items.charActive).toContain("gm");
    });

    it("includes Uskavar in charActive for Lord-Commander Bastian Carthalos", () => {
      // Lord-Commander Bastian Carthalos starts with us (Uskavar, gift type)
      const build = emptyBuild();
      build.character = "lcb";
      const report = computeBuildAnalysis(build);

      expect(report.items.charActive).toContain("us");
    });

    it("includes Long-Fusil in charActive for Major Docheval", () => {
      // Major Docheval starts with lf (Long-Fusil, evol type)
      const build = emptyBuild();
      build.character = "mdc";
      const report = computeBuildAnalysis(build);

      expect(report.items.charActive).toContain("lf");
    });

    it("does not count grant_evolved weapons toward slot usage", () => {
      // Balphamus Vaulk starts with rl (grant_evolved) — should use 0 slots
      const build = emptyBuild();
      build.character = "bva";
      build.weapons = ["cs", "lg"];
      const report = computeBuildAnalysis(build);

      expect(report.weaponsUsed).toBe(2);
      expect(report.items.charActive).toContain("rl");
    });

    it("does not count gift-type char weapons toward slot usage", () => {
      // Celestant-Prime starts with gm (gift type) — should use 0 slots
      const build = emptyBuild();
      build.character = "cph";
      build.weapons = ["ta", "bp"];
      const report = computeBuildAnalysis(build);

      expect(report.weaponsUsed).toBe(2);
      expect(report.items.charActive).toContain("gm");
    });

    it("includes grantEvo in charActive for Reliquary character", () => {
      // Balphamus Vaulk has rl (grant_evolved) — grantEvo should be in charActive
      const build = emptyBuild();
      build.character = "bva";
      build.grantEvo = "mg";
      const report = computeBuildAnalysis(build);

      expect(report.items.charActive).toContain("rl");
      expect(report.items.charActive).toContain("mg");
    });

    it("does not mark a base upgradeable when its evolution is already picked", () => {
      const build = emptyBuild();
      build.character = "bva";
      build.grantEvo = "tr";
      build.weapons = ["sp"];

      const report = computeBuildAnalysis(build);

      expect(report.items.charActive).toContain("tr");
      expect(report.upgradeableWeapons).not.toContain("sp");
    });

    it("does not accumulate grantEvo across multiple calls", () => {
      // Changing grantEvo should replace the old value, not accumulate
      const build = emptyBuild();
      build.character = "bva";
      build.grantEvo = "mg";
      computeBuildAnalysis(build);

      // Change to a different grantEvo
      build.grantEvo = "hb";
      const report = computeBuildAnalysis(build);

      // Should only have rl and hb, not mg
      expect(report.items.charActive).toContain("rl");
      expect(report.items.charActive).toContain("hb");
      expect(report.items.charActive).not.toContain("mg");
    });

    it("does not mutate static CHARACTERS character weapons array", () => {
      // Ensure charActive is a copy, not a reference to static data
      const charData = CHARACTERS["bva"];
      const originalLength = charData.weapons.length;

      const build = emptyBuild();
      build.character = "bva";
      build.grantEvo = "mg";
      computeBuildAnalysis(build);

      // Static data should be unchanged
      expect(charData.weapons.length).toBe(originalLength);
      expect(charData.weapons).not.toContain("mg");
    });

    it("counts grantEvo weapon toward slot usage", () => {
      // Balphamus Vaulk has rl (grant_evolved, no slot) + grantEvo mg (uses 1 slot)
      const build = emptyBuild();
      build.character = "bva";
      build.grantEvo = "mg";
      build.weapons = ["cs", "lg"];
      const report = computeBuildAnalysis(build);

      // rl doesn't count, mg counts as 1, cs and lg count as 2 = 3 total
      expect(report.weaponsUsed).toBe(3);
      expect(report.items.charActive).toContain("rl");
      expect(report.items.charActive).toContain("mg");
    });

    it("does not count grantEvo toward slot if it is grant_evolved type", () => {
      // Technoarcheologist Daedalosus: at (grant) -> rl (grant_evolved)
      // rl is grant_evolved type, so it should not count
      const build = emptyBuild();
      build.character = "tda";
      build.grantBase = "at";
      build.grantEvo = "rl";
      build.weapons = ["cs"];
      const report = computeBuildAnalysis(build);

      // at is grant (1 slot), rl is grant_evolved (no slot), cs = 1
      expect(report.weaponsUsed).toBe(2);
    });

    it("counts grantBase weapon toward slot usage", () => {
      // Technoarcheologist Daedalosus has at (Archeotech, grant type) — grantBase uses 1 slot
      const build = emptyBuild();
      build.character = "tda";
      build.grantBase = "at";
      build.weapons = ["cs", "lg"];
      const report = computeBuildAnalysis(build);

      // at counts as 1, cs and lg count as 2 = 3 total
      expect(report.weaponsUsed).toBe(3);
      expect(report.items.charActive).toContain("at");
    });

    it("does not count grantBase if not selected", () => {
      // Technoarcheologist Daedalosus has 'at' as a locked weapon, so it's always in charActive
      // but does NOT count as a slot when grantBase is not selected.
      const build = emptyBuild();
      build.character = "tda";
      build.weapons = ["cs"];
      const report = computeBuildAnalysis(build);

      // at is in charActive but doesn't count, cs = 1
      expect(report.weaponsUsed).toBe(1);
      expect(report.items.charActive).toContain("at");
    });
  });

  /* === Combined scenarios === */

  describe("combined scenarios", () => {
    it("handles a full build with character, map, weapons, and passives", () => {
      const build = emptyBuild();
      build.character = "cmc"; // starts with pf
      build.map = "dwt"; // endboss norn, bane gu
      build.weapons = ["cs", "lg"];
      build.passives = ["ca", "tm", "gn"];
      const report = computeBuildAnalysis(build);

      // Character weapon
      expect(report.items.charActive).toContain("pf");
      // Manual weapons and passives
      expect(report.items.manualActive).toContain("cs");
      expect(report.items.manualActive).toContain("lg");
      expect(report.items.manualActive).toContain("ca");
      expect(report.items.manualActive).toContain("tm");
      expect(report.items.manualActive).toContain("gn");
      // Stage bonuses
      expect(report.items.stageActive).toContain("se");
      // Evolutions: pf+ca->gu, cs+tm->ec, lg+gn->mg
      expect(report.items.upgradedActive).toContain("gu");
      expect(report.items.upgradedActive).toContain("ec");
      expect(report.items.upgradedActive).toContain("mg");
      // Bane covered
      expect(report.bane.covered).toContain("gu");
      // Slot counts (3 manual weapons, 3 manual passives)
      expect(report.weaponsUsed).toBe(2);
      expect(report.passivesUsed).toBe(3);
    });

    it("handles grant character with evolution", () => {
      // Technoarcheologist Daedalosus has at (grant) -> rl (grant_evolved)
      const build = emptyBuild();
      build.character = "tda";
      build.grantBase = "at";
      build.grantEvo = "rl";
      build.weapons = ["cs"];
      build.passives = ["tm"];
      const report = computeBuildAnalysis(build);

      expect(report.items.charActive).toContain("at");
      expect(report.items.charActive).toContain("rl");
      expect(report.items.upgradedActive).toContain("ec");
      // at (grantBase selected) counts as 1, rl (grant_evolved) doesn't count, cs = 1
      expect(report.weaponsUsed).toBe(2);
    });

    it("handles grant character without grantBase selected", () => {
      // Technoarcheologist Daedalosus with no grantBase or grantEvo — locked 'at' doesn't use a slot
      const build = emptyBuild();
      build.character = "tda";
      build.weapons = ["cs"];
      build.passives = ["tm"];
      const report = computeBuildAnalysis(build);

      expect(report.items.charActive).toContain("at");
      expect(report.items.charActive).not.toContain("rl");
      // at is in charActive but doesn't count (no grantBase), cs = 1
      expect(report.weaponsUsed).toBe(1);
    });
  });
});

describe("deriveBaneListData", () => {
  const weapons = {
    manual: { baneOf: "boss-a" },
    missing: { baneOf: "boss-a" },
    ready: { baneOf: "boss-b" },
  };

  it("marks bane weapons selected when manually equipped or evolution-ready", () => {
    expect(
      deriveBaneListData(
        { weapons: [{ name: "manual" }] },
        { endboss: ["boss-a", "boss-b"] },
        { items: { upgradedActive: new Set(["ready"]) } },
        weapons,
      ),
    ).toEqual([
      { weaponId: "manual", bossId: "boss-a", selected: true },
      { weaponId: "missing", bossId: "boss-a", selected: false },
      { weaponId: "ready", bossId: "boss-b", selected: true },
    ]);
  });

  it("returns an empty list when the stage has no endboss", () => {
    expect(
      deriveBaneListData(
        { weapons: [] },
        {},
        { items: { upgradedActive: new Set() } },
        weapons,
      ),
    ).toEqual([]);
  });
});
