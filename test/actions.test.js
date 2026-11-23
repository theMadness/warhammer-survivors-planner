import { describe, it, expect } from 'vitest';
import { canToggleWeapon, canTogglePassive, computeCharacterSelection, computeMapSelection, getFilteredChars, getEffectiveWeaponCount, DATA, CONFIG, emptyBuild } from '../js/core.js';

describe('canToggleWeapon', () => {
  const uData40k = DATA['40k'];

  it('allows adding a weapon when slots are available', () => {
    const build = emptyBuild();
    const result = canToggleWeapon(uData40k, build, 'lg');
    expect(result.canToggle).toBe(true);
    expect(result.action).toBe('add');
  });

  it('allows removing an equipped weapon', () => {
    const build = emptyBuild();
    const lg = uData40k.weaponLookup.get('lg');
    build.weapons = [lg];
    const result = canToggleWeapon(uData40k, build, 'lg');
    expect(result.canToggle).toBe(true);
    expect(result.action).toBe('remove');
  });

  it('blocks adding when slots are full', () => {
    const build = emptyBuild();
    build.weapons = [
      uData40k.weaponLookup.get('lg'),
      uData40k.weaponLookup.get('bg'),
      uData40k.weaponLookup.get('sf'),
      uData40k.weaponLookup.get('fl'),
      uData40k.weaponLookup.get('cg'),
      uData40k.weaponLookup.get('wb')
    ];
    const result = canToggleWeapon(uData40k, build, 'fg');
    expect(result.canToggle).toBe(false);
    expect(result.action).toBe(null);
  });

  it('blocks toggling character-locked weapons', () => {
    const build = emptyBuild();
    build.character = 'Malum Caedo'; // locks 'cs'
    const result = canToggleWeapon(uData40k, build, 'cs');
    expect(result.canToggle).toBe(false);
  });

  it('blocks toggling stage-bonus weapons', () => {
    const build = emptyBuild();
    build.map = 'Imperial Bastion'; // gives 'no' as bonus
    const result = canToggleWeapon(uData40k, build, 'no');
    expect(result.canToggle).toBe(false);
  });

  it('blocks toggling grant weapons', () => {
    const build = emptyBuild();
    const result = canToggleWeapon(uData40k, build, 'at');
    expect(result.canToggle).toBe(false);
  });

  it('returns false for unknown weapon IDs', () => {
    const build = emptyBuild();
    const result = canToggleWeapon(uData40k, build, 'nonexistent');
    expect(result.canToggle).toBe(false);
  });
});

describe('canTogglePassive', () => {
  const uData40k = DATA['40k'];

  it('allows adding a passive when slots are available', () => {
    const build = emptyBuild();
    const result = canTogglePassive(uData40k, build, 'wd');
    expect(result.canToggle).toBe(true);
    expect(result.action).toBe('add');
  });

  it('allows removing an equipped passive', () => {
    const build = emptyBuild();
    build.passives = ['wd'];
    const result = canTogglePassive(uData40k, build, 'wd');
    expect(result.canToggle).toBe(true);
    expect(result.action).toBe('remove');
  });

  it('blocks adding when slots are full', () => {
    const build = emptyBuild();
    build.passives = ['wd', 'gn', 'gl', 'bd', 'lgs', 'bt'];
    const result = canTogglePassive(uData40k, build, 'tm');
    expect(result.canToggle).toBe(false);
  });

  it('blocks toggling stage-bonus passives', () => {
    const build = emptyBuild();
    build.map = 'Imperial Bastion'; // gives 'hg' and 'mt' as bonus
    const result = canTogglePassive(uData40k, build, 'hg');
    expect(result.canToggle).toBe(false);
  });

  it('returns false for null/empty passive name', () => {
    const build = emptyBuild();
    expect(canTogglePassive(uData40k, build, null).canToggle).toBe(false);
    expect(canTogglePassive(uData40k, build, '').canToggle).toBe(false);
  });
});

