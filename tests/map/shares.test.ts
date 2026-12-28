import { expect, it } from 'vitest';
import { THRESHOLD } from '../../src/engine/grid.ts';
import { ROOMS } from '../../src/engine/ids.ts';
import { drawCards } from '../../src/engine/map/draw.ts';
import type { GameState, RoomId } from '../../src/engine/types.ts';
import { cfgs, stateFor } from './tools.ts';

const cfg = cfgs.normal;

/** A room beside the Threshold with these copies already on the map, and enough open doors that no card must lead on. */
function stateWith(copies: RoomId[]): GameState {
  const state = stateFor('shares');
  const { map } = state;
  map.tiles = {}; map.ground = {}; map.nests = [];
  map.rooms = { [THRESHOLD]: { room: 'threshold', doors: [0, 1, 2, 3], entered: true, safe: true, used: true, enemies: [] } };
  copies.forEach((room, i) => { map.rooms[`50,${i}`] = { room, doors: [1], entered: true, safe: true, used: true, enemies: [] }; });
  return state;
}

/** The first card is drawn by weight alone. Expected shares are calculated here from the tables in the config, not with the code of the game. */
function check(state: GameState, cell: string, zone: 0 | 1 | 2, copies: Partial<Record<RoomId, number>>, never: RoomId[], draws: number): void {
  const events: RoomId[] = ['strangerAtTheDoor', 'crackedMirror', 'sealedCoffin', 'woundedKnight', 'burningLibrary'];
  const weightOf = (room: RoomId) => {
    const placed = copies[room] ?? 0;
    if (never.includes(room) || (events.includes(room) && placed > 0)) return 0;
    const again = room === 'nave' ? 1 : room === 'monsterRoom' ? 0.9 : 0.6;
    return cfg.rooms[room].ratio * cfg.map.zones.factor[cfg.rooms[room].type][zone] * again ** placed;
  };
  const sum = ROOMS.reduce((total, room) => total + weightOf(room), 0);
  const counts = new Map<RoomId, number>();
  for (let i = 0; i < draws; i++) {
    const { room } = drawCards(state, cell, 0, i, cfg)[0]!;
    counts.set(room, (counts.get(room) ?? 0) + 1);
  }
  for (const room of ROOMS) expect(Math.abs((counts.get(room) ?? 0) / draws - weightOf(room) / sum), room).toBeLessThan(0.01);
}

it('gives each room its share near the Threshold: 100,000 draws', () => {
  check(stateWith([]), '1,-1', 0, {}, ['minibossSanctum'], 100_000);
}, 60_000);

it('gives each room its share far away, with copies on the map: 100,000 draws', () => {
  const copies: RoomId[] = ['nave', 'nave', 'nave', 'monsterRoom', 'monsterRoom', 'emberRest', 'emberRest', 'crackedMirror'];
  check(stateWith(copies), '4,-4', 2, { nave: 3, monsterRoom: 2, emberRest: 2, crackedMirror: 1 }, [], 100_000);
}, 60_000);
