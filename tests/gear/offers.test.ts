import { describe, expect, it } from 'vitest';
import { counterElement, giveLoot, makeOffer } from '../../src/engine/gear/offers.ts';
import { counterOf } from '../../src/engine/lookup.ts';
import { ELEMENTS, SKILLS } from '../../src/engine/ids.ts';
import type { GameState, Loot, LootKind, OfferRequest } from '../../src/engine/types.ts';
import { row } from '../run/tools.ts';
import type { TestRun } from '../run/tools.ts';
import { charm, real } from './tools.ts';

const ask = (state: GameState, kind: LootKind, more: Partial<OfferRequest> = {}) => makeOffer(state, { kind, rank: 1, count: 3, purpose: 'test', ...more }, real).choices;
const many = <T,>(make: (purpose: string) => T) => Array.from({ length: 300 }, (_, i) => make(`${i}`));
const nameOf = (loot: Loot) => (loot.kind === 'skill' ? loot.skill.id : loot.kind === 'charm' ? loot.charm.id : loot.kind === 'item' ? loot.item : loot.kind === 'trophy' ? loot.trophy : JSON.stringify(loot));

describe('offers', () => {
  const { state } = row();

  it('are always the same for the same purpose, and never have the same thing twice', () => {
    for (const kind of ['skill', 'charm', 'weapon', 'item', 'trophy', 'shard'] as const) {
      expect(ask(state, kind)).toEqual(ask(state, kind));
      const all = many((purpose) => ask(state, kind, { purpose }).map(nameOf));
      for (const names of all) expect(new Set(names).size).toBe(3);
      expect(new Set(all.map((names) => names.join())).size).toBeGreaterThan(50);
    }
  });

  it('never have a skill, charm or trophy that is held or waits in another offer', () => {
    const mine = structuredClone(state);
    mine.gear.skills = [{ id: 'kindle', upgraded: false }];
    mine.gear.charms = [charm('prism', { worn: false })];
    mine.gear.trophies = ['redPact'];
    mine.moreOffers = [{ choices: [{ kind: 'skill', skill: { id: 'pyre', upgraded: false } }], refuseGold: 5 }];
    mine.replacing = { kind: 'charm', charm: charm('ashMask') };
    const names = many((purpose) => (['skill', 'charm', 'trophy'] as const).flatMap((kind) => ask(mine, kind, { purpose }).map(nameOf))).flat();
    for (const id of ['kindle', 'prism', 'redPact', 'pyre', 'ashMask']) expect(names).not.toContain(id);
  });

  it('are smaller when little is left', () => {
    const mine = structuredClone(state);
    mine.gear.skills = SKILLS.slice(2).map((id) => ({ id, upgraded: false }));
    expect(ask(mine, 'skill').map(nameOf).sort()).toEqual(['cinderCut', 'kindle']);
  });

  it('have the wanted element, not always first', () => {
    for (const element of ELEMENTS) {
      const skills = many((purpose) => ask(state, 'skill', { purpose, element }).map((loot) => loot.kind === 'skill' && real.skills[loot.skill.id]!.element));
      expect(skills.every((elements) => elements.includes(element))).toBe(true);
      expect(new Set(skills.map((elements) => elements.indexOf(element))).size).toBe(3);
      const weapons = many((purpose) => ask(state, 'weapon', { purpose, element, count: 1 }));
      expect(weapons.every(([loot]) => loot?.kind === 'weapon' && loot.weapon.element === element)).toBe(true);
    }
  });

  it('one rank better have better weapons, better charms and upgraded skills', () => {
    for (const loot of ask(state, 'weapon', { rank: 2 })) expect(loot.kind === 'weapon' && loot.weapon.rank).toBe(2);
    for (const loot of ask(state, 'weapon', { rank: 9 })) expect(loot.kind === 'weapon' && loot.weapon.rank).toBe(4);
    expect([1, 2].map((rank) => ask(state, 'skill', { rank }).every((loot) => loot.kind === 'skill' && loot.skill.upgraded))).toEqual([false, true]);
    const charms = many((purpose) => ask(state, 'charm', { rank: 2, purpose })).flat().flatMap((loot) => (loot.kind === 'charm' ? [loot.charm] : []));
    expect(charms.every(({ better }) => better)).toBe(true);
    // Charms without a number that can grow start closer to mastery.
    const headStart = new Set(charms.filter(({ wins }) => wins === 2).map(({ id }) => id));
    expect([...headStart].sort()).toEqual(['featherPin', 'fencersRing', 'lastCandle', 'pilgrimsShoes', 'slowClock']);
    expect(charms.filter(({ id }) => id === 'wardingSigil').every(({ element }) => element)).toBe(true);
  });

  it('get the counter element once per act', () => {
    const run = row();
    const turn = { state: structuredClone(run.state), events: [], cfg: real };
    expect(counterElement(turn)).toBe(counterOf(real, real.bosses[run.state.bosses[0]!]!.element));
    expect(counterElement(turn)).toBeUndefined();
  });
});

