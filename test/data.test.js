import { describe, it, expect } from 'vitest';
import { hydrateGameData, DATA, CONFIG, GIFT_EVOLUTIONS, RAW_GAME_DATA } from '../js/core.js';

describe('hydrateGameData', () => {
  it('returns data for both universes', () => {
    expect(DATA).toHaveProperty('40k');
    expect(DATA).toHaveProperty('aos');
  });

  it('sets correct labels', () => {
    expect(DATA['40k'].label).toBe('Warhammer 40,000');
    expect(DATA['aos'].label).toBe('Age of Sigmar');
  });

  describe('character hydration', () => {
    it('hydrates 40k characters with correct structure', () => {
      const chars = DATA['40k'].characters;
      expect(chars.length).toBeGreaterThan(0);
      const malum = chars.find(c => c.name === 'Malum Caedo');
      expect(malum).toBeDefined();
      expect(malum.weapons).toEqual(['cs']);
      expect(malum.isAlt).toBe(false);
      expect(malum.grantType).toBe(null);
    });

    it('marks alt characters correctly', () => {
      const altChar = DATA['40k'].characters.find(c => c.name === 'Max Mahon & K9 Mastiff');
      expect(altChar.isAlt).toBe(true);
      expect(altChar.grantType).toBe(null);
    });

    it('marks grant-type characters correctly', () => {
      const archeotech = DATA['40k'].characters.find(c => c.name === 'Technoarcheologist Daedalosus');
      expect(archeotech.grantType).toBe(CONFIG.FLAG_TYPES.ARCHEOTECH);
      expect(archeotech.isAlt).toBe(false);

      const reliquary = DATA['40k'].characters.find(c => c.name === 'Balphamus Vaulk');
      expect(reliquary.grantType).toBe(CONFIG.FLAG_TYPES.RELIQUARY);

      const exotic = DATA['aos'].characters.find(c => c.name === 'Lord-Magnate Brokk Grungsson');
      expect(exotic.grantType).toBe(CONFIG.FLAG_TYPES.EXOTIC);
    });

    it('creates charMap lookup', () => {
      const charMap = DATA['40k'].charMap;
      expect(charMap.get('Malum Caedo')).toBeDefined();
      expect(charMap.get('Nonexistent')).toBeUndefined();
    });
  });

  describe('stage hydration', () => {
    it('hydrates stages with weapons and passives', () => {
      const stage = DATA['40k'].stageMap.get('Imperial Bastion');
      expect(stage).toBeDefined();
      expect(stage.weapons).toEqual(['no']);
      expect(stage.passives).toEqual(['hg', 'mt']);
    });

    it('creates stageMap lookup', () => {
      expect(DATA['aos'].stageMap.get('The Great Parch')).toBeDefined();
      expect(DATA['aos'].stageMap.get('Nonexistent')).toBeUndefined();
    });
  });

  describe('weapon hydration', () => {
    it('hydrates weapons with correct properties', () => {
      const cs = DATA['40k'].weaponLookup.get('cs');
      expect(cs).toBeDefined();
      expect(cs.passive).toBe('tm');
      expect(cs.evolution).toBe('ec');
      expect(cs.hasEvoTile).toBe(true);
      expect(cs.isSlotFreeGrant).toBe(false);
    });

    it('marks grant weapons correctly', () => {
      const at = DATA['40k'].weaponLookup.get('at');
      expect(at.isSlotFreeGrant).toBe(true);
      expect(at.hasEvoTile).toBe(false);

      const ex = DATA['aos'].weaponLookup.get('ex');
      expect(ex.isSlotFreeGrant).toBe(true);
    });

    it('creates evolution entries in weaponLookup', () => {
      const ec = DATA['40k'].weaponLookup.get('ec');
      expect(ec).toBeDefined();
      expect(ec.isEvolvedStart).toBe(true);
      expect(ec.isEvolved).toBe(true);
      expect(ec.isGift).toBe(false);
    });

    it('marks gift evolutions correctly', () => {
      const vg = DATA['aos'].weaponLookup.get('vg');
      expect(vg.isGift).toBe(true);
      expect(vg.isEvolved).toBe(false);

      const us = DATA['aos'].weaponLookup.get('us');
      expect(us.isGift).toBe(true);
    });

    it('handles second evolution (Stormcharged Warhammer -> Uskavar -> Ghal Maraz)', () => {
      const sw = DATA['aos'].weaponLookup.get('sw');
      expect(sw.secondEvolution).toEqual({ name: 'gm', passive: 'np' });

      const gm = DATA['aos'].weaponLookup.get('gm');
      expect(gm.isGift).toBe(true);
      expect(gm.isEvolved).toBe(false);
    });

    it('creates weaponLookup for all weapons and evolutions', () => {
      for (const w of DATA['40k'].weapons) {
        expect(DATA['40k'].weaponLookup.get(w.name)).toBeDefined();
      }
      for (const evo of DATA['40k'].allEvos) {
        expect(DATA['40k'].weaponLookup.get(evo)).toBeDefined();
      }
    });

    it('collects allEvos array', () => {
      expect(DATA['40k'].allEvos).toContain('ec');
      expect(DATA['40k'].allEvos).toContain('mg');
      expect(DATA['aos'].allEvos).toContain('wa');
      expect(DATA['aos'].allEvos).toContain('gm');
    });
  });

  describe('passive hydration', () => {
    it('includes shared and universe-specific passives', () => {
      expect(DATA['40k'].passives).toContain('wd');
      expect(DATA['40k'].passives).toContain('dls');
      expect(DATA['aos'].passives).toContain('wd');
      expect(DATA['aos'].passives).toContain('kmr');
    });

    it('creates passiveSet', () => {
      expect(DATA['40k'].passiveSet.has('wd')).toBe(true);
      expect(DATA['40k'].passiveSet.has('nonexistent')).toBe(false);
    });
  });
});

describe('GIFT_EVOLUTIONS', () => {
  it('contains expected gift evolutions', () => {
    expect(GIFT_EVOLUTIONS.has('vg')).toBe(true);
    expect(GIFT_EVOLUTIONS.has('us')).toBe(true);
    expect(GIFT_EVOLUTIONS.has('gm')).toBe(true);
    expect(GIFT_EVOLUTIONS.has('rp')).toBe(true);
    expect(GIFT_EVOLUTIONS.has('be')).toBe(true);
    expect(GIFT_EVOLUTIONS.has('pm')).toBe(true);
  });

  it('does not contain regular evolutions', () => {
    expect(GIFT_EVOLUTIONS.has('ec')).toBe(false);
    expect(GIFT_EVOLUTIONS.has('mg')).toBe(false);
  });
});
