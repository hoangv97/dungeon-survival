import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { config } from '../../../config/index.ts';
import { DIRS, doorKey, doorStatus, parseCell } from '../../engine/grid.ts';
import type { SeenMap } from '../../engine/map/seenState.ts';
import type { ActMap, CellKey, Dir, HeroId, Tile, TileKind } from '../../engine/types.ts';
import { Drawing } from '../drawings/index.tsx';
import type { DrawingId } from '../drawings/index.tsx';
import { typeOf } from '../../engine/map/roomType.ts';
import { useStyle } from '../styles/index.tsx';
import { CELL } from '../styles/types.ts';
import { glide, lessMotion } from '../motion.ts';
import { Areas, GroundSign } from './Areas.tsx';
import './map.css';

/** What is needed to draw a map. */
export type PicturedMap = Pick<SeenMap, 'rooms' | 'draws' | 'tiles' | 'ground' | 'player'>;
/** In cells. */
export interface Box { left: number; top: number; width: number; height: number }

export const TILE_COLOR: Record<TileKind, string> = { energy: 'var(--energy)', gold: 'var(--gold)', healing: 'var(--hp)', mana: 'var(--mp)', shard: 'var(--arcane)' };
const ROOM_PICTURE = 46;
/** Where up to 4 figures stand: around the picture in the middle, the hero always first. */
const PLACES: [number, number][] = [[36, 25], [-36, 25], [-36, -13], [36, -13]];
const FIGURE = 42;
const Figure = ({ id, place, tint }: { id: DrawingId; place: number; tint: string }) => {
  const [x, y] = PLACES[place]!;
  return <Drawing id={id} x={x - FIGURE / 2} y={y - FIGURE / 2} size={FIGURE} tint={tint} />;
};
export const cellAt = (cell: CellKey) => {
  const [x, y] = parseCell(cell);
  return `translate(${x * CELL} ${y * CELL})`;
};

/** In CSS, so it moves there instead of jumping. */
const movedTo = (cell: CellKey) => {
  const [x, y] = parseCell(cell);
  return { transform: `translate(${x * CELL}px, ${y * CELL}px)` };
};
/** The side from which a room was built: where the hero stands. */
const growsFrom = (cell: CellKey, player: CellKey) => {
  const [[x, y], [heroX, heroY]] = [parseCell(cell), parseCell(player)];
  return { transformOrigin: `${Math.sign(heroX - x) * CELL / 2}px ${Math.sign(heroY - y) * CELL / 2}px` };
};

interface PictureProps {
  map: PicturedMap;
  hero: HeroId;
  box: Box;
  label: string;
  /** A room that is not built yet, only shown to see how it would fit. */
  preview?: CellKey;
  /** The room that was just built. It grows out of its door. */
  built?: CellKey;
  /** What the hero just picked up. */
  taken?: { cell: CellKey; tile: Tile };
  /** The door of the hero's room whose cards are open. */
  opening?: Dir;
  /** The boss waits behind every door. */
  bossDue?: boolean;
  /** Drawn on top, in map units. For what can be pressed. */
  children?: ComponentChildren;
}

