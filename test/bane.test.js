import { describe, it, expect } from 'vitest';
import { computeBaneList, DATA, emptyBuild } from '../js/core.js';

describe('computeBaneList', () => {
  const uData40k = DATA['40k'];
  const uDataAos = DATA['aos'];

  // Helper to build a minimal context for computeBaneList
  function makeBuild(weapons = [], passives = [], map = null) {
    const build = emptyBuild();
    build.weapons = weapons.map(w => uData40k.weaponLookup.get(w));
    build.passives = passives;
    if (map) build.map = map;
    return build;
  }

  function compute(build, uData = uData40k) {
    const stageObj = uData.stageMap.get(build.map) || null;
    return computeBaneList(build, uData, stageObj);
  }

  describe('normal stages with bane', () => {

    it('returns bane selected when base weapon and passive are both active', () => {
      // Desert Wasteland has endboss "norn" (Norn Emissary), bane is Gauntlets of Ultramar (gu)
      // which evolves from Power Fist (pf) with passive Codex Astartes (ca)
      const build = makeBuild(['pf'], ['ca']);
      build.map = 'Desert Wasteland';
      const result = compute(build);

      expect(result).toHaveLength(1);
      expect(result[0].weaponId).toBe('gu');
      expect(result[0].bossId).toBe('norn');
      expect(result[0].selected).toBe(true);
    });

    it('returns bane NOT selected when only base weapon is active without passive', () => {
      // Power Fist selected but Codex Astartes (ca) is NOT selected
      const build = makeBuild(['pf'], []);
      build.map = 'Desert Wasteland';
      const result = compute(build);

      expect(result).toHaveLength(1);
      expect(result[0].weaponId).toBe('gu');
      expect(result[0].bossId).toBe('norn');
      expect(result[0].selected).toBe(false);
    });

    it('unflags bane when passive is deselected', () => {
      // Start with both weapon and passive
      const buildWithPassive = makeBuild(['pf'], ['ca']);
      buildWithPassive.map = 'Desert Wasteland';
      const withPassive = compute(buildWithPassive);

      // Remove the passive
      const buildWithoutPassive = makeBuild(['pf'], []);
      buildWithoutPassive.map = 'Desert Wasteland';
      const withoutPassive = compute(buildWithoutPassive);

      expect(withPassive[0].selected).toBe(true);
      expect(withoutPassive[0].selected).toBe(false);
    });

    it('returns bane NOT selected when weapon is not selected at all', () => {
      const build = makeBuild(['lg'], ['ca']);
      build.map = 'Desert Wasteland';
      const result = compute(build);

      expect(result).toHaveLength(1);
      expect(result[0].selected).toBe(false);
    });

    it('returns empty list for bosses without banes (e.g. Mortarion)', () => {
      // Mortarion (mort) has no bane weapon
      const build = makeBuild(['pf'], ['ca']);
      build.map = 'Perils of the Warp'; // endboss: "mort"
      const result = compute(build);

      expect(result).toHaveLength(0);
    });
  });

  describe('Hobby Table (random endboss)', () => {

    it('returns all bane weapons in the universe', () => {
      const build = makeBuild(['pf'], ['ca']);
      build.map = 'Hobby Table (40K)'; // endboss: "random"
      const result = compute(build);

      // 40k has 3 bane weapons: be (Bale Eye), wm (Weapon of the Matriarch), gu (Gauntlets of Ultramar)
      expect(result).toHaveLength(3);
      const weaponIds = result.map(r => r.weaponId);
      expect(weaponIds).toContain('be');
      expect(weaponIds).toContain('wm');
      expect(weaponIds).toContain('gu');
    });

    it('marks each bane independently based on readiness', () => {
      // Select pf + ca (ready for gu), but not the others
      const build = makeBuild(['pf'], ['ca']);
      build.map = 'Hobby Table (40K)';
      const result = compute(build);

      const guEntry = result.find(r => r.weaponId === 'gu');
      const beEntry = result.find(r => r.weaponId === 'be');
      const wmEntry = result.find(r => r.weaponId === 'wm');

      expect(guEntry.selected).toBe(true);
      expect(beEntry.selected).toBe(false);
      expect(wmEntry.selected).toBe(false);
    });

    it('marks all banes as selected when all are ready', () => {
      // pk + dls -> be (Bale Eye), ab + tk -> wm (Weapon of the Matriarch), pf + ca -> gu (Gauntlets of Ultramar)
      const build = makeBuild(['pk', 'ab', 'pf'], ['dls', 'tk', 'ca']);
      build.map = 'Hobby Table (40K)';
      const result = compute(build);

      expect(result.every(r => r.selected)).toBe(true);
    });
  });

  describe('AOS universe', () => {

    function makeAosBuild(weapons = [], passives = [], map = null) {
      const build = emptyBuild();
      build.weapons = weapons.map(w => uDataAos.weaponLookup.get(w));
      build.passives = passives;
      if (map) build.map = map;
      return build;
    }

    it('returns bane selected for Gnarlwood (Trugg) when Fyrestorm Greataxe + Kragg Rune ready', () => {
      // Gnarlwood has endboss "trug" (Trugg), bane is Zangrom-Thaz (zt)
      // which evolves from Fyrestorm Greataxe (fg2) with passive Kragg Blackhammer's Master Rune (kmr)
      const build = makeAosBuild(['fg2'], ['kmr']);
      build.map = 'Gnarlwood';
      const stageObj = uDataAos.stageMap.get('Gnarlwood');
      const result = computeBaneList(build, uDataAos, stageObj);

      expect(result).toHaveLength(1);
      expect(result[0].weaponId).toBe('zt');
      expect(result[0].bossId).toBe('trug');
      expect(result[0].selected).toBe(true);
    });

    it('returns bane NOT selected for Gnarlwood when passive missing', () => {
      const build = makeAosBuild(['fg2'], []);
      build.map = 'Gnarlwood';
      const stageObj = uDataAos.stageMap.get('Gnarlwood');
      const result = computeBaneList(build, uDataAos, stageObj);

      expect(result).toHaveLength(1);
      expect(result[0].selected).toBe(false);
    });

    it('returns bane for Under-Empire (Vizzik Skour)', () => {
      // Under-Empire has endboss "vizz" (Vizzik Skour), bane is Aqshian Firestakes (af)
      // which evolves from Flintlock Pistols (fp) with passive Ardcoat (av)
      const build = makeAosBuild(['fp'], ['av']);
      build.map = 'Under-Empire';
      const stageObj = uDataAos.stageMap.get('Under-Empire');
      const result = computeBaneList(build, uDataAos, stageObj);

      expect(result).toHaveLength(1);
      expect(result[0].weaponId).toBe('af');
      expect(result[0].bossId).toBe('vizz');
      expect(result[0].selected).toBe(true);
    });

    it('returns empty list for Necropolis (Nagash - no bane)', () => {
      const build = makeAosBuild(['fp'], ['av']);
      build.map = 'Necropolis';
      const stageObj = uDataAos.stageMap.get('Necropolis');
      const result = computeBaneList(build, uDataAos, stageObj);

      expect(result).toHaveLength(0);
    });

    it('returns all AoS banes for Hobby Table', () => {
      // AoS has 4 bane weapons: af (Aqshian Firestakes), zt (Zangrom-Thaz), us (Uskavar), gm (Ghal Maraz)
      const build = makeAosBuild(['fp', 'fg2', 'sw'], ['av', 'kmr', 'tk']);
      build.map = 'Hobby Table (AoS)';
      const stageObj = uDataAos.stageMap.get('Hobby Table (AoS)');
      const result = computeBaneList(build, uDataAos, stageObj);

      expect(result).toHaveLength(4);
      const weaponIds = result.map(r => r.weaponId);
      expect(weaponIds).toContain('af');
      expect(weaponIds).toContain('zt');
      expect(weaponIds).toContain('us');
      expect(weaponIds).toContain('gm');
      expect(result.every(r => r.selected)).toBe(true);
    });

    it('includes Ghal Maraz (gm) in weaponLookup for multi-step evolution chain', () => {
      // Ghal Maraz (gm) is the evolution of Uskavar (us), which is the evolution of Stormcharged Warhammer (sw).
      // It should be present in weaponLookup even though it's not a direct evolution of a base weapon.
      const gm = uDataAos.weaponLookup.get('gm');
      expect(gm).not.toBeNull();
      expect(gm.name).toBe('gm');
    });

    it('returns bane for Bloodwind Spoil (Skarbrand) when Stormcharged Warhammer + Token ready', () => {
      // Bloodwind Spoil has endboss "skar" (Skarbrand), banes are Uskavar (us) and Ghal Maraz (gm)
      // which evolve from Stormcharged Warhammer (sw) with passive Token (tk)
      const build = makeAosBuild(['sw'], ['tk']);
      build.map = 'Bloodwind Spoil';
      const stageObj = uDataAos.stageMap.get('Bloodwind Spoil');
      const result = computeBaneList(build, uDataAos, stageObj);

      expect(result.length).toBeGreaterThanOrEqual(2);
      const usEntry = result.find(r => r.weaponId === 'us');
      const gmEntry = result.find(r => r.weaponId === 'gm');
      expect(usEntry).toBeDefined();
      expect(usEntry.bossId).toBe('skar');
      expect(usEntry.selected).toBe(true);
      expect(gmEntry).toBeDefined();
      expect(gmEntry.bossId).toBe('skar');
      expect(gmEntry.selected).toBe(true);
    });

    it('returns bane for The Twin-Tailed City (Skarbrand)', () => {
      // The Twin-Tailed City has endboss "skar" (Skarbrand), banes are Uskavar (us) and Ghal Maraz (gm)
      const build = makeAosBuild(['sw'], ['tk']);
      build.map = 'The Twin-Tailed City';
      const stageObj = uDataAos.stageMap.get('The Twin-Tailed City');
      const result = computeBaneList(build, uDataAos, stageObj);

      expect(result.length).toBeGreaterThanOrEqual(2);
      const usEntry = result.find(r => r.weaponId === 'us');
      const gmEntry = result.find(r => r.weaponId === 'gm');
      expect(usEntry).toBeDefined();
      expect(usEntry.bossId).toBe('skar');
      expect(usEntry.selected).toBe(true);
      expect(gmEntry).toBeDefined();
      expect(gmEntry.bossId).toBe('skar');
      expect(gmEntry.selected).toBe(true);
    });
  });
});
