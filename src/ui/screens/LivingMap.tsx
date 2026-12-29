/** Behind the start screen: rooms of the game from above, slowly drifting past without an end. In every art style. */
import { config } from '../../../config/index.ts';
import { typeOf } from '../../engine/map/roomType.ts';
import type { AnyRoomId, Dir } from '../../engine/types.ts';
import { Drawing } from '../drawings/index.tsx';
import { useStyle } from '../styles/index.tsx';
import { CELL } from '../styles/types.ts';

/** It repeats in both directions, so what leaves on one side fits to what comes on the other. Dots are empty cells. */
const PLAN: Record<string, AnyRoomId> = {
  n: 'nave', m: 'monsterRoom', e: 'emberRest', s: 'skillShrine', w: 'watchersEye', p: 'nightPeddler', c: 'sealedCoffin', g: 'gambler', a: 'armory', q: 'quietChapel', x: 'eliteRoom', h: 'hourglassRoom', b: 'boneOracle', r: 'swarmRoom', v: 'manaSpring',
};
const ROWS = ['nm.ehn.a', '.nsn.mnc', 'w.x.nq.n', 'npn.r.hn', '.v.mnb.g'];
const [ACROSS, DOWN] = [ROWS[0]!.length, ROWS.length];
const PICTURE = 46;
/** Pixels of a room. */
const SIZE = 150;

const roomAt = (x: number, y: number): AnyRoomId | undefined => PLAN[ROWS[(y + DOWN) % DOWN]![(x + ACROSS) % ACROSS]!];
/** The next room to the north, east, south and west. */
const SIDES: [dir: Dir, x: number, y: number][] = [[0, 0, -1], [1, 1, 0], [2, 0, 1], [3, -1, 0]];
const ROOMS = ROWS.flatMap((row, y) => [...row].flatMap((_, x) => {
  const room = roomAt(x, y);
  if (!room) return [];
  const open = SIDES.filter(([, dx, dy]) => roomAt(x + dx, y + dy)).map(([dir]) => dir);
  // One closed door for some of them, where nothing is built yet.
  const closed = SIDES.filter(([dir, dx, dy]) => !roomAt(x + dx, y + dy) && dir === (x + y) % 4).map(([dir]) => dir);
  return [{ x, y, room, open, closed, entered: (x * 3 + y * 5) % 4 !== 0 }];
}));

/** Enough copies for the window and one more, so it can move by one and begin again. */
const copiesFor = (space: number | undefined, size: number) => Math.min(5, Math.ceil((space ?? size) / size) + 1);

export function LivingMap() {
  const { Floor, RoomFrame, Door, rooms: tints, roomPicture, id } = useStyle();
  const part = `${id}-living`;
  const [columns, rows] = [copiesFor(window.innerWidth, ACROSS * SIZE), copiesFor(window.innerHeight, DOWN * SIZE)];
  const at = (x: number, y: number) => `translate(${(x + 0.5) * CELL} ${(y + 0.5) * CELL})`;
  const [width, height] = [ACROSS * CELL, DOWN * CELL];
  return (
    <div class="living-map" aria-hidden="true" style={{ '--across': `${ACROSS * SIZE}px`, '--down': `${DOWN * SIZE}px` }}>
      <svg width={columns * ACROSS * SIZE} height={rows * DOWN * SIZE} viewBox={`0 0 ${columns * width} ${rows * height}`}>
        {/* Copies, not a pattern: a pattern is drawn again in every frame. */}
        <g id={part}>
          {Floor && Array.from({ length: ACROSS * DOWN }, (_, i) => <g key={i} transform={at(i % ACROSS, Math.floor(i / ACROSS))}><Floor /></g>)}
          {ROOMS.map(({ x, y, room, open, closed, entered }) => {
            const tint = tints[typeOf(room, config)];
            return (
              <g key={`${x},${y}`} transform={at(x, y)}>
                <RoomFrame doors={[...open, ...closed].sort()} open={open} entered={entered} current={false} tint={tint} place={`${x},${y}`}>
                  <g opacity={roomPicture?.opacity}><Drawing id={room} x={-PICTURE / 2} y={-PICTURE / 2} size={PICTURE} tint={roomPicture?.tint ?? tint} /></g>
                </RoomFrame>
              </g>
            );
          })}
          {ROOMS.flatMap(({ x, y, closed }) => closed.map((dir) => <g key={`${x},${y},${dir}`} transform={at(x, y)}><Door dir={dir} chosen={false} /></g>))}
        </g>
        {Array.from({ length: columns * rows - 1 }, (_, i) => <use key={i} href={`#${part}`} x={((i + 1) % columns) * width} y={Math.floor((i + 1) / columns) * height} />)}
      </svg>
    </div>
  );
}
