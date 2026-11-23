import { describe, it, expect } from 'vitest';
import { buildWeaponTiles, buildPassiveTiles, computeSynergyMatrix, DATA, CONFIG, emptyBuild } from '../js/core.js';

describe('buildWeaponTiles', () => {
  const uData40k = DATA['40k'];
  const uDataAos = DATA['aos'];

  function buildTiles(build, uData = uData40k, universe = '40k') {
    const charObj = uData.charMap.get(build.character);
    const stageObj = uData.stageMap.get(build.map);
    const lockedSet = new Set(charObj ? charObj.weapons : []);
    const bonusW = stageObj ? stageObj.weapons : [];
    const grantType = charObj ? charObj.grantType : null;
    const hasArcheotech = universe === '40k' && (grantType === CONFIG.FLAG_TYPES.ARCHEOTECH || build.freeGrantUnsealed);
    const hasExotic = universe === 'aos' && (grantType === CONFIG.FLAG_TYPES.EXOTIC || build.freeGrantUnsealed);
    const hasReliquary = grantType === CONFIG.FLAG_TYPES.RELIQUARY;

    const activeWeapons = [...(build.weapons || [])];
    const activeWeaponSet = new Set(activeWeapons.map(w => w.name));
    const activePassives = new Set([...(build.passives || []), ...(stageObj ? stageObj.passives : [])]);

    const { readyWeapons, fullyEvolved } = computeSynergyMatrix(
      activeWeapons, activeWeaponSet, activePassives, uData, hasReliquary, build, universe
    );

    const matchingWeapons = new Set(
      uData.weapons.filter(w => w.passive && activePassives.has(w.passive)).map(w => w.name)
    );

    return buildWeaponTiles(uData, build, lockedSet, bonusW, readyWeapons, fullyEvolved, matchingWeapons, hasArcheotech, hasExotic, hasReliquary, grantType, universe);
  }

  it('produces tiles for all weapons', () => {
    const build = emptyBuild();
    const tiles = buildTiles(build);
    // Each weapon produces at least a base tile + an evolution tile
    expect(tiles.length).toBeGreaterThan(uData40k.weapons.length);
  });

  it('marks character-locked weapons as AUTO', () => {
    const build = emptyBuild();
    build.character = 'Malum Caedo'; // locks 'cs'
    const tiles = buildTiles(build);
    const csTile = tiles.find(t => t.id === 'w:cs');
    expect(csTile).toBeDefined();
    expect(csTile.state).toBe(CONFIG.TILE_STATES.AUTO);
    expect(csTile.tag).toBe('CHAR');
  });

  it('marks stage-bonus weapons as STAGE', () => {
    const build = emptyBuild();
    build.map = 'Imperial Bastion'; // gives 'no' as bonus
    const tiles = buildTiles(build);
    const noTile = tiles.find(t => t.id === 'w:no');
    expect(noTile).toBeDefined();
    expect(noTile.state).toBe(CONFIG.TILE_STATES.STAGE);
    expect(noTile.tag).toBe('STAGE');
  });

  it('marks selected weapons as SELECTED', () => {
    const build = emptyBuild();
    build.weapons = [uData40k.weaponLookup.get('lg')];
    const tiles = buildTiles(build);
    const lgTile = tiles.find(t => t.id === 'w:lg');
    expect(lgTile).toBeDefined();
    expect(lgTile.state).toBe(CONFIG.TILE_STATES.SELECTED);
    expect(lgTile.tag).toBe('✓');
  });

  it('marks weapons as SEALED when slots are full', () => {
    const build = emptyBuild();
    build.weapons = [
      uData40k.weaponLookup.get('lg'),
      uData40k.weaponLookup.get('bg'),
      uData40k.weaponLookup.get('sf'),
      uData40k.weaponLookup.get('fl'),
      uData40k.weaponLookup.get('cg'),
      uData40k.weaponLookup.get('wb')
    ];
    const tiles = buildTiles(build);
    const fgTile = tiles.find(t => t.id === 'w:fg');
    expect(fgTile).toBeDefined();
    expect(fgTile.state).toBe(CONFIG.TILE_STATES.SEALED);
    expect(fgTile.waxSeal).toBe(true);
  });

  it('marks synergized weapons when passive is equipped', () => {
    const build = emptyBuild();
    build.passives = ['tm']; // Tape Measure pairs with Chainsword
    const tiles = buildTiles(build);
    const csTile = tiles.find(t => t.id === 'w:cs');
    expect(csTile).toBeDefined();
    expect(csTile.state).toBe(CONFIG.TILE_STATES.SYNERGY);
    expect(csTile.synergized).toBe(true);
    expect(csTile.tag).toBe('★');
  });

  it('marks evolution tiles as JOB_DONE when ready', () => {
    const build = emptyBuild();
    build.weapons = [uData40k.weaponLookup.get('cs')];
    build.passives = ['tm'];
    const tiles = buildTiles(build);
    const ecTile = tiles.find(t => t.id === 'e:ec');
    expect(ecTile).toBeDefined();
    expect(ecTile.state).toBe(CONFIG.TILE_STATES.JOB_DONE);
    expect(ecTile.evoReady).toBe(true);
  });

  it('marks evolution tiles as DISABLED when base is not active', () => {
    const build = emptyBuild();
    const tiles = buildTiles(build);
    const ecTile = tiles.find(t => t.id === 'e:ec');
    expect(ecTile).toBeDefined();
    expect(ecTile.state).toBe(CONFIG.TILE_STATES.DISABLED);
    expect(ecTile.evoLock).toBe(true);
  });

  it('marks grant weapons correctly for Archeotech character', () => {
    const build = emptyBuild();
    build.character = 'Technoarcheologist Daedalosus';
    const tiles = buildTiles(build);
    const atTile = tiles.find(t => t.id === 'w:at');
    expect(atTile).toBeDefined();
    expect(atTile.state).toBe(CONFIG.TILE_STATES.AUTO);
    expect(atTile.tag).toBe('CHAR');
  });

  it('marks grant weapons as DISABLED for non-grant character', () => {
    const build = emptyBuild();
    build.character = 'Malum Caedo';
    const tiles = buildTiles(build);
    const atTile = tiles.find(t => t.id === 'w:at');
    expect(atTile).toBeDefined();
    expect(atTile.state).toBe(CONFIG.TILE_STATES.DISABLED);
  });

  it('handles second evolution tiles (Stormcharged Warhammer)', () => {
    const build = emptyBuild();
    build.weapons = [uDataAos.weaponLookup.get('sw')];
    build.passives = ['tk', 'np'];
    const tiles = buildTiles(build, uDataAos, 'aos');

    const usTile = tiles.find(t => t.id === 'e:us');
    expect(usTile).toBeDefined();
    expect(usTile.state).toBe(CONFIG.TILE_STATES.JOB_DONE);

    const gmTile = tiles.find(t => t.id === 'e:gm');
    expect(gmTile).toBeDefined();
    expect(gmTile.state).toBe(CONFIG.TILE_STATES.JOB_DONE);
  });

  it('includes search keys in tiles', () => {
    const build = emptyBuild();
    const tiles = buildTiles(build);
    const csTile = tiles.find(t => t.id === 'w:cs');
    expect(csTile.searchKeys).toContain('cs');
    expect(csTile.searchKeys).toContain('Chainsword');
    expect(csTile.searchKeys).toContain('ec');
    expect(csTile.searchKeys).toContain('Eviscerator Chainsword');
  });
});

