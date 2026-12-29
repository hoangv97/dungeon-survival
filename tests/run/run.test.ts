import { describe, expect, it } from 'vitest';
import { configFor } from '../../config/index.ts';
import { DIFFICULTIES, HEROES } from '../../src/engine/ids.ts';
import { applyAction } from '../../src/engine/reducer.ts';
import { seenState } from '../../src/engine/map/seenState.ts';
import { nextAct } from '../../src/engine/run/nextAct.ts';
import { problemsInState } from '../../src/engine/validate.ts';
import type { Action, GameState } from '../../src/engine/types.ts';
import { stateFor } from '../map/tools.ts';
import { at, cfg, row, TestRun, typesOf } from './tools.ts';

describe('starting a run', () => {
  const start = (seed: string, more: Partial<Extract<Action, { type: 'startRun' }>> = {}) => {
    const action = { type: 'startRun' as const, seed, hero: 'duelist' as const, difficulty: 'normal' as const, defence: 'normal' as const, learned: [], ...more };
    return applyAction(null, action, configFor(action.difficulty));
  };

  it.each(HEROES.flatMap((hero) => DIFFICULTIES.map((difficulty) => [hero, difficulty] as const)))('works for %s on %s', (hero, difficulty) => {
    const { state, events } = start('s', { hero, difficulty });
    const own = configFor(difficulty);
    expect(state).toMatchObject({ hero, difficulty, phase: 'map', act: 1, countdown: 14, energy: own.run.energy.start, hp: own.heroes[hero].hp, gold: 10, mp: 3 });
    expect(typesOf(events)).toEqual(['runStarted', 'actStarted']);
  });

  it('orders the bosses at random, never one twice', () => {
    const orders = Array.from({ length: 200 }, (_, i) => start(`${i}`).state!.bosses);
    for (const order of orders) expect(new Set(order).size).toBe(3);
    expect(new Set(orders.map((order) => order.join())).size).toBeGreaterThanOrEqual(6);
  });
});

describe('the countdown', () => {
  it.each([[1, 14], [2, 15], [3, 16]])('of act %i lasts %i new rooms, then the boss is in the next one', (act, rooms) => {
    const run = row([], cfg, act);
    run.state.countdown = cfg.run.countdown[act - 1]!;
    for (let i = 1; i <= rooms; i++) {
      run.state.energy = 10;
      run.enter(at(i));
      expect(run.state).toMatchObject({ phase: 'map', countdown: rooms - i });
    }
    const events = run.enter(at(rooms + 1));
    expect(events).toContainEqual({ type: 'bossComes', boss: run.state.bosses[act - 1], stuck: false });
    expect(run.state.fight).toMatchObject({ reason: 'boss' });
    expect(run.state.fight!.enemies.map(({ id }) => id)).toEqual([run.state.bosses[act - 1]]);
  });

  it('calls the boss into a visited room too, in place of what was inside', () => {
    const run = row(['monsterRoom']);
    run.enter(at(1));
    run.win();
    run.refuseLoot();
    run.enter(at(2));
    run.state.countdown = 0;
    run.enter(at(1));
    expect(run.state.fight).toMatchObject({ reason: 'boss' });
    expect(run.state.fight!.enemies).toHaveLength(1);
  });

  it('turns whatever room is entered then into the boss room, with 4 doors', () => {
    const run = row(['nightPeddler']);
    run.enter(at(1));
    run.enter(at(0));
    run.state.countdown = 0;
    run.enter(at(1));
    expect(run.room).toMatchObject({ room: 'bossRoom', doors: [0, 1, 2, 3] });
    expect(run.room.content).toBeUndefined();
    expect(problemsInState(run.state, cfg)).toEqual([]);
  });

  it('leaves nothing but the boss room behind every door, and only entering it starts the fight', () => {
    const run = row();
    const door = { type: 'openDoor', dir: 0 } as const;
    run.act(door);
    expect(run.state.map.draws['0,0,0']!.cards).toHaveLength(3);
    run.state.countdown = 0;
    run.state.map.ground['0,-1'] = { kind: 'fog' };
    // Also after 3 cards were drawn, and in Fog.
    expect(seenState(run.state, cfg).map.draws['0,0,0']!.cards).toEqual([{ room: 'bossRoom', doors: [0, 1, 2, 3] }]);
    expect(run.refused({ type: 'redraw', dir: 0 })).toBe('noSuchThing');
    expect(run.refused({ type: 'placeRoom', dir: 0, card: 1 })).toBe('noSuchThing');
    run.act({ type: 'placeRoom', dir: 0, card: 0 });
    expect(run.state).toMatchObject({ phase: 'map', fight: null });
    expect(run.state.map.player).toBe(at(0));
    expect(seenState(run.state, cfg).map.rooms['0,-1']).toMatchObject({ room: 'bossRoom', doors: [0, 1, 2, 3], enemies: [] });
    expect(problemsInState(run.state, cfg)).toEqual([]);
    expect(run.enter('0,-1')).toContainEqual({ type: 'bossComes', boss: run.state.bosses[0], stuck: false });
    expect(run.room.doors).toHaveLength(4);
  });

  it('brings the 3 cards back if the boss comes later after all', () => {
    const run = row();
    run.act({ type: 'openDoor', dir: 0 });
    const { cards } = run.state.map.draws['0,0,0']!;
    run.state.countdown = 0;
    expect(seenState(run.state, cfg).map.draws['0,0,0']!.cards).toHaveLength(1);
    run.state.countdown = 2;
    expect(seenState(run.state, cfg).map.draws['0,0,0']!.cards).toHaveLength(cards.length);
  });

  it('does not move when going back, which still costs energy', () => {
    const run = row();
    run.enter(at(1));
    const { energy, countdown } = run.state;
    const events = run.enter(at(0));
    expect(run.state).toMatchObject({ energy: energy - 1, countdown });
    expect(events).toContainEqual({ type: 'roomEntered', cell: at(0), room: 'threshold', isNew: false });
  });

  it('does not move on a Time Rift, which still costs energy', () => {
    const run = row();
    run.state.map.ground[at(1)] = { kind: 'rift' };
    const { energy, countdown } = run.state;
    run.enter(at(1));
    expect(run.state).toMatchObject({ energy: energy - 1, countdown });
  });
});

