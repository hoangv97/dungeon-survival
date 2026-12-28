/** Building blocks shared by the art styles. */
import type { ComponentChildren } from 'preact';
import { useId } from 'preact/hooks';
import { rngFor } from '../../engine/rng.ts';
import type { BossId, Dir, Element, HitKind, TimingResult } from '../../engine/types.ts';
import type { ArtStyle, ColorName, LayerLook, LayerName } from './types.ts';

// ------------------------------------------------------------- Palettes
// Functions with one argument for each color, so a missing one fails the build.

export const colors = (
  dark: string, panel: string, raised: string, line: string, text: string, soft: string,
  accent: string, danger: string, hp: string, mp: string, energy: string, gold: string,
): Record<ColorName, string> => ({ void: dark, panel, raised, line, text, soft, accent, danger, hp, mp, energy, gold });
export const elements = (fire: string, ice: string, lightning: string, poison: string, arcane: string, light: string, dark: string): Record<Element, string> =>
  ({ fire, ice, lightning, poison, arcane, light, dark });

/** Rooms in the colors of the style. */
export const ROOM_TINTS: ArtStyle['rooms'] = {
  path: 'var(--soft)', threat: 'var(--danger)', haven: 'var(--poison)', arsenal: 'var(--accent)',
  market: 'var(--gold)', fate: 'var(--arcane)', rite: 'var(--dark)', omen: 'var(--mp)',
};
export const oneTint = (color: string): ArtStyle['rooms'] =>
  ({ path: color, threat: color, haven: color, arsenal: color, market: color, fate: color, rite: color, omen: color });

/** A CSS color mixed with another. */
export const mix = (color: string, share: number, other = 'black') => `color-mix(in srgb, ${color} ${Math.round(share * 100)}%, ${other})`;

export const FONTS = {
  gothic: { title: "Grenze, 'Alegreya Sans', serif", text: "'Alegreya Sans', system-ui, sans-serif" },
  plain: { title: "'Alegreya Sans', system-ui, sans-serif", text: "'Alegreya Sans', system-ui, sans-serif" },
};

/** Quick, Heavy and Sweep always have these shapes, so they are the same to learn in every style. */
export const hits = (quick: string, heavy: string, sweep: string): ArtStyle['hits'] =>
  ({ quick: { color: quick, shape: 'circle' }, heavy: { color: heavy, shape: 'diamond' }, sweep: { color: sweep, shape: 'bar' } });

/** Element symbols filled with their own color. */
export const elementLook = (edge: string): Record<LayerName, LayerLook> => ({
  shape: { fill: 'var(--tint, var(--text))', stroke: edge, strokeWidth: 1.4 },
  inside: { fill: edge, stroke: 'none', strokeWidth: 0 },
  detail: { fill: 'none', stroke: edge, strokeWidth: 1.8 },
  light: { fill: '#ffffff', stroke: edge, strokeWidth: 0.7 },
});

// ------------------------------------------------------------- Geometry

export type Point = [number, number];
const n = (value: number) => Number(value.toFixed(2));
export const pathOf = (points: Point[], closed = true) => `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}${closed ? 'Z' : ''}`;
export const onCircle = (r: number, angle: number, x = 0, y = 0): Point => [x + Math.sin(angle) * r, y - Math.cos(angle) * r];
export const TURN = Math.PI * 2;
export const ALL_DIRS: Dir[] = [0, 1, 2, 3];
export const turned = (dir: Dir) => `rotate(${dir * 90})`;

/** Straight walls around 0,0 with a gap at each door. "half" is half the width of the room. */
export function wallsOf(doors: Dir[], half: number, gap: number): string {
  return ALL_DIRS.map((dir) => {
    const turn = ([x, y]: Point): Point => (dir === 0 ? [x, y] : dir === 1 ? [-y, x] : dir === 2 ? [-x, -y] : [y, -x]);
    const from = (points: Point[]) => pathOf(points.map(turn), false);
    return doors.includes(dir) ? from([[-half, -half], [-gap, -half]]) + from([[gap, -half], [half, -half]]) : from([[-half, -half], [half, -half]]);
  }).join('');
}

