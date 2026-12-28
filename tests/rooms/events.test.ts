import { describe, expect, it } from 'vitest';
import { EVENTS } from '../../src/engine/ids.ts';
import { currentBoss } from '../../src/engine/lookup.ts';
import type { EventId, GameState, Weapon } from '../../src/engine/types.ts';
import { real } from '../gear/tools.ts';
import { at, row, TestRun, typesOf } from '../run/tools.ts';

const weapon = (element: Weapon['element']): Weapon => ({ style: 'bow', element, rank: 1, trait: 'keen' });
/** A bag without anything that opens a special choice. */
function inEvent(event: EventId, before: (state: GameState) => void = () => {}, seed = 'row'): TestRun {
  const run = row([event], real);
  run.state.seed = seed;
  Object.assign(run.state, { hp: 40, maxHp: 60, energy: 10, gold: 9 });
  Object.assign(run.state.gear, { weapons: [weapon('poison')], skills: [{ id: 'hexBolt', upgraded: false }], items: [] });
  before(run.state);
  run.enter(at(1));
  expect(run.state.phase).toBe('room');
  return run;
}
const refused = (run: TestRun, choice: number, index?: number) => run.refused({ type: 'chooseEvent', choice, index });
const choose = (run: TestRun, choice: number, index?: number) => run.act({ type: 'chooseEvent', choice, index });
/** Every event choice ends like this. */
const isOver = (run: TestRun) => {
  expect(run.state.map.rooms[at(1)]).toMatchObject({ used: true, safe: true });
  expect(refused(run, 0)).toBe(run.state.phase === 'loot' ? 'wrongPhase' : 'used');
};

it('there are 5, and each has a choice that is always possible', () => {
  expect(Object.keys(real.events).sort()).toEqual([...EVENTS].sort());
  for (const event of EVENTS) {
    const run = inEvent(event, (state) => { Object.assign(state, { hp: 1, gold: 0 }); state.gear.skills = []; });
    const { choices } = real.events[event]!;
    expect(choices.some((_, i) => refused(run, i) === undefined), event).toBe(true);
    expect(refused(run, choices.length)).toBe('noSuchThing');
  }
});

describe('Stranger at the Door', () => {
  it('takes any consumable for a charm', () => {
    expect(refused(inEvent('strangerAtTheDoor'), 0, 0)).toBe('noItem');
    const run = inEvent('strangerAtTheDoor', (state) => { state.gear.items = ['redVial', 'whetstone']; });
    expect(refused(run, 0)).toBe('noItem');
    choose(run, 0, 1);
    expect(run.state.gear).toMatchObject({ items: ['redVial'], charms: { length: 1 } });
    isOver(run);
  });
  it('takes 10 gold for 2 energy and a shard', () => {
    expect(refused(inEvent('strangerAtTheDoor'), 1)).toBe('noGold');
    const run = inEvent('strangerAtTheDoor', (state) => { state.gold = 12; });
    choose(run, 1);
    expect(run.state).toMatchObject({ gold: 2, energy: 11, shards: { length: 1 } });
    isOver(run);
  });
  it('fights as an elite for its normal loot, also after fleeing', () => {
    const run = inEvent('strangerAtTheDoor');
    choose(run, 2);
    expect(run.state.fight).toMatchObject({ reason: 'event', enemies: { length: 1 } });
    expect(real.enemies[run.state.fight!.enemies[0]!.id as 'bellGolem']!.tier).toBe('elite');
    run.act({ type: 'flee', pay: 'energy' });
    expect(run.state.map.rooms[at(1)]).toMatchObject({ safe: false, used: false });
    run.enter(at(1));
    expect(run.state.fight).toMatchObject({ reason: 'event' });
    run.win();
    expect(run.state.offer!.choices.map(({ kind }) => kind)).toEqual(['charm', 'charm']);
    isOver(run);
  });
  it('can be refused', () => {
    const run = inEvent('strangerAtTheDoor');
    const { gold, energy, gear } = run.state;
    choose(run, 3);
    expect(run.state).toMatchObject({ gold, energy, gear, phase: 'map' });
    isOver(run);
  });
});

describe('Cracked Mirror', () => {
  it('copies a skill as one of another element, as good as the first', () => {
    expect(refused(inEvent('crackedMirror', (state) => { state.gear.skills = []; }), 0, 0)).toBe('requirement');
    for (let i = 0; i < 40; i++) {
      const run = inEvent('crackedMirror', (state) => { state.gear.skills = [{ id: 'pyre', upgraded: false }, { id: 'hexBolt', upgraded: true }]; }, `s${i}`);
      expect(refused(run, 0)).toBe('noSuchThing');
      choose(run, 0, 1);
      const copy = run.state.gear.skills[2]!;
      expect(copy.upgraded).toBe(true);
      expect(copy.id).not.toBe('pyre');
      expect(real.skills[copy.id]!.element).not.toBe('arcane');
      isOver(run);
    }
  });
  it('asks what to give up if there is no space', () => {
    const run = inEvent('crackedMirror', (state) => { state.gear.skills = (['pyre', 'halo', 'mercy', 'hexBolt'] as const).map((id) => ({ id, upgraded: false })); });
    choose(run, 0, 0);
    expect(run.state).toMatchObject({ phase: 'loot', replacing: { kind: 'skill' } });
    run.act({ type: 'replaceGear' });
    expect(run.state.phase).toBe('map');
  });
  it('breaks for 20 gold and a curse', () => {
    const run = inEvent('crackedMirror');
    choose(run, 1);
    expect(run.state).toMatchObject({ gold: 29, curses: { length: 1 } });
    isOver(run);
  });
  it('opens for a Light or Dark weapon, not for a skill', () => {
    expect(refused(inEvent('crackedMirror', (state) => { state.gear.skills = [{ id: 'mercy', upgraded: false }]; }), 2)).toBe('requirement');
    for (const element of ['light', 'dark'] as const) {
      const run = inEvent('crackedMirror', (state) => { state.gear.weapons.push(weapon(element)); });
      choose(run, 2);
      expect(run.state.hp).toBe(50);
      expect(run.state.learned).toEqual([expect.stringContaining(currentBoss(run.state))]);
      isOver(run);
    }
  });
});

