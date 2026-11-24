import { describe, it, expect } from 'vitest';
import { canToggleItem, computeCharacterSelection, computeMapSelection, getFilteredChars, computeBuildReadiness, GAME_DATA, WEAPONS, CONFIG, emptyBuild } from '../js/core.js';

// Build weapon objects from WEAPONS directly (replaces HYDRATED_DATA weaponLookup)
function makeWeaponObj(id) {
    const w = WEAPONS[id];
    if (!w) return null;
    return { name: id, passive: w.passive ?? null, evolution: w.evolution ?? null, type: w.type };
}

describe('canToggleItem', () => {
  const uData40k = GAME_DATA['40k'];

  it('allows adding a weapon when slots are available', () => {
    const build = emptyBuild();
    const readiness = computeBuildReadiness(build, '40k');
    const result = canToggleItem('weapon', 'lg', build, readiness);
    expect(result.canToggle).toBe(true);
    expect(result.action).toBe('add');
  });

  it('allows removing an equipped weapon', () => {
    const build = emptyBuild();
    const lg = makeWeaponObj('lg');
    build.weapons = [lg];
    const readiness = computeBuildReadiness(build, '40k');
    const result = canToggleItem('weapon', 'lg', build, readiness);
    expect(result.canToggle).toBe(true);
    expect(result.action).toBe('remove');
  });

  it('blocks adding when weapon slots are full', () => {
    const build = emptyBuild();
    build.weapons = [
      makeWeaponObj('lg'),
      makeWeaponObj('bg'),
      makeWeaponObj('sf'),
      makeWeaponObj('fl'),
      makeWeaponObj('cg'),
      makeWeaponObj('wb')
    ];
    const readiness = computeBuildReadiness(build, '40k');
    const result = canToggleItem('weapon', 'fg', build, readiness);
    expect(result.canToggle).toBe(false);
    expect(result.action).toBe(null);
  });

  it('blocks toggling character-locked weapons', () => {
    const build = emptyBuild();
    build.character = 'Malum Caedo'; // locks 'cs'
    const readiness = computeBuildReadiness(build, '40k');
    const result = canToggleItem('weapon', 'cs', build, readiness);
    expect(result.canToggle).toBe(false);
  });

  it('blocks toggling stage-bonus weapons', () => {
    const build = emptyBuild();
    build.map = 'Imperial Bastion'; // gives 'no' as bonus
    const readiness = computeBuildReadiness(build, '40k');
    const result = canToggleItem('weapon', 'no', build, readiness);
    expect(result.canToggle).toBe(false);
  });

  it('blocks toggling grant weapons', () => {
    const build = emptyBuild();
    const readiness = computeBuildReadiness(build, '40k');
    const result = canToggleItem('weapon', 'at', build, readiness);
    expect(result.canToggle).toBe(false);
  });

  it('returns false for unknown weapon IDs', () => {
    const build = emptyBuild();
    const readiness = computeBuildReadiness(build, '40k');
    const result = canToggleItem('weapon', 'nonexistent', build, readiness);
    expect(result.canToggle).toBe(false);
  });

  it('allows adding a passive when slots are available', () => {
    const build = emptyBuild();
    const readiness = computeBuildReadiness(build, '40k');
    const result = canToggleItem('passive', 'wd', build, readiness);
    expect(result.canToggle).toBe(true);
    expect(result.action).toBe('add');
  });

  it('allows removing an equipped passive', () => {
    const build = emptyBuild();
    build.passives = ['wd'];
    const readiness = computeBuildReadiness(build, '40k');
    const result = canToggleItem('passive', 'wd', build, readiness);
    expect(result.canToggle).toBe(true);
    expect(result.action).toBe('remove');
  });

  it('blocks adding when passive slots are full', () => {
    const build = emptyBuild();
    build.passives = ['wd', 'gn', 'gl', 'bd', 'lgs', 'bt'];
    const readiness = computeBuildReadiness(build, '40k');
    const result = canToggleItem('passive', 'tm', build, readiness);
    expect(result.canToggle).toBe(false);
  });

  it('blocks toggling stage-bonus passives', () => {
    const build = emptyBuild();
    build.map = 'Imperial Bastion'; // gives 'hg' and 'mt' as bonus
    const readiness = computeBuildReadiness(build, '40k');
    const result = canToggleItem('passive', 'hg', build, readiness);
    expect(result.canToggle).toBe(false);
  });

  it('returns false for null/empty passive name', () => {
    const build = emptyBuild();
    const readiness = computeBuildReadiness(build, '40k');
    expect(canToggleItem('passive', null, build, readiness).canToggle).toBe(false);
    expect(canToggleItem('passive', '', build, readiness).canToggle).toBe(false);
  });
});

describe('computeCharacterSelection', () => {
  const uData40k = GAME_DATA['40k'];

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
    build.weapons = [makeWeaponObj('cs')];
    const result = computeCharacterSelection(uData40k, build, 'Trooper Bartosz Kozlowski');
    expect(result.character).toBe('Trooper Bartosz Kozlowski');
    const weaponNames = result.weapons.map(w => w.name);
    expect(weaponNames).not.toContain('cs');
    expect(weaponNames).toContain('lg');
  });

  it('clears character when name is null', () => {
    const build = emptyBuild();
    build.character = 'Malum Caedo';
    build.weapons = [makeWeaponObj('cs'), makeWeaponObj('lg')];
    const result = computeCharacterSelection(uData40k, build, null);
    expect(result.character).toBeNull();
    const weaponNames = result.weapons.map(w => w.name);
    expect(weaponNames).not.toContain('cs');
    expect(weaponNames).toContain('lg');
  });

  it('clears grant weapons for non-grant characters', () => {
    const build = emptyBuild();
    build.grantBase = 'cs';
    const result = computeCharacterSelection(uData40k, build, 'Malum Caedo');
    expect(result.grantBase).toBe('');
  });

  it('preserves grant weapons for grant characters', () => {
    const build = emptyBuild();
    build.grantBase = 'lg';
    build.grantUnlocked = true;
    const result = computeCharacterSelection(uData40k, build, 'Technoarcheologist Daedalosus');
    expect(result.grantBase).toBe('lg');
  });

  it('handles character with multiple locked weapons', () => {
    const build = emptyBuild();
    build.weapons = [makeWeaponObj('lg'), makeWeaponObj('bg')];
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
      makeWeaponObj('lg'),
      makeWeaponObj('bg'),
      makeWeaponObj('sf'),
      makeWeaponObj('fl'),
      makeWeaponObj('cg'),
      makeWeaponObj('wb')
    ];
    // Max Mahon & K9 Mastiff has 2 locked weapons, so only 4 extra slots
    const result = computeCharacterSelection(uData40k, build, 'Max Mahon & K9 Mastiff');
    expect(result.weapons.length).toBeLessThanOrEqual(CONFIG.SLOTS.MAX_WEAPONS);
  });
});

describe('computeMapSelection', () => {
  const uData40k = GAME_DATA['40k'];

  it('selects a map and removes conflicting weapons', () => {
    const build = emptyBuild();
    build.character = 'Malum Caedo';
    build.weapons = [makeWeaponObj('cs'), makeWeaponObj('no')];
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
  const uData40k = GAME_DATA['40k'];
  const uDataAos = GAME_DATA['aos'];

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

