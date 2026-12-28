import { neighbor, parseCell } from '../grid.ts';
import { drawAt } from './draw.ts';
import { typeOf } from './roomType.ts';
import type { ActMap, AnyRoomId, CellKey, Config, Dir, DoorCard, GameState, MapRoom, RoomType } from '../types.ts';

/** A room as the player sees it. Every MapRoom is also one of these. */
export type SeenRoom = Omit<MapRoom, 'room'> & {
  /** null in Fog, until the player enters. */
  room: AnyRoomId | null;
  /** Only when "room" is null. */
  type?: RoomType;
};
export type SeenCard = Omit<DoorCard, 'room'> & { room: DoorCard['room'] | null; type?: RoomType };
export type SeenMap = Omit<ActMap, 'rooms' | 'draws'> & {
  rooms: Record<CellKey, SeenRoom>;
  draws: Record<string, { cards: SeenCard[]; redraws: number }>;
};
/** What the screen may know. Later bosses are left out. */
export type SeenState = Omit<GameState, 'map'> & { map: SeenMap };

const isFog = ({ ground }: ActMap, cell: CellKey) => ground[cell]?.kind === 'fog';

function seenRoom(map: ActMap, cell: CellKey, room: MapRoom, cfg: Config): SeenRoom {
  // The boss is known from the start, also in Fog.
  if (room.entered || room.room === 'bossRoom') return room;
  if (isFog(map, cell)) {
    const { content: _, ...rest } = room;
    // Whether it is safe would tell as much as its type, which is shown.
    return { ...rest, room: null, type: typeOf(room.room, cfg), enemies: [] };
  }
  // Not even how many there are. Only the Bone Oracle tells, about nests.
  return room.nest !== undefined && map.nests[room.nest]!.revealed ? room : { ...room, enemies: [] };
}

const targetOf = (door: string): CellKey => {
  const [x, y] = parseCell(door);
  return neighbor(`${x},${y}`, Number(door.split(',').pop()) as Dir);
};

/**
 * The state without anything hidden: enemies in rooms that were never entered, names in Fog, later bosses.
 * Every screen gets only this, so nothing hidden can slip onto the page.
 */
export function seenState(state: GameState, cfg: Config): SeenState {
  const { map } = state;
  const rooms = Object.fromEntries(Object.entries(map.rooms).map(([cell, room]) => [cell, seenRoom(map, cell, room, cfg)]));
  const draws = Object.fromEntries(Object.keys(map.draws).map((door) => [door, drawAt(state, door)!] as const).map(([door, draw]) => [
    door, isFog(map, targetOf(door)) && state.countdown > 0 ? { ...draw, cards: draw.cards.map(({ room, doors }): SeenCard => ({ room: null, type: typeOf(room, cfg), doors })) } : draw,
  ]));
  return { ...state, bosses: state.bosses.slice(0, state.act), map: { ...map, rooms, draws } };
}
