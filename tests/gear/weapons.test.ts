import { describe, expect, it } from 'vitest';
import { newRun } from '../../src/engine/run/newRun.ts';
import type { HeroId, WeaponStyle } from '../../src/engine/types.ts';
import { damages, mark } from '../combat/tools.ts';
import { fight, real } from './tools.ts';

const group = (count: number, style: WeaponStyle, more: Parameters<typeof fight>[0] = {}) => {
  const one = fight({ weapon: { style }, enemies: Array.from({ length: count }, () => ({ id: 'slowHusk' as const })), ...more });
  for (const enemy of one.fight.enemies) enemy.staggerMax = 1000;
  return one;
};
const stacks = (one: ReturnType<typeof group>) => one.fight.enemies.map((enemy) => enemy.mark?.stacks ?? 0);

describe('attacks of the new weapons', () => {
  it('Daggers strike twice, and leave 2 stacks', () => {
    const one = group(1, 'daggers');
    expect(damages(one.attack())).toEqual([4, 4]);
    expect(stacks(one)).toEqual([2]);
    expect(one.enemy().stagger).toBe(8);
  });
  it('Hammer hits hard, and is slow afterwards', () => {
    const one = group(1, 'hammer');
    expect(damages(one.attack())).toEqual([9]);
    expect(one.enemy().stagger).toBe(16);
    expect(one.fight.hero.nextTurn).toBeCloseTo(0.12);
  });
  it('Orb is weak without skills, and MP spent on them charge it, up to 8', () => {
    const one = group(1, 'orb', { skills: ['kindle', 'nullStar'] });
    one.skill();
    const { mp } = real.skills.kindle!;
    expect(one.fight.hero.charge).toBe(mp);
    one.defendAll();
    one.enemy().mark = null;
    expect(damages(one.attack())).toEqual([6]);
    one.defendAll();
    one.state.mp = 10;
    one.fight.hero.charge = 7;
    one.skill(1);
    expect(one.fight.hero.charge).toBe(8);
  });
  it('Spear also hits the next enemy, or one alone harder', () => {
    expect(damages(group(3, 'spear').attack(1))).toEqual([8, 4]);
    const last = group(3, 'spear');
    last.attack(2);
    expect(stacks(last)).toEqual([1, 0, 1]);
    expect(damages(group(1, 'spear').attack())).toEqual([9]);
  });
});

describe('skills of weapons', () => {
  it.each([
    ['daggers', 5, 2, 8], ['hammer', 6, 1, 15], ['orb', 3, 1, 8], ['spear', 8, 1, 8], ['bow', 6, 1, 8], ['scythe', 5, 1, 8],
  ] as const)('%s: hits 1, 2 or 3 enemies', (style, damage, left, stagger) => {
    for (const count of [1, 2, 3]) {
      const one = group(count, style);
      const events = one.act({ type: 'technique', target: 0 });
      expect(damages(events)).toEqual(Array(count).fill(damage));
      expect(stacks(one)).toEqual(Array(count).fill(left));
      expect(one.enemy().stagger).toBe(stagger);
      expect(one.state.mp).toBe(10 - real.weapons.techniques[style]!.mp);
      expect(one.fight.combo).not.toBeNull();
    }
  });
  it('are missing for Blade and Staff, and need MP', () => {
    for (const style of ['blade', 'staff'] as const) expect(group(1, style).refused({ type: 'technique', target: 0 })).toBe('requirement');
    const poor = group(1, 'bow');
    poor.state.mp = 2;
    expect(poor.refused({ type: 'technique', target: 0 })).toBe('noMp');
  });
  it('Starfall grows with the charge and uses all of it', () => {
    const one = group(2, 'orb');
    one.fight.hero.charge = 5;
    expect(damages(one.act({ type: 'technique', target: 0 }))).toEqual([9, 9]);
    expect(one.fight.hero.charge).toBe(0);
  });
  it('Skewer goes through shields, the others do not', () => {
    for (const [style, hit, left] of [['spear', 2, 1], ['bow', 1, 0]] as const) {
      const one = group(2, style);
      one.enemy(1).shields = 1;
      expect(damages(one.act({ type: 'technique', target: 0 }))).toHaveLength(hit);
      expect(one.enemy(1).shields).toBe(left);
    }
  });
  it('Harvest leaves 2 omens on each', () => {
    const one = group(3, 'scythe');
    one.act({ type: 'technique', target: 0 });
    expect(one.fight.enemies.map(({ omens }) => omens)).toEqual([2, 2, 2]);
  });
});

describe('new heroes', () => {
  const as = (hero: HeroId) => ({ before: (state: { hero: HeroId }) => { state.hero = hero; } });
  it('Plague Doctor: Burn and Poison deal 30% more', () => {
    const lost = (hero: HeroId) => {
      const one = fight({ skills: ['glacierWall'], enemies: [{ id: 'slowHusk', rank: 3 }], ...as(hero) });
      one.enemy().mark = mark('fire', 2);
      return damages(one.skill());
    };
    expect([lost('duelist'), lost('plagueDoctor')]).toEqual([[12], [16]]);
  });
  it('Templar: the first hit of a fight deals half damage', () => {
    const one = fight({ enemies: [{ id: 'slowHusk', rank: 1 }], ...as('templar') });
    one.enemy().damage = 10;
    one.attack();
    one.enemy().mark = null;
    one.answer('none', 'miss');
    one.answer('none', 'miss');
    expect(one.state.hp).toBe(60 - 5 - 10);
  });
  it('Stargazer: starts with 3 charge', () => {
    expect(fight({ weapon: { style: 'orb' }, ...as('stargazer') }).fight.hero.charge).toBe(3);
  });
  it('Lancer: the first main action deals 50% more', () => {
    const one = fight(as('lancer'));
    expect(damages(one.attack())).toEqual([12]);
    one.defendAll();
    expect(damages(one.attack())).toEqual([8]);
  });
  it('have the HP and the weapon of the config', () => {
    for (const hero of ['plagueDoctor', 'templar', 'stargazer', 'lancer'] as const) {
      const state = newRun({ seed: 'a', hero, difficulty: 'normal', defence: 'normal', learned: [] }, real);
      expect(state.gear.weapons[0]).toEqual(real.heroes[hero].weapon);
      expect(state.gear.skills.map(({ id }) => id)).toEqual(real.heroes[hero].skills);
    }
  });
});
