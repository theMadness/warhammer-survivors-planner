import { describe, it, expect } from "vitest";
import computeBuildReadiness, {
  filterItemsByCategory,
  emptyBuild,
  WEAPONS,
  PASSIVES,
  GAME_DATA,
} from "../js/core.js";

// Build weapon order from WEAPONS directly (same as hydrateGameData did)
const allWeaponsOrder40k = Object.entries(WEAPONS)
  .filter(([, w]) => w.universe === "40k" || w.universe === "shared")
  .map(([id]) => id);
const allWeaponsOrderAos = Object.entries(WEAPONS)
  .filter(([, w]) => w.universe === "aos" || w.universe === "shared")
  .map(([id]) => id);

// Derive passive lists per universe (uData.passives is empty at module load)
const passives40k = Object.keys(PASSIVES).filter(
  (id) => PASSIVES[id].universe === "40k" || PASSIVES[id].universe === "shared",
);
const passivesAos = Object.keys(PASSIVES).filter(
  (id) => PASSIVES[id].universe === "aos" || PASSIVES[id].universe === "shared",
);

describe("filterItemsByCategory", () => {
  /* === Empty build === */

  describe("empty build", () => {
    it('returns all weapons with "all" filter', () => {
      const build = emptyBuild();
      const readiness = computeBuildReadiness(build, "40k");
      const filtered = filterItemsByCategory(
        allWeaponsOrder40k,
        "all",
        "",
        readiness,
        true,
      );
      expect(filtered).toEqual(allWeaponsOrder40k);
    });

    it('returns all passives with "all" filter', () => {
      const build = emptyBuild();
      const readiness = computeBuildReadiness(build, "40k");
      const filtered = filterItemsByCategory(
        passives40k,
        "all",
        "",
        readiness,
        false,
      );
      expect(filtered).toEqual(passives40k);
    });

    it('filters evolved weapons out with "base" filter', () => {
      const build = emptyBuild();
      const readiness = computeBuildReadiness(build, "40k");
      const filtered = filterItemsByCategory(
        allWeaponsOrder40k,
        "base",
        "",
        readiness,
        true,
      );
      for (const id of filtered) {
        const w = WEAPONS[id];
        expect(w.type === "evol" || w.type === "gift").toBe(false);
      }
    });

    it('returns only evolved weapons with "upgrades" filter', () => {
      const build = emptyBuild();
      const readiness = computeBuildReadiness(build, "40k");
      const filtered = filterItemsByCategory(
        allWeaponsOrder40k,
        "upgrades",
        "",
        readiness,
        true,
      );
      for (const id of filtered) {
        const w = WEAPONS[id];
        expect(["evol", "gift", "grant_evolved"].includes(w.type)).toBe(true);
      }
    });

    it('returns no weapons with "sealed" filter when not at cap', () => {
      const build = emptyBuild();
      const readiness = computeBuildReadiness(build, "40k");
      const filtered = filterItemsByCategory(
        allWeaponsOrder40k,
        "sealed",
        "",
        readiness,
        true,
      );
      expect(filtered).toEqual([]);
    });

    it('returns no passives with "sealed" filter when not at cap', () => {
      const build = emptyBuild();
      const readiness = computeBuildReadiness(build, "40k");
      const filtered = filterItemsByCategory(
        passives40k,
        "sealed",
        "",
        readiness,
        false,
      );
      expect(filtered).toEqual([]);
    });
  });

  /* === Search filter === */

  describe("search filter", () => {
    it("filters weapons by name", () => {
      const build = emptyBuild();
      const readiness = computeBuildReadiness(build, "40k");
      const filtered = filterItemsByCategory(
        allWeaponsOrder40k,
        "all",
        "chainsword",
        readiness,
        true,
      );
      expect(filtered.length).toBeGreaterThan(0);
      for (const id of filtered) {
        const name = WEAPONS[id]?.name?.toLowerCase() || id.toLowerCase();
        expect(
          name.includes("chainsword") ||
            id.toLowerCase().includes("chainsword"),
        ).toBe(true);
      }
    });

    it("filters passives by name", () => {
      const build = emptyBuild();
      const readiness = computeBuildReadiness(build, "40k");
      const filtered = filterItemsByCategory(
        passives40k,
        "all",
        "tape",
        readiness,
        false,
      );
      expect(filtered.length).toBeGreaterThan(0);
      for (const id of filtered) {
        const name = PASSIVES[id]?.name?.toLowerCase() || id.toLowerCase();
        expect(name.includes("tape") || id.toLowerCase().includes("tape")).toBe(
          true,
        );
      }
    });

    it("returns empty when search matches nothing", () => {
      const build = emptyBuild();
      const readiness = computeBuildReadiness(build, "40k");
      const filtered = filterItemsByCategory(
        allWeaponsOrder40k,
        "all",
        "zzzznonexistent",
        readiness,
        true,
      );
      expect(filtered).toEqual([]);
    });

    it("combines search with category filter", () => {
      const build = emptyBuild();
      const readiness = computeBuildReadiness(build, "40k");
      const filtered = filterItemsByCategory(
        allWeaponsOrder40k,
        "base",
        "war",
        readiness,
        true,
      );
      for (const id of filtered) {
        const w = WEAPONS[id];
        expect(w.type === "evol" || w.type === "gift").toBe(false);
      }
    });
  });

  /* === Sealed filter at cap === */

  describe("sealed filter at cap", () => {
    it("shows sealed weapons when at weapon cap", () => {
      const build = emptyBuild();
      build.weapons = ["cs", "lg", "bg", "sf", "fl", "cg"];
      const readiness = computeBuildReadiness(build, "40k");
      expect(readiness.weaponsUsed).toBe(6);
      const filtered = filterItemsByCategory(
        allWeaponsOrder40k,
        "sealed",
        "",
        readiness,
        true,
      );
      // Should exclude active, evolved, and grant weapons
      for (const id of filtered) {
        const w = WEAPONS[id];
        expect(w.type === "evol" || w.type === "gift").toBe(false);
        expect(w.type === "grant" || w.type === "grant_evo").toBe(false);
        expect(build.weapons.includes(id)).toBe(false);
      }
    });

    it("shows sealed passives when at passive cap", () => {
      const build = emptyBuild();
      build.passives = ["wd", "gn", "gl", "bd", "lgs", "bt"];
      const readiness = computeBuildReadiness(build, "40k");
      expect(readiness.passivesUsed).toBe(6);
      const filtered = filterItemsByCategory(
        passives40k,
        "sealed",
        "",
        readiness,
        false,
      );
      for (const id of filtered) {
        expect(build.passives.includes(id)).toBe(false);
      }
    });
  });

  /* === Base filter === */

  describe("base filter", () => {
    it("excludes evolved weapons", () => {
      const build = emptyBuild();
      const readiness = computeBuildReadiness(build, "40k");
      const filtered = filterItemsByCategory(
        allWeaponsOrder40k,
        "base",
        "",
        readiness,
        true,
      );
      const evolvedInFiltered = filtered.filter(
        (id) => WEAPONS[id]?.type === "evol" || WEAPONS[id]?.type === "gift",
      );
      expect(evolvedInFiltered).toEqual([]);
    });

    it("base filter shows Archeotech but not Reliquary", () => {
      const build = emptyBuild();
      const readiness = computeBuildReadiness(build, "40k");
      const filtered = filterItemsByCategory(
        allWeaponsOrder40k,
        "base",
        "",
        readiness,
        true,
      );
      expect(filtered).toContain("at");
      expect(filtered).not.toContain("rl");
    });

    it("upgrades filter shows Reliquary but not Archeotech", () => {
      const build = emptyBuild();
      const readiness = computeBuildReadiness(build, "40k");
      const filtered = filterItemsByCategory(
        allWeaponsOrder40k,
        "upgrades",
        "",
        readiness,
        true,
      );
      expect(filtered).toContain("rl");
      expect(filtered).not.toContain("at");
    });

    it("excludes upgrade passives", () => {
      const build = emptyBuild();
      build.weapons = ["cs"];
      build.passives = ["tm"];
      const readiness = computeBuildReadiness(build, "40k");
      const filtered = filterItemsByCategory(
        passives40k,
        "base",
        "",
        readiness,
        false,
      );
      // tm is used to upgrade cs weapon, so it should be excluded from base
      expect(filtered).not.toContain("tm");
    });
  });

  /* === Upgrades filter === */

  describe("upgrades filter", () => {
    it("includes evolved and grant_evo weapons", () => {
      const build = emptyBuild();
      const readiness = computeBuildReadiness(build, "40k");
      const filtered = filterItemsByCategory(
        allWeaponsOrder40k,
        "upgrades",
        "",
        readiness,
        true,
      );
      for (const id of filtered) {
        const w = WEAPONS[id];
        expect(["evol", "gift", "grant_evolved"].includes(w.type)).toBe(true);
      }
    });

    it("excludes grant weapons from upgrades filter", () => {
      const build = emptyBuild();
      const readiness = computeBuildReadiness(build, "40k");
      const filtered = filterItemsByCategory(
        allWeaponsOrder40k,
        "upgrades",
        "",
        readiness,
        true,
      );
      for (const id of filtered) {
        const w = WEAPONS[id];
        expect(w.type === "grant").toBe(false);
      }
    });

    it("includes only upgrade-related passives", () => {
      const build = emptyBuild();
      build.weapons = ["cs", "lg"];
      build.passives = ["tm"];
      const readiness = computeBuildReadiness(build, "40k");
      const filtered = filterItemsByCategory(
        passives40k,
        "upgrades",
        "",
        readiness,
        false,
      );
      // tm is used to upgrade cs weapon, so it should be in upgrades
      expect(filtered).toContain("tm");
      for (const id of filtered) {
        const allActive = readiness.items.manualActive.concat(
          readiness.items.charActive,
          readiness.items.stageActive,
        );
        const allWeapons = allActive.filter((w) => WEAPONS[w] !== undefined);
        const allUpgraded = readiness.items.upgradedActive;
        const isUpgradePassive = allWeapons
          .concat(allUpgraded)
          .some((w) => WEAPONS[w]?.passive === id);
        expect(isUpgradePassive).toBe(true);
      }
    });
  });

  /* === AoS universe === */

  describe("AoS universe", () => {
    it("filters AoS weapons correctly", () => {
      const build = emptyBuild();
      const readiness = computeBuildReadiness(build, "aos");
      const filtered = filterItemsByCategory(
        allWeaponsOrderAos,
        "all",
        "",
        readiness,
        true,
      );
      expect(filtered).toEqual(allWeaponsOrderAos);
    });

    it("filters AoS passives correctly", () => {
      const build = emptyBuild();
      const readiness = computeBuildReadiness(build, "aos");
      const filtered = filterItemsByCategory(
        passivesAos,
        "all",
        "",
        readiness,
        false,
      );
      expect(filtered).toEqual(passivesAos);
    });
  });

  /* === Character-granted items === */

  describe("character-granted items", () => {
    it("excludes character locked weapon from sealed list", () => {
      const build = emptyBuild();
      build.character = "mc";
      build.weapons = ["lg", "bg", "sf", "fl", "cg", "wb"];
      const readiness = computeBuildReadiness(build, "40k");
      expect(readiness.weaponsUsed).toBe(6);
      const filtered = filterItemsByCategory(
        allWeaponsOrder40k,
        "sealed",
        "",
        readiness,
        true,
      );
      // cs is character-locked, so it should not appear in sealed
      expect(filtered).not.toContain("cs");
    });

    it("excludes grant weapon from sealed list", () => {
      const build = emptyBuild();
      build.character = "tda";
      build.grantBase = "at";
      build.weapons = ["lg", "bg", "sf", "fl", "cg"];
      const readiness = computeBuildReadiness(build, "40k");
      // at (grant) counts as 1, 5 manual weapons = 6 total
      expect(readiness.weaponsUsed).toBe(6);
      const filtered = filterItemsByCategory(
        allWeaponsOrder40k,
        "sealed",
        "",
        readiness,
        true,
      );
      expect(filtered).not.toContain("at");
    });
  });

  /* === Stage bonus items === */

  describe("stage bonus items", () => {
    it("excludes stage bonus weapon from sealed list", () => {
      const build = emptyBuild();
      build.map = "ib";
      build.weapons = ["cs", "lg", "bg", "sf", "fl", "cg"];
      const readiness = computeBuildReadiness(build, "40k");
      expect(readiness.weaponsUsed).toBe(6);
      const filtered = filterItemsByCategory(
        allWeaponsOrder40k,
        "sealed",
        "",
        readiness,
        true,
      );
      // no is stage bonus, so it should not appear in sealed
      expect(filtered).not.toContain("no");
    });
  });

  /* === Grant evolved weapons in filters === */

  describe("grant evolved weapons in filters", () => {
    it("includes Reliquary in upgrades filter for Balphamus Vaulk", () => {
      const build = emptyBuild();
      build.character = "bva";
      const readiness = computeBuildReadiness(build, "40k");
      const filtered = filterItemsByCategory(
        allWeaponsOrder40k,
        "upgrades",
        "",
        readiness,
        true,
      );
      expect(filtered).toContain("rl");
    });

    it("includes Artefacts of Power in upgrades filter for Drekki Flynt", () => {
      const build = emptyBuild();
      build.character = "dfl";
      const readiness = computeBuildReadiness(build, "aos");
      const filtered = filterItemsByCategory(
        allWeaponsOrderAos,
        "upgrades",
        "",
        readiness,
        true,
      );
      expect(filtered).toContain("ap");
    });

    it("excludes character-locked grant_evolved from sealed list", () => {
      const build = emptyBuild();
      build.character = "bva";
      build.weapons = ["cs", "lg", "bg", "sf", "fl", "cg"];
      const readiness = computeBuildReadiness(build, "40k");
      expect(readiness.weaponsUsed).toBe(6);
      const filtered = filterItemsByCategory(
        allWeaponsOrder40k,
        "sealed",
        "",
        readiness,
        true,
      );
      // rl is character-locked, so it should not appear in sealed
      expect(filtered).not.toContain("rl");
    });

    it("includes Ghal Maraz in upgrades filter for Celestant-Prime", () => {
      const build = emptyBuild();
      build.character = "cph";
      const readiness = computeBuildReadiness(build, "aos");
      const filtered = filterItemsByCategory(
        allWeaponsOrderAos,
        "upgrades",
        "",
        readiness,
        true,
      );
      expect(filtered).toContain("gm");
    });

    it("includes Uskavar in upgrades filter for Lord-Commander Bastian Carthalos", () => {
      const build = emptyBuild();
      build.character = "lcb";
      const readiness = computeBuildReadiness(build, "aos");
      const filtered = filterItemsByCategory(
        allWeaponsOrderAos,
        "upgrades",
        "",
        readiness,
        true,
      );
      expect(filtered).toContain("us");
    });

    it("includes Long-Fusil in upgrades filter for Major Docheval", () => {
      const build = emptyBuild();
      build.character = "mdc";
      const readiness = computeBuildReadiness(build, "aos");
      const filtered = filterItemsByCategory(
        allWeaponsOrderAos,
        "upgrades",
        "",
        readiness,
        true,
      );
      expect(filtered).toContain("lf");
    });
  });
});
