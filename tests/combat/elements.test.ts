import { describe, expect, it } from 'vitest';
import { waitOf } from '../../src/engine/combat/clock.ts';
import { reactionOf } from '../../src/engine/combat/marks.ts';
import { ELEMENTS } from '../../src/engine/ids.ts';
import type { Element, ReactionId } from '../../src/engine/types.ts';
import { damages, mark, testConfig, TestFight } from './tools.ts';

const cfg = testConfig();
/** RULE.md section 10. */
const PAIRS: [Element, Element, ReactionId][] = [
  ['fire', 'poison', 'blast'], ['ice', 'lightning', 'shatter'], ['fire', 'ice', 'steam'], ['lightning', 'poison', 'contagion'],
  ['dark', 'poison', 'wither'], ['light', 'fire', 'sunfire'], ['light', 'dark', 'eclipse'],
];
const expected = (a: Element, b: Element): ReactionId | null => {
  if (a === b) return null;
  if (a === 'arcane' || b === 'arcane') return 'echo';
  return PAIRS.find((pair) => pair.includes(a) && pair.includes(b))?.[2] ?? null;
};
const all = ELEMENTS.flatMap((a) => ELEMENTS.map((b) => [a, b] as const));

/** An enemy with a mark of "a", then hit with "b". Its own element is never hit strongly or weakly by b. */
function marked(a: Element, b: Element, more: { enemies?: number; staggerMax?: number } = {}) {
  const neutral = ELEMENTS.find((one) => cfg.elements.beats[one] !== b && cfg.elements.beats[b] !== one && one !== b)!;
  const fight = new TestFight({
    weapon: { element: b }, enemies: Array.from({ length: more.enemies ?? 1 }, () => ({ id: 'slowHusk' as const, element: neutral })),
  });
  fight.enemy().mark = mark(a);
  if (more.staggerMax) fight.enemy().staggerMax = more.staggerMax;
  return fight;
}
/** A shot leaves the turn open, so nothing else happens after the reaction. */
const shoot = (fight: TestFight) => fight.act({ type: 'shoot', target: 0 });

describe('elements', () => {
  it('each have exactly one counter', () => {
    for (const element of ELEMENTS) expect(ELEMENTS.filter((other) => cfg.elements.beats[other] === element)).toHaveLength(1);
  });

  it.each(all)('%s on %s: right factor', (weapon, enemy) => {
    const fight = new TestFight({ weapon: { element: weapon }, enemies: [{ id: 'slowHusk', element: enemy }] });
    const [damage] = damages(fight.attack());
    // Weak against the element that counters it. Light and Dark only beat each other, and are never weak.
    const how = cfg.elements.beats[weapon] === enemy ? 12 : cfg.elements.beats[enemy] === weapon ? 6 : 8;
    expect(damage).toBe(how);
  });

  it.each(all)('%s then %s: right reaction', (a, b) => {
    expect(reactionOf(cfg, a, b)).toBe(expected(a, b));
    const events = shoot(marked(a, b));
    expect(events.flatMap((event) => (event.type === 'reaction' ? [event.reaction] : []))).toEqual(expected(a, b) ? [expected(a, b)] : []);
  });
});

describe('marks', () => {
  it('are left by a hit, last 2 turns of the enemy, and one replaces another that does not fit', () => {
    const fight = new TestFight({ weapon: { element: 'light' } });
    shoot(fight);
    expect(fight.enemy().mark).toEqual(mark('light'));
    fight.enemy().mark = mark('ice', 1, { turns: 1 });
    shoot(fight);
    expect(fight.enemy().mark).toMatchObject({ element: 'light', turns: 2 });
  });

  it('of Fire and Poison hurt at the start of the enemy\'s turn, more for higher ranks, for 2 turns', () => {
    const fight = new TestFight({ skills: ['glacierWall'], enemies: [{ id: 'slowHusk', rank: 3 }] });
    fight.enemy().mark = mark('poison');
    // 2 × (1 + 2 × 0.5)
    expect(damages(fight.skill())).toEqual([4]);
    fight.defendAll();
    fight.state.mp = 10;
    expect(damages(fight.skill())).toEqual([4]);
    fight.defendAll();
    expect(fight.enemy().mark).toBeNull();
  });

  it('with 2 stacks hurt twice as much', () => {
    const fight = new TestFight({ skills: ['kindle'], enemies: [{ id: 'slowHusk', element: 'light' }] });
    // 8 × 0.6, then 3 × 2
    expect(damages(fight.skill())).toEqual([5, 6]);
  });

  it('of Ice make the wait for the next turn longer', () => {
    const { fight, cfg: own } = new TestFight();
    const before = waitOf(fight, 0, own);
    fight.enemies[0]!.mark = mark('ice');
    expect(waitOf(fight, 0, own)).toBeCloseTo(before / 0.92);
  });

  it('of Lightning add stagger, of Arcane add damage, and of Dark store damage', () => {
    const lightning = marked('lightning', 'lightning');
    lightning.attack();
    expect(lightning.enemy().stagger).toBe(9); // 8 × 1.08

    const arcane = marked('arcane', 'arcane');
    arcane.enemy().mark!.stacks = 2;
    expect(damages(arcane.attack())).toEqual([9]); // 8 × 1.12

    const dark = marked('dark', 'dark');
    dark.enemy().mark!.stacks = 2;
    dark.attack();
    expect(dark.enemy().mark!.stored).toBeCloseTo(1.6);
  });
});

