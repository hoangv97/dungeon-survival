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
import { GLIDE, glide, lessMotion } from '../motion.ts';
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
  /** The rooms the hero just went through, the last one is where it stands now. */
  walked?: CellKey[];
  /** The rooms the hero would go through. Lit up if there is more than one. */
  way?: CellKey[];
  /** What the hero just picked up. */
  taken?: { cell: CellKey; tile: Tile };
  /** The door of the hero's room whose cards are open. */
  opening?: Dir;
  /** The boss waits behind every door. */
  bossDue?: boolean;
  /** Drawn on top, in map units. For what can be pressed. */
  children?: ComponentChildren;
}

/** A longer way takes longer, but never long. */
const walkTime = (rooms = 1) => Math.min(1100, GLIDE + (rooms - 1) * 150);
/** Moves the hero and its light through the rooms, not straight across the walls. One step alone is done in CSS. */
function useWalk(player: CellKey, walked?: CellKey[]) {
  const [figure, light] = [useRef<SVGGElement>(null), useRef<SVGCircleElement>(null)];
  const before = useRef(player);
  useLayoutEffect(() => {
    const from = before.current;
    before.current = player;
    if (from === player || !walked || walked.length < 2 || walked.at(-1) !== player || lessMotion()) return;
    for (const { current } of [figure, light]) current?.animate?.([from, ...walked].map(movedTo), { duration: walkTime(walked.length), easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)' });
  }, [player]);
  return { figure, light };
}
/** A line through the middle of these cells. */
const lineThrough = (cells: CellKey[]) => cells.map(parseCell).map(([x, y], i) => `${i ? 'L' : 'M'}${x * CELL} ${y * CELL}`).join('');

/** The whole map in the current art style. Used by the map screen and the style lab. */
export function MapPicture({ map, hero, box, label, preview, built, walked, way, taken, opening, bossDue, children }: PictureProps) {
  const { RoomFrame, Door, rooms: tints, roomPicture, id } = useStyle();
  const { rooms, tiles, ground, player } = map;
  const [x, y, width, height] = [(box.left - 0.5) * CELL, (box.top - 0.5) * CELL, box.width * CELL, box.height * CELL];
  const placed = Object.entries(rooms);
  const { figure, light } = useWalk(player, walked);
  return (
    <svg class="map-picture" viewBox={`${x} ${y} ${width} ${height}`} role={children ? 'group' : 'img'} aria-label={label}>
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
           {cell === preview && <circle class="map-preview-light" r="112" fill={`url(#${id}-lamp)`} />}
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
      {way && way.length > 1 && <path class="map-way" d={lineThrough([player, ...way])} />}
      <circle ref={light} class="map-lamp map-walks" style={movedTo(player)} cx={PLACES[0]![0]} cy={PLACES[0]![1]} r="185" fill={`url(#${id}-lamp)`} />
      {/* Doors come last, so no other room covers them. */}
      {placed.map(([cell, { doors, entered }]) => (
        <g key={cell} transform={cellAt(cell)} class={entered || cell === preview ? undefined : 'map-later'}>
          {DIRS.filter((dir) => doors.includes(dir) && doorStatus(map as ActMap, cell, dir) === 'unopened').map((dir) => {
            const isOpening = cell === player && dir === opening;
            return (
              <g key={dir} class={`map-door${isOpening ? ' opening' : opening !== undefined && cell !== preview ? ' dim' : ''}`}>
                {(isOpening || (bossDue && entered)) && <g transform={`rotate(${dir * 90})`}><circle class="map-door-glow" cy="-58" r={isOpening ? 34 : 26} fill={`url(#${id}-${bossDue ? 'danger' : 'lamp'})`} /></g>}
                <g class="map-door-leaf"><Door dir={dir} chosen={!!map.draws[doorKey(cell, dir)]} /></g>
              </g>
            );
          })}
        </g>
      ))}
      {taken && <g key={`taken ${taken.cell}`} transform={cellAt(taken.cell)}><g class="map-taken"><Drawing id={`tile-${taken.tile.kind}`} x={-32} y={-32} size={64} tint={TILE_COLOR[taken.tile.kind]} /></g></g>}
      <g ref={figure} class="map-walks" style={movedTo(player)}><Figure id={hero} place={0} tint="var(--text)" /></g>
      {children}
    </svg>
  );
}

export type Place = [x: number, y: number];
interface WindowProps extends PictureProps {
  /** Factor on the size of the rooms. */
  zoom?: number;
  /** What stays in place when the zoom changes, in pixels from the middle of the window. */
  around?: Place;
  /** Two fingers or the wheel: a factor on the zoom, and the new "around". */
  onZoom?: (times: number, around: Place) => void;
  /** Change it to go back to the hero. */
  centered?: number;
  /** The place looked at. The map moves if it is out of sight. */
  looked?: CellKey;
}
/** Pixels a mouse or a finger may move while pressing. More is dragging. */
const STILL = { mouse: 5, finger: 10 };
const WHEEL_STEP = 1.15;
/** Pixels around a place that must be in sight. */
const MARGIN = 14;
/** The part above the last multiple. Also right for negative numbers. */
const rest = (value: number, by: number) => ((value % by) + by) % by;

/** The map in large rooms, on a floor without an end. Drag it to look around. It starts at the hero. */
export function MapWindow({ zoom = 1, around = [0, 0], onZoom, centered, looked, ...picture }: WindowProps) {
  const { map: { player }, box, walked } = picture;
  const { Floor, id } = useStyle();
  const [x, y] = parseCell(player);
  const element = useRef<HTMLDivElement>(null);
  const moved = useRef<HTMLDivElement>(null);
  const floor = useRef<SVGSVGElement>(null);
  /** The middle of what is shown, in cells. Null until the map was shown once. */
  const middle = useRef<Place | null>(null);
  /** The size of a room in pixels, when it was last shown. */
  const room = useRef(1);
  const stopGliding = useRef<(() => void) | null>(null);
  const latest = useRef({ box, onZoom });
  latest.current = { box, onZoom };

  const show = (at: Place) => {
    middle.current = at;
    const shown = element.current;
    if (!shown || !moved.current) return;
    const { left, top, width } = latest.current.box;
    const size = moved.current.clientWidth / width || 1;
    room.current = size;
    const [right, down] = [shown.clientWidth / 2 - (at[0] - left) * size, shown.clientHeight / 2 - (at[1] - top) * size];
    moved.current.style.transform = `translate(${right}px, ${down}px)`;
    if (!floor.current) return;
    // The floor is larger than the window by one room, so it only has to move within one room.
    const [across, along] = [Math.ceil(shown.clientWidth / size) + 1, Math.ceil(shown.clientHeight / size) + 1];
    const cells = `0 0 ${across * CELL} ${along * CELL}`;
    if (floor.current.getAttribute('viewBox') !== cells) floor.current.setAttribute('viewBox', cells);
    Object.assign(floor.current.style, { width: `${across * size}px`, height: `${along * size}px` });
    floor.current.style.transform = `translate(${rest(right, size) - size}px, ${rest(down, size) - size}px)`;
  };
  const stop = () => { stopGliding.current?.(); stopGliding.current = null; };
  const glideTo = (to: Place, lasts?: number) => {
    stop();
    const from = middle.current;
    if (!from || lessMotion()) { show(to); return; }
    stopGliding.current = glide((share) => {
      show([from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share]);
      if (share === 1) stopGliding.current = null;
    }, lasts);
  };
  /** Moves only as far as needed. */
  const bringIntoSight = (cell: CellKey) => {
    const [shown, at] = [element.current, middle.current];
    if (!shown || !at || !shown.clientWidth) return;
    const place = parseCell(cell);
    const to = [shown.clientWidth, shown.clientHeight].map((space, i) => {
      const half = (space / 2 - MARGIN) / room.current;
      // Too small for a whole room: its middle.
      if (half < 0.5) return place[i]! + 0.5;
      return Math.min(place[i]! + half, Math.max(place[i]! + 1 - half, at[i]!));
    }) as Place;
    if (Math.hypot(to[0] - at[0], to[1] - at[1]) > 0.01) glideTo(to);
  };

  // Rooms can change the box, but the middle is counted in cells, so the picture stays where it is.
  useLayoutEffect(() => { if (middle.current) show(middle.current); }, [box.left, box.top, box.width, box.height]);
  useLayoutEffect(() => {
    if (!middle.current) return;
    stop();
    const before = room.current;
    const [atX, atY] = middle.current;
    show([atX, atY]);
    const [toX, toY] = around;
    show([atX + toX / before - toX / room.current, atY + toY / before - toY / room.current]);
  }, [zoom]);
  useLayoutEffect(() => { glideTo([x + 0.5, y + 0.5], walkTime(walked?.length)); return stop; }, [x, y, centered]);
  useEffect(() => { if (looked && looked !== player) bringIntoSight(looked); }, [looked]);
  const seeAgain = useRef(() => {});
  seeAgain.current = () => {
    if (!middle.current) return;
    if (!stopGliding.current) show(middle.current);
    if (looked && looked !== player) bringIntoSight(looked);
  };

  useEffect(() => {
    const shown = element.current!;
    /** On a phone the panel below grows and shrinks. */
    const sizes = globalThis.ResizeObserver ? new ResizeObserver(() => seeAgain.current()) : null;
    sizes?.observe(shown);
    const pointers = new Map<number, Place>();
    let way = 0;
    let dragged = false;
    const fromMiddle = (px: number, py: number): Place => {
      const { left, top, width, height } = shown.getBoundingClientRect();
      return [px - left - width / 2, py - top - height / 2];
    };
    const zoomBy = (times: number, at: Place) => latest.current.onZoom?.(times, at);
    const onDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      stop();
      if (pointers.size === 0) { dragged = false; way = 0; }
      pointers.set(event.pointerId, [event.clientX, event.clientY]);
    };
    const onMove = (event: PointerEvent) => {
      const before = pointers.get(event.pointerId);
      if (!before || !middle.current) return;
      const now: Place = [event.clientX, event.clientY];
      const others = [...pointers].filter(([pointer]) => pointer !== event.pointerId).map(([, at]) => at);
      way += Math.hypot(now[0] - before[0], now[1] - before[1]);
      pointers.set(event.pointerId, now);
      if (!dragged && others.length === 0 && way <= (event.pointerType === 'mouse' ? STILL.mouse : STILL.finger)) return;
      dragged = true;
      // Each of 2 fingers moves the map by half, so together they move it like one.
      const share = 1 / pointers.size;
      show([middle.current[0] - (now[0] - before[0]) * share / room.current, middle.current[1] - (now[1] - before[1]) * share / room.current]);
      const [other] = others;
      if (!other) return;
      const [apart, apartBefore] = [now, before].map(([px, py]) => Math.hypot(px - other[0], py - other[1]));
      if (apart! > 0 && apartBefore! > 0 && apart !== apartBefore) zoomBy(apart! / apartBefore!, fromMiddle((now[0] + other[0]) / 2, (now[1] + other[1]) / 2));
    };
    const onUp = (event: PointerEvent) => { pointers.delete(event.pointerId); };
    // The end of a drag is no press.
    const onClick = (event: MouseEvent) => { if (dragged) { event.stopPropagation(); dragged = false; } };
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      if (event.deltaY !== 0) zoomBy(WHEEL_STEP ** -Math.sign(event.deltaY), fromMiddle(event.clientX, event.clientY));
    };
    shown.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    shown.addEventListener('click', onClick, true);
    shown.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      sizes?.disconnect();
      shown.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      shown.removeEventListener('click', onClick, true);
      shown.removeEventListener('wheel', onWheel);
    };
  }, []);
  return (
    <div class="map-window" ref={element} style={{ '--across': box.width, '--down': box.height, '--zoom': zoom }}>
      {Floor && (
        <svg class="map-floor" ref={floor} aria-hidden="true">
          <pattern id={`${id}-floor`} width={CELL} height={CELL} patternUnits="userSpaceOnUse"><g transform={`translate(${CELL / 2} ${CELL / 2})`}><Floor /></g></pattern>
          <rect width="100%" height="100%" fill={`url(#${id}-floor)`} />
        </svg>
      )}
      <div class="map-moved" ref={moved}><MapPicture {...picture} /></div>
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
