import { describe, expect, it } from 'vitest';
import { waitOf } from '../../src/engine/combat/clock.ts';
import type { Element, GameEvent, SkillId } from '../../src/engine/types.ts';
import { damages, mark, testConfig, TestFight, typesOf } from './tools.ts';

/** Shoots an enemy that has 2 stacks already. A shot leaves the turn open. */
function full(element: Element, { id = 'slowHusk', enemies = 1, skills }: { id?: 'slowHusk' | 'gatekeeper' | 'frostMatriarch'; enemies?: number; skills?: SkillId[] } = {}) {
  // Fire on fire and so on is neither strong nor weak.
  const fight = new TestFight({ weapon: { element }, skills, enemies: Array.from({ length: enemies }, () => ({ id, element })) });
  fight.enemy().mark = mark(element, 2);
  fight.enemy().staggerMax = 1000;
  return { fight, events: fight.act({ type: 'shoot', target: 0 }) };
}
const fullOnes = (events: GameEvent[]) => events.flatMap((event) => (event.type === 'effectFull' ? [event.element] : []));
/** The next attack of the only enemy, after the hero's own. */
const hitsNext = (fight: TestFight) => { fight.attack(); return fight.fight.combo?.hits.length ?? 0; };

describe('full effects', () => {
  it.each(['fire', 'ice', 'lightning', 'arcane', 'light'] as const)('%s comes with the 3rd stack and uses them up', (element) => {
    const fight = new TestFight({ weapon: { element }, enemies: [{ id: 'slowHusk', element }] });
    fight.enemy().staggerMax = 1000;
    const seen = [1, 2, 3].map(() => {
      const events = fight.act({ type: 'shoot', target: 0 });
      return [fight.enemy().mark?.stacks ?? 0, fullOnes(events).length];
    });
    expect(seen).toEqual([[1, 0], [2, 0], [0, 1]]);
  });

  it('Burn flares for 100% and spreads 1 stack, but never in place of another element', () => {
    const { fight, events } = full('fire', { enemies: 3 });
    // The shot, then the flare.
    expect(damages(events)).toEqual([3, 8]);
    expect(fight.fight.enemies.map((enemy) => enemy.mark?.stacks ?? 0)).toEqual([0, 1, 1]);
    fight.enemy(0).mark = mark('fire', 2);
    fight.enemy(1).mark = mark('fire', 2);
    fight.enemy(2).mark = mark('dark');
    // It goes on from the first to the second, and back.
    expect(fullOnes(fight.act({ type: 'shoot', target: 0 }))).toEqual(['fire', 'fire']);
    expect(fight.fight.enemies.map((enemy) => enemy.mark?.element)).toEqual(['fire', undefined, 'dark']);
  });

  it('Frozen takes the next turn, and cannot come again for 2 turns', () => {
    const { fight } = full('ice');
    expect(fight.enemy().frozen).toBe(true);
    expect(hitsNext(fight)).toBe(0);
    expect(fight.enemy()).toMatchObject({ frozen: false, resists: { ice: 2 } });
    fight.enemy().mark = mark('ice', 2, { turns: 9 });
    fight.act({ type: 'shoot', target: 0 });
    expect(fight.enemy()).toMatchObject({ frozen: false, mark: { stacks: 2 } });
    for (const left of [{ ice: 1 }, {}]) {
      while (!fight.fight.combo) fight.attack();
      fight.defendAll();
      expect(fight.enemy().resists).toEqual(left);
    }
    fight.state.mp = 10;
    fight.enemy().mark = mark('ice', 2);
    fight.act({ type: 'shoot', target: 0 });
    expect(fight.enemy().frozen).toBe(true);
  });

  it.each(['gatekeeper', 'frostMatriarch'] as const)('Frozen only delays %s by half a turn', (id) => {
    const fight = new TestFight({ weapon: { element: 'ice' }, enemies: [{ id, element: 'ice' }] });
    fight.enemy().mark = mark('ice', 2);
    const before = fight.enemy().nextTurn;
    fight.act({ type: 'shoot', target: 0 });
    expect(fight.enemy().frozen).toBe(false);
    expect(fight.enemy().nextTurn - before).toBeCloseTo(0.5 * waitOf(fight.fight, 0, fight.cfg));
  });

  it('Shock hits everyone, and adds stagger', () => {
    const { fight, events } = full('lightning', { enemies: 3 });
    expect(damages(events)).toEqual([3, 5, 3, 3]);
    // 4 × 1.16, then 10 when the stacks are gone.
    expect(fight.enemy().stagger).toBe(15);
  });

  it('Poison never wears off, and only a reaction takes it', () => {
    const { fight } = full('poison');
    expect(fight.enemy().mark).toMatchObject({ stacks: 3, stays: true });
    for (let i = 0; i < 6; i++) { fight.attack(); fight.defendAll(); }
    expect(fight.enemy().mark).toMatchObject({ stacks: 3, stays: true });
    fight.state.gear.weapons[0]!.element = 'light';
    fight.act({ type: 'shoot', target: 0 });
    expect(fight.enemy().mark!.element).toBe('poison');
    fight.state.gear.weapons[0]!.element = 'fire';
    expect(typesOf(fight.act({ type: 'shoot', target: 0 }))).toContain('reaction');
    expect(fight.enemy().mark).toBeNull();
  });

  it('Overload gives 3 MP', () => {
    const fight = new TestFight({ weapon: { element: 'arcane' }, enemies: [{ id: 'slowHusk', element: 'arcane' }] });
    Object.assign(fight.state, { mp: 2 });
    fight.enemy().mark = mark('arcane', 2);
    fight.act({ type: 'shoot', target: 0 });
    expect(fight.state.mp).toBe(4);
  });

  it('Blind takes half of the hits of the next attack, and halves a single one', () => {
    const { fight } = full('light');
    expect(hitsNext(fight)).toBe(1);
    fight.defendAll();
    fight.enemy().mark = null;
    expect(hitsNext(fight)).toBe(2);

    const single = full('light', { id: 'gatekeeper' }).fight;
    expect(hitsNext(single)).toBe(1);
    expect(single.fight.combo!.hits[0]!.damage).toBe(0.5);
  });

  it('a stack of Light lowers the damage by 6%', () => {
    const fight = new TestFight();
    fight.enemy().damage = 50;
    fight.attack();
    fight.answer('none', 'miss');
    expect(fight.state.hp).toBe(13); // 50 × 0.94
  });
});

