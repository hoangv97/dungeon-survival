import { change, removeCurse } from '../effects.ts';
import { stepsBetween } from '../grid.ts';
import { EVENTS } from '../ids.ts';
import type { CellKey, EventId, Turn } from '../types.ts';
import { learnPattern } from './effects.ts';
import { finishEvent } from './events.ts';
import { makeStock } from './shop.ts';

/** The room did what it does. */
export function markUsed({ state, events }: Turn): void {
  const cell = state.map.player;
  const room = state.map.rooms[cell]!;
  if (room.used) return;
  room.used = true;
  events.push({ type: 'roomUsed', cell, room: room.room });
}

/** The Bone Oracle: who is in the nests nearby. */
function revealNests({ state, events, cfg }: Turn): void {
  const { nests, player } = state.map;
  nests.forEach((nest, index) => {
    if (nest.revealed || nest.cleared || !nest.cells.some((cell) => stepsBetween(cell, player) <= cfg.roomEffects.boneOracle.reach)) return;
    nest.revealed = true;
    events.push({ type: 'nestRevealed', nest: index });
  });
}

/** Rooms without a choice. Returns false for all others. */
function actsAtOnce(turn: Turn, cell: CellKey): boolean {
  const { state, cfg } = turn;
  const { roomEffects } = cfg;
  switch (state.map.rooms[cell]!.room) {
    case 'brokenStair': change(turn, 'energy', roomEffects.brokenStair.energy); return true;
    case 'manaSpring': change(turn, 'mp', roomEffects.manaSpring.mp); return true;
    case 'hourglassRoom': change(turn, 'countdown', roomEffects.hourglassRoom.countdown); return true;
    case 'watchersEye': learnPattern(turn); return true;
    case 'boneOracle': revealNests(turn); return true;
    case 'quietChapel':
      // With several curses the player chooses.
      if (state.curses.length > 1) return false;
      if (state.curses[0]) removeCurse(turn, state.curses[0]);
      else change(turn, 'hp', roomEffects.quietChapel.heal);
      return true;
    case 'nave': return true;
    default: return false;
  }
}

/**
 * Called when a new peaceful room is safe, and again after a won fight in one that was not used yet.
 * Rooms without a choice act at once. The others prepare what they offer, and wait for the player: see handlers/rooms.ts.
 */
export function applyRoom(turn: Turn, cell: CellKey): void {
  const room = turn.state.map.rooms[cell]!;
  const { content } = room;
  if (content?.kind === 'event' && content.chosen !== undefined) {
    finishEvent(turn, content.event, content.chosen);
    markUsed(turn);
    return;
  }
  if (content) return;
  if (actsAtOnce(turn, cell)) markUsed(turn);
  else if (room.room === 'nightPeddler' || room.room === 'bloodBroker') room.content = { kind: 'shop', stock: makeStock(turn, room.room) };
  else if (room.room === 'gambler') room.content = { kind: 'gambler', bets: 0 };
  else if ((EVENTS as readonly string[]).includes(room.room)) room.content = { kind: 'event', event: room.room as EventId };
}