describe('buildPassiveTiles', () => {
  const uData40k = DATA['40k'];

  function buildPassiveTileSet(build, uData = uData40k) {
    const stageObj = uData.stageMap.get(build.map);
    const bonusP = stageObj ? stageObj.passives : [];
    const activeWeapons = [...(build.weapons || [])];
    const activeWeaponSet = new Set(activeWeapons.map(w => w.name));
    const activePassives = new Set([...(build.passives || []), ...bonusP]);

    const { readyWeapons, fullyEvolved } = computeSynergyMatrix(
      activeWeapons, activeWeaponSet, activePassives, uData, false, build, '40k'
    );

    const neededPassives = new Map();
    for (const w of activeWeapons) {
      if (w.passive) {
        if (!neededPassives.has(w.passive)) neededPassives.set(w.passive, []);
        neededPassives.get(w.passive).push(w.name);
      }
    }

    return buildPassiveTiles(uData, build, bonusP, neededPassives, readyWeapons, fullyEvolved, false);
  }

  it('produces a tile for each passive', () => {
    const build = emptyBuild();
    const tiles = buildPassiveTileSet(build);
    expect(tiles.length).toBe(uData40k.passives.length);
  });

  it('marks selected passives as SELECTED', () => {
    const build = emptyBuild();
    build.passives = ['wd'];
    const tiles = buildPassiveTileSet(build);
    const wdTile = tiles.find(t => t.id === 'p:wd');
    expect(wdTile).toBeDefined();
    expect(wdTile.state).toBe(CONFIG.TILE_STATES.SELECTED);
    expect(wdTile.tag).toBe('✓');
  });

  it('marks stage-bonus passives as STAGE', () => {
    const build = emptyBuild();
    build.map = 'Imperial Bastion'; // gives 'hg' and 'mt'
    const tiles = buildPassiveTileSet(build);
    const hgTile = tiles.find(t => t.id === 'p:hg');
    expect(hgTile).toBeDefined();
    expect(hgTile.state).toBe(CONFIG.TILE_STATES.STAGE);
    expect(hgTile.tag).toBe('STAGE');
  });

  it('marks passives as SEALED when slots are full', () => {
    const build = emptyBuild();
    build.passives = ['wd', 'gn', 'gl', 'bd', 'lgs', 'bt'];
    const tiles = buildPassiveTileSet(build);
    const tmTile = tiles.find(t => t.id === 'p:tm');
    expect(tmTile).toBeDefined();
    expect(tmTile.state).toBe(CONFIG.TILE_STATES.SEALED);
    expect(tmTile.waxSeal).toBe(true);
  });

  it('marks passives as SYNERGY when needed by equipped weapons', () => {
    const build = emptyBuild();
    build.weapons = [uData40k.weaponLookup.get('cs')]; // needs 'tm'
    const tiles = buildPassiveTileSet(build);
    const tmTile = tiles.find(t => t.id === 'p:tm');
    expect(tmTile).toBeDefined();
    expect(tmTile.state).toBe(CONFIG.TILE_STATES.SYNERGY);
    expect(tmTile.synergized).toBe(true);
    expect(tmTile.tag).toBe('★');
  });

  it('marks passives as evoReady when paired weapon is ready', () => {
    const build = emptyBuild();
    build.weapons = [uData40k.weaponLookup.get('cs')];
    build.passives = ['tm'];
    const tiles = buildPassiveTileSet(build);
    const tmTile = tiles.find(t => t.id === 'p:tm');
    expect(tmTile).toBeDefined();
    expect(tmTile.evoReady).toBe(true);
  });

  it('includes evolution detail in tile', () => {
    const build = emptyBuild();
    const tiles = buildPassiveTileSet(build);
    const tmTile = tiles.find(t => t.id === 'p:tm');
    expect(tmTile.detail).toContain('Chainsword');
    expect(tmTile.detail).toContain('Eviscerator Chainsword');
  });

  it('marks passives with weapon pairings correctly', () => {
    const build = emptyBuild();
    const tiles = buildPassiveTileSet(build);
    // 'dls' (Da Lucky Stikk) pairs with Power Klaw -> Bale Eye
    const dlsTile = tiles.find(t => t.id === 'p:dls');
    expect(dlsTile).toBeDefined();
    expect(dlsTile.detail).toContain('Power Klaw');
    expect(dlsTile.detail).toContain('Bale Eye');
  });
});
