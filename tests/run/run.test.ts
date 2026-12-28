import { describe, expect, it } from 'vitest';
import { configFor } from '../../config/index.ts';
import { DIFFICULTIES, HEROES } from '../../src/engine/ids.ts';
import { applyAction } from '../../src/engine/reducer.ts';
import { seenState } from '../../src/engine/map/seenState.ts';
import { problemsInState } from '../../src/engine/validate.ts';
import type { Action, GameState } from '../../src/engine/types.ts';
import { stateFor } from '../map/tools.ts';
import { at, cfg, row, TestRun, typesOf } from './tools.ts';

/** Ambushes would stop the longer walks. */
const calm = configFor('normal', { 'run.ambushAfter': 99 });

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
    const run = row([], calm, act);
    run.state.countdown = calm.run.countdown[act - 1]!;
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
    const run = row(['monsterRoom'], calm);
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
    const run = row(['nightPeddler'], calm);
    run.enter(at(1));
    run.enter(at(0));
    run.state.countdown = 0;
    run.enter(at(1));
    expect(run.room).toMatchObject({ room: 'bossRoom', doors: [0, 1, 2, 3] });
    expect(run.room.content).toBeUndefined();
    expect(problemsInState(run.state, calm)).toEqual([]);
  });

  it('leaves nothing but the boss room behind every door, and only entering it starts the fight', () => {
    const run = row([], calm);
    const door = { type: 'openDoor', dir: 0 } as const;
    run.act(door);
    expect(run.state.map.draws['0,0,0']!.cards).toHaveLength(3);
    run.state.countdown = 0;
    run.state.map.ground['0,-1'] = { kind: 'fog' };
    // Also after 3 cards were drawn, and in Fog.
    expect(seenState(run.state, calm).map.draws['0,0,0']!.cards).toEqual([{ room: 'bossRoom', doors: [0, 1, 2, 3] }]);
    expect(run.refused({ type: 'redraw', dir: 0 })).toBe('noSuchThing');
    expect(run.refused({ type: 'placeRoom', dir: 0, card: 1 })).toBe('noSuchThing');
    run.act({ type: 'placeRoom', dir: 0, card: 0 });
    expect(run.state).toMatchObject({ phase: 'map', fight: null });
    expect(run.state.map.player).toBe(at(0));
    expect(seenState(run.state, calm).map.rooms['0,-1']).toMatchObject({ room: 'bossRoom', doors: [0, 1, 2, 3], enemies: [] });
    expect(problemsInState(run.state, calm)).toEqual([]);
    expect(run.enter('0,-1')).toContainEqual({ type: 'bossComes', boss: run.state.bosses[0], stuck: false });
    expect(run.room.doors).toHaveLength(4);
  });

  it('brings the 3 cards back if the boss comes later after all', () => {
    const run = row([], calm);
    run.act({ type: 'openDoor', dir: 0 });
    const { cards } = run.state.map.draws['0,0,0']!;
    run.state.countdown = 0;
    expect(seenState(run.state, calm).map.draws['0,0,0']!.cards).toHaveLength(1);
    run.state.countdown = 2;
    expect(seenState(run.state, calm).map.draws['0,0,0']!.cards).toHaveLength(cards.length);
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

describe('ambush', () => {
  it('waits in the fourth peaceful room in a row, and only winning resets the marks', () => {
    const run = row(['nave', 'manaSpring', 'nave', 'emberRest']);
    const marks = [1, 2, 3].map((x) => {
      run.enter(at(x));
      return run.state.ambushMarks;
    });
    expect(marks).toEqual([1, 2, 3]);
    const events = run.enter(at(4));
    expect(typesOf(events)).toContain('ambush');
    expect(run.state.fight).toMatchObject({ reason: 'ambush' });
    const { enemies } = run.room;
    run.act({ type: 'flee', pay: 'energy' });
    expect(run.state).toMatchObject({ ambushMarks: 3, phase: 'map', map: { player: at(3) } });
    // The same enemies are still there.
    run.enter(at(4));
    expect(run.state.fight).toMatchObject({ reason: 'ambush' });
    expect(run.state.fight!.enemies.map(({ id }) => id)).toEqual(enemies.map(({ id }) => id));
    run.win();
    expect(run.state.ambushMarks).toBe(0);
    run.refuseLoot();
    run.enter(at(5));
    expect(run.state).toMatchObject({ phase: 'map', ambushMarks: 1 });
  });

  it('counts no visited rooms, and comes after 5 rooms with Quiet Step', () => {
    const run = row();
    run.state.gear.trophies.push('quietStep');
    run.enter(at(1));
    run.enter(at(0));
    run.enter(at(1));
    expect(run.state.ambushMarks).toBe(1);
    for (const x of [2, 3, 4, 5]) run.enter(at(x));
    expect(run.state.phase).toBe('map');
    run.enter(at(6));
    expect(run.state.fight).toMatchObject({ reason: 'ambush' });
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
    expect(run.state.fight!.enemies[0]).toMatchObject({ maxHp: Math.round(boss.hp[0] * 1.2) });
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
    const run = row([], calm, act);
    Object.assign(run.state, { countdown: 0, hp: 9, mp: 1, energy: 3, gold: 0, ambushMarks: 2 });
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
    expect(run.refused({ type: 'continueToNextAct' })).toBe('wrongPhase');
    run.refuseLoot();
    // Nothing else is left to do in this act.
    expect(run.refused({ type: 'enterRoom', cell: at(2) })).toBe('wrongPhase');
    expect(run.refused({ type: 'openDoor', dir: 0 })).toBe('wrongPhase');
    run.state.gear.trophies.push('brokenHourglass');
    expect(run.act({ type: 'continueToNextAct' })).toEqual([{ type: 'actStarted', act: 2 }]);
    expect(run.state).toMatchObject({ act: 2, phase: 'map', countdown: 15 + 3, ambushMarks: 0, map: { player: '0,0' } });
    expect(run.state.map.nests).toHaveLength(3);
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
    expect(third.refused({ type: 'continueToNextAct' })).toBe('wrongPhase');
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