describe('reactions', () => {
  it('use up the mark and leave none', () => {
    const fight = marked('fire', 'poison');
    shoot(fight);
    expect(fight.enemy().mark).toBeNull();
  });

  it('Blast hits all for 80% of the power, through shields', () => {
    const fight = marked('fire', 'poison', { enemies: 3 });
    fight.enemy(1).shields = 1;
    expect(damages(shoot(fight))).toEqual([3, 6, 6, 6]);
    expect(fight.enemy(1).shields).toBe(1);
  });

  it('Blast still goes off when the hit defeats the enemy', () => {
    const fight = marked('fire', 'poison', { enemies: 2 });
    fight.enemy().hp = 1;
    expect(damages(shoot(fight))).toEqual([3, 6]);
    expect(fight.enemy(1).hp).toBe(94);
  });

  it('Shatter gives 25 stagger', () => {
    const fight = marked('ice', 'lightning', { staggerMax: 99 });
    shoot(fight);
    expect(fight.enemy().stagger).toBe(4 + 25);
  });

  it('Steam takes 1 hit from the next attack only', () => {
    const fight = marked('fire', 'ice');
    shoot(fight);
    fight.attack();
    expect(fight.fight.combo!.hits).toHaveLength(1);
    fight.enemy().mark = null; // Ice would slow it, and the hero would act twice.
    fight.defendAll();
    fight.attack();
    expect(fight.fight.combo!.hits).toHaveLength(2);
  });

  it('Steam against an attack of 1 hit cancels it', () => {
    const fight = new TestFight({ enemies: [{ id: 'gatekeeper' }] });
    fight.enemy().fewerHits = 1;
    fight.attack();
    expect(fight.fight.combo).toBeNull();
    expect(fight.fight.round).toBe(2);
  });

  it('Contagion gives all 2 stacks of Poison', () => {
    const fight = marked('lightning', 'poison', { enemies: 2 });
    shoot(fight);
    for (const enemy of fight.fight.enemies) expect(enemy.mark).toMatchObject({ element: 'poison', stacks: 2 });
  });

  it('Wither lowers damage by 30% for 2 of its turns', () => {
    const fight = marked('dark', 'poison');
    shoot(fight);
    const taken = () => {
      fight.attack();
      const before = fight.state.hp;
      fight.answer('none', 'miss');
      const lost = before - fight.state.hp;
      fight.defendAll();
      return lost;
    };
    expect([taken(), taken(), taken()]).toEqual([4, 4, 5]); // 5 × 0.7 = 3.5
  });

  it('Sunfire heals 8, Eclipse deals 150% and 15 stagger', () => {
    const sunfire = marked('light', 'fire');
    sunfire.state.hp = 30;
    shoot(sunfire);
    expect(sunfire.state.hp).toBe(38);

    const eclipse = marked('light', 'dark', { staggerMax: 99 });
    expect(damages(shoot(eclipse))).toEqual([3, 12]);
    expect(eclipse.enemy().stagger).toBe(4 + 15);
  });

  it.each([['arcane', 'fire'], ['fire', 'arcane']] as const)('Echo keeps the other mark, stronger and longer: %s then %s', (a, b) => {
    const fight = marked(a, b);
    shoot(fight);
    expect(fight.enemy().mark).toEqual(mark('fire', 2, { turns: 3, echoed: true }));
  });

  it('an echoed mark does not echo again', () => {
    const fight = marked('fire', 'arcane');
    shoot(fight);
    const events = shoot(fight);
    expect(events.some(({ type }) => type === 'reaction')).toBe(false);
    expect(fight.enemy().mark).toMatchObject({ element: 'arcane', echoed: false });
  });
});
