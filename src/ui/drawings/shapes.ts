/** Small helpers that write SVG paths. Points are "x,y x,y" in a box of 64 × 64. The middle line is x = 32. */
type Point = [number, number];
const n = (value: number) => Number(value.toFixed(2));
const ROUND = 2.2;

const sharp = (points: Point[], closed: boolean) => `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}${closed ? 'Z' : ''}`;
/** Straight sides with slightly rounded corners, so nothing looks cut out with a knife. */
function straight(points: Point[], closed: boolean): string {
  const count = points.length;
  if (count < 3) return sharp(points, closed);
  const near = ([x, y]: Point, [toX, toY]: Point): Point => {
    const long = Math.hypot(toX - x, toY - y) || 1;
    const share = Math.min(ROUND, long * 0.4) / long;
    return [x + (toX - x) * share, y + (toY - y) * share];
  };
  const parts = points.map((point, i) => {
    if (!closed && (i === 0 || i === count - 1)) return `${n(point[0])} ${n(point[1])}`;
    const [from, to] = [near(point, points[(i + count - 1) % count]!), near(point, points[(i + 1) % count]!)];
    return `${n(from[0])} ${n(from[1])}Q${n(point[0])} ${n(point[1])} ${n(to[0])} ${n(to[1])}`;
  });
  return `M${parts.join('L')}${closed ? 'Z' : ''}`;
}

export const circle = (x: number, y: number, r: number) => `M${n(x - r)} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
export const oval = (x: number, y: number, rx: number, ry: number) => `M${n(x - rx)} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
export function star(x: number, y: number, outer: number, inner: number, points: number, turn = 0): string {
  return straight(Array.from({ length: points * 2 }, (_, i): Point => {
    const angle = ((i / points) * Math.PI) - Math.PI / 2 + turn;
    const r = i % 2 === 0 ? outer : inner;
    return [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
  }), true);
}
export function rays(x: number, y: number, from: number, to: number, count: number, turn = 0): string {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + turn;
    return `M${n(x + Math.cos(angle) * from)} ${n(y + Math.sin(angle) * from)}L${n(x + Math.cos(angle) * to)} ${n(y + Math.sin(angle) * to)}`;
  }).join('');
}
/** A flame of this height that stands on y. */
export const flame = (x: number, y: number, height: number) => {
  const h = height;
  return `M${x} ${n(y - h)}C${n(x + h * 0.12)} ${n(y - h * 0.7)} ${n(x + h * 0.42)} ${n(y - h * 0.55)} ${n(x + h * 0.34)} ${n(y - h * 0.22)}C${n(x + h * 0.28)} ${n(y - h * 0.02)} ${n(x + h * 0.12)} ${y} ${x} ${y}C${n(x - h * 0.2)} ${y} ${n(x - h * 0.36)} ${n(y - h * 0.14)} ${n(x - h * 0.33)} ${n(y - h * 0.36)}C${n(x - h * 0.3)} ${n(y - h * 0.55)} ${n(x - h * 0.05)} ${n(y - h * 0.62)} ${x} ${n(y - h)}Z`;
};
export const drop = (x: number, y: number, height: number) => {
  const h = height;
  return `M${x} ${n(y - h)}C${n(x + h * 0.1)} ${n(y - h * 0.7)} ${n(x + h * 0.36)} ${n(y - h * 0.5)} ${n(x + h * 0.36)} ${n(y - h * 0.32)}A${n(h * 0.36)} ${n(h * 0.34)} 0 0 1 ${n(x - h * 0.36)} ${n(y - h * 0.32)}C${n(x - h * 0.36)} ${n(y - h * 0.5)} ${n(x - h * 0.1)} ${n(y - h * 0.7)} ${x} ${n(y - h)}Z`;
};

/*
 * Soft forms, for figures and rooms. A point is "x,y". All points are smooth, but "x,y!" is a sharp one.
 */
interface Spot { x: number; y: number; sharp: boolean }
const spots = (points: string): Spot[] => points.trim().split(/\s+/).map((one) => {
  const [x, y] = one.replace('!', '').split(',').map(Number) as Point;
  return { x, y, sharp: one.endsWith('!') };
});
const mirrored = (list: Spot[]) => list.map((spot) => ({ ...spot, x: 64 - spot.x }));

