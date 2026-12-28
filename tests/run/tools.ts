import { expect } from 'vitest';
import { neighbor, nextRooms, THRESHOLD } from '../../src/engine/grid.ts';
import { applyAction } from '../../src/engine/reducer.ts';
import type { Action, CellKey, Config, Dir, GameEvent, GameState, MapRoom, RoomId } from '../../src/engine/types.ts';
import { problemsInState } from '../../src/engine/validate.ts';
import { cfgs, stateFor } from '../map/tools.ts';

export const cfg = cfgs.normal;
export const typesOf = (events: GameEvent[]) => events.map(({ type }) => type);

/** A run that goes on with every action. */
export class TestRun {
  state: GameState;
  cfg: Config;
  events: GameEvent[] = [];
  constructor(state: GameState, own: Config = cfg) {
    this.state = state;
    this.cfg = own;
  }

  /** Must be possible, and leave a valid state. */
  act(action: Action): GameEvent[] {
    const result = applyAction(this.state, action, this.cfg);
    expect(result.refusal, JSON.stringify(action)).toBeUndefined();
    this.state = result.state;
    this.events.push(...result.events);
    expect(problemsInState(this.state, this.cfg), JSON.stringify(action)).toEqual([]);
    return result.events;
  }
  refused(action: Action) { return applyAction(this.state, action, this.cfg).refusal; }
  enter(cell: CellKey) { return this.act({ type: 'enterRoom', cell }); }

  /** Wins the current fight with one shot. */
  win(): GameEvent[] {
    for (const enemy of this.state.fight!.enemies) Object.assign(enemy, { hp: enemy.key === 0 ? 1 : 0, shields: 0 });
    this.state.mp = Math.max(this.state.mp, 1);
    return this.act({ type: 'shoot', target: 0 });
  }
  /** Leaves all loot, without the gold for refusing. */
  refuseLoot() {
    while (this.state.offer || this.state.replacing || this.state.moreOffers.length > 0) {
      Object.assign(this.state, { offer: null, replacing: null, moreOffers: [], phase: 'map' });
    }
  }
  get room() { return this.state.map.rooms[this.state.map.player]!; }
}

const plain = (room: RoomId, doors: Dir[], more: Partial<MapRoom> = {}): MapRoom => ({ room, doors, entered: false, safe: true, used: false, enemies: [], ...more });

/**
 * A long row of rooms to the east, at y = 0, with the player at the start of it. Naves unless told otherwise.
 * One more door in the first room keeps walls from breaking.
 */
export function row(rooms: RoomId[] = [], own: Config = cfg, act = 1): TestRun {
  const state = stateFor('row', act, 'normal', own);
  Object.assign(state.map, { rooms: { [THRESHOLD]: plain('threshold' as RoomId, [0, 1], { entered: true, used: true }) }, tiles: {}, ground: {}, nests: [], draws: {} });
  let cell = THRESHOLD;
  for (let i = 0; i < 24; i++) {
    cell = neighbor(cell, 1);
    const room = rooms[i] ?? 'nave';
    const threat = own.rooms[room].type === 'threat';
    state.map.rooms[cell] = plain(room, [1, 3], threat ? { safe: false, enemies: [{ id: 'slowHusk', element: 'ice', rank: act, hpTimes: 1 }] } : {});
  }
  return new TestRun(state, own);
}
export const at = (x: number): CellKey => `${x},0`;

export const around = ({ state }: TestRun) => nextRooms(state.map, state.map.player);
