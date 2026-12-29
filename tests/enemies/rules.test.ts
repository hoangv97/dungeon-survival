import { describe, expect, it } from 'vitest';
import { configFor } from '../../config/index.ts';
import type { Answer, GameEvent, SkillId, TimingResult } from '../../src/engine/types.ts';
import { timingFor } from '../../src/shared/timing.ts';
import { damages, TestFight } from '../combat/tools.ts';
import type { Options } from '../combat/tools.ts';

/** The real enemies, which never die by accident and cannot kill the hero. */
function fight(options: Options): TestFight {
  const cfg = configFor('normal');
  cfg.combat.enemyHp = 100;
  // The hero's Light hits must not change what enemies do. tests/combat/effects.test.ts is about that.
  cfg.elements.marks.light.weaker = 0;
  cfg.elements.maxStacks = 1000;
  const one = new TestFight({ cfg, ...options });
  Object.assign(one.state, { hp: 1000, maxHp: 1000 });
  return one;
}
const shown = (events: GameEvent[], rule: string) => events.filter((event) => event.type === 'ruleShown' && event.rule === rule);
/** The right answer for every hit of the current combo, or none. */
function defend(one: TestFight, how: 'avoid' | 'none' | 'parry', result: TimingResult = 'good') {
  const events: GameEvent[] = [];
  const by = one.fight.combo?.by;
  while (one.state.fight?.combo && one.fight.combo!.by === by) {
    const { hits, next } = one.fight.combo!;
    const { kind } = hits[next]!;
    const answer: Answer = how === 'none' ? 'none' : how === 'parry' || kind === 'sweep' ? 'parry' : 'dodge';
    events.push(...one.answer(answer, how === 'none' ? 'miss' : result));
    if (next === hits.length - 1) break;
  }
  return events;
}
const tookBy = (events: GameEvent[]) => events.flatMap((event) => (event.type === 'hitAnswered' ? [event.damage] : []));
/** Attacks until an enemy attacks. */
function untilCombo(one: TestFight) {
  while (!one.fight.combo) one.attack();
}

describe('monsters', () => {
  it('Candle Thief steals gold with hits that land, and gives it back only after a win', () => {
    const one = fight({ enemies: [{ id: 'candleThief' }], before: (state) => { state.gold = 5; } });
    untilCombo(one);
    defend(one, 'avoid');
    expect(one.state.gold).toBe(5);
    untilCombo(one);
    defend(one, 'none');
    expect(one.state.gold).toBe(2);
    untilCombo(one);
    defend(one, 'none');
    expect(one.state.gold).toBe(0);
    expect(one.enemy().data.stolen).toBe(5);
    const loser = structuredClone(one.state);
    while (one.fight.combo) defend(one, 'avoid');
    one.enemy().hp = 1;
    one.attack();
    expect(one.state.gold).toBeGreaterThanOrEqual(5 + 6);
    // Fleeing leaves the gold behind.
    one.state = loser;
    while (one.fight.combo) defend(one, 'avoid');
    one.act({ type: 'flee', pay: 'energy' });
    expect(one.state.gold).toBe(0);
  });

  it('Glass Leech heals by the damage it deals, never above its HP, and not when it misses', () => {
    const one = fight({ enemies: [{ id: 'glassLeech' }] });
    untilCombo(one);
    one.enemy().hp = 100;
    defend(one, 'avoid');
    expect(one.enemy().hp).toBeLessThanOrEqual(100);
    untilCombo(one);
    one.enemy().hp = 100;
    defend(one, 'none');
    expect(one.enemy().hp).toBe(106);
    untilCombo(one);
    one.enemy().hp = one.enemy().maxHp - 1;
    defend(one, 'none');
    expect(one.enemy().hp).toBe(one.enemy().maxHp);
  });

  it('Choir Shade makes the others 20% stronger, not itself, and only while it lives', () => {
    const one = fight({ enemies: [{ id: 'slowHusk' }, { id: 'choirShade' }] });
    one.enemy(0).damage = one.enemy(1).damage = 10;
    const seen: Record<number, number> = {};
    for (let i = 0; i < 12; i++) {
      untilCombo(one);
      const { by } = one.fight.combo!;
      seen[by] = tookBy(defend(one, 'none'))[0]!;
    }
    expect(seen).toEqual({ 0: 12, 1: 10 });
    while (one.fight.combo) defend(one, 'none');
    one.enemy(1).hp = 0;
    untilCombo(one);
    expect(tookBy(defend(one, 'none'))).toEqual([10]);
  });

  it('Bone Archer opens its weak point after every second attack', () => {
    const one = fight({ enemies: [{ id: 'boneArcher' }] });
    const open = [1, 2, 3, 4].map(() => {
      untilCombo(one);
      defend(one, 'avoid');
      return one.enemy().weakPointOpen;
    });
    expect(open).toEqual([false, true, false, true]);
  });

  it('Shield Penitent starts with 2 shields', () => {
    const one = fight({ enemies: [{ id: 'shieldPenitent' }] });
    expect(one.enemy().shields).toBe(2);
    expect(damages(one.attack())).toEqual([]);
  });
});