describe('entering', () => {
  it('goes in the order of the rules', () => {
    const run = row(['monsterRoom', 'manaSpring']);
    run.state.map.tiles = { [at(1)]: { kind: 'gold' }, [at(2)]: { kind: 'energy' } };
    expect(typesOf(run.enter(at(1))).slice(0, 5)).toEqual(['changed', 'moved', 'roomEntered', 'changed', 'fightStarted']);
    expect(run.state.map.tiles[at(1)]).toBeDefined();
    const won = typesOf(run.win());
    expect(won.indexOf('fightWon')).toBeLessThan(won.indexOf('roomSafe'));
    expect(won.indexOf('roomSafe')).toBeLessThan(won.indexOf('tileTaken'));
    expect(run.state.map.tiles[at(1)]).toBeUndefined();
    run.refuseLoot();
    expect(typesOf(run.enter(at(2)))).toEqual(['changed', 'moved', 'roomEntered', 'changed', 'roomSafe', 'tileTaken', 'changed', 'changed', 'roomUsed']);
    // The spring acts at once.
    expect(run.state.phase).toBe('map');
  });

  it('is only possible through an open passage, outside fights', () => {
    const run = row(['monsterRoom']);
    expect(run.refused({ type: 'enterRoom', cell: at(2) })).toBe('notHere');
    expect(run.refused({ type: 'enterRoom', cell: '0,-1' })).toBe('notHere');
    run.state.map.rooms['0,-1'] = { room: 'nave', doors: [0], entered: false, safe: true, used: false, enemies: [] };
    expect(run.refused({ type: 'enterRoom', cell: '0,-1' })).toBe('blocked');
    run.enter(at(1));
    expect(run.refused({ type: 'enterRoom', cell: at(2) })).toBe('onlyOnMap');
    run.win();
    expect(run.refused({ type: 'enterRoom', cell: at(2) })).toBe('wrongPhase');
  });

  it.each([
    [{ kind: 'energy' }, 'energy', 5], [{ kind: 'gold' }, 'gold', 8], [{ kind: 'healing' }, 'hp', 12], [{ kind: 'mana' }, 'mp', 4],
  ] as const)('gives the tile %o once', (tile, what, amount) => {
    const run = row();
    Object.assign(run.state, { hp: 20, energy: 5 });
    run.state.map.tiles[at(1)] = tile;
    const before = run.state[what] - (what === 'energy' ? 1 : 0);
    run.enter(at(1));
    expect(run.state[what]).toBe(before + amount);
    run.enter(at(0));
    const again = run.state[what] - (what === 'energy' ? 1 : 0);
    run.enter(at(1));
    expect(run.state[what]).toBe(again);
  });

  it('gives an element shard, and gold is lost with the Hungry Shadow', () => {
    const run = row();
    run.state.map.tiles[at(1)] = { kind: 'shard', element: 'dark' };
    run.state.curses.push('hungryShadow');
    run.enter(at(1));
    expect(run.state).toMatchObject({ shards: ['dark'], gold: 9 });
    run.enter(at(0));
    expect(run.state.gold).toBe(9);
  });
});

