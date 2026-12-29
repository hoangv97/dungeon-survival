import { describe, expect, it } from 'vitest';
import { FIXTURES } from '../../fixtures/index.ts';
import { configFor } from '../../config/index.ts';
import { doorKey, neighbor } from '../../src/engine/grid.ts';
import { counterOf } from '../../src/engine/lookup.ts';
import { createMap, growMap } from '../../src/engine/map/createMap.ts';
import { candidatesFor } from '../../src/engine/map/draw.ts';
import { seenState } from '../../src/engine/map/seenState.ts';
import { breakWall, waysOn } from '../../src/engine/map/waysOn.ts';
import { applyAction } from '../../src/engine/reducer.ts';
import type { Action, CellKey, Dir, GameEvent, GameState, MapRoom, RoomId } from '../../src/engine/types.ts';
import { cfgs, checkGrowing, stateFor } from './tools.ts';

const cfg = cfgs.normal;
const act = (state: GameState, action: Action) => {
  const result = applyAction(state, action, cfg);
  expect(result.refusal, action.type).toBeUndefined();
  return result;
};
const refusal = (state: GameState, action: Action) => applyAction(state, action, cfg).refusal;
/** The first cell behind the northern path, with 4 doors and nothing beyond it yet. */
const HERE = '0,-3';
const NORTH: Dir = 0;
function atOpenRoom(): GameState {
  const state = FIXTURES.explored();
  state.map.player = HERE;
  return state;
}

describe('making a map', () => {
  it('is the same for the same seed, and different for each act', () => {
    expect(stateFor('a')).toEqual(stateFor('a'));
    expect(stateFor('a', 2).map).not.toEqual(stateFor('a').map);
  });

  it('starts every act with 4 doors, and only rooms the player builds beside them', () => {
    for (const number of [1, 2, 3]) for (let i = 0; i < 60; i++) {
      const { map } = stateFor(`start ${i}`, number);
      expect(waysOn({ map })).toEqual([0, 1, 2, 3].map((dir) => ({ kind: 'door', cell: '0,0', dir })));
    }
  });

  it('changes nothing else when there are more or fewer tiles', () => {
    const fewer = configFor('normal', { 'map.tiles.perAct.gold': 0 });
    for (let i = 0; i < 30; i++) {
      const [one, other] = [stateFor(`own ${i}`).map, stateFor(`own ${i}`, 1, 'normal', fewer).map];
      expect([other.rooms, other.ground, other.nests]).toEqual([one.rooms, one.ground, one.nests]);
      expect(Object.values(other.tiles).filter(({ kind }) => kind === 'gold')).toEqual([]);
    }
  });

  it('leaves the others where they are when there is one more area of Collapse, unless it is in their way', () => {
    const more = configFor('normal', { 'grounds.collapse.areas': 4 });
    const nests = (map: GameState['map']) => map.nests.map(({ cells }) => cells.join());
    let same = 0;
    for (let i = 0; i < 100; i++) {
      const [one, other] = [stateFor(`own ${i}`).map, stateFor(`own ${i}`, 1, 'normal', more).map];
      for (const [cell, { kind }] of Object.entries(one.ground)) if (kind === 'collapse') expect(other.ground[cell]?.kind).toBe('collapse');
      if (nests(one).join() === nests(other).join()) same += 1;
    }
    expect(same).toBeGreaterThan(70);
  });

  it('gives half of the element grounds the counter of the boss', () => {
    let counters = 0;
    for (let i = 0; i < 400; i++) {
      const state = stateFor(`counter ${i}`);
      const counter = counterOf(cfg, cfg.bosses[state.bosses[0]!]!.element);
      const left = new Map(Object.entries(state.map.ground).flatMap(([cell, ground]) => (ground.kind === 'element' ? [[cell, ground.element] as const] : [])));
      // One cell for each area.
      for (const [cell, element] of left) {
        const area = [cell];
        for (const one of area) for (const dir of [0, 1, 2, 3] as const) if (left.has(neighbor(one, dir)) && !area.includes(neighbor(one, dir))) area.push(neighbor(one, dir));
        for (const one of area) left.delete(one);
        if (element === counter) counters += 1;
      }
    }
    expect(counters / 800).toBeGreaterThan(0.44);
    expect(counters / 800).toBeLessThan(0.56);
  });

  // Those beside Collapse or another room have a wall there.
  it('gives most rooms of nests a door on every side', () => {
    let [all, open] = [0, 0];
    for (let i = 0; i < 200; i++) for (const room of Object.values(stateFor(`doors ${i}`).map.rooms)) if (room.nest !== undefined) { all += 1; if (room.doors.length === 4) open += 1; }
    expect(open / all).toBeGreaterThan(0.6);
    expect(open / all).toBeLessThan(0.8);
  });

  it('has no Fog and no Collapse with the Hollow Lantern', () => {
    const state = stateFor('lantern', 2);
    state.gear.trophies.push('hollowLantern');
    const kinds = Object.values(createMap(state, cfg).ground).map(({ kind }) => kind);
    expect(new Set(kinds)).toEqual(new Set(['element', 'blood', 'rift']));
  });
});