describe('elites', () => {
  it('Bell Golem adds a hit to every third combo', () => {
    const one = fight({ enemies: [{ id: 'bellGolem' }] });
    const counts = [1, 2, 3, 4, 5, 6].map(() => {
      untilCombo(one);
      const { hits } = one.fight.combo!;
      expect(hits.every((hit, i) => i === 0 || hit.at - hits[i - 1]!.at >= 500)).toBe(true);
      defend(one, 'avoid');
      return hits.length;
    });
    expect(counts).toEqual([2, 2, 3, 2, 2, 3]);
  });

  it('Twin Seamstress takes turns between both patterns', () => {
    const one = fight({ enemies: [{ id: 'twinSeamstress' }] });
    const kinds = [1, 2, 3].map(() => {
      untilCombo(one);
      const now = one.fight.combo!.hits.map(({ kind }) => kind[0]).join('');
      defend(one, 'avoid');
      return now;
    });
    expect(kinds).toEqual(['qqq', 'ss', 'qqq']);
  });

  it('Mirror Acolyte takes the element of the last skill, and keeps it after a basic attack', () => {
    const one = fight({ enemies: [{ id: 'mirrorAcolyte', element: 'dark' }], skills: ['frostNail'] });
    one.attack();
    while (one.fight.combo) defend(one, 'avoid');
    expect(one.enemy().element).toBe('dark');
    one.skill();
    while (one.fight.combo) defend(one, 'avoid');
    one.attack();
    expect(one.enemy().element).toBe('ice');
  });

  it('Pale Huntsman hits harder after a hit that landed, until one is avoided', () => {
    const one = fight({ enemies: [{ id: 'paleHuntsman' }] });
    one.enemy().damage = 10;
    untilCombo(one);
    const first = one.answer('none', 'miss');
    const second = one.answer('none', 'miss');
    one.answer('dodge');
    expect([...tookBy(first), ...tookBy(second)]).toEqual([10, 15]);
    untilCombo(one);
    expect(tookBy(one.answer('none', 'miss'))).toEqual([10]);
  });
});