/** One side of a room with an uneven, hand-drawn wall, on the north. "gap" is half a door, or 0 without one. */
export function inkWall(name: string, half: number, gap: number, uneven: number): string {
  const rng = rngFor('wall', name);
  const stroke = (from: number, to: number) => {
    const steps = Math.max(2, Math.round((to - from) / 14));
    const long = (to - from) / steps;
    const off = (size: number) => (rng.next() - 0.5) * 2 * size;
    return `M${from} ${-half}` + times(steps, (i) => `Q${n(from + long * (i + 0.5))} ${n(-half + off(uneven * 1.6))} ${n(from + long * (i + 1))} ${n(-half + (i === steps - 1 ? 0 : off(uneven)))}`).join('');
  };
  return gap ? stroke(-half, -gap) + stroke(gap, half) : stroke(-half, half);
}

/** A line that looks cut by hand. The same name always gives the same line. */
export function rough(name: string, points: Point[], amount: number, steps = 6): string {
  const rng = rngFor('rough', name);
  const all: Point[] = [];
  points.forEach(([x, y], i) => {
    const [toX, toY] = points[(i + 1) % points.length]!;
    for (let step = 0; step < steps; step++) {
      const share = step / steps;
      all.push([x + (toX - x) * share + (rng.next() - 0.5) * amount, y + (toY - y) * share + (rng.next() - 0.5) * amount]);
    }
  });
  return pathOf(all);
}
export const square = (half: number): Point[] => [[-half, -half], [half, -half], [half, half], [-half, half]];

/** Breaks a rectangle into pieces: each holds everything nearest to its own point. */
function shatter(name: string, count: number, left: number, top: number, width: number, height: number): { points: Point[]; center: Point }[] {
  const rng = rngFor('shards', name);
  const seeds: Point[] = [];
  // Points with some distance, so no piece is tiny.
  for (let tries = 0; seeds.length < count && tries < count * 60; tries++) {
    const one: Point = [left + rng.next() * width, top + rng.next() * height];
    const apart = Math.sqrt((width * height) / count) * (tries < count * 30 ? 0.75 : 0.45);
    if (seeds.every(([x, y]) => Math.hypot(x - one[0], y - one[1]) > apart)) seeds.push(one);
  }
  return seeds.map((center) => {
    let points: Point[] = [[left, top], [left + width, top], [left + width, top + height], [left, top + height]];
    for (const other of seeds) {
      if (other === center) continue;
      const nearer = ([x, y]: Point) => (x - (center[0] + other[0]) / 2) * (other[0] - center[0]) + (y - (center[1] + other[1]) / 2) * (other[1] - center[1]);
      points = points.flatMap((point, i) => {
        const next = points[(i + 1) % points.length]!;
        const [a, b] = [nearer(point), nearer(next)];
        const cut: Point[] = a * b < 0 ? [[point[0] + ((next[0] - point[0]) * a) / (a - b), point[1] + ((next[1] - point[1]) * a) / (a - b)]] : [];
        return a <= 0 ? [point, ...cut] : cut;
      });
    }
    return { points, center };
  });
}

export interface Shard { path: string; center: Point; lost: boolean }
const cache = new Map<string, Omit<Shard, 'lost'>[]>();
/** The pieces of a boss picture (64 units wide, with some space around it). As HP falls they are lost one by one, always in the same order. */
export function shardsOf(boss: BossId, share: number, count: number): Shard[] {
  const key = `${boss}/${count}`;
  if (!cache.has(key)) cache.set(key, shatter(key, count, -4, -6, 72, 74).map(({ points, center }) => ({ path: pathOf(points), center })));
  const all = cache.get(key)!;
  const left = Math.ceil(all.length * Math.min(1, Math.max(0, share)));
  return all.map((shard, i) => ({ ...shard, lost: i >= left }));
}
export const joined = (shards: Shard[]) => shards.map(({ path }) => path).join('');

/** Shows its children only inside a path. */
export function Clip({ path, children, transform, opacity }: { path: string; children: ComponentChildren; transform?: string; opacity?: number }) {
  const id = useId();
  return (
    <g transform={transform} opacity={opacity}>
      <clipPath id={id}><path d={path || 'M0 0'} /></clipPath>
      <g clip-path={`url(#${id})`}>{children}</g>
    </g>
  );
}
export function BossFrame({ size, tint, children }: { size: number; tint?: string; children: ComponentChildren }) {
  return (
    <svg class="boss-picture" width={size} height={size} viewBox="-6 -8 76 78" aria-hidden="true" style={tint ? { '--tint': tint } : undefined}>
      {children}
    </svg>
  );
}

