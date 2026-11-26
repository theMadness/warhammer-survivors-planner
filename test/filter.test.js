import { describe, expect, it } from "vitest";
import computeBuildAnalysis, {
  emptyBuild,
  filterItemsByCategory,
  PASSIVES,
  WEAPONS,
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
      expect(
        filterItemsByCategory(
          allWeaponsOrder40k,
          "all",
          "",
          computeBuildAnalysis(emptyBuild()),
          true,
        ),
      ).toEqual(allWeaponsOrder40k);
    });

    it('returns all passives with "all" filter', () => {
      expect(
        filterItemsByCategory(
          passives40k,
          "all",
          "",
          computeBuildAnalysis(emptyBuild()),
          false,
        ),
      ).toEqual(passives40k);
    });

    it('filters evolved weapons out with "base" filter', () => {
      for (const id of filterItemsByCategory(
        allWeaponsOrder40k,
        "base",
        "",
        computeBuildAnalysis(emptyBuild()),
        true,
      )) {
        const w = WEAPONS[id];
        expect(w.type === "evol" || w.type === "gift").toBe(false);
      }
    });

    it('returns only evolved weapons with "upgrades" filter', () => {
      for (const id of filterItemsByCategory(
        allWeaponsOrder40k,
        "upgrades",
        "",
        computeBuildAnalysis(emptyBuild()),
        true,
      )) {
        expect(
          ["evol", "gift", "grant_evolved"].includes(WEAPONS[id].type),
        ).toBe(true);
      }
    });

    it('returns no weapons with "sealed" filter when not at cap', () => {
      expect(
        filterItemsByCategory(
          allWeaponsOrder40k,
          "sealed",
          "",
          computeBuildAnalysis(emptyBuild()),
          true,
        ),
      ).toEqual([]);
    });

    it('returns no passives with "sealed" filter when not at cap', () => {
      expect(
        filterItemsByCategory(
          passives40k,
          "sealed",
          "",
          computeBuildAnalysis(emptyBuild()),
          false,
        ),
      ).toEqual([]);
    });
  });

  /* === Search filter === */

  describe("search filter", () => {
    it("filters weapons by name", () => {
      const build = emptyBuild();
      const filtered = filterItemsByCategory(
        allWeaponsOrder40k,
        "all",
        "chainsword",
        computeBuildAnalysis(build),
        true,
      );
      expect(filtered.length).toBeGreaterThan(0);
      for (const id of filtered) {
        expect(
          (WEAPONS[id]?.name?.toLowerCase() || id.toLowerCase()).includes(
            "chainsword",
          ) || id.toLowerCase().includes("chainsword"),
        ).toBe(true);
      }
    });

    it("filters passives by name", () => {
      const build = emptyBuild();
      const filtered = filterItemsByCategory(
        passives40k,
        "all",
        "tape",
        computeBuildAnalysis(build),
        false,
      );
      expect(filtered.length).toBeGreaterThan(0);
      for (const id of filtered) {
        expect(
          (PASSIVES[id]?.name?.toLowerCase() || id.toLowerCase()).includes(
            "tape",
          ) || id.toLowerCase().includes("tape"),
        ).toBe(true);
      }
    });

    it("returns empty when search matches nothing", () => {
      expect(
        filterItemsByCategory(
          allWeaponsOrder40k,
          "all",
          "zzzznonexistent",
          computeBuildAnalysis(emptyBuild()),
          true,
        ),
      ).toEqual([]);
    });

    it("combines search with category filter", () => {
      for (const id of filterItemsByCategory(
        allWeaponsOrder40k,
        "base",
        "war",
        computeBuildAnalysis(emptyBuild()),
        true,
      )) {
        expect(WEAPONS[id].type === "evol" || WEAPONS[id].type === "gift").toBe(
          false,
        );
      }
    });
  });

  /* === Sealed filter at cap === */

  describe("sealed filter at cap", () => {
    it("shows sealed weapons when at weapon cap", () => {
      const build = emptyBuild();
      build.weapons = ["cs", "lg", "bg", "sf", "fl", "cg"];
      const buildAnalysis = computeBuildAnalysis(build);
      expect(buildAnalysis.weaponsUsed).toBe(6);
      const filtered = filterItemsByCategory(
        allWeaponsOrder40k,
        "sealed",
        "",
        buildAnalysis,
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
      const buildAnalysis = computeBuildAnalysis(build);
      expect(buildAnalysis.passivesUsed).toBe(6);
      const filtered = filterItemsByCategory(
        passives40k,
        "sealed",
        "",
        buildAnalysis,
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
      expect(
        filterItemsByCategory(
          allWeaponsOrder40k,
          "base",
          "",
          computeBuildAnalysis(emptyBuild()),
          true,
        ).filter(
          (id) => WEAPONS[id]?.type === "evol" || WEAPONS[id]?.type === "gift",
        ),
      ).toEqual([]);
    });

    it("base filter shows Archeotech but not Reliquary", () => {
      const filtered = filterItemsByCategory(
        allWeaponsOrder40k,
        "base",
        "",
        computeBuildAnalysis(emptyBuild()),
        true,
      );
      expect(filtered).toContain("at");
      expect(filtered).not.toContain("rl");
    });

    it("upgrades filter shows Reliquary but not Archeotech", () => {
      const filtered = filterItemsByCategory(
        allWeaponsOrder40k,
        "upgrades",
        "",
        computeBuildAnalysis(emptyBuild()),
        true,
      );
      expect(filtered).toContain("rl");
      expect(filtered).not.toContain("at");
    });

    it("excludes upgrade passives", () => {
      const build = emptyBuild();
      build.weapons = ["cs"];
      build.passives = ["tm"];
      expect(
        filterItemsByCategory(
          passives40k,
          "base",
          "",
          computeBuildAnalysis(build),
          false,
        ),
      ).not.toContain("tm");
      // tm is used to upgrade cs weapon, so it should be excluded from base
    });
  });

  /* === Upgrades filter === */

  describe("upgrades filter", () => {
    it("includes evolved and grant_evo weapons", () => {
      for (const id of filterItemsByCategory(
        allWeaponsOrder40k,
        "upgrades",
        "",
        computeBuildAnalysis(emptyBuild()),
        true,
      )) {
        expect(
          ["evol", "gift", "grant_evolved"].includes(WEAPONS[id].type),
        ).toBe(true);
      }
    });

    it("excludes grant weapons from upgrades filter", () => {
      for (const id of filterItemsByCategory(
        allWeaponsOrder40k,
        "upgrades",
        "",
        computeBuildAnalysis(emptyBuild()),
        true,
      )) {
        expect(WEAPONS[id].type === "grant").toBe(false);
      }
    });

    it("includes only upgrade-related passives", () => {
      const build = emptyBuild();
      build.weapons = ["cs", "lg"];
      build.passives = ["tm"];
      const buildAnalysis = computeBuildAnalysis(build);
      const filtered = filterItemsByCategory(
        passives40k,
        "upgrades",
        "",
        buildAnalysis,
        false,
      );
      // tm is used to upgrade cs weapon, so it should be in upgrades
      expect(filtered).toContain("tm");
      for (const id of filtered) {
        expect(
          [
            ...buildAnalysis.items.manualActive,
            ...buildAnalysis.items.charActive,
            ...buildAnalysis.items.stageActive,
          ].some((weapon) => WEAPONS[weapon]?.passive === id) ||
            buildAnalysis.items.upgradedActive.some(
              (weapon) => WEAPONS[weapon]?.passive === id,
            ),
        ).toBe(true);
      }
    });
  });

  /* === AoS universe === */

  describe("AoS universe", () => {
    it("filters AoS weapons correctly", () => {
      expect(
        filterItemsByCategory(
          allWeaponsOrderAos,
          "all",
          "",
          computeBuildAnalysis(emptyBuild()),
          true,
        ),
      ).toEqual(allWeaponsOrderAos);
    });

    it("filters AoS passives correctly", () => {
      expect(
        filterItemsByCategory(
          passivesAos,
          "all",
          "",
          computeBuildAnalysis(emptyBuild()),
          false,
        ),
      ).toEqual(passivesAos);
    });
  });

  /* === Character-granted items === */

  describe("character-granted items", () => {
    it("excludes character locked weapon from sealed list", () => {
      const build = emptyBuild();
      build.character = "mc";
      build.weapons = ["lg", "bg", "sf", "fl", "cg", "wb"];
      const buildAnalysis = computeBuildAnalysis(build);
      expect(buildAnalysis.weaponsUsed).toBe(6);
      // cs is character-locked, so it should not appear in sealed
      expect(
        filterItemsByCategory(
          allWeaponsOrder40k,
          "sealed",
          "",
          buildAnalysis,
          true,
        ),
      ).not.toContain("cs");
    });

    it("excludes grant weapon from sealed list", () => {
      const build = emptyBuild();
      build.character = "tda";
      build.grantBase = "at";
      build.weapons = ["lg", "bg", "sf", "fl", "cg"];
      const buildAnalysis = computeBuildAnalysis(build);
      // at (grant) counts as 1, 5 manual weapons = 6 total
      expect(buildAnalysis.weaponsUsed).toBe(6);
      expect(
        filterItemsByCategory(
          allWeaponsOrder40k,
          "sealed",
          "",
          buildAnalysis,
          true,
        ),
      ).not.toContain("at");
    });
  });

  /* === Stage bonus items === */

  describe("stage bonus items", () => {
    it("excludes stage bonus weapon from sealed list", () => {
      const build = emptyBuild();
      build.map = "ib";
      build.weapons = ["cs", "lg", "bg", "sf", "fl", "cg"];
      const buildAnalysis = computeBuildAnalysis(build);
      expect(buildAnalysis.weaponsUsed).toBe(6);
      // "no" is stage bonus, so it should not appear in sealed
      expect(
        filterItemsByCategory(
          allWeaponsOrder40k,
          "sealed",
          "",
          buildAnalysis,
          true,
        ),
      ).not.toContain("no");
    });
  });

  /* === Grant evolved weapons in filters === */

  describe("grant evolved weapons in filters", () => {
    it("includes Reliquary in upgrades filter for Balphamus Vaulk", () => {
      const build = emptyBuild();
      build.character = "bva";
      expect(
        filterItemsByCategory(
          allWeaponsOrder40k,
          "upgrades",
          "",
          computeBuildAnalysis(build),
          true,
        ),
      ).toContain("rl");
    });

    it("includes Artefacts of Power in upgrades filter for Drekki Flynt", () => {
      const build = emptyBuild();
      build.character = "dfl";
      expect(
        filterItemsByCategory(
          allWeaponsOrderAos,
          "upgrades",
          "",
          computeBuildAnalysis(build),
          true,
        ),
      ).toContain("ap");
    });

    it("excludes character-locked grant_evolved from sealed list", () => {
      const build = emptyBuild();
      build.character = "bva";
      build.weapons = ["cs", "lg", "bg", "sf", "fl", "cg"];
      const buildAnalysis = computeBuildAnalysis(build);
      expect(buildAnalysis.weaponsUsed).toBe(6);
      // rl is character-locked, so it should not appear in sealed
      expect(
        filterItemsByCategory(
          allWeaponsOrder40k,
          "sealed",
          "",
          buildAnalysis,
          true,
        ),
      ).not.toContain("rl");
    });

    it("includes Ghal Maraz in upgrades filter for Celestant-Prime", () => {
      const build = emptyBuild();
      build.character = "cph";
      expect(
        filterItemsByCategory(
          allWeaponsOrderAos,
          "upgrades",
          "",
          computeBuildAnalysis(build),
          true,
        ),
      ).toContain("gm");
    });

    it("includes Uskavar in upgrades filter for Lord-Commander Bastian Carthalos", () => {
      const build = emptyBuild();
      build.character = "lcb";
      expect(
        filterItemsByCategory(
          allWeaponsOrderAos,
          "upgrades",
          "",
          computeBuildAnalysis(build),
          true,
        ),
      ).toContain("us");
    });

    it("includes Long-Fusil in upgrades filter for Major Docheval", () => {
      const build = emptyBuild();
      build.character = "mdc";
      expect(
        filterItemsByCategory(
          allWeaponsOrderAos,
          "upgrades",
          "",
          computeBuildAnalysis(build),
          true,
        ),
      ).toContain("lf");
    });
  });
});