describe('the map after a boss', () => {
  it('keeps every room, and has new finds around the hero that close off nothing', () => checkGrowing());

  it('loses its Fog and Collapse with the Hollow Lantern', () => {
    const state = stateFor('lantern');
    state.gear.trophies.push('hollowLantern');
    growMap(state, cfg);
    expect(Object.values(state.map.ground).filter(({ kind }) => kind === 'fog' || kind === 'collapse')).toEqual([]);
  });
});

describe('cards', () => {
  it('stay on their door, and placing one builds that room without moving the player', () => {
    const opened = act(atOpenRoom(), { type: 'openDoor', dir: NORTH });
    const { cards } = opened.state.map.draws[doorKey(HERE, NORTH)]!;
    expect(opened.events).toEqual([{ type: 'cardsDrawn', cell: HERE, dir: NORTH }]);
    expect(refusal(opened.state, { type: 'openDoor', dir: NORTH })).toBe('used');
    const placed = act(opened.state, { type: 'placeRoom', dir: NORTH, card: 1 });
    expect(placed.state.map.rooms['0,-4']).toMatchObject({ ...cards[1], entered: false, used: false });
    expect(placed.state.map.draws).toEqual({});
    expect(placed.state.map.player).toBe(HERE);
    expect(placed.state.energy).toBe(opened.state.energy);
    expect(refusal(placed.state, { type: 'openDoor', dir: NORTH })).not.toBeUndefined();
  });

  it('cost 1, 2, 3 and then always 3 energy to redraw', () => {
    let state = act(atOpenRoom(), { type: 'openDoor', dir: NORTH }).state;
    const prices = [0, 1, 2, 3].map(() => {
      const before = state.energy;
      state = act(state, { type: 'redraw', dir: NORTH }).state;
      return before - state.energy;
    });
    expect(prices).toEqual([1, 2, 3, 3]);
    state.energy = 2;
    expect(refusal(state, { type: 'redraw', dir: NORTH })).toBe('noEnergy');
  });

  it('are only for open doors of the current, safe room', () => {
    const state = atOpenRoom();
    expect(refusal(state, { type: 'placeRoom', dir: NORTH, card: 0 })).toBe('noSuchThing');
    expect(refusal(state, { type: 'redraw', dir: NORTH })).toBe('noSuchThing');
    expect(refusal(state, { type: 'openDoor', dir: 1 })).toBe('used');
    state.map.ground['0,-4'] = { kind: 'collapse' };
    expect(refusal(state, { type: 'openDoor', dir: NORTH })).toBe('blocked');
    expect(refusal(FIXTURES.explored(), { type: 'openDoor', dir: 0 })).toBe('noDoor');
    expect(refusal(FIXTURES.fightTurn(), { type: 'openDoor', dir: NORTH })).toBe('onlyOnMap');
    expect(refusal(FIXTURES.loot(), { type: 'openDoor', dir: NORTH })).toBe('wrongPhase');
  });

  it('are removed from every door that leads to a cell where a room was placed', () => {
    const state = atOpenRoom();
    state.map.rooms['-1,-4'] = { room: 'nave', doors: [1], entered: true, safe: true, used: true, enemies: [] };
    state.map.draws = { [`${HERE},0`]: { cards: [{ room: 'nave', doors: [0, 2] }], redraws: 0 }, '-1,-4,1': { cards: [{ room: 'nave', doors: [1, 3] }], redraws: 0 } };
    expect(act(state, { type: 'placeRoom', dir: NORTH, card: 0 }).state.map.draws).toEqual({});
  });

  it('choose the enemies of a Threat at once, one rank stronger on Blood Ground', () => {
    for (const blood of [false, true]) {
      const state = atOpenRoom();
      if (blood) state.map.ground['0,-4'] = { kind: 'blood' };
      state.map.draws[`${HERE},0`] = { cards: [{ room: 'monsterRoom', doors: [0, 1, 2] }], redraws: 0 };
      const room = act(state, { type: 'placeRoom', dir: NORTH, card: 0 }).state.map.rooms['0,-4']!;
      expect(room.safe).toBe(false);
      expect(room.enemies[0]!.rank).toBe(blood ? 2 : 1);
    }
  });

  it('never offer an event or a miniboss twice, also not while one waits on another door', () => {
    const FAR = '5,-5';
    const has = (state: GameState, room: RoomId) => candidatesFor(state, FAR, NORTH, cfg).some((candidate) => candidate.room === room);
    for (const room of ['crackedMirror', 'minibossSanctum'] as const) {
      const state = atOpenRoom();
      expect(has(state, room)).toBe(true);
      state.map.draws[`${HERE},0`] = { cards: [{ room, doors: [0, 2] }], redraws: 0 };
      expect(has(state, room)).toBe(false);
      state.map.draws = {};
      state.map.rooms['9,9'] = { room, doors: [0], entered: true, safe: true, used: true, enemies: [], act: 1 };
      expect(has(state, room)).toBe(false);
      // In every act again.
      state.act = 2;
      expect(has(state, room)).toBe(true);
      state.act = 1;
      // Those in nests do not count.
      state.map.rooms['9,9']!.nest = 0;
      expect(has(state, room)).toBe(true);
    }
  });
});

