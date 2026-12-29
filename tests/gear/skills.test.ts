import { describe, expect, it } from 'vitest';
import { cfgForCharm, cfgForSkill } from '../../src/engine/gear/shown.ts';
import { TEXTS, say } from '../../config/text/index.ts';
import { SKILLS } from '../../src/engine/ids.ts';
import type { GameEvent, SkillId } from '../../src/engine/types.ts';
import { damages as allDamages, mark, typesOf } from '../combat/tools.ts';
import type { Options } from '../combat/tools.ts';
import { charm, fight, real } from './tools.ts';

/** Without what marks do on the turns of the enemies that follow. */
const damages = (events: GameEvent[]) => {
  const end = events.findIndex((event) => event.type === 'turnStarted');
  return allDamages(end < 0 ? events : events.slice(0, end));
};

/** A fight against 2 enemies with the element of the skill, so nothing is strong or weak. */
const using = (id: SkillId, more: Options = {}) => {
  const { element } = real.skills[id]!;
  return fight({ enemies: [{ id: 'slowHusk', element }, { id: 'slowHusk', element }], skills: [id], ...more });
};

describe('skills', () => {
  it('are 4 of each element, and all are on', () => {
    expect(Object.keys(real.skills).sort()).toEqual([...SKILLS].sort());
    const elements = Object.values(real.skills).map(({ element }) => element);
    for (const element of new Set(elements)) expect(elements.filter((one) => one === element)).toHaveLength(4);
  });

  // With 8 power.
  it.each<[SkillId, number[], stagger: number]>([
    ['kindle', [5], 12], ['cinderCut', [13], 12], ['wildfire', [10, 10], 12], ['pyre', [30], 12],
    ['frostNail', [13], 25], ['coldSnap', [12], 12], ['avalanche', [18, 18], 12],
    ['sparkThrust', [11], 12], ['chainBolt', [6, 6, 6], -1], ['stormStep', [12], 12], ['thunderhead', [5, 5, 5, 5, 3, 5, 5], -1],
    ['venomKiss', [8], 12], ['miasma', [6, 6], 12], ['lastDrop', [13], 12], ['rotBloom', [16], 12],
    ['hexBolt', [14], 12], ['unravel', [14], 12], ['nullStar', [27], 12],
    ['dawnLance', [15], 12], ['judgement', [23], 12],
    ['nightTithe', [11], 12], ['gravePull', [10], 12], ['blackNoon', [34], 12],
  ])('%s deals its damage, staggers, marks and costs MP', (id, expected, stagger) => {
    const one = using(id);
    one.enemy(0).staggerMax = one.enemy(1).staggerMax = 1000;
    const events = one.skill();
    expect(damages(events)).toEqual(expected);
    if (stagger >= 0) expect(one.enemy(0).stagger).toBe(stagger);
    expect(one.events.some((event) => event.type === 'marked' && event.element === real.skills[id]!.element)).toBe(true);
    expect(one.state.mp).toBe(10 - real.skills[id]!.mp);
  });

  it('Kindle and Venom Kiss leave 2 stacks', () => {
    for (const id of ['kindle', 'venomKiss'] as const) {
      const one = using(id);
      one.skill();
      expect(one.enemy().mark!.stacks).toBe(2);
    }
  });

  it('Thunderhead staggers 35 in all, more with its own stacks and their discharge', () => {
    const one = using('thunderhead');
    one.enemy().staggerMax = 1000;
    one.skill();
    expect(one.enemy().stagger).toBe(7 + 8 + 8 + 10 + 7 + 8);
  });

  it('Glacier Wall takes three quarters off the next 4 hits, without a mark', () => {
    const one = using('glacierWall');
    one.enemy(1).hp = 0;
    one.enemy(0).damage = 10;
    one.skill();
    expect(one.enemy().mark).toBeNull();
    one.answer('none');
    one.answer('none');
    one.attack();
    one.enemy().mark = null; // Light would weaken it
    one.answer('none');
    one.answer('none');
    expect(one.state.hp).toBe(60 - 4 * 3);
    one.attack();
    one.enemy().mark = null;
    one.answer('none');
    expect(one.state.hp).toBe(60 - 4 * 3 - 10);
  });

  it('Cold Snap delays the enemy, and Storm Step hurries the hero, by half a turn', () => {
    const cold = using('coldSnap', { enemies: [{ id: 'slowHusk', element: 'ice' }] });
    const before = cold.enemy().nextTurn;
    cold.skill();
    // Ice also makes it slower.
    expect(cold.enemy().nextTurn - before).toBeCloseTo(0.5 / (10 * 0.92));
    const storm = using('stormStep');
    storm.skill();
    expect(storm.fight.hero.nextTurn).toBeCloseTo(0.05);
  });

  it('Last Drop doubles below 30% HP, Rot Bloom against Poison, Judgement against staggered', () => {
    const drop = using('lastDrop', { before: (state) => { state.hp = 17; } });
    expect(damages(drop.skill())).toEqual([26]);
    const bloom = using('rotBloom');
    bloom.enemy().mark = mark('poison');
    expect(damages(bloom.skill())).toEqual([24]);
    const judged = using('judgement');
    judged.enemy().staggered = true;
    expect(damages(judged.skill())).toEqual([52]);
  });

  it('Borrowed Thought repeats the last skill at 70% strength as Arcane', () => {
    const one = fight({ enemies: [{ id: 'slowHusk', element: 'arcane' }], skills: ['borrowedThought', 'cinderCut', 'mercy', 'blackNoon'] });
    expect(one.refused({ type: 'skill', skill: 0, target: 0 })).toBe('requirement');
    one.skill(1);
    one.defendAll();
    one.enemy().mark = null;
    expect(damages(one.skill(0))).toEqual([9]);
    expect(one.events.some((event) => event.type === 'marked' && event.element === 'arcane')).toBe(true);
    // It still knows the same skill, so it can repeat it again.
    expect(one.fight.hero.lastSkill).toBe('cinderCut');
    one.defendAll();
    Object.assign(one.state, { mp: 10, hp: 20 });
    one.skill(2);
    one.defendAll();
    one.skill(0);
    expect(one.state.hp).toBe(20 + 18 + 13);
    one.defendAll();
    Object.assign(one.state, { mp: 10, hp: 30 });
    one.skill(3);
    one.defendAll();
    expect(one.state.hp).toBe(22);
    one.enemy().mark = null;
    // What it cost in HP is not paid again.
    one.skill(0);
    expect(one.state.hp).toBe(22);
  });

  it('Unravel removes all shields first, and Null Star is never weak', () => {
    const one = using('unravel');
    one.enemy().shields = 2;
    expect(damages(one.skill())).toEqual([14]);
    expect(one.enemy().shields).toBe(0);
    expect(damages(using('nullStar', { enemies: [{ id: 'slowHusk', element: 'poison' }] }).skill())).toEqual([27]);
    expect(damages(using('hexBolt', { enemies: [{ id: 'slowHusk', element: 'poison' }] }).skill())).toEqual([11]);
  });

  it('Halo makes the next parry count twice, and a miss does not use it up', () => {
    const one = using('halo', { enemies: [{ id: 'slowHusk' }] });
    one.enemy().staggerMax = 1000;
    one.skill();
    expect(one.state.mp).toBe(8);
    one.answer('none');
    one.answer('parry');
    expect(one.state.mp).toBe(10);
    expect(one.enemy().stagger).toBe(20);
    one.attack();
    one.answer('parry');
    expect(one.enemy().stagger).toBe(20 + 8 + 10);
  });

  it('Mercy heals, Night Tithe heals by its damage, Black Noon costs HP but never the last', () => {
    const hurt = { before: (state: { hp: number }) => { state.hp = 30; } };
    const [mercy, tithe, noon] = [using('mercy', hurt), using('nightTithe', hurt), using('blackNoon', { before: (state) => { state.hp = 5; } })];
    for (const one of [mercy, tithe, noon]) one.skill();
    expect([mercy.state.hp, tithe.state.hp, noon.state.hp]).toEqual([48, 33, 1]);
  });

  it('Grave Pull adds 2 omens, or stagger without a Scythe', () => {
    const scythe = using('gravePull');
    scythe.skill();
    expect([scythe.enemy().omens, scythe.enemy().stagger]).toEqual([3, 12]);
    const bow = using('gravePull', { weapon: { style: 'bow' } });
    bow.skill();
    expect([bow.enemy().omens, bow.enemy().stagger]).toEqual([0, 22]);
  });

  it('Shadow Twin lets 2 basic attacks hit twice, each for one attack', () => {
    const one = using('shadowTwin', { enemies: [{ id: 'slowHusk', element: 'fire' }] });
    one.enemy().staggerMax = 1000;
    one.skill();
    const hits = [1, 2, 3].map(() => {
      one.defendAll();
      const { mp } = one.state;
      const dealt = damages(one.attack());
      expect(one.state.mp - mp).toBe(1);
      return dealt.length;
    });
    expect(hits).toEqual([2, 2, 1]);
  });

  it('upgraded have bigger numbers, or cost less if they have none', () => {
    const upgraded = (id: SkillId, change: Options = {}) => using(id, { ...change, before: (state) => { state.gear.skills[0]!.upgraded = true; change.before?.(state); } });
    expect(damages(upgraded('hexBolt').skill())).toEqual([19]);
    const mercy = upgraded('mercy', { before: (state) => { state.hp = 30; } });
    mercy.skill();
    expect(mercy.state.hp).toBe(30 + Math.round(18 * 1.3));
    for (const [id, mp] of [['halo', 1], ['glacierWall', 2], ['hexBolt', 2]] as const) {
      const one = upgraded(id);
      one.skill();
      expect(one.state.mp).toBe(10 - mp);
    }
    const twin = upgraded('shadowTwin');
    twin.skill();
    expect(twin.fight.hero.data.twinAttacks).toBe(3);
  });

  it('show the numbers the player really has', () => {
    for (const t of Object.values(TEXTS)) {
      expect(say(t.gear.skill.hexBolt.effect, real)).toContain('180%');
      expect(say(t.gear.skill.hexBolt.effect, cfgForSkill(real, { id: 'hexBolt', upgraded: true }))).toContain('234%');
      expect(say(t.gear.skill.borrowedThought.effect, real)).toContain('70%');
      expect(say(t.gear.charm.waxHeart.effect, cfgForCharm(real, charm('waxHeart', { better: true })))).toContain('5 HP');
    }
  });

  it('a killed target ends a skill with several hits', () => {
    const one = using('thunderhead');
    one.enemy().hp = 6;
    const events = one.skill();
    expect(damages(events)).toHaveLength(2);
    expect(typesOf(events)).toContain('enemyDied');
  });
});
