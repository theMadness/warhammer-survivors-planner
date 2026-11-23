import { describe, it, expect } from 'vitest';
import { encodeBuildHash, decodeBuildInput, emptyBuild, DATA, CONFIG } from '../js/core.js';

describe('emptyBuild', () => {
  it('returns a build with all defaults', () => {
    const build = emptyBuild();
    expect(build.character).toBeNull();
    expect(build.map).toBeNull();
    expect(build.weapons).toEqual([]);
    expect(build.passives).toEqual([]);
    expect(build.freeGrantUnsealed).toBe(false);
    expect(build.grantBaseWeapon).toBe('');
    expect(build.reliquaryEvoWeapon).toBe('');
  });
});

describe('encodeBuildHash / decodeBuildInput round-trip', () => {
  it('encodes and decodes an empty build', () => {
    const build = emptyBuild();
    const hash = encodeBuildHash('40k', build);
    expect(hash).toMatch(/^build=/);

    const decoded = decodeBuildInput(hash);
    expect(decoded.universe).toBe('40k');
    expect(decoded.build.character).toBeNull();
    expect(decoded.build.map).toBeNull();
    expect(decoded.build.weapons).toHaveLength(0);
    expect(decoded.build.passives).toHaveLength(0);
  });

  it('encodes and decodes a build with character and weapons', () => {
    const build = {
      character: 'Malum Caedo',
      map: '',
      weapons: [DATA['40k'].weaponLookup.get('lg'), DATA['40k'].weaponLookup.get('bg')],
      passives: ['wd', 'gn'],
      freeGrantUnsealed: false,
      grantBaseWeapon: '',
      reliquaryEvoWeapon: ''
    };
    const hash = encodeBuildHash('40k', build);
    const decoded = decodeBuildInput(hash);

    expect(decoded.universe).toBe('40k');
    expect(decoded.build.character).toBe('Malum Caedo');
    expect(decoded.build.weapons).toHaveLength(3); // cs (char) + lg + bg
    expect(decoded.build.passives).toEqual(['wd', 'gn']);
  });

  it('encodes and decodes an AOS build', () => {
    const build = {
      character: 'Neave Blacktalon',
      map: 'The Great Parch',
      weapons: [DATA['aos'].weaponLookup.get('bp')],
      passives: ['wd'],
      freeGrantUnsealed: false,
      grantBaseWeapon: '',
      reliquaryEvoWeapon: ''
    };
    const hash = encodeBuildHash('aos', build);
    const decoded = decodeBuildInput(hash);

    expect(decoded.universe).toBe('aos');
    expect(decoded.build.character).toBe('Neave Blacktalon');
    expect(decoded.build.map).toBe('The Great Parch');
  });

  it('handles full URL with hash', () => {
    const build = {
      character: 'Malum Caedo',
      map: '',
      weapons: [],
      passives: [],
      freeGrantUnsealed: false,
      grantBaseWeapon: '',
      reliquaryEvoWeapon: ''
    };
    const hash = encodeBuildHash('40k', build);
    const fullUrl = `https://example.com/planner#${hash}`;
    const decoded = decodeBuildInput(fullUrl);

    expect(decoded.universe).toBe('40k');
    expect(decoded.build.character).toBe('Malum Caedo');
  });

  it('returns null for invalid input', () => {
    expect(decodeBuildInput(null)).toBeNull();
    expect(decodeBuildInput('')).toBeNull();
    expect(decodeBuildInput('not-a-hash')).toBeNull();
    expect(decodeBuildInput('#build=invalid!!!')).toBeNull();
  });

  it('filters out stage bonus weapons on decode', () => {
    // Imperial Bastion gives "no" as a bonus weapon
    const build = {
      character: 'Malum Caedo',
      map: 'Imperial Bastion',
      weapons: [DATA['40k'].weaponLookup.get('no')],
      passives: [],
      freeGrantUnsealed: false,
      grantBaseWeapon: '',
      reliquaryEvoWeapon: ''
    };
    const hash = encodeBuildHash('40k', build);
    const decoded = decodeBuildInput(hash);

    // "no" is a stage bonus, so it should not appear in weapons
    const weaponNames = decoded.build.weapons.map(w => w.name);
    expect(weaponNames).not.toContain('no');
  });

  it('filters out stage bonus passives on decode', () => {
    // Imperial Bastion gives "hg" and "mt" as bonus passives
    const build = {
      character: 'Malum Caedo',
      map: 'Imperial Bastion',
      weapons: [],
      passives: ['hg', 'wd'],
      freeGrantUnsealed: false,
      grantBaseWeapon: '',
      reliquaryEvoWeapon: ''
    };
    const hash = encodeBuildHash('40k', build);
    const decoded = decodeBuildInput(hash);

    expect(decoded.build.passives).not.toContain('hg');
    expect(decoded.build.passives).toContain('wd');
  });

  it('respects weapon slot limit on decode', () => {
    const build = {
      character: '',
      map: '',
      weapons: [
        DATA['40k'].weaponLookup.get('cs'),
        DATA['40k'].weaponLookup.get('lg'),
        DATA['40k'].weaponLookup.get('bg'),
        DATA['40k'].weaponLookup.get('sf'),
        DATA['40k'].weaponLookup.get('fl'),
        DATA['40k'].weaponLookup.get('cg'),
        DATA['40k'].weaponLookup.get('wb') // 7th weapon — exceeds limit
      ],
      passives: [],
      freeGrantUnsealed: false,
      grantBaseWeapon: '',
      reliquaryEvoWeapon: ''
    };
    const hash = encodeBuildHash('40k', build);
    const decoded = decodeBuildInput(hash);

    expect(decoded.build.weapons.length).toBeLessThanOrEqual(CONFIG.SLOTS.MAX_WEAPONS);
  });

  it('respects passive slot limit on decode', () => {
    const build = {
      character: '',
      map: '',
      weapons: [],
      passives: ['wd', 'gn', 'gl', 'bd', 'lgs', 'bt', 'tm'], // 7 passives — exceeds limit
      freeGrantUnsealed: false,
      grantBaseWeapon: '',
      reliquaryEvoWeapon: ''
    };
    const hash = encodeBuildHash('40k', build);
    const decoded = decodeBuildInput(hash);

    expect(decoded.build.passives.length).toBeLessThanOrEqual(CONFIG.SLOTS.MAX_PASSIVES);
  });

  it('validates grantBaseWeapon', () => {
    const build = {
      character: '',
      map: '',
      weapons: [],
      passives: [],
      freeGrantUnsealed: true,
      grantBaseWeapon: 'cs',
      reliquaryEvoWeapon: ''
    };
    const hash = encodeBuildHash('40k', build);
    const decoded = decodeBuildInput(hash);

    expect(decoded.build.grantBaseWeapon).toBe('cs');
  });

  it('rejects invalid grantBaseWeapon', () => {
    const build = {
      character: '',
      map: '',
      weapons: [],
      passives: [],
      freeGrantUnsealed: true,
      grantBaseWeapon: 'nonexistent',
      reliquaryEvoWeapon: ''
    };
    const hash = encodeBuildHash('40k', build);
    const decoded = decodeBuildInput(hash);

    expect(decoded.build.grantBaseWeapon).toBe('');
  });

  it('validates reliquaryEvoWeapon', () => {
    const build = {
      character: '',
      map: '',
      weapons: [],
      passives: [],
      freeGrantUnsealed: true,
      grantBaseWeapon: '',
      reliquaryEvoWeapon: 'ec' // Eviscerator Chainsword — a valid evolved weapon
    };
    const hash = encodeBuildHash('40k', build);
    const decoded = decodeBuildInput(hash);

    expect(decoded.build.reliquaryEvoWeapon).toBe('ec');
  });

  it('rejects gift evolutions as reliquaryEvoWeapon', () => {
    // Gift evolutions (isGift=true, isEvolved=false) should be rejected
    const build = {
      character: '',
      map: '',
      weapons: [],
      passives: [],
      freeGrantUnsealed: true,
      grantBaseWeapon: '',
      reliquaryEvoWeapon: 'vg' // Voice of the God-King — a gift evolution
    };
    const hash = encodeBuildHash('aos', build);
    const decoded = decodeBuildInput(hash);

    expect(decoded.build.reliquaryEvoWeapon).toBe('');
  });
});