describe('minibosses', () => {
  it('The Gatekeeper regrows 1 shield every 3 turns, never a second one', () => {
    const one = fight({ enemies: [{ id: 'gatekeeper' }] });
    const shields: number[] = [];
    for (let turn = 1; turn <= 6; turn++) {
      while (!one.fight.combo) one.attack();
      shields.push(one.enemy().shields);
      if (turn === 6) break;
      if (turn !== 3) one.enemy().shields = 0;
      defend(one, 'avoid');
    }
    expect(shields.slice(0, 3)).toEqual([0, 0, 1]);
    expect(Math.max(...shields)).toBe(1);
  });

  it('The Drowned Choir gets 10% stronger with each Sweep that is not parried', () => {
    const one = fight({ enemies: [{ id: 'drownedChoir' }] });
    one.enemy().damage = 100;
    untilCombo(one);
    expect(tookBy(defend(one, 'none'))).toEqual([100, 110, 96]);
    untilCombo(one);
    expect(tookBy([...one.answer('parry'), ...one.answer('none', 'miss'), ...one.answer('dodge')])).toEqual([0, 120, 0]);
    expect(one.enemy().data.sweeps).toBe(3);
  });

  it('An Ashen Twin returns with half HP after 3 rounds, unless the other falls too', () => {
    const both = [{ id: 'ashenTwins' as const }, { id: 'ashenTwins' as const }];
    const one = fight({ enemies: both });
    while (one.fight.combo) defend(one, 'avoid');
    one.enemy(0).hp = 1;
    one.attack(0);
    expect(one.enemy(0).hp).toBe(0);
    const fell = Number(one.enemy(0).data.fell);
    while (one.enemy(0).hp === 0) {
      if (one.fight.combo) defend(one, 'avoid');
      else {
        expect(one.fight.round - fell).toBeLessThanOrEqual(3);
        one.attack(1);
      }
    }
    expect(one.fight.round - fell).toBe(4);
    expect(one.enemy(0).hp).toBe(one.enemy(0).maxHp / 2);

    const quick = fight({ enemies: both });
    for (const target of [0, 1]) {
      while (quick.state.fight?.combo) defend(quick, 'avoid');
      quick.enemy(target).hp = 1;
      quick.attack(target);
    }
    expect(quick.state.fight).toBeNull();
  });
});

