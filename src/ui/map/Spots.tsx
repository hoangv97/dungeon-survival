import { useEffect, useRef } from 'preact/hooks';
import { DIRS, neighbor } from '../../engine/grid.ts';
import type { SeenMap } from '../../engine/map/seenState.ts';
import type { CellKey } from '../../engine/types.ts';
import { useText } from '../game.tsx';
import { lessMotion } from '../motion.ts';
import { CELL } from '../styles/types.ts';
import { cellAt } from './MapPicture.tsx';
import { placeLabel, wayTo } from './places.ts';

interface Props {
  map: SeenMap;
  /** The place that is looked at. */
  looked: CellKey;
  /** It was chosen by keyboard, so the focus goes there. */
  byKey: boolean;
  onPress: (cell: CellKey) => void;
}

/** Places on the map that can be pressed. Only the one looked at is a stop for the Tab key: the arrow keys go to the others. */
export function Spots({ map, looked, byKey, onPress }: Props) {
  const t = useText();
  const chosen = useRef<SVGGElement>(null);
  useEffect(() => {
    if (byKey) chosen.current?.focus({ preventScroll: true });
    // Also after a press: on a phone the panel below grows and may cover the place.
    if (looked !== map.player) chosen.current?.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: lessMotion() ? 'auto' : 'smooth' });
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
          </g>
        );
      })}
    </g>
  );
}
