/** Outlines of special ground. Cells that touch become one area with one uneven edge, as if drawn by hand. */
import { DIRS, cellKey, neighbor, parseCell, turn } from '../../engine/grid.ts';
import type { Dir } from '../../engine/grid.ts';
import { rngFor } from '../../engine/rng.ts';
import type { CellKey, Ground } from '../../engine/types.ts';
import { CELL } from '../styles/types.ts';

type Point = [number, number];
/** How far the edge stays inside the cells, how much corners are cut, and how uneven the edge is. */
const INSET = 6;
const CUT = 17;
const UNEVEN = 5;

export const elementOf = (ground: Ground) => (ground.kind === 'element' ? ground.element : undefined);

export interface Area { ground: Ground; cells: CellKey[] }

/** Cells of the same ground that touch belong together. */
export function areasOf(ground: Record<CellKey, Ground>): Area[] {
  const left = new Set(Object.keys(ground));
  const areas: Area[] = [];
  for (const first of left) {
    const area: Area = { ground: ground[first]!, cells: [] };
    const waiting = [first];
    left.delete(first);
    while (waiting.length > 0) {
      const cell = waiting.pop()!;
      area.cells.push(cell);
      for (const dir of DIRS) {
        const next = neighbor(cell, dir);
        const other = ground[next];
        if (!other || !left.has(next) || other.kind !== area.ground.kind || elementOf(other) !== elementOf(area.ground)) continue;
        left.delete(next);
        waiting.push(next);
      }
    }
    areas.push(area);
  }
  return areas;
}

/** The corner where the north side starts, then clockwise. */
const CORNER: Record<Dir, Point> = { 0: [0, 0], 1: [1, 0], 2: [1, 1], 3: [0, 1] };
/** Inwards from each side. */
const INWARDS: Record<Dir, Point> = { 0: [0, 1], 1: [-1, 0], 2: [0, -1], 3: [1, 0] };

/** One closed line around an area, and one for each hole in it. In map units, with cells centered on whole steps. */
export function outlineOf(cells: CellKey[]): string {
  const all = new Set(cells);
  const sides = new Set(cells.flatMap((cell) => DIRS.filter((dir) => !all.has(neighbor(cell, dir))).map((dir) => `${cell},${dir}`)));
  let path = '';
  for (const first of sides) {
    // Walk around the area clockwise, with it on the right.
    const loop: { cell: CellKey; dir: Dir }[] = [];
    let [x, y, side] = first.split(',').map(Number) as [number, number, Dir];
    while (sides.delete(`${x},${y},${side}`)) {
      const cell = cellKey(x, y);
      loop.push({ cell, dir: side });
      if (sides.has(`${cell},${turn(side, 1)}`) || !all.has(neighbor(cell, turn(side, 1)))) side = turn(side, 1);
      else {
        const ahead = neighbor(cell, turn(side, 1));
        if (all.has(neighbor(ahead, side))) {
          [x, y] = parseCell(neighbor(ahead, side));
          side = turn(side, 3);
        } else [x, y] = parseCell(ahead);
      }
    }
    path += edgeOf(loop);
  }
  return path;
}

function edgeOf(loop: { cell: CellKey; dir: Dir }[]): string {
  const points: Point[] = [];
  loop.forEach(({ cell, dir }, i) => {
    const before = loop.at(i - 1)!.dir;
    const after = loop[(i + 1) % loop.length]!.dir;
    const [x, y] = parseCell(cell);
    const rng = rngFor('edge', cell, dir);
    const [inX, inY] = INWARDS[dir];
    const [alongX, alongY] = INWARDS[turn(dir, 3)];
    const [cornerX, cornerY] = CORNER[dir];
    /** A place on this side: how far along it, and how far out. */
    const at = (along: number, out: number): Point => [
      (x + cornerX - 0.5) * CELL + inX * (INSET - out) + alongX * along,
      (y + cornerY - 0.5) * CELL + inY * (INSET - out) + alongY * along,
    ];
    const outer = (other: Dir, first: boolean) => other === turn(dir, first ? 3 : 1);
    const start = before === dir ? 0 : outer(before, true) ? INSET + CUT : -INSET + CUT;
    const end = after === dir ? CELL : outer(after, false) ? CELL - INSET - CUT : CELL + INSET - CUT;
    const steps = [0, 0.2, 0.4, 0.6, 0.8, ...(after === dir ? [] : [1])];
    for (const step of steps) points.push(at(start + (end - start) * step, step === 0 || step === 1 ? 0 : (rng.next() - 0.5) * UNEVEN));
  });
  return `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
}
