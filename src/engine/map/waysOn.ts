import { DIRS, doorStatus, isEmptyCell, neighbor, nextRooms } from '../grid.ts';
import { rngFor } from '../rng.ts';
import type { ActMap, CellKey, GameState, Turn, WayOn } from '../types.ts';

/** The rooms the player can walk through without a fight or a new room, nearest first. */
export function walkable(map: ActMap): CellKey[] {
  const found = new Set([map.player]);
  for (const cell of found) {
    for (const next of nextRooms(map, cell)) if (map.rooms[next]!.entered && map.rooms[next]!.safe) found.add(next);
  }
  return [...found];
}

/** The shortest way to a room, through rooms the player can walk through, without the start. Null if there is none. The last one may be new or hold enemies. */
export function wayThrough(map: ActMap, goal: CellKey): CellKey[] | null {
  if (goal === map.player || !map.rooms[goal]) return null;
  const from = new Map<CellKey, CellKey>([[map.player, map.player]]);
  const waiting = [map.player];
  for (const cell of waiting) {
    for (const next of nextRooms(map, cell)) {
      if (from.has(next)) continue;
      from.set(next, cell);
      if (next === goal) {
        const way = [goal];
        while (from.get(way[0]!) !== map.player) way.unshift(from.get(way[0]!)!);
        return way;
      }
      if (map.rooms[next]!.entered && map.rooms[next]!.safe) waiting.push(next);
    }
  }
  return null;
}

/**
 * Every door that can still be opened, and every room that waits to be entered or won, that the player can walk to.
 * Miniboss Sanctums are left out: nobody has to fight a miniboss.
 */
export function waysOn({ map }: Pick<GameState, 'map'>): WayOn[] {
  const cells = walkable(map);
  const doors = cells.flatMap((cell) => map.rooms[cell]!.doors.filter((dir) => doorStatus(map, cell, dir) === 'unopened').map((dir): WayOn => ({ kind: 'door', cell, dir })));
  const rooms = new Set(cells.flatMap((cell) => nextRooms(map, cell)).filter((cell) => !cells.includes(cell) && map.rooms[cell]!.room !== 'minibossSanctum'));
  return [...doors, ...[...rooms].map((cell): WayOn => ({ kind: 'room', cell }))];
}

/** Doors that can still be opened. */
export const openDoors = (state: Pick<GameState, 'map'>): number => waysOn(state).filter(({ kind }) => kind === 'door').length;

/** If nothing leads on, a wall breaks in the room of the player, or in the nearest one with an empty cell beside it. */
export function breakWall({ state, events }: Turn): void {
  const { map, seed, act } = state;
  if (waysOn(state).length > 0) return;
  const empty = (cell: CellKey) => DIRS.filter((dir) => isEmptyCell(map, neighbor(cell, dir)));
  const cell = walkable(map).find((one) => empty(one).length > 0);
  if (!cell) return;
  const sides = empty(cell);
  // Better not into a hole from which the next room leads nowhere.
  const leading = sides.filter((dir) => empty(neighbor(cell, dir)).length > 0);
  const dir = rngFor(seed, act, 'breach', cell).pick(leading.length > 0 ? leading : sides);
  const room = map.rooms[cell]!;
  room.doors = [...room.doors, dir].sort();
  events.push({ type: 'wallBroke', cell, dir });
}