/** Countdown pictures share a box from -50 to 50. */
export const Dial = ({ size = 40, children }: { size?: number; children: ComponentChildren }) => (
  <svg class="countdown" width={size} height={size} viewBox="-52 -52 104 104" aria-hidden="true">{children}</svg>
);
export const times = <T,>(count: number, make: (i: number) => T): T[] => Array.from({ length: Math.max(0, count) }, (_, i) => make(i));

/** A petal of a round window, from one radius to another. */
export function petal(i: number, total: number, from: number, to: number, space = 0.12): string {
  const [a, b] = [((i + space / 2) / total) * TURN, ((i + 1 - space / 2) / total) * TURN];
  const mid = (a + b) / 2;
  const [p1, p2, p3, p4, tip] = [onCircle(from, a), onCircle(to * 0.86, a), onCircle(to * 0.86, b), onCircle(from, b), onCircle(to * 1.08, mid)];
  return `M${n(p1[0])} ${n(p1[1])}L${n(p2[0])} ${n(p2[1])}Q${n(tip[0])} ${n(tip[1])} ${n(p3[0])} ${n(p3[1])}L${n(p4[0])} ${n(p4[1])}Z`;
}

// ------------------------------------------------------- Doors and hits

/** A door that can be opened, drawn on the north side and turned. */
export const doorAt = (dir: Dir, children: ComponentChildren) => <g class="door-open" transform={turned(dir)}>{children}</g>;

const BURSTS: Record<HitKind, (r: number) => string> = {
  quick: (r) => times(8, (i) => pathOf([onCircle(r * 0.35, (i / 8) * TURN - 0.3), onCircle(r, (i / 8) * TURN), onCircle(r * 0.35, (i / 8) * TURN + 0.3)])).join(''),
  heavy: (r) => pathOf(times(4, (i) => onCircle(r * 0.8, (i / 4) * TURN))) + times(8, (i) => pathOf([onCircle(r * 0.9, (i / 8) * TURN + 0.3), onCircle(r * 1.1, (i / 8) * TURN + 0.4), onCircle(r * 0.95, (i / 8) * TURN + 0.5)])).join(''),
  sweep: (r) => `M${-r} ${r * 0.35}Q0 ${-r * 1.4} ${r} ${r * 0.35}Q0 ${-r * 0.4} ${-r} ${r * 0.35}Z`,
};
export interface BurstLook { perfect: string; good: string; miss: string; edge: string; line?: boolean; dash?: string }
/** A hit in the look of a style. The kind sets the shape. A perfect answer has a double ring, a miss a cross. */
export function Burst({ kind, result, look }: { kind: HitKind; result: TimingResult; look: BurstLook }) {
  const color = look[result];
  return (
    <svg class="burst" width="96" height="96" viewBox="-50 -50 100 100" aria-hidden="true" stroke-linejoin="round">
      <path d={BURSTS[kind](result === 'perfect' ? 38 : 28)} style={{ fill: look.line ? 'none' : color, stroke: look.line ? color : look.edge }} stroke-width={look.line ? 3 : 5} paint-order="stroke" stroke-dasharray={look.dash} />
      {result === 'perfect' && <><circle r="42" fill="none" style={{ stroke: color }} stroke-width="3" stroke-dasharray={look.dash} /><circle r="47" fill="none" style={{ stroke: color }} stroke-width="1.5" /></>}
      {result === 'miss' && <path d="M-34 -34L34 34M34 -34L-34 34" style={{ stroke: color }} stroke-width="5" stroke-linecap="round" />}
    </svg>
  );
}

/** Fills the page behind everything. "background" is CSS. */
export const Backdrop = ({ background, children }: { background: string; children?: ComponentChildren }) => (
  <div class="backdrop" style={{ background }} aria-hidden="true">{children}</div>
);
/** A small SVG as a CSS background that repeats. */
export const tile = (width: number, height: number, inside: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}'>${inside}</svg>`)}")`;
