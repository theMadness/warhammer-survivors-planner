import { describe, it, expect } from 'vitest';
import { computeBuildReadiness, emptyBuild, getSynergyMatrixData } from '../js/core.js';

describe('getSynergyMatrixData', () => {
  it('includes character-granted weapons that are missing their passive', () => {
    const build = emptyBuild();
    build.character = 'mc';

    const matrix = getSynergyMatrixData(computeBuildReadiness(build, '40k'));

    expect(matrix.missingPassive).toContainEqual({ weapon: 'cs', passive: 'tm', evolution: 'ec' });
  });

  it('includes stage-granted completed evolutions', () => {
    const build = emptyBuild();
    build.map = 'ib';
    build.passives = ['hg'];

    const matrix = getSynergyMatrixData(computeBuildReadiness(build, '40k'));

    expect(matrix.ready).toContain('me');
  });

  it('includes the next missing passive for a multi-step evolution', () => {
    const build = emptyBuild();
    build.character = 'rox';
    build.passives = ['tk'];

    const matrix = getSynergyMatrixData(computeBuildReadiness(build, 'aos'));

    expect(matrix.ready).toContain('us');
    expect(matrix.missingPassive).toContainEqual({ weapon: 'us', passive: 'np', evolution: 'gm' });
  });

  it('includes matching weapons for selected passives without active weapons', () => {
    const build = emptyBuild();
    build.weapons = ['lg'];
    build.passives = ['tm'];

    const matrix = getSynergyMatrixData(computeBuildReadiness(build, '40k'), '40k');

    expect(matrix.missingWeapon).toContainEqual({ weapon: 'cs', passive: 'tm', evolution: 'ec' });
    expect(matrix.missingWeapon).not.toContainEqual({ weapon: 'gb', passive: 'tm', evolution: 'cg2' });
  });

  it('limits selected-passive weapon suggestions to the active universe and shared weapons', () => {
    const build = emptyBuild();
    build.passives = ['wd'];

    const matrix40k = getSynergyMatrixData(computeBuildReadiness(build, '40k'), '40k');
    const matrixAos = getSynergyMatrixData(computeBuildReadiness(build, 'aos'), 'aos');

    expect(matrix40k.missingWeapon.map(({ weapon }) => weapon)).toEqual(['se']);
    expect(matrixAos.missingWeapon.map(({ weapon }) => weapon)).toEqual(['rg']);
  });

  it('deduplicates ready and incomplete evolution rows', () => {
    const matrix = getSynergyMatrixData({
      items: { upgradedActive: ['ec', 'ec'] },
      upgradeableWeapons: ['cs', 'cs']
    });

    expect(matrix.ready).toEqual(['ec']);
    expect(matrix.missingPassive).toEqual([{ weapon: 'cs', passive: 'tm', evolution: 'ec' }]);
  });
});