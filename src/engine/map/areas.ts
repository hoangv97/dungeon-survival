/** Finding places on the map of a new act. */
import { cellKey, DIRS, neighbor } from '../grid.ts';
import type { Rng } from '../rng.ts';
import type { CellKey } from '../types.ts';

/** These lists never change and are needed for every place that is tried, so they are remembered. */
const known = new Map<string, readonly CellKey[]>();

/** Every cell from nearest to farthest steps from the Threshold, always in the same order. */
export function cellsWithin(nearest: number, farthest: number): readonly CellKey[] {
  const name = `${nearest}-${farthest}`;
  const before = known.get(name);
  if (before) return before;
  const cells: CellKey[] = [];
  for (let y = -farthest; y <= farthest; y++) {
    for (let x = -farthest; x <= farthest; x++) {
      const steps = Math.abs(x) + Math.abs(y);
      if (steps >= nearest && steps <= farthest) cells.push(cellKey(x, y));
    }
  }
  known.set(name, cells);
  return cells;
}

export function shuffled<T>(rng: Rng, items: readonly T[]): T[] {
  const left = [...items];
  return items.map(() => left.splice(rng.int(0, left.length - 1), 1)[0]!);
}

/** Touching cells, or null if there is no space for them around this start. */
export function growArea(rng: Rng, size: number, start: CellKey, isFree: (cell: CellKey) => boolean): CellKey[] | null {
  if (!isFree(start)) return null;
  const area = [start];
  while (area.length < size) {
    const around = area.flatMap((cell) => DIRS.map((dir) => neighbor(cell, dir))).filter((cell) => !area.includes(cell) && isFree(cell));
    if (around.length === 0) return null;
    area.push(rng.pick(around));
  }
  return area;
}

/** Every cell that can be reached from this one through open cells. */
export function reachableFrom(start: CellKey, isOpen: (cell: CellKey) => boolean): Set<CellKey> {
  const found = new Set([start]);
  for (const cell of found) {
    for (const dir of DIRS) {
      const next = neighbor(cell, dir);
      if (isOpen(next)) found.add(next);
    }
  }
  return found;
}
