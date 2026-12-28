import type { AnyRoomId, Config, RoomType } from '../types.ts';

/** Also for the rooms that are never on a card. */
export const typeOf = (room: AnyRoomId, { rooms }: Config): RoomType => (room === 'threshold' ? 'path' : room === 'bossRoom' ? 'threat' : rooms[room].type);
export const isPeaceful = (room: AnyRoomId, cfg: Config): boolean => typeOf(room, cfg) !== 'threat';