describe('walking to a far room', () => {
  /** The first rooms were visited, and the hero stands at the start. */
  const walked = (count: number, own = cfg): TestRun => {
    const run = row([], own);
    for (let i = 1; i <= count; i++) Object.assign(run.state.map.rooms[at(i)]!, { entered: true, used: true });
    return run;
  };

  it('costs the same as step by step, and only the last room may be new', () => {
    const run = walked(3);
    const { energy, countdown } = run.state;
    expect(run.refused({ type: 'enterRoom', cell: at(5) })).toBe('notHere');
    const events = run.enter(at(4));
    expect(events).toContainEqual({ type: 'moved', from: at(0), to: at(4), way: [at(1), at(2), at(3), at(4)] });
    expect(run.state).toMatchObject({ energy: energy - 4, countdown: countdown - 1, stats: { roomsEntered: 4 }, map: { player: at(4), previous: at(3) } });
    run.enter(at(0));
    expect(run.state).toMatchObject({ energy: energy - 8, countdown: countdown - 1 });
  });

  it('does nothing at all without enough energy for the whole way', () => {
    const run = walked(3);
    run.state.energy = 3;
    expect(run.refused({ type: 'enterRoom', cell: at(4) })).toBe('noEnergy');
    run.enter(at(3));
    expect(run.state.map.player).toBe(at(3));
  });

  it("counts Pilgrim's Shoes and the Red Pact for every step", () => {
    const run = walked(5);
    run.state.gear.charms = [{ id: 'pilgrimsShoes', worn: true, wins: 0, mastered: false, better: false }];
    const { energy } = run.state;
    run.enter(at(5));
    expect(run.state.energy).toBe(energy - 4);
    const pact = walked(3);
    pact.state.gear.trophies.push('redPact');
    Object.assign(pact.state, { energy: 1, hp: 30 });
    pact.enter(at(3));
    expect(pact.state).toMatchObject({ energy: 0, hp: 30 - 2 * cfg.trophies.redPact!.values!.hp! });
  });

  it('meets the boss in the chosen room, and never goes through enemies', () => {
    const run = walked(3);
    run.state.countdown = 0;
    run.enter(at(3));
    expect(run.state).toMatchObject({ fight: { reason: 'boss' }, map: { player: at(3) } });
    const held = walked(3);
    Object.assign(held.state.map.rooms[at(2)]!, { room: 'monsterRoom', safe: false, used: false, enemies: [{ id: 'slowHusk', element: 'ice', rank: 1, hpTimes: 1 }] });
    expect(held.refused({ type: 'enterRoom', cell: at(3) })).toBe('notHere');
    held.enter(at(2));
    held.act({ type: 'flee', pay: 'energy' });
    expect(held.state.map.player).toBe(at(1));
  });
});