describe('bosses', () => {
  const boss = (id: Options['enemies'] extends (infer E)[] | undefined ? E extends { id: infer I } ? I : never : never, more: Options = {}) =>
    fight({ enemies: [{ id, element: 'fire' }], reason: 'boss', ...more });

  it('The Furnace King unleashes 5 hits at 5 Heat, then starts over. Parrying a whole combo cools him', () => {
    const one = boss('furnaceKing');
    const combos: [heat: number, hits: number][] = [];
    for (let i = 0; i < 6; i++) {
      const heat = Number(one.enemy().data.heat);
      untilCombo(one);
      combos.push([heat, one.fight.combo!.hits.length]);
      defend(one, 'avoid');
    }
    expect(combos.map(([heat]) => heat)).toEqual([1, 2, 3, 4, 5, 1]);
    expect(combos[4]![1]).toBe(5);
    one.enemy().data.heat = 4;
    untilCombo(one);
    one.fight.combo!.hits = [{ kind: 'quick', at: 700, damage: 1 }, { kind: 'quick', at: 1400, damage: 1 }];
    one.answer('parry');
    expect(one.enemy().data.heat).toBe(4);
    one.answer('parry');
    // 2 less, then 1 more for the new round.
    expect(one.enemy().data.heat).toBe(3);
  });

  it('The Frost Matriarch freezes a skill each turn, and a parry thaws all', () => {
    const one = boss('frostMatriarch', { skills: ['kindle', 'frostNail', 'hexBolt'] });
    const frozen = () => [0, 1, 2].filter((skill) => one.fight.hero.data[`blocked:${skill}`]);
    expect(frozen()).toHaveLength(1);
    expect(one.refused({ type: 'skill', skill: frozen()[0]!, target: 0 })).toBe('requirement');
    untilCombo(one);
    defend(one, 'none');
    expect(frozen()).toHaveLength(2);
    untilCombo(one);
    one.fight.combo!.hits = [{ kind: 'quick', at: 700, damage: 1 }];
    one.answer('parry');
    expect(frozen()).toHaveLength(1);
  });

  it('The Storm Cantor gets 8% faster with each combo, never too fast, until staggered', () => {
    const one = boss('stormCantor');
    const { patterns, order } = one.cfg.bosses.stormCantor!;
    const { slower, firstHitAfter, betweenHits } = timingFor(one.cfg, 'stormCantor');
    const first = () => {
      untilCombo(one);
      const { hits } = one.fight.combo!;
      hits.forEach((hit, i) => expect(hit.at - (hits[i - 1]?.at ?? 0)).toBeGreaterThanOrEqual((i === 0 ? firstHitAfter : betweenHits) * slower - 1));
      defend(one, 'avoid');
      return hits[0]!.at;
    };
    expect(first()).toBe(Math.round(patterns[order[0]!]!.hits[0]!.at * slower));
    expect(first()).toBe(Math.round(patterns[order[1]!]!.hits[0]!.at * slower * 0.92));
    for (let i = 0; i < 40; i++) first();
    one.enemy().staggered = true;
    one.attack();
    while (one.enemy().staggered) one.attack();
    // The combo after the lost turn has its written speed.
    const written = Object.fromEntries(Object.entries(patterns).map(([name, { hits }]) => [`stormCantor.${name}`, Math.round(hits[0]!.at * slower)]));
    untilCombo(one);
    expect(one.fight.combo!.hits[0]!.at).toBe(written[one.fight.combo!.pattern]);
  });

  it('Mother Blight adds poison with each hit, and a perfect answer removes it', () => {
    const one = boss('motherBlight');
    one.enemy().damage = 1;
    untilCombo(one);
    const hits = one.fight.combo!.hits.length;
    defend(one, 'none');
    expect(one.fight.hero.data.blight).toBe(hits);
    expect(one.state.hp).toBe(1000 - hits - configFor('normal').bosses.motherBlight!.values!.damagePerPoison! * hits);
    untilCombo(one);
    one.fight.combo!.hits = [{ kind: 'quick', at: 700, damage: 1 }, { kind: 'quick', at: 1400, damage: 1 }];
    one.answer('dodge', 'good');
    expect(one.fight.hero.data.blight).toBe(hits);
    one.answer('parry', 'perfect');
    expect(one.fight.hero.data.blight).toBe(hits - 1);
  });

  it('The Unwritten hides the order and swaps the MP costs of skills', () => {
    const skills: SkillId[] = ['kindle', 'frostNail', 'mercy'];
    const one = boss('unwritten', { skills });
    const costs = () => [0, 1, 2].map((skill) => one.fight.hero.data[`cost:${skill}`]);
    const all = new Set<string>();
    for (let i = 0; i < 8; i++) {
      expect(one.fight.order).toHaveLength(1);
      expect([...costs()].sort()).toEqual([1, 2, 3]);
      all.add(costs().join());
      untilCombo(one);
      defend(one, 'avoid');
    }
    expect(all.size).toBeGreaterThan(2);
  });

  it('The Blind Seraph loses a halo only to shots, and regrows them every 4 rounds', () => {
    const one = boss('blindSeraph');
    const damageNow = () => damages(one.act({ type: 'attack', target: 0 }))[0];
    expect(damageNow()).toBe(3); // 8 × 0.4
    while (one.fight.combo) defend(one, 'avoid');
    expect(one.enemy().data.halos).toBe(3);
    for (let i = 0; i < 4; i++) one.act({ type: 'shoot', target: 0 });
    expect(one.enemy().data.halos).toBe(0);
    expect(damageNow()).toBe(8);
    while (one.fight.round < 5) {
      if (one.fight.combo) defend(one, 'avoid');
      else {
        expect(one.enemy().data.halos).toBe(0);
        one.attack();
      }
    }
    expect(one.enemy().data.halos).toBe(3);
  });

  it('Every third combo of The Hollow Sun fades, and hides 1 more hit with no timing', () => {
    for (const defence of ['normal', 'noTiming'] as const) {
      const one = boss('hollowSun', { before: (state) => { state.defence = defence; } });
      // Known patterns hide nothing else.
      one.state.learned = Object.keys(one.cfg.bosses.hollowSun!.patterns).map((name) => `hollowSun.${name}`);
      const combos = [1, 2, 3, 4, 5, 6].map(() => {
        untilCombo(one);
        const now = [one.enemy().data.faded, one.fight.combo!.hidden.length];
        while (one.fight.combo) one.answer(defence === 'noTiming' ? 'guard' : 'none', 'miss');
        return now;
      });
      const hidden = defence === 'noTiming' ? 1 : 0;
      expect(combos).toEqual([[false, 0], [false, 0], [true, hidden], [false, 0], [false, 0], [true, hidden]]);
    }
  });
});

it('rules are shown to the screen when they happen', () => {
  const one = fight({ enemies: [{ id: 'furnaceKing' }] });
  expect(shown(one.events, 'heat')).toEqual([{ type: 'ruleShown', enemy: 0, rule: 'heat', value: 1 }]);
});