/** The whole map in the current art style. Used by the map screen and the style lab. */
export function MapPicture({ map, hero, box, label, preview, built, taken, opening, bossDue, children }: PictureProps) {
  const { Floor, RoomFrame, Door, rooms: tints, roomPicture, id } = useStyle();
  const { rooms, tiles, ground, player } = map;
  const [x, y, width, height] = [(box.left - 0.5) * CELL, (box.top - 0.5) * CELL, box.width * CELL, box.height * CELL];
  const placed = Object.entries(rooms);
  return (
    <svg class="map-picture" viewBox={`${x} ${y} ${width} ${height}`} role={children ? 'group' : 'img'} aria-label={label}>
      {Floor && (
        <>
          <pattern id={`${id}-floor`} x={-CELL / 2} y={-CELL / 2} width={CELL} height={CELL} patternUnits="userSpaceOnUse"><g transform={`translate(${CELL / 2} ${CELL / 2})`}><Floor /></g></pattern>
          {/* Wider than the box, because the picture may be shown in another shape. */}
          <rect x={x - width} y={y - height} width={width * 3} height={height * 3} fill={`url(#${id}-floor)`} />
        </>
      )}
      <radialGradient id={`${id}-lamp`}>
        <stop offset="0" style={{ stopColor: 'var(--energy)' }} stop-opacity="0.42" /><stop offset="0.45" style={{ stopColor: 'var(--energy)' }} stop-opacity="0.15" /><stop offset="1" style={{ stopColor: 'var(--energy)' }} stop-opacity="0" />
      </radialGradient>
      {bossDue && <radialGradient id={`${id}-danger`}><stop offset="0.2" style={{ stopColor: 'var(--danger)' }} stop-opacity="0.95" /><stop offset="1" style={{ stopColor: 'var(--danger)' }} stop-opacity="0" /></radialGradient>}
      <Areas ground={ground} covered={(cell) => !!rooms[cell] || !!tiles[cell]} />
      {Object.entries(tiles).filter(([cell]) => !rooms[cell]).map(([cell, { kind }]) => (
        <g key={cell} transform={cellAt(cell)} class="map-tile">
          <Drawing id={`tile-${kind}`} x={-32} y={-32} size={64} tint={TILE_COLOR[kind]} />
        </g>
      ))}
      {placed.map(([cell, { room, doors, entered, enemies, type }]) => {
        const tint = tints[room ? typeOf(room, config) : type ?? 'path'];
        const status = doors.map((dir) => ({ dir, status: doorStatus(map as ActMap, cell, dir) }));
        const under = ground[cell];
        return (
          <g key={cell} transform={cellAt(cell)} class={cell === preview ? 'map-preview' : undefined}>
           <g class={cell === built ? 'map-built' : undefined} style={cell === built ? growsFrom(cell, player) : undefined}>
            <RoomFrame doors={doors} open={status.filter((one) => one.status === 'open').map(({ dir }) => dir)} entered={entered} current={cell === player} tint={tint} place={cell}>
              <g class="map-room-picture" opacity={roomPicture?.opacity}>{room && <Drawing id={room} x={-ROOM_PICTURE / 2} y={-ROOM_PICTURE / 2} size={ROOM_PICTURE} tint={roomPicture?.tint ?? tint} />}</g>
            </RoomFrame>
            {status.filter((one) => one.status === 'blocked').map(({ dir }) => <path key={dir} class="map-blocked" transform={`rotate(${dir * 90})`} d="M-14 -60H14M-7 -66L7 -54M7 -66L-7 -54" />)}
            {under && under.kind !== 'collapse' && <GroundSign ground={under} />}
            {/* Only those the player may know of: see seenState.ts. */}
            {enemies.map(({ id: enemy, element }, i) => <Figure key={i} id={enemy} place={i + 1} tint={`var(--${element})`} />)}
           </g>
          </g>
        );
      })}
      <circle class="map-lamp map-walks" style={movedTo(player)} cx={PLACES[0]![0]} cy={PLACES[0]![1]} r="185" fill={`url(#${id}-lamp)`} />
      {/* Doors come last, so no other room covers them. */}
      {placed.filter(([, { entered }]) => entered).map(([cell, { doors }]) => (
        <g key={cell} transform={cellAt(cell)}>
          {DIRS.filter((dir) => doors.includes(dir) && doorStatus(map as ActMap, cell, dir) === 'unopened').map((dir) => {
            const isOpening = cell === player && dir === opening;
            return (
              <g key={dir} class={`map-door${isOpening ? ' opening' : opening !== undefined ? ' dim' : ''}`}>
                {(isOpening || bossDue) && <g transform={`rotate(${dir * 90})`}><circle class="map-door-glow" cy="-58" r={isOpening ? 34 : 26} fill={`url(#${id}-${bossDue ? 'danger' : 'lamp'})`} /></g>}
                <g class="map-door-leaf"><Door dir={dir} chosen={!!map.draws[doorKey(cell, dir)]} /></g>
              </g>
            );
          })}
        </g>
      ))}
      {taken && <g key={`taken ${taken.cell}`} transform={cellAt(taken.cell)}><g class="map-taken"><Drawing id={`tile-${taken.tile.kind}`} x={-32} y={-32} size={64} tint={TILE_COLOR[taken.tile.kind]} /></g></g>}
      <g class="map-walks" style={movedTo(player)}><Figure id={hero} place={0} tint="var(--text)" /></g>
      {children}
    </svg>
  );
}

interface WindowProps extends PictureProps {
  /** Factor on the size of the rooms. */
  zoom?: number;
  /** Two fingers or the wheel with Ctrl: a factor on the zoom. */
  onZoom?: (times: number) => void;
  /** Change it to go back to the hero. */
  centered?: number;
}
/** Pixels a mouse may move while clicking. More is dragging. */
const STILL = 5;
const WHEEL_STEP = 1.15;

