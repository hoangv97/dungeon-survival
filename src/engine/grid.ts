import type { ActMap, CellKey, DoorKey } from './types.ts';

/** 0 north, 1 east, 2 south, 3 west. */
export type Dir = 0 | 1 | 2 | 3;
export const DIRS: readonly Dir[] = [0, 1, 2, 3];
export const THRESHOLD: CellKey = '0,0';

const STEP: Record<Dir, [number, number]> = { 0: [0, -1], 1: [1, 0], 2: [0, 1], 3: [-1, 0] };

export const turn = (dir: Dir, quarterTurns: number) => ((dir + quarterTurns) % 4) as Dir;
export const opposite = (dir: Dir) => turn(dir, 2);

export const cellKey = (x: number, y: number): CellKey => `${x},${y}`;
export function parseCell(cell: CellKey): [number, number] {
  const [x, y] = cell.split(',').map(Number);
  return [x!, y!];
}
/** Neighbors never change, and are looked up very often, so each cell's four are remembered. */
const neighbors = new Map<CellKey, CellKey[]>();
export function neighbor(cell: CellKey, dir: Dir): CellKey {
  let around = neighbors.get(cell);
  if (!around) {
    const [x, y] = parseCell(cell);
    around = DIRS.map((side) => cellKey(x + STEP[side][0], y + STEP[side][1]));
    neighbors.set(cell, around);
  }
  return around[dir]!;
}

export function stepsBetween(a: CellKey, b: CellKey): number {
  const [ax, ay] = parseCell(a);
  const [bx, by] = parseCell(b);
  return Math.abs(ax - bx) + Math.abs(ay - by);
}
/** Steps along the grid from where the act began. */
export const distance = (cell: CellKey, center: CellKey = THRESHOLD) => stepsBetween(cell, center);

export const doorKey = (cell: CellKey, dir: Dir): DoorKey => `${cell},${dir}`;

/** A room can be built here. */
export const isEmptyCell = (map: ActMap, cell: CellKey) => !map.rooms[cell] && map.ground[cell]?.kind !== 'collapse';

/** open: leads into a room with a door facing back. unopened: leads to an empty cell. blocked: a wall or Collapse. */
export type DoorStatus = 'open' | 'unopened' | 'blocked';

/** What lies beyond a door on this side of this cell. */
export function doorStatus(map: ActMap, cell: CellKey, dir: Dir): DoorStatus {
  const next = neighbor(cell, dir);
  const room = map.rooms[next];
  if (!room) return isEmptyCell(map, next) ? 'unopened' : 'blocked';
  return room.doors.includes(opposite(dir)) ? 'open' : 'blocked';
}

/** Rooms one step away through an open passage. */
export const nextRooms = (map: ActMap, cell: CellKey): CellKey[] =>
  (map.rooms[cell]?.doors ?? []).filter((dir) => doorStatus(map, cell, dir) === 'open').map((dir) => neighbor(cell, dir));

/** Every different way to turn a set of doors. */
export function turns(doors: Dir[]): Dir[][] {
  const seen = new Map<string, Dir[]>();
  for (const quarter of DIRS) {
    const turned = doors.map((dir) => turn(dir, quarter)).sort();
    seen.set(turned.join(), turned);
  }
  return [...seen.values()];
}

export type Shape = 'end' | 'straight' | 'bend' | 'tee' | 'cross';
export const SHAPE_TURNS: Record<Shape, Dir[][]> = {
  end: turns([0]),
  straight: turns([0, 2]),
  bend: turns([0, 1]),
  tee: turns([0, 1, 2]),
  cross: turns([0, 1, 2, 3]),
};
