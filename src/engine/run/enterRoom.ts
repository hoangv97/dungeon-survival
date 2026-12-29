/** Entering a room, in the order of RULE.md section 2. */
import { startFight } from '../combat/startFight.ts';
import { workingCharm } from '../combat/hooks.ts';
import { change } from '../effects.ts';
import { DIRS, neighbor } from '../grid.ts';
import { isPeaceful } from '../map/roomType.ts';
import { wayThrough } from '../map/waysOn.ts';
import type { CellKey, Config, FightReason, MapRoom, Refusal, Turn } from '../types.ts';
import { bossComes } from './boss.ts';
import { roomIsSafe } from './roomIsSafe.ts';
import { hpForEntering, onMap, settleMap } from './settle.ts';

/** Energy, or HP with the Red Pact. Paying with HP never takes the last one. */
function pay(turn: Turn): Refusal | null {
  const { state, cfg } = turn;
  const { enter } = cfg.run.energy;
  if (state.energy >= enter) {
    // Pilgrim's Shoes: some rooms are free, but never without energy.
    const every = workingCharm(state, 'pilgrimsShoes') ? cfg.charms.pilgrimsShoes!.values!.everyRooms! : 0;
    if (every === 0 || (state.stats.roomsEntered + 1) % every !== 0) change(turn, 'energy', -enter);
    return null;
  }
  const hp = hpForEntering(state, cfg);
  if (hp === null) return 'noEnergy';
  if (state.hp <= hp) return 'noHp';
  change(turn, 'hp', -hp);
  return null;
}

/** Why the enemies are here, also after coming back. */
function reasonFor({ room, content }: MapRoom, cfg: Config): FightReason {
  if (!isPeaceful(room, cfg)) return 'room';
  return content?.kind === 'event' && content.chosen !== undefined ? 'event' : 'room';
}

/** Walks through these rooms, and pays for each. The Chalk of Return goes to one that can be anywhere. */
export function goTo(turn: Turn, way: CellKey[]): Refusal | null {
  const { state, events, cfg } = turn;
  const { map } = state;
  // After a refusal nothing of this counts: see reducer.ts.
  for (const _ of way) {
    const refusal = pay(turn);
    if (refusal) return refusal;
    state.stats.roomsEntered += 1;
  }
  const from = map.player;
  const cell = way.at(-1)!;
  map.previous = way.at(-2) ?? from;
  map.player = cell;
  events.push({ type: 'moved', from, to: cell, way: [...way] });

  const room = map.rooms[cell]!;
  if (state.countdown <= 0 || (room.room === 'bossRoom' && !room.entered)) {
    // Whatever stood here is now the boss room.
    delete room.content;
    Object.assign(room, { room: 'bossRoom', doors: [...DIRS] });
    bossComes(turn, false);
    return null;
  }

  const ground = map.ground[cell] ?? null;
  const isNew = !room.entered;
  room.entered = true;
  events.push({ type: 'roomEntered', cell, room: room.room, isNew });
  if (isNew) {
    if (ground?.kind !== 'rift') change(turn, 'countdown', -1);
    if (state.curses.includes('hungryShadow')) change(turn, 'gold', -cfg.curses.hungryShadow.values.gold!);
  }

  if (!room.safe) {
    startFight(turn, room.enemies, ground, reasonFor(room, cfg));
    return null;
  }
  if (isNew) roomIsSafe(turn);
  settleMap(turn);
  return null;
}

/** Any room the player can walk to through safe ones. */
export function enterRoom(turn: Turn, cell: CellKey): Refusal | null {
  const { state } = turn;
  const { map } = state;
  const notNow = onMap(state);
  if (notNow) return notNow;
  if (!map.rooms[cell] || cell === map.player) return 'notHere';
  if (!map.rooms[map.player]!.safe) return 'notSafe';
  const way = wayThrough(map, cell);
  if (!way) return DIRS.some((side) => neighbor(map.player, side) === cell) ? 'blocked' : 'notHere';
  return goTo(turn, way);
}
