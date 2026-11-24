import { describe, expect, it } from 'vitest';
import { canToggleItem, computeBuildReadiness, computeCharacterSelection, emptyBuild } from '../js/core.js';

describe('weapon evolution readiness', () => {
  it('marks a normal evolution as ready while consuming its selected base', () => {
    const build = emptyBuild();
    build.weapons = ['cs'];
    build.passives = ['tm'];

    const readiness = computeBuildReadiness(build, '40k');

    expect(readiness.items.upgradedActive).toContain('ec');
    expect(readiness.items.evolvedBases).toContain('cs');
    expect(readiness.items.manualActive).toContain('cs');
    expect(readiness.weaponsUsed).toBe(1);
  });

  it('keeps the base selected for a gift evolution without consuming another slot', () => {
    const build = emptyBuild();
    build.weapons = ['fg'];
    build.passives = ['bd'];

    const readiness = computeBuildReadiness(build, '40k');

    expect(readiness.items.upgradedActive).toContain('rp');
    expect(readiness.items.evolvedBases).not.toContain('fg');
    expect(readiness.items.manualActive).toContain('fg');
    expect(readiness.weaponsUsed).toBe(1);
  });

  it('allows a weapon to evolve into a weapon already granted by the character', () => {
    const build = {
      ...emptyBuild(),
      ...computeCharacterSelection('aos', emptyBuild(), 'mdc')
    };
    const initialReadiness = computeBuildReadiness(build, 'aos');

    expect(build.weapons.map(({ name }) => name)).toContain('lf');
    expect(canToggleItem('weapon', 'fc', build, initialReadiness)).toEqual({ canToggle: true, action: 'add' });

    build.weapons.push('fc');
    const readiness = computeBuildReadiness(build, 'aos');

    expect(readiness.items.charActive).toContain('lf');
    expect(readiness.items.upgradedActive).toContain('lf');
    expect(readiness.items.evolvedBases).toContain('fc');
    expect(readiness.weaponsUsed).toBe(2);
  });
});