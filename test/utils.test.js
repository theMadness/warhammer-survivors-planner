import { describe, it, expect } from 'vitest';
import { Utils, WEAPONS, PASSIVE_IDS } from '../js/core.js';

describe('Utils.esc', () => {
  it('escapes ampersands', () => {
    expect(Utils.esc('A & B')).toBe('A &amp; B');
  });

  it('escapes less-than and greater-than', () => {
    expect(Utils.esc('<div>')).toBe('&lt;div&gt;');
  });

  it('escapes double quotes', () => {
    expect(Utils.esc('say "hello"')).toBe('say &quot;hello&quot;');
  });

  it('escapes single quotes', () => {
    expect(Utils.esc("it's")).toBe('it&#39;s');
  });

  it('handles null and undefined', () => {
    expect(Utils.esc(null)).toBe('');
    expect(Utils.esc(undefined)).toBe('');
  });

  it('leaves plain strings unchanged', () => {
    expect(Utils.esc('Hello World')).toBe('Hello World');
  });

  it('escapes multiple special characters', () => {
    expect(Utils.esc('<script>alert("xss")</script>')).toBe('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
  });
});

describe('Utils.resolveName', () => {
  it('resolves weapon IDs', () => {
    expect(Utils.resolveName('cs')).toBe('Chainsword');
    expect(Utils.resolveName('lg')).toBe('Lasgun');
    expect(Utils.resolveName('ta')).toBe('Tempest Axes');
    expect(Utils.resolveName('gm')).toBe('Ghal Maraz');
  });

  it('resolves passive IDs', () => {
    expect(Utils.resolveName('wd')).toBe('White Dwarf');
    expect(Utils.resolveName('gn')).toBe('Gauntlet');
    expect(Utils.resolveName('kmr')).toBe("Kragg Blackhammer's Master Rune");
  });

  it('resolves passive IDs when not a weapon', () => {
    // 'wd' is only in PASSIVE_IDS, so this tests the fallback chain
    expect(Utils.resolveName('wd')).toBe('White Dwarf');
  });

  it('returns the input unchanged for unknown IDs', () => {
    expect(Utils.resolveName('unknown123')).toBe('unknown123');
  });
});

describe('WEAPONS table', () => {
  it('contains all expected 40K weapons', () => {
    expect(WEAPONS.cs.name).toBe('Chainsword');
    expect(WEAPONS.ec.name).toBe('Eviscerator Chainsword');
    expect(WEAPONS.at.name).toBe('Archeotech');
    expect(WEAPONS.rl.name).toBe('Reliquary');
  });

  it('contains all expected AOS weapons', () => {
    expect(WEAPONS.ta.name).toBe('Tempest Axes');
    expect(WEAPONS.gm.name).toBe('Ghal Maraz');
    expect(WEAPONS.ex.name).toBe('Exotic Weaponry');
    expect(WEAPONS.ap.name).toBe('Artefacts of Power');
  });

  it('contains shared/hobby weapons', () => {
    expect(WEAPONS.no.name).toBe('Nuln Oil');
    expect(WEAPONS.me.name).toBe('Mordant Earth');
    expect(WEAPONS.d6.name).toBe('D6 Dice');
    expect(WEAPONS.sd.name).toBe('Sustained Fire Dice');
  });
});

describe('PASSIVE_IDS', () => {
  it('contains shared passives', () => {
    expect(PASSIVE_IDS.wd).toBe('White Dwarf');
    expect(PASSIVE_IDS.gn).toBe('Gauntlet');
    expect(PASSIVE_IDS.gl).toBe('Glue');
    expect(PASSIVE_IDS.tm).toBe('Tape Measure');
  });

  it('contains universe-specific passives', () => {
    expect(PASSIVE_IDS.kmr).toBe("Kragg Blackhammer's Master Rune");
    expect(PASSIVE_IDS.np).toBe('Null Pendant');
    expect(PASSIVE_IDS.dls).toBe('Da Lucky Stikk');
    expect(PASSIVE_IDS.ca).toBe('Codex Astartes');
  });
});
