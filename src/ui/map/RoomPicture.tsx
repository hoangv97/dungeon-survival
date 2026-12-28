import { config } from '../../../config/index.ts';
import { DIRS } from '../../engine/grid.ts';
import { typeOf } from '../../engine/map/roomType.ts';
import type { SeenCard } from '../../engine/map/seenState.ts';
import { Drawing } from '../drawings/index.tsx';
import { useStyle } from '../styles/index.tsx';
import { CELL } from '../styles/types.ts';

const PICTURE = 60;
const EDGE = CELL / 2 + 4;

/** A room from above in the current art style: walls, gaps for its doors, and its picture. In Fog only a "?". */
export function RoomPicture({ card: { room, type, doors }, place }: { card: SeenCard; place: string }) {
  const { RoomFrame, rooms, roomPicture } = useStyle();
  const tint = rooms[room ? typeOf(room, config) : type!];
  return (
    <svg class="room-from-above" viewBox={`${-EDGE} ${-EDGE} ${EDGE * 2} ${EDGE * 2}`} aria-hidden="true">
      <RoomFrame doors={DIRS.filter((dir) => doors.includes(dir))} open={doors} entered current={false} tint={tint} place={place}>
        {room
          ? <Drawing id={room} x={-PICTURE / 2} y={-PICTURE / 2} size={PICTURE} tint={roomPicture?.tint ?? tint} />
          : <text class="unknown-room" text-anchor="middle" dominant-baseline="central">?</text>}
      </RoomFrame>
    </svg>
  );
}