describe('taking loot', () => {
  const offering = (loot: Loot[], change: (state: GameState) => void = () => {}): TestRun => {
    const run = row();
    change(run.state);
    Object.assign(run.state, { phase: 'loot', offer: { choices: loot, refuseGold: 5 } });
    return run;
  };
  const skill = (id: (typeof SKILLS)[number]): Loot => ({ kind: 'skill', skill: { id, upgraded: false } });

  it('puts it in a free slot, and charms are worn if they fit', () => {
    const run = offering([skill('pyre'), { kind: 'charm', charm: charm('ironRosary', { worn: false }) }]);
    const { maxHp } = run.state;
    expect(run.refused({ type: 'chooseOffer', choice: 2 })).toBe('noSuchThing');
    run.act({ type: 'chooseOffer', choice: 1 });
    expect(run.state).toMatchObject({ phase: 'map', offer: null, maxHp: maxHp + 10, gear: { charms: [{ id: 'ironRosary', worn: true }] } });
    expect(run.refused({ type: 'chooseOffer', choice: 0 })).toBe('wrongPhase');
  });

  it('can be refused for 5 gold, and shows the next offer', () => {
    const run = offering([skill('pyre')], (state) => { state.moreOffers = [{ choices: [skill('halo')], refuseGold: 0 }]; });
    const { gold } = run.state;
    run.act({ type: 'refuseOffer' });
    expect(run.state).toMatchObject({ phase: 'loot', gold: gold + 5, offer: { choices: [skill('halo')] }, moreOffers: [] });
    run.act({ type: 'refuseOffer' });
    expect(run.state).toMatchObject({ phase: 'map', gold: gold + 5 });
  });

  it('asks what to give up when a slot is full, and the new thing can be refused', () => {
    const full = (state: GameState) => { state.gear.skills = (['kindle', 'halo', 'mercy', 'miasma'] as const).map((id) => ({ id, upgraded: false })); };
    const run = offering([skill('pyre')], full);
    run.act({ type: 'chooseOffer', choice: 0 });
    expect(run.state).toMatchObject({ phase: 'loot', replacing: skill('pyre') });
    expect([run.refused({ type: 'replaceGear', giveUp: 4 }), run.refused({ type: 'replaceGear', giveUp: -1 }), run.refused({ type: 'refuseOffer' })]).toEqual(['noSuchThing', 'noSuchThing', 'wrongPhase']);
    const refusing = structuredClone(run.state);
    run.act({ type: 'replaceGear', giveUp: 1 });
    expect(run.state.gear.skills.map(({ id }) => id)).toEqual(['kindle', 'mercy', 'miasma', 'pyre']);
    expect(run.events).toContainEqual({ type: 'gaveUp', loot: skill('halo') });
    run.state = refusing;
    run.act({ type: 'replaceGear' });
    expect(run.state).toMatchObject({ phase: 'map', replacing: null });
    expect(run.state.gear.skills).toHaveLength(4);
  });

  it('keeps the right weapon in hand', () => {
    const rank = (n: number) => ({ style: 'bow', element: 'fire', rank: n, trait: 'keen' }) as const;
    for (const [inHand, giveUp, expected] of [[0, 0, 3], [0, 1, 1], [1, 0, 2], [1, 1, 3]] as const) {
      const run = offering([{ kind: 'weapon', weapon: rank(3) }], (state) => { Object.assign(state.gear, { weapons: [rank(1), rank(2)], inHand }); });
      run.act({ type: 'chooseOffer', choice: 0 });
      run.act({ type: 'replaceGear', giveUp });
      expect(run.state.gear.weapons[run.state.gear.inHand]!.rank).toBe(expected);
    }
  });

  it('never loses a second thing without space: it waits as an offer', () => {
    const run = row();
    run.state.gear.items = ['redVial', 'redVial', 'redVial'];
    run.state.shards = ['fire', 'fire', 'fire', 'fire', 'fire'];
    const turn = { state: run.state, events: run.events, cfg: real };
    giveLoot(turn, { kind: 'item', item: 'bellShard' });
    giveLoot(turn, { kind: 'shard', element: 'ice' });
    run.state.phase = 'loot';
    run.act({ type: 'replaceGear', giveUp: 0 });
    expect(run.state).toMatchObject({ phase: 'loot', offer: { choices: [{ kind: 'shard', element: 'ice' }], refuseGold: 0 } });
    run.act({ type: 'chooseOffer', choice: 0 });
    run.act({ type: 'replaceGear', giveUp: 2 });
    expect(run.state.shards).toEqual(['fire', 'fire', 'fire', 'fire', 'ice']);
    expect(run.state.gear.items).toEqual(['redVial', 'redVial', 'bellShard']);
  });
});