describe('fleeing', () => {
  it('at countdown 0 does not call the boss, and costs only its price', () => {
    const run = row(['monsterRoom']);
    run.state.countdown = 1;
    run.enter(at(1));
    expect(run.state.countdown).toBe(0);
    const { energy } = run.state;
    run.act({ type: 'flee', pay: 'energy' });
    expect(run.state).toMatchObject({ phase: 'map', energy: energy - cfg.enemies.slowHusk!.flee!.energy, map: { player: at(0) }, countdown: 0 });
  });

  it('lets enemies heal half of the HP they lost, and keeps defeated ones away', () => {
    const run = row(['monsterRoom']);
    run.state.map.rooms[at(1)]!.enemies = [1, 0.7, 1].map((hpTimes) => ({ id: 'slowHusk', element: 'ice', rank: 1, hpTimes }));
    run.enter(at(1));
    const [first, second, third] = run.state.fight!.enemies;
    first!.hp = 0;
    second!.hp -= 10;
    const [hurt, full] = [second!.hp + 5, third!.maxHp];
    run.act({ type: 'flee', pay: 'energy' });
    expect(run.state.map.rooms[at(1)]).toMatchObject({ safe: false, entered: true });
    run.enter(at(1));
    expect(run.state.fight!.enemies.map(({ hp }) => hp)).toEqual([hurt, full]);
    // Their full HP is still that of a guard.
    expect(run.state.fight!.enemies[0]!.maxHp).toBe(second!.maxHp);
  });
});

describe('at 0 energy', () => {
  /** With 1 energy, an own room to the east, and nothing that gives energy. */
  const last = (more: Partial<GameState> = {}) => {
    const run = row();
    Object.assign(run.state, { energy: 1, ...more });
    return run;
  };

  it('nobody moves, and the boss comes at once, 20% stronger, on the ground of the current room', () => {
    const run = last();
    run.state.map.ground[at(1)] = { kind: 'element', element: 'fire' };
    const events = run.enter(at(1));
    expect(events).toContainEqual({ type: 'bossComes', boss: run.state.bosses[0], stuck: true });
    const boss = cfg.bosses[run.state.bosses[0]!]!;
    expect(run.state.fight).toMatchObject({ reason: 'stuck', ground: { kind: 'element', element: 'fire' } });
    expect(run.state.fight!.enemies[0]).toMatchObject({ maxHp: Math.round(boss.hp[0] * 1.2 * cfg.combat.enemyHp) });
    expect(run.state.fight!.enemies[0]!.damage).toBeCloseTo(boss.damage[0] * 1.2);
    expect(run.state.map.player).toBe(at(1));
  });

  it('the boss waits while something still gives energy, but can be faced', () => {
    const run = last();
    run.state.gear.items.push('blackBread');
    run.enter(at(1));
    expect(run.state.phase).toBe('map');
    expect(run.refused({ type: 'enterRoom', cell: at(2) })).toBe('noEnergy');
    run.act({ type: 'faceBoss' });
    expect(run.state.fight).toMatchObject({ reason: 'stuck' });
    expect(row().refused({ type: 'faceBoss' })).toBe('wrongPhase');
  });

  it('the Red Pact opens doors for HP, but never for the last ones', () => {
    const run = last({ hp: 20 });
    run.state.gear.trophies.push('redPact');
    run.enter(at(1));
    expect(run.state).toMatchObject({ phase: 'map', energy: 0, hp: 20 });
    run.enter(at(2));
    expect(run.state).toMatchObject({ phase: 'map', energy: 0, hp: 12 });
    run.enter(at(3));
    // 4 HP are too few for another room.
    expect(run.state).toMatchObject({ hp: 4, fight: { reason: 'stuck' } });
  });

  it('comes also after the last energy was paid for fleeing or for other cards', () => {
    const run = row(['monsterRoom']);
    run.enter(at(1));
    run.state.energy = 1;
    run.act({ type: 'flee', pay: 'energy' });
    expect(run.state).toMatchObject({ map: { player: at(0) }, fight: { reason: 'stuck' } });
    const other = row();
    other.act({ type: 'openDoor', dir: 0 });
    other.state.energy = 1;
    other.act({ type: 'redraw', dir: 0 });
    expect(other.state.fight).toMatchObject({ reason: 'stuck' });
  });
});

