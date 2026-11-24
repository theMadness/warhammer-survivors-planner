import { describe, it, expect } from 'vitest';
import { computeBuildReadiness, emptyBuild, WEAPONS, PASSIVES, GAME_DATA } from '../js/core.js';

describe('computeBuildReadiness', () => {
  const gameData40k = GAME_DATA['40k'];
  const gameDataAos = GAME_DATA['aos'];

  /* === Empty build === */

  describe('empty build', () => {
    it('returns empty arrays and zero slot counts', () => {
      const build = emptyBuild();
      const report = computeBuildReadiness(build, '40k');

      expect(report.items.manualActive).toEqual([]);
      expect(report.items.charActive).toEqual([]);
      expect(report.items.stageActive).toEqual([]);
      expect(report.items.upgradedActive).toEqual([]);
      expect(report.items.available).toEqual([]);
      expect(report.weaponsUsed).toBe(0);
      expect(report.passivesUsed).toBe(0);
      expect(report.bane.covered).toEqual([]);
      expect(report.bane.missing).toEqual([]);
      expect(report.upgradeableWeapons).toEqual([]);
      expect(report.upgradesReadyForWeapons).toEqual([]);
    });
  });

  /* === Character-granted weapons === */

  describe('character-granted weapons', () => {
    it('includes locked weapon in charActive', () => {
      // Malum Caedo starts with Chainsword (cs)
      const build = emptyBuild();
      build.character = 'Malum Caedo';
      const report = computeBuildReadiness(build, '40k');

      expect(report.items.charActive).toContain('cs');
    });

    it('includes two locked weapons for alt characters', () => {
      // Max Mahon & K9 Mastiff starts with Combat Shotgun (cg) and Mechanical Bite (mb)
      const build = emptyBuild();
      build.character = 'Max Mahon & K9 Mastiff';
      const report = computeBuildReadiness(build, '40k');

      expect(report.items.charActive).toContain('cg');
      expect(report.items.charActive).toContain('mb');
    });

    it('includes grant weapon for Archeotech character', () => {
      // Technoarcheologist Daedalosus starts with Archeotech (at)
      const build = emptyBuild();
      build.character = 'Technoarcheologist Daedalosus';
      build.grantBase = 'at';
      const report = computeBuildReadiness(build, '40k');

      expect(report.items.charActive).toContain('at');
    });

    it('includes grant weapon for Exotic character (AoS)', () => {
      // Lord-Magnate Brokk Grungsson starts with Exotic Weaponry (ex)
      const build = emptyBuild();
      build.character = 'Lord-Magnate Brokk Grungsson';
      build.grantBase = 'ex';
      const report = computeBuildReadiness(build, 'aos');

      expect(report.items.charActive).toContain('ex');
    });

    it('includes Reliquary for Balphamus Vaulk', () => {
      // Balphamus Vaulk starts with Reliquary (rl) — grant_evo type
      const build = emptyBuild();
      build.character = 'Balphamus Vaulk';
      build.grantEvo = 'rl';
      const report = computeBuildReadiness(build, '40k');

      expect(report.items.charActive).toContain('rl');
    });
  });

  /* === Stage bonuses === */

  describe('stage bonuses', () => {
    it('includes stage bonus weapons and passives in stageActive', () => {
      // Imperial Bastion has weapons: ["no"], passives: ["hg", "mt"]
      const build = emptyBuild();
      build.map = 'Imperial Bastion';
      const report = computeBuildReadiness(build, '40k');

      expect(report.items.stageActive).toContain('no');
      expect(report.items.stageActive).toContain('hg');
      expect(report.items.stageActive).toContain('mt');
    });

    it('includes empty stage bonuses for stages with no bonuses', () => {
      // Perils of the Warp has no bonus weapons or passives
      const build = emptyBuild();
      build.map = 'Perils of the Warp';
      const report = computeBuildReadiness(build, '40k');

      expect(report.items.stageActive).toEqual([]);
    });
  });

  /* === Manual active items === */

  describe('manual active items', () => {
    it('includes selected weapons and passives in manualActive', () => {
      const build = emptyBuild();
      build.weapons = ['cs', 'lg'];
      build.passives = ['tm', 'gn'];
      const report = computeBuildReadiness(build, '40k');

      expect(report.items.manualActive).toContain('cs');
      expect(report.items.manualActive).toContain('lg');
      expect(report.items.manualActive).toContain('tm');
      expect(report.items.manualActive).toContain('gn');
    });
  });

  /* === Slot counting === */

  describe('slot counting', () => {
    it('counts manually selected weapons excluding grant types', () => {
      const build = emptyBuild();
      build.weapons = ['cs', 'lg', 'bg'];
      build.passives = ['tm', 'gn'];
      const report = computeBuildReadiness(build, '40k');

      expect(report.weaponsUsed).toBe(3);
      expect(report.passivesUsed).toBe(2);
    });

    it('does not count grant-type weapons toward slot limit', () => {
      const build = emptyBuild();
      build.character = 'Technoarcheologist Daedalosus';
      build.grantBase = 'at';
      build.weapons = ['cs', 'lg'];
      build.passives = ['tm'];
      const report = computeBuildReadiness(build, '40k');

      expect(report.weaponsUsed).toBe(2);
      expect(report.passivesUsed).toBe(1);
    });

    it('counts passives correctly', () => {
      const build = emptyBuild();
      build.weapons = ['cs'];
      build.passives = ['tm', 'gn', 'gl', 'bd', 'lgs', 'bt'];
      const report = computeBuildReadiness(build, '40k');

      expect(report.weaponsUsed).toBe(1);
      expect(report.passivesUsed).toBe(6);
    });
  });

  /* === Evolution readiness === */

  describe('evolution readiness', () => {
    it('marks weapon as upgradedActive when base and passive are both active', () => {
      // Chainsword (cs) + Tape Measure (tm) -> Eviscerator Chainsword (ec)
      const build = emptyBuild();
      build.weapons = ['cs'];
      build.passives = ['tm'];
      const report = computeBuildReadiness(build, '40k');

      expect(report.items.upgradedActive).toContain('ec');
    });

    it('marks weapon as upgradeable when base active but passive missing', () => {
      // Chainsword (cs) selected, but Tape Measure (tm) not equipped
      const build = emptyBuild();
      build.weapons = ['cs'];
      build.passives = [];
      const report = computeBuildReadiness(build, '40k');

      expect(report.upgradeableWeapons).toContain('cs');
      expect(report.items.upgradedActive).not.toContain('ec');
    });

    it('marks multiple weapons as upgradedActive', () => {
      // Chainsword (cs) + tm -> ec, Lasgun (lg) + gn -> mg
      const build = emptyBuild();
      build.weapons = ['cs', 'lg'];
      build.passives = ['tm', 'gn'];
      const report = computeBuildReadiness(build, '40k');

      expect(report.items.upgradedActive).toContain('ec');
      expect(report.items.upgradedActive).toContain('mg');
    });

    it('handles character-granted weapon evolution', () => {
      // Malum Caedo has cs; if tm is selected, ec should be upgradedActive
      const build = emptyBuild();
      build.character = 'Malum Caedo';
      build.passives = ['tm'];
      const report = computeBuildReadiness(build, '40k');

      expect(report.items.upgradedActive).toContain('ec');
    });

    it('handles stage-bonus weapon evolution', () => {
      // Imperial Bastion gives Nuln Oil (no); if hg is selected, me should be upgradedActive
      const build = emptyBuild();
      build.map = 'Imperial Bastion';
      build.passives = ['hg'];
      const report = computeBuildReadiness(build, '40k');

      expect(report.items.upgradedActive).toContain('me');
    });
  });

  /* === Multi-step evolution === */

  describe('multi-step evolution', () => {
    it('handles first step of multi-step evolution', () => {
      // Stormcharged Warhammer (sw) + Token (tk) -> Uskavar (us)
      // Uskavar needs Null Pendant (np) for Ghal Maraz (gm)
      const build = emptyBuild();
      build.character = 'Rostus Oxenhammer'; // starts with sw
      build.passives = ['tk'];
      const report = computeBuildReadiness(build, 'aos');

      expect(report.items.upgradedActive).toContain('us');
      // Second step not ready — np not equipped
      expect(report.items.upgradedActive).not.toContain('gm');
      expect(report.upgradeableWeapons).toContain('us');
    });

    it('handles full multi-step evolution chain', () => {
      // sw + tk -> us, us + np -> gm
      const build = emptyBuild();
      build.character = 'Rostus Oxenhammer';
      build.passives = ['tk', 'np'];
      const report = computeBuildReadiness(build, 'aos');

      expect(report.items.upgradedActive).toContain('us');
      expect(report.items.upgradedActive).toContain('gm');
    });

    it('marks intermediate evolution as upgradeable when second passive missing', () => {
      // sw + tk -> us ready, but np missing for gm
      const build = emptyBuild();
      build.character = 'Rostus Oxenhammer';
      build.passives = ['tk'];
      const report = computeBuildReadiness(build, 'aos');

      expect(report.upgradeableWeapons).toContain('us');
    });
  });

  /* === Bane coverage === */

  describe('bane coverage', () => {
    it('marks bane as covered when evolved bane weapon is ready', () => {
      // Desert Wasteland has endboss "norn", bane is Gauntlets of Ultramar (gu)
      // gu evolves from Power Fist (pf) + Codex Astartes (ca)
      const build = emptyBuild();
      build.map = 'Desert Wasteland';
      build.weapons = ['pf'];
      build.passives = ['ca'];
      const report = computeBuildReadiness(build, '40k');

      expect(report.bane.covered).toContain('gu');
      expect(report.bane.missing).not.toContain('gu');
    });

    it('marks bane as missing when not ready', () => {
      // Desert Wasteland has endboss "norn", bane is gu
      const build = emptyBuild();
      build.map = 'Desert Wasteland';
      build.weapons = ['pf'];
      build.passives = [];
      const report = computeBuildReadiness(build, '40k');

      expect(report.bane.missing).toContain('gu');
      expect(report.bane.covered).not.toContain('gu');
    });

    it('returns empty bane for stage with no bane boss', () => {
      // Perils of the Warp has endboss "mort" (Mortarion) — no bane weapon
      const build = emptyBuild();
      build.map = 'Perils of the Warp';
      build.weapons = ['pf'];
      build.passives = ['ca'];
      const report = computeBuildReadiness(build, '40k');

      expect(report.bane.covered).toEqual([]);
      expect(report.bane.missing).toEqual([]);
    });

    it('handles Hobby Table with multiple bosses', () => {
      // Hobby Table (40K) has endboss: ["norn", "guo", "ghaz"]
      // norn -> gu, guo -> wm, ghaz -> be
      const build = emptyBuild();
      build.map = 'Hobby Table (40K)';
      build.weapons = ['pf'];
      build.passives = ['ca'];
      const report = computeBuildReadiness(build, '40k');

      expect(report.bane.covered).toContain('gu');
      expect(report.bane.missing).toContain('wm');
      expect(report.bane.missing).toContain('be');
    });

    it('covers all banes when all are ready on Hobby Table', () => {
      // pf + ca -> gu (norn), ab + tk -> wm (guo), pk + dls -> be (ghaz)
      const build = emptyBuild();
      build.map = 'Hobby Table (40K)';
      build.weapons = ['pf', 'ab', 'pk'];
      build.passives = ['ca', 'tk', 'dls'];
      const report = computeBuildReadiness(build, '40k');

      expect(report.bane.covered).toContain('gu');
      expect(report.bane.covered).toContain('wm');
      expect(report.bane.covered).toContain('be');
      expect(report.bane.missing).toEqual([]);
    });

    it('handles AoS bane coverage', () => {
      // Gnarlwood has endboss "trug", bane is Zangrom-Thaz (zt)
      // zt evolves from Fyrestorm Greataxe (fg2) + Kragg Rune (kmr)
      const build = emptyBuild();
      build.map = 'Gnarlwood';
      build.weapons = ['fg2'];
      build.passives = ['kmr'];
      const report = computeBuildReadiness(build, 'aos');

      expect(report.bane.covered).toContain('zt');
    });

    it('handles AoS boss with no bane (Nagash)', () => {
      // Necropolis has endboss "nag" — no bane weapon
      const build = emptyBuild();
      build.map = 'Necropolis';
      build.weapons = ['fg2'];
      build.passives = ['kmr'];
      const report = computeBuildReadiness(build, 'aos');

      expect(report.bane.covered).toEqual([]);
      expect(report.bane.missing).toEqual([]);
    });
  });

  /* === upgradesReadyForWeapons === */

  describe('upgradesReadyForWeapons', () => {
    it('lists passive when equipped but no matching weapon selected', () => {
      // Tape Measure (tm) is for Chainsword (cs), but cs not selected
      const build = emptyBuild();
      build.weapons = ['lg'];
      build.passives = ['tm'];
      const report = computeBuildReadiness(build, '40k');

      expect(report.upgradesReadyForWeapons).toContain('tm');
    });

    it('does not list passive when matching weapon is active', () => {
      // tm + cs both active — tm is used
      const build = emptyBuild();
      build.weapons = ['cs'];
      build.passives = ['tm'];
      const report = computeBuildReadiness(build, '40k');

      expect(report.upgradesReadyForWeapons).not.toContain('tm');
    });

    it('lists passive for multi-step evolution when ancestor is active', () => {
      // Null Pendant (np) is for Uskavar (us), which evolves from Stormcharged Warhammer (sw)
      // If sw is active and np is equipped, np should NOT be in upgradesReadyForWeapons
      const build = emptyBuild();
      build.character = 'Rostus Oxenhammer'; // starts with sw
      build.passives = ['tk', 'np'];
      const report = computeBuildReadiness(build, 'aos');

      // np matches us (evolution of sw), and sw is active via character
      expect(report.upgradesReadyForWeapons).not.toContain('np');
    });

    it('lists passive for multi-step evolution when no matching weapon', () => {
      // np equipped but sw not selected
      const build = emptyBuild();
      build.weapons = ['fg2'];
      build.passives = ['np'];
      const report = computeBuildReadiness(build, 'aos');

      expect(report.upgradesReadyForWeapons).toContain('np');
    });

    it('lists multiple unused passives', () => {
      const build = emptyBuild();
      build.weapons = ['cs'];
      build.passives = ['tm', 'gn', 'gl'];
      const report = computeBuildReadiness(build, '40k');

      // tm is used by cs; gn and gl are not used
      expect(report.upgradesReadyForWeapons).toContain('gn');
      expect(report.upgradesReadyForWeapons).toContain('gl');
      expect(report.upgradesReadyForWeapons).not.toContain('tm');
    });

    it('handles passives with no weapon match at all', () => {
      // Some passives may not correspond to any weapon in the universe
      // They should appear in upgradesReadyForWeapons if equipped
      const build = emptyBuild();
      build.weapons = [];
      build.passives = ['wd']; // White Dwarf — shared passive
      const report = computeBuildReadiness(build, '40k');

      // wd is used by se (Storm Eagle Rocket) and rg (Rope & Grapnel)
      // Since neither is active, wd should be in upgradesReadyForWeapons
      expect(report.upgradesReadyForWeapons).toContain('wd');
    });
  });

  /* === Combined scenarios === */

  describe('combined scenarios', () => {
    it('handles a full build with character, map, weapons, and passives', () => {
      const build = emptyBuild();
      build.character = 'Chapter Master Marneus Calgar'; // starts with pf
      build.map = 'Desert Wasteland'; // endboss norn, bane gu
      build.weapons = ['cs', 'lg'];
      build.passives = ['ca', 'tm', 'gn'];
      const report = computeBuildReadiness(build, '40k');

      // Character weapon
      expect(report.items.charActive).toContain('pf');
      // Manual weapons and passives
      expect(report.items.manualActive).toContain('cs');
      expect(report.items.manualActive).toContain('lg');
      expect(report.items.manualActive).toContain('ca');
      expect(report.items.manualActive).toContain('tm');
      expect(report.items.manualActive).toContain('gn');
      // Stage bonuses
      expect(report.items.stageActive).toContain('se');
      // Evolutions: pf+ca->gu, cs+tm->ec, lg+gn->mg
      expect(report.items.upgradedActive).toContain('gu');
      expect(report.items.upgradedActive).toContain('ec');
      expect(report.items.upgradedActive).toContain('mg');
      // Bane covered
      expect(report.bane.covered).toContain('gu');
      // Slot counts (3 manual weapons, 3 manual passives)
      expect(report.weaponsUsed).toBe(2);
      expect(report.passivesUsed).toBe(3);
    });

    it('handles grant character with evolution', () => {
      // Technoarcheologist Daedalosus has at (grant) -> rl (grant_evo)
      const build = emptyBuild();
      build.character = 'Technoarcheologist Daedalosus';
      build.grantBase = 'at';
      build.grantEvo = 'rl';
      build.weapons = ['cs'];
      build.passives = ['tm'];
      const report = computeBuildReadiness(build, '40k');

      expect(report.items.charActive).toContain('at');
      expect(report.items.charActive).toContain('rl');
      expect(report.items.upgradedActive).toContain('ec');
      expect(report.weaponsUsed).toBe(1);
    });
  });
});
