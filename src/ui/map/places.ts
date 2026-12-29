/** What the player knows about a place on the map. Works only with SeenState, so nothing hidden can be said. */
import { nameOf } from '../../../config/text/index.ts';
import type { Texts } from '../../../config/text/index.ts';
import { DIRS, doorKey, doorStatus, neighbor, parseCell } from '../../engine/grid.ts';
import type { DoorStatus } from '../../engine/grid.ts';
import { wayThrough } from '../../engine/map/waysOn.ts';
import type { SeenMap } from '../../engine/map/seenState.ts';
import type { ActMap, CellKey, Dir, Ground } from '../../engine/types.ts';

export const statusOf = (map: SeenMap, dir: Dir): DoorStatus | null =>
  (map.rooms[map.player]!.doors.includes(dir) ? doorStatus(map as unknown as ActMap, map.player, dir) : null);

/** The side of the hero's room where this place is, or undefined if it is not next to it. */
export const sideOf = (map: SeenMap, cell: CellKey): Dir | undefined => DIRS.find((dir) => neighbor(map.player, dir) === cell);

export type Way = { kind: 'door'; dir: Dir } | { kind: 'room'; way: CellKey[] };
function findWay(map: SeenMap, cell: CellKey): Way | null {
  const dir = sideOf(map, cell);
  if (dir !== undefined && statusOf(map, dir) === 'unopened') return { kind: 'door', dir };
  const way = wayThrough(map as unknown as ActMap, cell);
  return way && { kind: 'room', way };
}

/** Asked for every place each time something is drawn, and always the same for one state of the map. */
const found = new WeakMap<SeenMap, Map<CellKey, Way | null>>();
/** How this place can be used from here: a door to open, a room to walk to and through which others, or null. */
export function wayTo(map: SeenMap, cell: CellKey): Way | null {
  let known = found.get(map);
  if (!known) found.set(map, known = new Map());
  let way = known.get(cell);
  if (way === undefined) known.set(cell, way = findWay(map, cell));
  return way;
}

export const cardsAt = (map: SeenMap, dir: Dir) => map.draws[doorKey(map.player, dir)];

export const groundName = (t: Texts, ground: Ground): string =>
  (ground.kind === 'element' ? `${t.common.ground.element}: ${t.common.element[ground.element]}` : t.common.ground[ground.kind]);

export function placeName(t: Texts, map: SeenMap, cell: CellKey): string {
  const room = map.rooms[cell];
  if (room) return room.room ? nameOf(t.rooms.room, room.room) : `${t.common.ground.fog}: ${t.rooms.type[room.type!]}`;
  const tile = map.tiles[cell];
  const ground = map.ground[cell];
  return tile ? t.common.tile[tile.kind] : ground ? groundName(t, ground) : t.map.empty;
}

/** For screen readers: what is there, and where. */
export function placeLabel(t: Texts, map: SeenMap, cell: CellKey): string {
  const [[x, y], [hereX, hereY]] = [parseCell(cell), parseCell(map.player)];
  const room = map.rooms[cell];
  const way = wayTo(map, cell);
  return [
    placeName(t, map, cell),
    cell === map.player ? t.map.here : t.map.where(x - hereX, y - hereY),
    room && cell !== map.player && (room.entered ? t.map.visited : t.map.newRoom),
    way?.kind === 'door' && t.map.openDoor,
  ].filter(Boolean).join('. ');
}

export const sidesOf = (t: Texts, doors: Dir[]) => t.map.doors(doors.map((dir) => t.map.dir[dir]!).join(', '));
