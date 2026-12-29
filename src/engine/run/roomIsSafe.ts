import { change, gainShards } from '../effects.ts';
import { giveLoot } from '../gear/offers.ts';
import { isPeaceful } from '../map/roomType.ts';
import { applyRoom } from '../rooms/applyRoom.ts';
import type { Element, TileKind, Turn } from '../types.ts';

/** Shards without space wait in state.replacing, if giveLoot can do that. */
export function takeShards(turn: Turn, element: Element, amount: number): void {
  for (let left = amount - gainShards(turn, element, amount); left > 0; left--) giveLoot(turn, { kind: 'shard', element });
}

const RESOURCE = { energy: 'energy', gold: 'gold', healing: 'hp', mana: 'mp' } as const satisfies Partial<Record<TileKind, string>>;

/** The resource tile where the player is. */
export function takeTile(turn: Turn): void {
  const { state, events, cfg } = turn;
  const { map } = state;
  const tile = map.tiles[map.player];
  if (!tile) return;
  delete map.tiles[map.player];
  events.push({ type: 'tileTaken', cell: map.player, tile });
  const amount = cfg.map.tiles.gives[tile.kind];
  if (tile.kind === 'shard') takeShards(turn, tile.element, amount);
  else change(turn, RESOURCE[tile.kind], amount);
}

/** Once, when a room has no enemies any more: its resource tile, then what the room does. */
export function roomIsSafe(turn: Turn): void {
  const { state, events, cfg } = turn;
  const { map } = state;
  const cell = map.player;
  const room = map.rooms[cell]!;
  room.safe = true;
  room.enemies = [];
  events.push({ type: 'roomSafe', cell });

  takeTile(turn);

  if (room.used) return;
  if (isPeaceful(room.room, cfg)) applyRoom(turn, cell);
  else room.used = true;
}