describe('computeCharacterSelection', () => {
  const uData40k = DATA['40k'];

  it('selects a character and adds their locked weapons', () => {
    const build = emptyBuild();
    const result = computeCharacterSelection(uData40k, build, 'Malum Caedo');
    expect(result.character).toBe('Malum Caedo');
    expect(result.weapons).toHaveLength(1);
    expect(result.weapons[0].name).toBe('cs');
  });

  it('removes old character weapons when switching', () => {
    const build = emptyBuild();
    build.character = 'Malum Caedo';
    build.weapons = [uData40k.weaponLookup.get('cs')];
    const result = computeCharacterSelection(uData40k, build, 'Trooper Bartosz Kozlowski');
    expect(result.character).toBe('Trooper Bartosz Kozlowski');
    const weaponNames = result.weapons.map(w => w.name);
    expect(weaponNames).not.toContain('cs');
    expect(weaponNames).toContain('lg');
  });

  it('clears character when name is null', () => {
    const build = emptyBuild();
    build.character = 'Malum Caedo';
    build.weapons = [uData40k.weaponLookup.get('cs'), uData40k.weaponLookup.get('lg')];
    const result = computeCharacterSelection(uData40k, build, null);
    expect(result.character).toBeNull();
    const weaponNames = result.weapons.map(w => w.name);
    expect(weaponNames).not.toContain('cs');
    expect(weaponNames).toContain('lg');
  });

  it('clears grant weapons for non-grant characters', () => {
    const build = emptyBuild();
    build.grantBaseWeapon = 'cs';
    const result = computeCharacterSelection(uData40k, build, 'Malum Caedo');
    expect(result.grantBaseWeapon).toBe('');
  });

  it('preserves grant weapons for grant characters', () => {
    const build = emptyBuild();
    build.grantBaseWeapon = 'cs';
    build.freeGrantUnsealed = true;
    const result = computeCharacterSelection(uData40k, build, 'Malum Caedo');
    expect(result.grantBaseWeapon).toBe('cs');
  });

  it('handles character with multiple locked weapons', () => {
    const build = emptyBuild();
    build.weapons = [uData40k.weaponLookup.get('lg'), uData40k.weaponLookup.get('bg')];
    const result = computeCharacterSelection(uData40k, build, 'Max Mahon & K9 Mastiff');
    expect(result.character).toBe('Max Mahon & K9 Mastiff');
    const weaponNames = result.weapons.map(w => w.name);
    expect(weaponNames).toContain('cg');
    expect(weaponNames).toContain('mb');
    // Should keep remaining slots for existing weapons
    expect(result.weapons.length).toBeLessThanOrEqual(CONFIG.SLOTS.MAX_WEAPONS);
  });

  it('enforces slot limit when character has locked weapons', () => {
    const build = emptyBuild();
    build.weapons = [
      uData40k.weaponLookup.get('lg'),
      uData40k.weaponLookup.get('bg'),
      uData40k.weaponLookup.get('sf'),
      uData40k.weaponLookup.get('fl'),
      uData40k.weaponLookup.get('cg'),
      uData40k.weaponLookup.get('wb')
    ];
    // Max Mahon & K9 Mastiff has 2 locked weapons, so only 4 extra slots
    const result = computeCharacterSelection(uData40k, build, 'Max Mahon & K9 Mastiff');
    expect(result.weapons.length).toBeLessThanOrEqual(CONFIG.SLOTS.MAX_WEAPONS);
  });
});

describe('computeMapSelection', () => {
  const uData40k = DATA['40k'];

  it('selects a map and removes conflicting weapons', () => {
    const build = emptyBuild();
    build.character = 'Malum Caedo';
    build.weapons = [uData40k.weaponLookup.get('cs'), uData40k.weaponLookup.get('no')];
    const result = computeMapSelection(uData40k, build, 'Imperial Bastion');
    expect(result.map).toBe('Imperial Bastion');
    const weaponNames = result.weapons.map(w => w.name);
    expect(weaponNames).toContain('cs'); // character-locked, kept
    expect(weaponNames).not.toContain('no'); // stage bonus, removed
  });

  it('removes conflicting passives', () => {
    const build = emptyBuild();
    build.passives = ['hg', 'wd', 'mt'];
    const result = computeMapSelection(uData40k, build, 'Imperial Bastion');
    expect(result.passives).toEqual(['wd']); // hg and mt are stage bonuses
  });

  it('returns null map for empty name', () => {
    const build = emptyBuild();
    const result = computeMapSelection(uData40k, build, '');
    expect(result.map).toBeNull();
  });
});

describe('getFilteredChars', () => {
  const uData40k = DATA['40k'];
  const uDataAos = DATA['aos'];

  it('returns all characters for empty query', () => {
    const result = getFilteredChars(uData40k, '', null);
    expect(result).toEqual(uData40k.characters);
  });

  it('returns all characters when query matches selected character', () => {
    const result = getFilteredChars(uData40k, 'Malum Caedo', 'Malum Caedo');
    expect(result).toEqual(uData40k.characters);
  });

  it('filters by character name', () => {
    const result = getFilteredChars(uData40k, 'malum', null);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Malum Caedo');
  });

  it('filters by character name (case insensitive)', () => {
    const result = getFilteredChars(uData40k, 'MALUM', null);
    expect(result).toHaveLength(1);
  });

  it('filters by passive description', () => {
    const result = getFilteredChars(uData40k, 'cooldown', null);
    expect(result.length).toBeGreaterThan(0);
    expect(result[0].name).toBe('Brother Luca Amasius');
  });

  it('filters by weapon name', () => {
    const result = getFilteredChars(uData40k, 'chainsword', null);
    expect(result.length).toBeGreaterThan(0);
    // Both Malum Caedo and Lieutenant Demetrian Titus have Chainsword
    const names = result.map(c => c.name);
    expect(names).toContain('Malum Caedo');
  });

  it('returns no results for non-matching query', () => {
    const result = getFilteredChars(uData40k, 'nonexistentcharacter123', null);
    expect(result).toHaveLength(0);
  });

  it('filters AOS characters', () => {
    const result = getFilteredChars(uDataAos, 'gotrek', null);
    expect(result.length).toBeGreaterThan(0);
    const names = result.map(c => c.name);
    expect(names).toContain('Gotrek Gurnisson');
  });
});