describe('Sealed Coffin', () => {
  it('has a weapon, or 2 monsters first in 40% of cases', () => {
    let fights = 0;
    const count = 1_000;
    for (let i = 0; i < count; i++) {
      const run = inEvent('sealedCoffin', undefined, `s${i}`);
      const events = choose(run, 0);
      const lucky = run.state.phase !== 'fight';
      expect(events[0]).toEqual({ type: 'eventChosen', event: 'sealedCoffin', choice: 0, lucky });
      if (!lucky) {
        fights += 1;
        expect(run.state.gear.weapons).toHaveLength(1);
        if (fights > 20) continue;
        expect(run.state.fight).toMatchObject({ reason: 'event', enemies: { length: 2 } });
        run.win();
        // The loot of the monsters waits, too.
        expect(run.state.offer!.choices[0]!.kind).toBe('skill');
      }
      expect(run.state.gear.weapons).toHaveLength(2);
      expect(run.state.gear.weapons[1]!.rank).toBe(1);
    }
    expect(fights / count).toBeGreaterThan(0.35);
    expect(fights / count).toBeLessThan(0.45);
  });
  it('is safe with a Fire weapon or skill, and can be left alone', () => {
    expect(refused(inEvent('sealedCoffin'), 1)).toBe('requirement');
    for (const change of [(state: GameState) => { state.gear.weapons = [weapon('fire')]; }, (state: GameState) => { state.gear.skills = [{ id: 'kindle', upgraded: false }]; }]) {
      const run = inEvent('sealedCoffin', change);
      expect(typesOf(choose(run, 1))).not.toContain('fightStarted');
      expect(run.state.gear.weapons).toHaveLength(2);
      isOver(run);
    }
    const run = inEvent('sealedCoffin');
    choose(run, 2);
    expect(run.state.gear.weapons).toHaveLength(1);
    isOver(run);
  });
});

describe('Wounded Knight', () => {
  it('gives a charm for 10 HP, but never takes the last', () => {
    expect(refused(inEvent('woundedKnight', (state) => { state.hp = 10; }), 0)).toBe('noHp');
    const run = inEvent('woundedKnight', (state) => { state.hp = 11; });
    choose(run, 0);
    expect(run.state).toMatchObject({ hp: 1, gear: { charms: { length: 1 } } });
    isOver(run);
  });
  it('can be robbed of a Blade, for a curse', () => {
    const run = inEvent('woundedKnight');
    choose(run, 1);
    expect(run.state.gear.weapons[1]).toMatchObject({ style: 'blade', rank: 1 });
    expect(run.state.curses).toHaveLength(1);
    isOver(run);
  });
  it('gives more for a healing item, and only for one', () => {
    expect(refused(inEvent('woundedKnight', (state) => { state.gear.items = ['blueVial']; }), 2, 0)).toBe('noItem');
    const run = inEvent('woundedKnight', (state) => { state.gear.items = ['blueVial', 'redVial']; });
    expect(refused(run, 2, 0)).toBe('requirement');
    choose(run, 2, 1);
    expect(run.state).toMatchObject({ energy: 12, hp: 40, gear: { items: ['blueVial'], charms: { length: 1 } } });
    isOver(run);
  });
  it('can be left', () => {
    const run = inEvent('woundedKnight');
    choose(run, 3);
    isOver(run);
  });
});

describe('Burning Library', () => {
  it('has a Fire book, and a Dark one that costs 6 HP', () => {
    for (const [choice, element, hp] of [[0, 'fire', 40], [1, 'dark', 34]] as const) {
      const run = inEvent('burningLibrary');
      choose(run, choice);
      expect(real.skills[run.state.gear.skills[1]!.id]!.element).toBe(element);
      expect(run.state.hp).toBe(hp);
      isOver(run);
    }
    const weak = inEvent('burningLibrary', (state) => { state.hp = 3; });
    choose(weak, 1);
    expect(weak.state.hp).toBe(1);
  });
  it('can be saved with Ice, for a choice of upgraded skills', () => {
    expect(refused(inEvent('burningLibrary'), 2)).toBe('requirement');
    const run = inEvent('burningLibrary', (state) => { state.gear.weapons = [weapon('ice')]; });
    choose(run, 2);
    expect(run.state.offer!.choices.map((loot) => loot.kind === 'skill' && loot.skill.upgraded)).toEqual([true, true, true]);
    isOver(run);
  });
  it('lets the player run for 1 energy', () => {
    const run = inEvent('burningLibrary');
    choose(run, 3);
    expect(run.state.energy).toBe(10);
    isOver(run);
  });
});