describe('nests', () => {
  it.each([[1, 0], [1, 1], [2, 2]])('give their reward once, when every room is won: act %i, nest %i', (act, index) => {
    const run = new TestRun(stateFor('nests', act));
    const { map } = run.state;
    const nest = map.nests[index]!;
    // As if every other room was won.
    const last = nest.cells.at(-1)!;
    for (const cell of nest.cells.slice(0, -1)) Object.assign(map.rooms[cell]!, { entered: true, safe: true, used: true, enemies: [] });
    map.player = map.previous = nest.cells.find((cell) => cell !== last && applyAction(({ ...run.state, map: { ...map, player: cell } }), { type: 'enterRoom', cell: last }, cfg).refusal === undefined)!;
    run.state.energy = 5;
    run.enter(last);
    const { gold } = run.state;
    const events = run.win();
    expect(events).toContainEqual({ type: 'nestCleared', nest: index });
    const offers = [run.state.offer!, ...run.state.moreOffers];
    const charms = offers.filter(({ choices }) => choices[0]!.kind === 'charm').at(-1);
    if (nest.kind === 'monsters') {
      expect(run.state.energy).toBe(4 + 5);
      expect(run.state.gold - gold).toBeGreaterThanOrEqual(15 + 6);
    } else if (nest.kind === 'elites') expect(charms!.choices.length).toBeGreaterThan(0);
    else {
      expect(run.state.gold - gold).toBeGreaterThanOrEqual(20 + 6);
      expect(charms!.choices).toHaveLength(1);
      expect(charms!.choices[0]).toMatchObject({ charm: { better: true } });
    }
    expect(run.state.map.nests[index]!.cleared).toBe(true);
  });
});

describe('after a boss', () => {
  function atBoss(act: number, ground?: 'blood'): TestRun {
    const run = row([], cfg, act);
    Object.assign(run.state, { countdown: 0, hp: 9, mp: 1, energy: 3, gold: 0 });
    run.state.stats.bossesBeaten = run.state.bosses.slice(0, act - 1);
    if (ground) run.state.map.ground[at(1)] = { kind: ground };
    run.enter(at(1));
    return run;
  }

  it('HP and MP are full, energy is as at the start again, and a trophy waits. Then the next act begins', () => {
    const run = atBoss(1);
    run.win();
    expect(run.state).toMatchObject({ phase: 'loot', hp: run.state.maxHp, mp: 10, energy: cfg.run.energy.start, gold: 10 + 20, act: 1 });
    expect(run.state.offer!.choices.every(({ kind }) => kind === 'trophy')).toBe(true);
    // Nothing else can be done before that.
    expect(run.refused({ type: 'enterRoom', cell: at(2) })).toBe('wrongPhase');
    expect(run.refused({ type: 'openDoor', dir: 0 })).toBe('wrongPhase');
    run.state.gear.trophies.push('brokenHourglass');
    const before = Object.keys(run.state.map.rooms);
    const events = run.act({ type: 'refuseOffer' });
    expect(events).toContainEqual({ type: 'actStarted', act: 2 });
    expect(run.state).toMatchObject({ act: 2, phase: 'map', countdown: 15 + 3, map: { player: at(1), center: at(1) } });
    expect(Object.keys(run.state.map.rooms)).toEqual(expect.arrayContaining(before));
    expect(run.state.map.nests).toHaveLength(3);
  });

  it('enemies left in old rooms are stronger and healed, and a boss room nobody entered is a Nave', () => {
    const run = atBoss(1);
    run.state.map.rooms[at(5)] = { room: 'monsterRoom', doors: [1, 3], entered: true, safe: false, used: false, enemies: [{ id: 'slowHusk', element: 'ice', rank: 1, hpTimes: 1, hp: 3 }], act: 1 };
    run.state.map.rooms[at(6)] = { room: 'bossRoom', doors: [0, 1, 2, 3], entered: false, safe: false, used: false, enemies: [], act: 1 };
    run.win();
    run.act({ type: 'refuseOffer' });
    expect(run.state.map.rooms[at(5)]!.enemies).toEqual([{ id: 'slowHusk', element: 'ice', rank: 2, hpTimes: 1 }]);
    expect(run.state.map.rooms[at(6)]).toMatchObject({ room: 'nave', safe: true });
    // The old boss room is a room like any other now.
    run.state.energy = 20;
    run.enter(at(2));
    expect(run.enter(at(1)).some(({ type }) => type === 'bossComes')).toBe(false);
  });

  it('energy above 15 stays', () => {
    const run = atBoss(1);
    run.state.energy = 18;
    run.win();
    expect(run.state.energy).toBe(18);
  });

  it('on Blood Ground asks for one more trophy, and after the third the run is won', () => {
    const own = configFor('normal', { 'loot.choices.boss': 1 });
    const run = atBoss(2, 'blood');
    run.cfg = own;
    run.win();
    expect(run.state.offer!.choices).toHaveLength(2);
    const third = atBoss(3);
    expect(typesOf(third.win())).toContain('runWon');
    expect(third.state).toMatchObject({ phase: 'won', fight: null });
    expect(third.state.stats.bossesBeaten).toEqual(third.state.bosses);
    expect(third.refused({ type: 'enterRoom', cell: at(2) })).toBe('wrongPhase');
  });
});

