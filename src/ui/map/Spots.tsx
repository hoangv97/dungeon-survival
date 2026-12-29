import { useEffect, useRef } from 'preact/hooks';
import { DIRS, neighbor } from '../../engine/grid.ts';
import type { SeenMap } from '../../engine/map/seenState.ts';
import type { CellKey } from '../../engine/types.ts';
import { useText } from '../game.tsx';
import { CELL } from '../styles/types.ts';
import { cellAt } from './MapPicture.tsx';
import { placeLabel, statusOf, wayTo } from './places.ts';

interface Props {
  map: SeenMap;
  /** The place that is looked at. */
  looked: CellKey;
  /** It was chosen by keyboard, so the focus goes there. */
  byKey: boolean;
  /** Marks around it would be in the way: a room is shown there to see its doors. */
  bare: boolean;
  onPress: (cell: CellKey) => void;
}

const EDGE = CELL / 2 - 3;
/** Marks at the corners of a cell, so its doors stay free. */
const corners = (long: number) => [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  .map(([x, y]) => `M${x! * EDGE} ${y! * (EDGE - long)}V${y! * EDGE}H${x! * (EDGE - long)}`).join('');

/** Around a door of the hero's room, from the inside of the room to the edge of the next one. Large enough for a finger. */
const DOOR = { x: -24, y: -CELL / 2 - 22, width: 48, height: 46 };

/** Places on the map that can be pressed. Only the one looked at is a stop for the Tab key: the arrow keys go to the others. */
export function Spots({ map, looked, byKey, bare, onPress }: Props) {
  const t = useText();
  const chosen = useRef<SVGGElement>(null);
  useEffect(() => {
    if (byKey) chosen.current?.focus({ preventScroll: true });
  }, [looked, byKey]);
  const cells = new Set([...Object.keys(map.rooms), ...Object.keys(map.tiles), ...Object.keys(map.ground), looked,
    // What is behind a door can be pressed, even with nothing on it.
    ...DIRS.map((dir) => neighbor(map.player, dir)).filter((cell) => wayTo(map, cell))]);
  return (
    <g class="map-spots">
      {[...cells].map((cell) => {
        const isLooked = cell === looked;
        return (
          <g
            key={cell} ref={isLooked ? chosen : undefined} transform={cellAt(cell)} role="button" tabIndex={isLooked ? 0 : -1} data-cell={cell}
            class={`map-spot${isLooked && cell !== map.player ? ' looked' : ''}${wayTo(map, cell) ? ' way' : ''}`}
            aria-label={placeLabel(t, map, cell)} aria-pressed={isLooked}
            onClick={() => onPress(cell)}
            onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onPress(cell); } }}
          >
            <rect x={-CELL / 2 + 3} y={-CELL / 2 + 3} width={CELL - 6} height={CELL - 6} rx="10" />
            {isLooked && !bare && cell !== map.player && <path class="map-corners" d={corners(17)} />}
            {/* Longer ones for the keyboard focus. They end before the doors. */}
            {isLooked && <path class="map-focus" d={corners(28)} />}
          </g>
        );
      })}
      {/* A door does the same as the place behind it, which keyboards and screen readers use. */}
      {DIRS.filter((dir) => statusOf(map, dir) === 'unopened').map((dir) => (
        <g key={`door ${dir}`} transform={cellAt(map.player)} aria-hidden="true">
          <rect class="map-door-spot" data-door={dir} transform={`rotate(${dir * 90})`} {...DOOR} onClick={() => onPress(neighbor(map.player, dir))} />
        </g>
      ))}
    </g>
  );
}