/** The map in large rooms, to scroll or drag. It starts at the hero. */
export function MapWindow({ zoom = 1, onZoom, centered, ...picture }: WindowProps) {
  const { map: { player }, box } = picture;
  const [x, y] = parseCell(player);
  const element = useRef<HTMLDivElement>(null);
  /** The middle of what is shown, in cells. Null until the map was shown once. */
  const middle = useRef<[number, number] | null>(null);
  /** The box it was measured with. */
  const shownBox = useRef(box);
  const stopGliding = useRef<(() => void) | null>(null);
  const zoomed = useRef(onZoom);
  zoomed.current = onZoom;
  const remember = () => {
    // The browser may still report scrolling after the map is gone.
    const shown = element.current;
    if (!shown) return;
    const { left, top, width, height } = shownBox.current;
    middle.current = [left + width * (shown.scrollLeft + shown.clientWidth / 2) / shown.scrollWidth, top + height * (shown.scrollTop + shown.clientHeight / 2) / shown.scrollHeight];
  };
  const show = (at: [number, number]) => {
    const shown = element.current;
    if (!shown) return;
    const { left, top, width, height } = shownBox.current;
    shown.scrollLeft = (at[0] - left) / width * shown.scrollWidth - shown.clientWidth / 2;
    shown.scrollTop = (at[1] - top) / height * shown.scrollHeight - shown.clientHeight / 2;
    middle.current = at;
  };
  useLayoutEffect(() => { if (middle.current) show(middle.current); }, [zoom]);
  useLayoutEffect(() => {
    const from = middle.current;
    const to: [number, number] = [x + 0.5, y + 0.5];
    shownBox.current = box;
    if (!from || lessMotion()) { show(to); return; }
    // A new room may have made the map larger: first the same place as before, then to the hero.
    show(from);
    stopGliding.current = glide((share) => show([from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share]));
    return stopGliding.current;
  }, [x, y, box.left, box.top, box.width, box.height, centered]);

  useEffect(() => {
    const shown = element.current!;
    let from: { x: number; y: number; left: number; top: number } | null = null;
    let dragged = false;
    // Fingers scroll by themselves. Only a mouse needs help.
    const onDown = (event: PointerEvent) => {
      stopGliding.current?.();
      dragged = false;
      if (event.pointerType === 'mouse' && event.button === 0) from = { x: event.clientX, y: event.clientY, left: shown.scrollLeft, top: shown.scrollTop };
    };
    const onMove = (event: PointerEvent) => {
      if (!from) return;
      const [right, down] = [event.clientX - from.x, event.clientY - from.y];
      if (Math.abs(right) + Math.abs(down) > STILL) dragged = true;
      if (!dragged) return;
      shown.scrollLeft = from.left - right;
      shown.scrollTop = from.top - down;
    };
    const onUp = () => { from = null; };
    // The end of a drag is no press.
    const onClick = (event: MouseEvent) => { if (dragged) { event.stopPropagation(); dragged = false; } };
    const onWheel = (event: WheelEvent) => {
      stopGliding.current?.();
      if (!event.ctrlKey || !zoomed.current) return;
      event.preventDefault();
      zoomed.current(event.deltaY < 0 ? WHEEL_STEP : 1 / WHEEL_STEP);
    };
    let apart = 0;
    const onTouch = (event: TouchEvent) => {
      const [a, b] = [event.touches[0], event.touches[1]];
      if (!a || !b || !zoomed.current) { apart = 0; return; }
      const now = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (apart > 0 && now > 0) zoomed.current(now / apart);
      apart = now;
    };
    shown.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    shown.addEventListener('click', onClick, true);
    shown.addEventListener('wheel', onWheel, { passive: false });
    shown.addEventListener('touchmove', onTouch, { passive: true });
    shown.addEventListener('touchend', onTouch, { passive: true });
    return () => {
      shown.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      shown.removeEventListener('click', onClick, true);
      shown.removeEventListener('wheel', onWheel);
      shown.removeEventListener('touchmove', onTouch);
      shown.removeEventListener('touchend', onTouch);
    };
  }, []);
  return (
    <div class="map-window" ref={element} onScroll={remember} tabIndex={picture.children ? undefined : 0} style={{ '--across': box.width, '--down': box.height, '--zoom': zoom }}>
      <MapPicture {...picture} />
    </div>
  );
}

/** Everything on the map, with some floor around it. */
export function boxAround(map: PicturedMap, space = 1): Box {
  const cells = [...Object.keys(map.rooms), ...Object.keys(map.tiles), ...Object.keys(map.ground)].map(parseCell);
  const [xs, ys] = [cells.map(([x]) => x), cells.map(([, y]) => y)];
  const [left, top] = [Math.min(...xs) - space, Math.min(...ys) - space];
  return { left, top, width: Math.max(...xs) + space + 1 - left, height: Math.max(...ys) + space + 1 - top };
}