describe('Doom', () => {
  const doomed = (stored: number, turns = 2, enemies = 1) => {
    const fight = new TestFight({ enemies: Array.from({ length: enemies }, () => ({ id: 'slowHusk' as const, element: 'dark' as const })), weapon: { element: 'dark' } });
    fight.enemy().mark = mark('dark', 2, { stored, turns });
    return fight;
  };
  it('bursts after 2 turns of the enemy, and more stacks never start its time again', () => {
    const fight = doomed(20);
    fight.attack();
    fight.defendAll();
    expect(fight.enemy().mark).toMatchObject({ stacks: 3, turns: 1 });
    fight.attack();
    const { hp, mark: { stored } } = fight.enemy() as { hp: number; mark: { stored: number } };
    fight.defendAll();
    expect(typesOf(fight.events)).toContain('doomBurst');
    expect(hp - fight.enemy().hp).toBe(Math.round(stored));
    expect(fight.enemy().mark).toBeNull();
  });
  it('bursts at once with a reaction, or when another element takes its place', () => {
    for (const element of ['poison', 'ice'] as const) {
      const fight = doomed(20);
      fight.state.gear.weapons[0]!.element = element;
      const events = fight.act({ type: 'shoot', target: 0 });
      expect(events.filter(({ type }) => type === 'doomBurst')).toHaveLength(1);
      expect(damages(events)).toEqual([3, 21]);
    }
  });
  it('can win the fight, and does nothing after death', () => {
    const last = doomed(50, 1);
    last.enemy().hp = 30;
    last.attack();
    last.defendAll();
    expect(last.state.phase).toBe('loot');

    const dead = doomed(50, 1, 2);
    dead.enemy().hp = 1;
    expect(typesOf(dead.act({ type: 'shoot', target: 0 }))).not.toContain('doomBurst');
  });
});

describe('reactions with 1, 2 or 3 stacks', () => {
  it.each([1, 2, 3])('%s: the same reaction, and no stacks left', (stacks) => {
    const fight = new TestFight({ weapon: { element: 'fire' } });
    fight.enemy().mark = mark('poison', stacks, { stays: stacks === 3 });
    expect(damages(fight.act({ type: 'shoot', target: 0 }))).toEqual([3, 6]);
    expect(fight.enemy().mark).toBeNull();
  });
});