describe('getEffectiveWeaponCount', () => {
  const uDataAos = DATA['aos'];
  const uData40k = DATA['40k'];

  it('returns weapon count without grant when no grant character is selected', () => {
    const build = emptyBuild();
    build.weapons = [uDataAos.weaponLookup.get('ta'), uDataAos.weaponLookup.get('sw')];
    expect(getEffectiveWeaponCount(uDataAos, build)).toBe(2);
  });

  it('returns 1 when Brokk is selected with a grant base weapon and no other weapons', () => {
    const build = emptyBuild();
    build.character = "Lord-Magnate Brokk Grungsson";
    build.grantBaseWeapon = 'ta'; // picks Tempest Axes as grant weapon
    expect(getEffectiveWeaponCount(uDataAos, build)).toBe(1);
  });

  it('returns 2 when Brokk has grant weapon plus 1 regular weapon', () => {
    const build = emptyBuild();
    build.character = "Lord-Magnate Brokk Grungsson";
    build.grantBaseWeapon = 'ta';
    build.weapons = [uDataAos.weaponLookup.get('sw')];
    expect(getEffectiveWeaponCount(uDataAos, build)).toBe(2);
  });

  it('returns 0 when Brokk is selected but no grant base weapon chosen yet', () => {
    const build = emptyBuild();
    build.character = "Lord-Magnate Brokk Grungsson";
    build.grantBaseWeapon = '';
    expect(getEffectiveWeaponCount(uDataAos, build)).toBe(0);
  });

  it('includes grant weapon for 40k Archeotech character', () => {
    const build = emptyBuild();
    build.character = 'Technoarcheologist Daedalosus'; // has Archeotech grant
    build.grantBaseWeapon = 'lg';
    expect(getEffectiveWeaponCount(uData40k, build)).toBe(1);
  });

  it('includes grant weapon when freeGrantUnsealed is true', () => {
    const build = emptyBuild();
    build.freeGrantUnsealed = true;
    build.grantBaseWeapon = 'ta';
    expect(getEffectiveWeaponCount(uDataAos, build)).toBe(1);
  });

  it('does not count grant weapon for non-grant characters', () => {
    const build = emptyBuild();
    build.character = 'Gotrek Gurnisson'; // not a grant character
    build.grantBaseWeapon = 'ta';
    expect(getEffectiveWeaponCount(uDataAos, build)).toBe(0);
  });

  it('returns 1 when Drekki (AOS reliquary) selects a reliquary evolved weapon', () => {
    const build = emptyBuild();
    build.character = 'Drekki Flynt'; // has Reliquary grant
    build.reliquaryEvoWeapon = 'ta'; // picks an evolved weapon via reliquary
    expect(getEffectiveWeaponCount(uDataAos, build)).toBe(1);
  });

  it('returns 2 when Drekki has reliquary weapon plus 1 regular weapon', () => {
    const build = emptyBuild();
    build.character = 'Drekki Flynt';
    build.reliquaryEvoWeapon = 'ta';
    build.weapons = [uDataAos.weaponLookup.get('sw')];
    expect(getEffectiveWeaponCount(uDataAos, build)).toBe(2);
  });

  it('returns 0 when Drekki is selected but no reliquary weapon chosen yet', () => {
    const build = emptyBuild();
    build.character = 'Drekki Flynt';
    build.reliquaryEvoWeapon = '';
    expect(getEffectiveWeaponCount(uDataAos, build)).toBe(0);
  });

  it('returns 1 when Balphamus (40k reliquary) selects a reliquary evolved weapon', () => {
    const build = emptyBuild();
    build.character = 'Balphamus Vaulk'; // has Reliquary grant
    build.reliquaryEvoWeapon = 'lg';
    expect(getEffectiveWeaponCount(uData40k, build)).toBe(1);
  });

  it('returns 2 when Balphamus has reliquary weapon plus 1 regular weapon', () => {
    const build = emptyBuild();
    build.character = 'Balphamus Vaulk';
    build.reliquaryEvoWeapon = 'lg';
    build.weapons = [uData40k.weaponLookup.get('cs')];
    expect(getEffectiveWeaponCount(uData40k, build)).toBe(2);
  });

  it('includes reliquary weapon when freeGrantUnsealed is true', () => {
    const build = emptyBuild();
    build.freeGrantUnsealed = true;
    build.reliquaryEvoWeapon = 'ta';
    expect(getEffectiveWeaponCount(uDataAos, build)).toBe(1);
  });

  it('does not count reliquary weapon for non-reliquary characters', () => {
    const build = emptyBuild();
    build.character = 'Gotrek Gurnisson'; // not a reliquary character
    build.reliquaryEvoWeapon = 'ta';
    expect(getEffectiveWeaponCount(uDataAos, build)).toBe(0);
  });
});
