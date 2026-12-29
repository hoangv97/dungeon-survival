import { enemiesFor } from '../combat/choose.ts';
import type { SpawnPlace } from '../combat/choose.ts';
import { DIRS, doorKey, neighbor, opposite } from '../grid.ts';
import { isPeaceful } from './roomType.ts';
import type { CellKey, DoorCard, Turn } from '../types.ts';

/** Builds the room of a card. Its enemies are chosen at once, but the player sees them only after entering: see seenState.ts. */
export function buildRoom({ state, events, cfg }: Turn, cell: CellKey, { room, doors }: DoorCard): void {
  const { map } = state;
  const isThreat = !isPeaceful(room, cfg);
  // The boss comes when the player enters.
  const enemies = isThreat && room !== 'bossRoom' ? enemiesFor(state, { place: room as SpawnPlace, cell, ground: map.ground[cell] ?? null }, cfg) : [];
  map.rooms[cell] = { room, doors: [...doors], entered: false, safe: !isThreat, used: false, enemies, act: state.act };
  // No other door can lead to a new room here now.
  for (const dir of DIRS) delete map.draws[doorKey(neighbor(cell, dir), opposite(dir))];
  events.push({ type: 'roomPlaced', cell, room });
}