describe('effects on the hero', () => {
  /** A miniboss with one Quick hit, that answers after the first action. */
  const against = (element: Element, more: { skills?: SkillId[]; rank?: number; id?: 'gatekeeper' | 'slowHusk' } = {}) =>
    new TestFight({ enemies: [{ id: more.id ?? 'gatekeeper', element, rank: more.rank ?? 1 }], skills: more.skills });
  const hurt = (element: Element, more = {}) => {
    const fight = against(element, more);
    fight.enemy().hp = fight.enemy().maxHp = 1000;
    fight.enemy().staggerMax = 1000;
    fight.attack();
    fight.answer('none', 'miss');
    return fight;
  };
  const lostIn = (fight: TestFight, turns: number) => Array.from({ length: turns }, () => {
    const { hp } = fight.state;
    fight.attack();
    fight.defendAll();
    return hp - fight.state.hp;
  });

  it('come from strong enemies when a hit lands without an answer', () => {
    const fight = hurt('light');
    expect(fight.fight.hero.status).toMatchObject({ element: 'light', turns: 2 });
    expect(fight.events).toContainEqual({ type: 'heroAfflicted', element: 'light', by: 0 });
    expect(hurt('light', { id: 'slowHusk' }).fight.hero.status).toBeNull();
    const dodged = against('light');
    dodged.attack();
    dodged.answer('dodge');
    expect(dodged.fight.hero.status).toBeNull();
    const guarded = against('light');
    guarded.fight.defence = 'noTiming';
    guarded.attack();
    guarded.answer('guard');
    expect(guarded.state.hp).toBeLessThan(60);
    expect(guarded.fight.hero.status).toBeNull();
  });
  it('do not come from bosses with rules of their own', () => {
    const fight = new TestFight({ enemies: [{ id: 'frostMatriarch', element: 'ice' }] });
    fight.attack();
    fight.answer('none', 'miss');
    expect(fight.fight.hero.status).toBeNull();
  });
  it('end when a whole attack is parried', () => {
    const fight = hurt('light');
    fight.attack();
    fight.answer('parry');
    expect(fight.fight.hero.status).toBeNull();
    expect(fight.events).toContainEqual({ type: 'heroFreed', element: 'light', how: 'parried' });
  });

  it('Burn and Poison hurt at the start of a turn, more from higher ranks', () => {
    // The first loss was at the start of the turn right after the hit.
    expect(hurt('fire').state.hp).toBe(60 - 5 - 2);
    expect(lostIn(hurt('fire'), 3)).toEqual([2, 0, 0]);
    expect(lostIn(hurt('poison'), 5)).toEqual([1, 1, 1, 0, 0]);
    expect(lostIn(hurt('fire', { rank: 3 }), 1)).toEqual([4]);
  });
  it('Frozen stops one skill, until it is over', () => {
    const fight = hurt('ice', { skills: ['kindle'] });
    expect(fight.refused({ type: 'skill', skill: 0, target: 0 })).toBe('requirement');
    lostIn(fight, 2);
    expect(fight.refused({ type: 'skill', skill: 0, target: 0 })).toBeUndefined();
  });
  it('Shock takes 1 MP, Overload makes skills dearer, Blind weakens hits', () => {
    const shock = against('lightning');
    shock.state.mp = 4;
    shock.attack();
    shock.answer('none', 'miss');
    expect(shock.state.mp).toBe(4);
    const overload = hurt('arcane', { skills: ['kindle'] });
    overload.state.mp = 5;
    overload.skill();
    expect(overload.state.mp).toBe(3);
    const blind = hurt('light');
    blind.enemy().mark = null;
    expect(damages(blind.attack())).toEqual([7]); // 8 × 0.85
  });
  it('Doom takes 6 HP when it ends', () => {
    expect(lostIn(hurt('dark'), 3)).toEqual([0, 6, 0]);
  });
  it('never take the last HP', () => {
    for (const element of ['fire', 'poison', 'dark'] as const) {
      const fight = against(element);
      fight.enemy().hp = fight.enemy().maxHp = 1000;
      fight.state.hp = 6;
      fight.attack();
      fight.answer('none', 'miss');
      lostIn(fight, 4);
      expect(fight.state).toMatchObject({ hp: 1, phase: 'fight' });
    }
  });
});

it('nobody can be frozen or blind for good', () => {
  const cfg = testConfig();
  for (const element of ['ice', 'light'] as const) expect(cfg.elements.marks[element].pause).toBeGreaterThan(0);
});
