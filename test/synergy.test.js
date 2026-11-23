import { describe, it, expect } from 'vitest';
import { computeSynergyMatrix, DATA, CONFIG, emptyBuild } from '../js/core.js';

describe('computeSynergyMatrix', () => {
  const uData40k = DATA['40k'];
  const uDataAos = DATA['aos'];

  it('returns empty results for no weapons and no passives', () => {
    const result = computeSynergyMatrix([], new Set(), new Set(), uData40k, false, emptyBuild(), '40k');
    expect(result.ready).toHaveLength(0);
    expect(result.missingPassive).toHaveLength(0);
    expect(result.missingWeapon).toHaveLength(0);
  });

  it('marks a weapon as ready when its passive is equipped', () => {
    const cs = uData40k.weaponLookup.get('cs'); // needs passive 'tm'
    const activeWeapons = [cs];
    const activeWeaponSet = new Set(['cs']);
    const activePassives = new Set(['tm']);

    const result = computeSynergyMatrix(activeWeapons, activeWeaponSet, activePassives, uData40k, false, emptyBuild(), '40k');

    expect(result.ready).toHaveLength(1);
    expect(result.ready[0].weapon).toBe('cs');
    expect(result.readyWeapons.has('cs')).toBe(true);
    expect(result.missingPassive).toHaveLength(0);
  });

  it('marks a weapon as missing passive when passive is not equipped', () => {
    const cs = uData40k.weaponLookup.get('cs'); // needs passive 'tm'
    const activeWeapons = [cs];
    const activeWeaponSet = new Set(['cs']);
    const activePassives = new Set();

    const result = computeSynergyMatrix(activeWeapons, activeWeaponSet, activePassives, uData40k, false, emptyBuild(), '40k');

    expect(result.ready).toHaveLength(0);
    expect(result.missingPassive).toHaveLength(1);
    expect(result.missingPassive[0].weapon).toBe('cs');
    expect(result.missingPassive[0].passive).toBe('tm');
  });

  it('marks a weapon with no passive as ready', () => {
    const fc = uDataAos.weaponLookup.get('fc'); // Fusil-Cannon has no passive
    const activeWeapons = [fc];
    const activeWeaponSet = new Set(['fc']);
    const activePassives = new Set();

    const result = computeSynergyMatrix(activeWeapons, activeWeaponSet, activePassives, uDataAos, false, emptyBuild(), 'aos');

    expect(result.ready).toHaveLength(1);
    expect(result.ready[0].weapon).toBe('fc');
    expect(result.readyWeapons.has('fc')).toBe(true);
  });

  it('finds missing weapons for equipped passives', () => {
    // Equip 'tm' (Tape Measure) but no weapon that uses it
    const activeWeapons = [];
    const activeWeaponSet = new Set();
    const activePassives = new Set(['tm']);

    const result = computeSynergyMatrix(activeWeapons, activeWeaponSet, activePassives, uData40k, false, emptyBuild(), '40k');

    // Chainsword (cs) uses 'tm'
    const csMissing = result.missingWeapon.find(m => m.weapon === 'cs');
    expect(csMissing).toBeDefined();
    expect(csMissing.passive).toBe('tm');
    expect(csMissing.evolution).toBe('ec');
  });

  it('handles second evolution (Stormcharged Warhammer)', () => {
    const sw = uDataAos.weaponLookup.get('sw'); // needs 'tk' for first evo, 'np' for second evo
    const activeWeapons = [sw];
    const activeWeaponSet = new Set(['sw']);
    const activePassives = new Set(['tk', 'np']);

    const result = computeSynergyMatrix(activeWeapons, activeWeaponSet, activePassives, uDataAos, false, emptyBuild(), 'aos');

    // First evolution ready (sw -> us)
    expect(result.ready).toHaveLength(2);
    expect(result.ready.find(r => r.weapon === 'sw')).toBeDefined();
    // Second evolution ready (us -> gm)
    expect(result.ready.find(r => r.evolution === 'gm')).toBeDefined();
    expect(result.fullyEvolved.has('sw')).toBe(true);
  });

  it('marks second evolution as missing when only first passive is equipped', () => {
    const sw = uDataAos.weaponLookup.get('sw');
    const activeWeapons = [sw];
    const activeWeaponSet = new Set(['sw']);
    const activePassives = new Set(['tk']); // only first passive, not 'np'

    const result = computeSynergyMatrix(activeWeapons, activeWeaponSet, activePassives, uDataAos, false, emptyBuild(), 'aos');

    expect(result.ready).toHaveLength(1); // only first evolution
    expect(result.missingPassive).toHaveLength(1);
    expect(result.missingPassive[0].weapon).toBe('us');
    expect(result.missingPassive[0].passive).toBe('np');
  });

  it('handles reliquary bypass', () => {
    const build = emptyBuild();
    build.reliquaryEvoWeapon = 'ec';
    const activeWeapons = [];
    const activeWeaponSet = new Set();
    const activePassives = new Set();

    const result = computeSynergyMatrix(activeWeapons, activeWeaponSet, activePassives, uData40k, true, build, '40k');

    expect(result.ready).toHaveLength(1);
    expect(result.ready[0].isBypass).toBe(true);
    expect(result.ready[0].weapon).toBe('rl');
    expect(result.ready[0].evolution).toBe('ec');
  });

  it('handles reliquary bypass in AOS (Artefacts of Power)', () => {
    const build = emptyBuild();
    build.reliquaryEvoWeapon = 'wa';
    const activeWeapons = [];
    const activeWeaponSet = new Set();
    const activePassives = new Set();

    const result = computeSynergyMatrix(activeWeapons, activeWeaponSet, activePassives, uDataAos, true, build, 'aos');

    expect(result.ready).toHaveLength(1);
    expect(result.ready[0].isBypass).toBe(true);
    expect(result.ready[0].weapon).toBe('ap');
    expect(result.ready[0].evolution).toBe('wa');
  });

  it('handles multiple weapons with mixed readiness', () => {
    const cs = uData40k.weaponLookup.get('cs'); // needs 'tm'
    const lg = uData40k.weaponLookup.get('lg'); // needs 'gn'
    const activeWeapons = [cs, lg];
    const activeWeaponSet = new Set(['cs', 'lg']);
    const activePassives = new Set(['tm']); // only 'tm', not 'gn'

    const result = computeSynergyMatrix(activeWeapons, activeWeaponSet, activePassives, uData40k, false, emptyBuild(), '40k');

    expect(result.ready).toHaveLength(1);
    expect(result.ready[0].weapon).toBe('cs');
    expect(result.missingPassive).toHaveLength(1);
    expect(result.missingPassive[0].weapon).toBe('lg');
  });
});
