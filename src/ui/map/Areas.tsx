import { useId } from 'preact/hooks';
import { parseCell } from '../../engine/grid.ts';
import type { CellKey, Ground, GroundKind } from '../../engine/types.ts';
import { Drawing } from '../drawings/index.tsx';
import { drop } from '../drawings/shapes.ts';
import { useStyle } from '../styles/index.tsx';
import { CELL } from '../styles/types.ts';
import { areasOf, elementOf, outlineOf } from './outlines.ts';

/** Where the 3 signs of a cell stand. */
const SPOTS: [number, number][] = [[-30, -20], [22, -32], [8, 26]];
const HOURGLASS = 'M-10 -14H10M-10 14H10M-8 -14Q-8 -4 0 0Q8 4 8 14M8 -14Q8 -4 0 0Q-8 4 -8 14';
const CRACKS = 'M-40 -14L-16 -28L8 -13L38 -26M8 -13L0 16L-26 32M0 16L30 28';
const RUBBLE = 'M20 -2l-7 12M28 2l-7 12M36 6l-7 12M-34 4l-7 12M-26 8l-7 12M-18 12l-7 12M-4 34l-7 12M4 38l-7 12';
const WAVES = [-42, -14, 14, 42].map((y) => `M-64 ${y}q16 -12 32 0t32 0t32 0t32 0`).join('');

/** Signs of a kind of ground, so that color is never the only difference. */
function Signs({ ground }: { ground: Ground }) {
  const { kind } = ground;
  const element = elementOf(ground);
  if (kind === 'collapse') return <path d={CRACKS + RUBBLE} />;
  if (kind === 'fog') return <path d={WAVES} />;
  return (
    <>
      {SPOTS.map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          {element ? <Drawing id={`element-${element}`} x={-14} y={-14} size={28} tint={`var(--${element})`} /> : <path d={kind === 'blood' ? drop(0, 14, 28) : HOURGLASS} class={kind} />}
        </g>
      ))}
    </>
  );
}

const colorOf = (ground: Ground, look: Record<GroundKind, { edge: string }>) => (ground.kind === 'element' ? `var(--${ground.element})` : look[ground.kind].edge);

/** All special ground. "covered" cells have a room or a tile, so their signs are left out. */
export function Areas({ ground, covered }: { ground: Record<CellKey, Ground>; covered: (cell: CellKey) => boolean }) {
  const look = useStyle().ground;
  const id = useId();
  return (
    <g class="areas">
      {areasOf(ground).map(({ ground: one, cells }, i) => {
        const outline = outlineOf(cells);
        const color = colorOf(one, look);
        const { fill, dash } = look[one.kind];
        return (
          <g key={cells[0]} fill="none" stroke-linecap="round" stroke-linejoin="round" style={{ stroke: color, '--area': color }}>
            <clipPath id={`${id}-${i}`}><path d={outline} clip-rule="evenodd" /></clipPath>
            <path d={outline} fill-rule="evenodd" style={{ fill, stroke: 'none' }} />
            {one.kind === 'element' && <path d={outline} fill-rule="evenodd" style={{ fill: color, stroke: 'none' }} opacity="0.16" />}
            <g clip-path={`url(#${id}-${i})`} stroke-width="2.5" opacity="0.75">
              {cells.filter((cell) => !covered(cell)).map((cell) => {
                const [x, y] = parseCell(cell);
                return <g key={cell} transform={`translate(${x * CELL} ${y * CELL})`}><Signs ground={one} /></g>;
              })}
            </g>
            <path d={outline} stroke-width="3" stroke-dasharray={dash} />
          </g>
        );
      })}
    </g>
  );
}

/** A small sign in the corner of a room that stands on special ground. */
export function GroundSign({ ground }: { ground: Ground }) {
  const { kind } = ground;
  const element = elementOf(ground);
  const look = useStyle().ground;
  const color = colorOf(ground, look);
  return (
    <g transform="translate(42 -42)" fill="none" stroke-linecap="round" stroke-width="3">
      <circle r="13" style={{ fill: 'var(--void)', stroke: color }} stroke-width="1.5" />
      {element ? <Drawing id={`element-${element}`} x={-9} y={-9} size={18} tint={color} />
        : <path transform={kind === 'fog' ? 'scale(0.28)' : 'scale(0.55)'} d={kind === 'blood' ? drop(0, 14, 28) : kind === 'fog' ? 'M-32 -12q16 -14 32 0t32 0M-32 14q16 -14 32 0t32 0' : HOURGLASS} style={{ stroke: color, '--area': color }} class={kind} stroke-width={kind === 'fog' ? 7 : 3.5} />}
    </g>
  );
}
