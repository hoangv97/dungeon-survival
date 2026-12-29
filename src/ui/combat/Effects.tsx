/** What an element does to someone in a fight, drawn over their figure. Each has its own shapes, so it is clear without color. */
import type { ComponentChildren } from 'preact';
import type { Element } from '../../engine/types.ts';
import { colorOf } from '../describe.ts';
import { drop, flame, form, star } from '../drawings/shapes.ts';

/** The first ones show with 1 stack, the last ones only when it is full. In a box of 100 × 100 around the figure. */
const some = <One,>(all: One[], stacks: number, draw: (one: One, i: number) => ComponentChildren) => all.slice(0, Math.ceil((all.length * stacks) / 3)).map(draw);
const FLAMES = [[30, 98, 34], [66, 99, 40], [48, 100, 30], [14, 97, 26], [84, 97, 30], [50, 92, 46]] as const;
const SHARDS = ['8,100! 11,82! 20,66! 26,80! 24,100!', '74,100! 72,84! 86,60! 92,80! 91,100!', '24,100! 26,88! 34,76! 40,100!', '-2,100! 0,90! 6,84! 11,100!', '56,100! 58,86! 65,72! 71,84! 73,100!', '89,100! 95,82! 102,90! 101,100!'];
const BOLTS = ['18,18 28,34 20,38 32,58', '82,26 70,42 80,48 68,68', '50,6 42,20 54,24 46,40', '10,62 22,70 14,78 26,92', '90,64 78,74 88,80 76,94', '58,52 66,62 56,68 64,84'];
const BUBBLES = [[26, 82, 5], [70, 88, 6.5], [48, 74, 4], [84, 66, 4.5], [14, 62, 3.6], [58, 54, 5]] as const;

const DRAW: Record<Element, (stacks: number) => ComponentChildren> = {
  fire: (stacks) => some([...FLAMES], stacks, ([x, y, height], i) => <g key={i} class="flicker" style={{ '--i': i }}><path class="tint" d={flame(x, y, height)} /><path class="bright" d={flame(x, y - 1, height * 0.5)} /></g>),
  ice: (stacks) => some(SHARDS, stacks, (points, i) => <path key={i} class="glassy" d={form(points)} />),
  lightning: (stacks) => some(BOLTS, stacks, (points, i) => <polyline key={i} class="arc" style={{ '--i': i }} points={points} />),
  poison: (stacks) => some([...BUBBLES], stacks, ([x, y, r], i) => <g key={i} class="rises" style={{ '--i': i }}>{i % 2 ? <path class="tint" d={drop(x, y, r * 3)} /> : <circle class="glassy" cx={x} cy={y} r={r} />}</g>),
  arcane: (stacks) => (
    <g class="turns">
      <ellipse class="ring" cx="50" cy="52" rx="46" ry="46" />
      {some([0, 60, 120, 180, 240, 300], stacks, (angle) => <path key={angle} class="tint" transform={`rotate(${angle} 50 52)`} d="M50 -1L57 11H43Z" />)}
    </g>
  ),
  light: (stacks) => (
    <>
      <rect class="tint soft" x="18" y={28 - stacks} width="64" height={4 + stacks * 3} rx="4" />
      {some([[50, 30, 9], [28, 32, 6], [73, 32, 6], [38, 22, 5], [62, 40, 5], [84, 26, 5]], stacks, ([x, y, r], i) => <path key={i} class="bright flicker" style={{ '--i': i }} d={star(x!, y!, r!, r! / 4, 4)} />)}
    </>
  ),
  dark: (stacks) => (
    <>
      {some([46, 36, 26], stacks, (r) => <ellipse key={r} class="ring" cx="50" cy="8" rx={r} ry={r / 5} />)}
      {some([[20, 24], [80, 20], [10, 46], [90, 50], [30, 8], [70, 4]], stacks, ([x, y], i) => <path key={i} class="tint falls" style={{ '--i': i }} d={drop(x!, y!, 12)} />)}
    </>
  ),
};

/** Flames, ice and so on. The words beside the figure say the same. */
export const ElementOn = ({ element, stacks }: { element: Element; stacks: number }) => (
  <svg class="element-on" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" data-stacks={stacks} style={{ '--tint': colorOf(element) }}>{DRAW[element](stacks)}</svg>
);
/** A block of ice around an enemy that loses its turn. */
export const Frozen = () => (
  <svg class="element-on" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" style={{ '--tint': colorOf('ice') }}>
    <path class="glassy block" d="M20 4L78 0L96 24L92 98L10 100L2 34Z" /><path class="shine" d="M22 12L38 9L18 58L10 50ZM76 18L84 26L60 82L54 78Z" />
  </svg>
);
/** A blindfold of light. */
export const Blind = () => (
  <svg class="element-on" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" style={{ '--tint': colorOf('light') }}>
    <path class="bright" d="M12 22Q50 32 88 22L90 38Q50 48 10 38Z" /><path class="tint" d="M12 28Q50 38 88 28L88 32Q50 42 12 32Z" />
  </svg>
);

/** Filled and empty dots. */
export const Stacks = ({ stacks, max }: { stacks: number; max: number }) => (
  <span class="stacks" aria-hidden="true">{Array.from({ length: max }, (_, i) => <i key={i} class={i < stacks ? 'on' : undefined} />)}</span>
);