describe('after the boss came to a stuck player', () => {
  it('the room is as it was: an open event can still be decided, and a used one not again', () => {
    for (const used of [false, true]) {
      const run = row(['crackedMirror']);
      run.enter(at(1));
      const { content } = run.room;
      expect(content).toMatchObject({ kind: 'event' });
      if (used) { run.room.used = true; delete run.room.content; }
      run.state.energy = 0;
      run.act({ type: 'faceBoss' });
      expect(run.state.fight).toMatchObject({ reason: 'stuck' });
      run.win();
      run.act({ type: 'refuseOffer' });
      expect(run.state).toMatchObject({ act: 2, phase: used ? 'map' : 'room' });
      expect(run.room).toMatchObject({ room: 'crackedMirror', used, safe: true });
      expect(run.room.content).toEqual(used ? undefined : content);
    }
  });
});

describe('going on after the third boss', () => {
  function won(): TestRun {
    const run = row([], cfg, 3);
    Object.assign(run.state, { countdown: 0, hp: 9 });
    run.state.stats.bossesBeaten = run.state.bosses.slice(0, 2);
    run.enter(at(1));
    run.win();
    return run;
  }

  it('gives the reward of that boss, then act 4 begins with a new and stronger one', () => {
    const run = won();
    expect(run.state.phase).toBe('won');
    run.act({ type: 'keepExploring' });
    expect(run.state).toMatchObject({ phase: 'loot', hp: run.state.maxHp });
    expect(run.refused({ type: 'keepExploring' })).toBe('wrongPhase');
    run.act({ type: 'refuseOffer' });
    expect(run.state).toMatchObject({ act: 4, phase: 'map', countdown: cfg.run.countdown.at(-1) });
    expect(run.state.bosses).toHaveLength(4);
    expect(new Set(run.state.bosses).size).toBe(4);
    const [, , third, fourth] = run.state.bosses;
    expect(fourth).not.toBe(third);
    run.state.countdown = 0;
    run.enter(at(2));
    const [boss] = run.state.fight!.enemies;
    const def = cfg.bosses[fourth!]!;
    expect(boss!.maxHp).toBe(Math.round(def.hp.at(-1)! * (1 + cfg.run.endless.bossHp) * cfg.combat.enemyHp));
    expect(boss!.damage).toBeCloseTo(def.damage.at(-1)! * (1 + cfg.run.endless.bossDamage));
    run.win();
    // Only the third one ends a run.
    expect(run.state.phase).toBe('loot');
  });

  it('meets every boss before one comes again, and never the same twice in a row', () => {
    for (const seed of ['a', 'b', 'c', 'd', 'e']) {
      const run = new TestRun(stateFor(seed));
      const { state } = run;
      while (state.bosses.length < 21) nextAct({ state, events: [], cfg });
      for (const from of [0, 7, 14]) expect(new Set(state.bosses.slice(from, from + 7)).size).toBe(7);
      state.bosses.forEach((boss, i) => expect(boss).not.toBe(state.bosses[i - 1]));
    }
  });
});

describe('the defence setting', () => {
  it('can change between fights, not in one', () => {
    const run = row(['monsterRoom']);
    run.act({ type: 'setDefence', defence: 'noTiming' });
    run.enter(at(1));
    expect(run.state.fight!.defence).toBe('noTiming');
    expect(run.refused({ type: 'setDefence', defence: 'wide' })).toBe('onlyOnMap');
  });
});