/** The curves through all spots, without the first M. */
function curves(list: Spot[], closed: boolean): string {
  const count = list.length;
  const at = (i: number) => (closed ? list[(i + count) % count]! : list[Math.min(count - 1, Math.max(0, i))]!);
  let path = '';
  for (let i = 0; i < (closed ? count : count - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const long = Math.hypot(c.x - b.x, c.y - b.y) * 0.36;
    const handle = (from: Spot, to: Spot, spot: Spot, straightTo: Spot, way: 1 | -1) => {
      const [x, y] = spot.sharp ? [(straightTo.x - spot.x) * way, (straightTo.y - spot.y) * way] : [to.x - from.x, to.y - from.y];
      const size = Math.hypot(x, y) || 1;
      return `${n(spot.x + (x / size) * long * way)} ${n(spot.y + (y / size) * long * way)}`;
    };
    path += `C${handle(a, c, b, c, 1)} ${handle(b, d, c, b, -1)} ${n(c.x)} ${n(c.y)}`;
  }
  return path;
}
const smooth = (list: Spot[], closed: boolean) => `M${n(list[0]!.x)} ${n(list[0]!.y)}${curves(list, closed)}${closed ? 'Z' : ''}`;

export const form = (points: string) => smooth(spots(points), true);
/** The right half from top to bottom, and its mirror image, as one form. */
export const sym = (points: string) => {
  const right = spots(points);
  return smooth([...right, ...mirrored(right).reverse().filter(({ x }) => x !== 32)], true);
};
/** As given, and mirrored. */
export const duo = (points: string) => form(points) + smooth(mirrored(spots(points)), true);
export const curve = (points: string) => smooth(spots(points), false);
export const duoCurve = (points: string) => curve(points) + smooth(mirrored(spots(points)), false);

/** A ribbon along a soft line: horns, tails, arms, hair, blades. "widths" are spread evenly along it. */
function along(list: Spot[], widths: number[]): string {
  const STEPS = 5;
  const line: Point[] = [];
  const at = (i: number) => list[Math.min(list.length - 1, Math.max(0, i))]!;
  for (let i = 0; i < list.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let step = 0; step < STEPS; step++) {
      const t = step / STEPS;
      const mix = (p: number, q: number, r: number, s: number) =>
        0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t * t * t);
      line.push([mix(a.x, b.x, c.x, d.x), mix(a.y, b.y, c.y, d.y)]);
    }
  }
  const last = list.at(-1)!;
  line.push([last.x, last.y]);
  const side = (way: 1 | -1): Spot[] => line.map(([x, y], i) => {
    const [from, to] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const size = Math.hypot(dx, dy) || 1;
    const place = (i / (line.length - 1)) * (widths.length - 1);
    const [low, share] = [Math.floor(place), place - Math.floor(place)];
    const eased = share * share * (3 - 2 * share);
    const half = ((widths[low]! * (1 - eased) + (widths[low + 1] ?? widths[low]!) * eased) / 2) * way;
    return { x: x - (dy / size) * half, y: y + (dx / size) * half, sharp: false };
  });
  const [left, right] = [side(1), side(-1).reverse()];
  const cap = (width: number, to: Spot) => (width > 0.6 ? `A${n(width / 2)} ${n(width / 2)} 0 0 0 ${n(to.x)} ${n(to.y)}` : `L${n(to.x)} ${n(to.y)}`);
  return `${smooth(left, false)}${cap(widths.at(-1)!, right[0]!)}${curves(right, false)}${cap(widths[0]!, left[0]!)}Z`;
}
export const ribbon = (points: string, ...widths: number[]) => along(spots(points), widths);
export const duoRibbon = (points: string, ...widths: number[]) => ribbon(points, ...widths) + along(mirrored(spots(points)), widths);
export const duoOval = (x: number, y: number, rx: number, ry = rx) => oval(x, y, rx, ry) + oval(n(64 - x), y, rx, ry);