describe('ways on', () => {
  const room = (doors: Dir[], more: Partial<MapRoom> = {}): MapRoom => ({ room: 'nave', doors, entered: true, safe: true, used: true, enemies: [], ...more });
  /** Only these rooms, with the player in the last one. */
  function only(rooms: Record<CellKey, MapRoom>): GameState {
    const state = FIXTURES.newRun();
    Object.assign(state.map, { rooms, ground: {}, tiles: {}, nests: [], player: Object.keys(rooms).at(-1)! });
    return state;
  }
  const broken = (state: GameState) => {
    const events: GameEvent[] = [];
    breakWall({ state, events, cfg });
    return events;
  };

  it('are doors, new rooms and rooms still to win, but never a miniboss', () => {
    const state = only({
      '0,0': room([0, 1, 3]),
      '0,-1': room([2], { entered: false }),
      '-1,0': room([1], { safe: false, room: 'monsterRoom' }),
      '1,0': room([0, 1, 2, 3]),
      '1,-1': room([2], { entered: false, safe: false, room: 'minibossSanctum' }),
      '5,5': room([0]),
    });
    state.map.player = '0,0';
    expect(waysOn(state)).toEqual([
      { kind: 'door', cell: '1,0', dir: 1 }, { kind: 'door', cell: '1,0', dir: 2 }, { kind: 'room', cell: '0,-1' }, { kind: 'room', cell: '-1,0' },
    ]);
    expect(broken(state)).toEqual([]);
  });

  it('break open where the player is, if there are none', () => {
    const state = only({ '4,0': room([1]), '5,0': room([3]) });
    const [event] = broken(state);
    expect(event).toMatchObject({ type: 'wallBroke', cell: '5,0' });
    expect(waysOn(state)).toEqual([{ kind: 'door', cell: '5,0', dir: (event as { dir: Dir }).dir }]);
  });

  it('break open when only a miniboss is left', () => {
    const state = only({ '5,-1': room([2], { entered: false, safe: false, room: 'minibossSanctum' }), '5,0': room([0]) });
    expect(broken(state)).toHaveLength(1);
  });

});

describe('what the screen may know', () => {
  it('holds no names or enemies in Fog, only types and doors', () => {
    const state = atOpenRoom();
    state.map.ground['0,-4'] = { kind: 'fog' };
    state.map.draws[`${HERE},0`] = { cards: [{ room: 'eliteRoom', doors: [1, 2] }, { room: 'nave', doors: [0, 2] }], redraws: 0 };
    const cards = seenState(state, cfg).map.draws[`${HERE},0`]!.cards;
    expect(cards).toEqual([{ room: null, type: 'threat', doors: [1, 2] }, { room: null, type: 'path', doors: [0, 2] }]);

    const placed = act(state, { type: 'placeRoom', dir: NORTH, card: 0 }).state;
    expect(placed.map.rooms['0,-4']!.enemies).not.toEqual([]);
    const seen = seenState(placed, cfg);
    expect(seen.map.rooms['0,-4']).toEqual({ room: null, type: 'threat', doors: [1, 2], entered: false, safe: false, used: false, enemies: [], act: 1 });
    placed.map.rooms['0,-4']!.entered = true;
    expect(seenState(placed, cfg).map.rooms['0,-4']).toEqual(placed.map.rooms['0,-4']);
  });

  it('holds neither who nor how many are in a nest, until the Bone Oracle shows them', () => {
    const state = stateFor('nest');
    const [cell] = state.map.nests[0]!.cells;
    const inside = state.map.rooms[cell!]!;
    expect(seenState(state, cfg).map.rooms[cell!]).toMatchObject({ room: inside.room, enemies: [] });
    expect(inside.enemies.length).toBeGreaterThan(0);
    state.map.nests[0]!.revealed = true;
    expect(seenState(state, cfg).map.rooms[cell!]).toEqual(inside);
  });

  it('holds no enemies of a built room until the player was inside, and leaves the state as it is', () => {
    const state = atOpenRoom();
    state.map.draws[`${HERE},0`] = { cards: [{ room: 'monsterRoom', doors: [0, 1, 2] }], redraws: 0 };
    const placed = act(state, { type: 'placeRoom', dir: NORTH, card: 0 }).state;
    const before = JSON.stringify(placed);
    expect(placed.map.rooms['0,-4']!.enemies.length).toBeGreaterThan(0);
    expect(seenState(placed, cfg).map.rooms['0,-4']).toMatchObject({ room: 'monsterRoom', enemies: [] });
    expect(JSON.stringify(placed)).toBe(before);
    // After fleeing, the player knows them.
    placed.map.rooms['0,-4']!.entered = true;
    expect(seenState(placed, cfg).map.rooms['0,-4']).toEqual(placed.map.rooms['0,-4']);
  });
});
