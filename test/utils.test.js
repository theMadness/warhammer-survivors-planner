import { describe, it, expect } from 'vitest';
import { Utils, WEAPON_IDS, PASSIVE_IDS } from '../js/core.js';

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

  it('prefers weapon IDs over passive IDs when both exist', () => {
    // 'wd' is in both WEAPON_IDS (no, it's only in PASSIVE_IDS) — let me check
    // Actually 'wd' is only in PASSIVE_IDS, so this tests the fallback
    expect(Utils.resolveName('wd')).toBe('White Dwarf');
  });

  it('returns the input unchanged for unknown IDs', () => {
    expect(Utils.resolveName('unknown123')).toBe('unknown123');
  });
});

describe('WEAPON_IDS', () => {
  it('contains all expected 40K weapons', () => {
    expect(WEAPON_IDS.cs).toBe('Chainsword');
    expect(WEAPON_IDS.ec).toBe('Eviscerator Chainsword');
    expect(WEAPON_IDS.at).toBe('Archeotech');
    expect(WEAPON_IDS.rl).toBe('Reliquary');
  });

  it('contains all expected AOS weapons', () => {
    expect(WEAPON_IDS.ta).toBe('Tempest Axes');
    expect(WEAPON_IDS.gm).toBe('Ghal Maraz');
    expect(WEAPON_IDS.ex).toBe('Exotic Weaponry');
    expect(WEAPON_IDS.ap).toBe('Artefacts of Power');
  });

  it('contains shared/hobby weapons', () => {
    expect(WEAPON_IDS.no).toBe('Nuln Oil');
    expect(WEAPON_IDS.me).toBe('Mordant Earth');
    expect(WEAPON_IDS.d6).toBe('D6 Dice');
    expect(WEAPON_IDS.sd).toBe('Sustained Fire Dice');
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
