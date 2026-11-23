import { describe, it, expect } from 'vitest';
import { filterWeaponIdsByState, DATA, CONFIG, emptyBuild } from '../js/core.js';

describe('filterWeaponIdsByState', () => {
  const uData40k = DATA['40k'];
  const uDataAos = DATA['aos'];

  it('returns all base weapon IDs when filter is "all" and no search query', () => {
    const build = emptyBuild();
    const result = filterWeaponIdsByState(uData40k.allWeaponsOrder, build, '40k', 'all');
    // Should include known base weapons
    expect(result).toContain('cs');
    expect(result).toContain('lg');
    expect(result).toContain('bg');
    expect(result).toContain('fl');
  });

  it('preserves the original order', () => {
    const build = emptyBuild();
    const allResult = filterWeaponIdsByState(uData40k.allWeaponsOrder, build, '40k', 'all');
    // Check that order matches the input order for elements that appear
    const prevIdx = {};
    for (const id of uData40k.allWeaponsOrder) {
      prevIdx[id] = uData40k.allWeaponsOrder.indexOf(id);
    }
    let lastIdx = -1;
    for (const id of allResult) {
      expect(prevIdx[id]).toBeGreaterThan(lastIdx);
      lastIdx = prevIdx[id];
    }
  });

  it('skips IDs that computeWeaponTile returns null for', () => {
    const build = emptyBuild();
    const result = filterWeaponIdsByState(uData40k.allWeaponsOrder, build, '40k', 'all');
    // Result should be a subset of the input
    for (const id of result) {
      expect(uData40k.allWeaponsOrder).toContain(id);
    }
  });

  describe('synergy filter', () => {
    it('includes weapons that match an equipped passive', () => {
      // cs (Chainsword) pairs with tm (Tactical Mastery) -> ec (Eviscerator Chainsword)
      // If we equip passive "tm" but not weapon "cs", then cs should be synergized
      const build = emptyBuild();
      build.passives = ['tm'];
      build.weapons = [];
      const result = filterWeaponIdsByState(uData40k.allWeaponsOrder, build, '40k', 'synergy');
      expect(result).toContain('cs');
    });

    it('includes evoReady weapons (base + passive both equipped)', () => {
      // Equip cs (Chainsword) + tm (Tactical Mastery) -> evoReady for cs
      const build = emptyBuild();
      build.weapons = [{ name: 'cs' }];
      build.passives = ['tm'];
      const result = filterWeaponIdsByState(uData40k.allWeaponsOrder, build, '40k', 'synergy');
      expect(result).toContain('cs');
    });

    it('base weapons with evolutions show needsUpgrade even when unequipped', () => {
      const build = emptyBuild();
      build.weapons = [];
      build.passives = [];
      const result = filterWeaponIdsByState(uData40k.allWeaponsOrder, build, '40k', 'synergy');
      // Base weapons that have an evolution defined will have needsUpgrade=true
      // even when not equipped, so they appear in synergy filter
      expect(result).toContain('cs');
      expect(result).toContain('lg');
    });
  });

  describe('unsealed filter', () => {
    it('includes weapons that are not sealed when slots available', () => {
      const build = emptyBuild();
      build.weapons = [];
      build.passives = [];
      const result = filterWeaponIdsByState(uData40k.allWeaponsOrder, build, '40k', 'unsealed');
      // With 0 weapons equipped (limit 6), base weapons should be unsealed
      expect(result).toContain('cs');
      expect(result).toContain('lg');
    });

    it('excludes sealed weapons when slots are full', () => {
      const build = emptyBuild();
      // Fill all 6 weapon slots
      build.weapons = [
        { name: 'cs' }, { name: 'lg' }, { name: 'bg' },
        { name: 'sf' }, { name: 'fl' }, { name: 'cg' }
      ];
      build.passives = [];
      const result = filterWeaponIdsByState(uData40k.allWeaponsOrder, build, '40k', 'unsealed');
      // wb (Whirlwind Battery) should be sealed since slots are full
      expect(result).not.toContain('wb');
    });
  });

  describe('sealed filter', () => {
    it('includes sealed weapons when slots are full', () => {
      const build = emptyBuild();
      build.weapons = [
        { name: 'cs' }, { name: 'lg' }, { name: 'bg' },
        { name: 'sf' }, { name: 'fl' }, { name: 'cg' }
      ];
      build.passives = [];
      const result = filterWeaponIdsByState(uData40k.allWeaponsOrder, build, '40k', 'sealed');
      // wb should be sealed
      expect(result).toContain('wb');
    });

    it('excludes unsealed weapons when slots available', () => {
      const build = emptyBuild();
      build.weapons = [];
      build.passives = [];
      const result = filterWeaponIdsByState(uData40k.allWeaponsOrder, build, '40k', 'sealed');
      // Nothing should be sealed with 0 weapons
      expect(result).not.toContain('cs');
      expect(result).not.toContain('lg');
    });
  });

  describe('search query', () => {
    it('filters by weapon name substring', () => {
      const build = emptyBuild();
      const result = filterWeaponIdsByState(uData40k.allWeaponsOrder, build, '40k', 'all', 'flame');
      expect(result).toContain('fl');
      expect(result).toContain('hf');
      expect(result).not.toContain('cs');
    });

    it('is case insensitive', () => {
      const build = emptyBuild();
      const result = filterWeaponIdsByState(uData40k.allWeaponsOrder, build, '40k', 'all', 'CHAIN');
      expect(result).toContain('cs');
      expect(result).toContain('ec');
      expect(result).not.toContain('lg');
    });

    it('combines with filter mode', () => {
      const build = emptyBuild();
      build.passives = ['tm'];
      const result = filterWeaponIdsByState(uData40k.allWeaponsOrder, build, '40k', 'synergy', 'chainsword');
      // cs should be synergized (matches passive tm) and matches "chainsword" search
      expect(result).toContain('cs');
    });

    it('returns all matching weapons when search is empty string', () => {
      const build = emptyBuild();
      const result = filterWeaponIdsByState(uData40k.allWeaponsOrder, build, '40k', 'all', '');
      expect(result).toContain('cs');
      expect(result).toContain('lg');
    });
  });

  it('returns empty array for empty input', () => {
    const build = emptyBuild();
    const result = filterWeaponIdsByState([], build, '40k', 'all');
    expect(result).toEqual([]);
  });

  it('treats unknown filter value as "all"', () => {
    const build = emptyBuild();
    const result = filterWeaponIdsByState(uData40k.allWeaponsOrder, build, '40k', 'unknown-filter');
    expect(result).toContain('cs');
    expect(result).toContain('lg');
  });

  describe('AOS context', () => {
    it('includes AOS weapons when filter is "all"', () => {
      const build = emptyBuild();
      const result = filterWeaponIdsByState(uDataAos.allWeaponsOrder, build, 'aos', 'all');
      expect(result).toContain('sw');
      expect(result).toContain('us');
    });

    it('includes AOS weapons with search query', () => {
      const build = emptyBuild();
      const result = filterWeaponIdsByState(uDataAos.allWeaponsOrder, build, 'aos', 'all', 'warhammer');
      expect(result).toContain('sw');
    });
  });
});
