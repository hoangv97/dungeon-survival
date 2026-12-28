/** Entering a room, in the order of RULE.md section 2. */
import { startFight } from '../combat/startFight.ts';
import { enemiesFor } from '../combat/choose.ts';
import { workingCharm } from '../combat/hooks.ts';
import { change } from '../effects.ts';
import { DIRS, doorStatus, neighbor } from '../grid.ts';
import { hasTrophy } from '../lookup.ts';
import { isPeaceful } from '../map/roomType.ts';
import type { CellKey, Config, FightReason, GameState, MapRoom, Refusal, Turn } from '../types.ts';
import { bossComes } from './boss.ts';
import { roomIsSafe } from './roomIsSafe.ts';
import { hpForEntering, onMap, settleMap } from './settle.ts';

/** Peaceful rooms in a row before an ambush. */
export const ambushAfter = (state: Pick<GameState, 'gear'>, cfg: Config): number =>
  hasTrophy(state, 'quietStep') ? cfg.trophies.quietStep!.values!.ambushAfter! : cfg.run.ambushAfter;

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
  return content?.kind === 'event' && content.chosen !== undefined ? 'event' : 'ambush';
}

/** Also for the Chalk of Return: the room must exist, but can be anywhere. */
export function goTo(turn: Turn, cell: CellKey): Refusal | null {
  const { state, events, cfg } = turn;
  const { map } = state;
  const refusal = pay(turn);
  if (refusal) return refusal;

  const from = map.player;
  map.previous = from;
  map.player = cell;
  state.stats.roomsEntered += 1;
  events.push({ type: 'moved', from, to: cell });

  const room = map.rooms[cell]!;
  if (state.countdown <= 0 || room.room === 'bossRoom') {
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
    if (isPeaceful(room.room, cfg)) {
      if (state.ambushMarks >= ambushAfter(state, cfg)) {
        Object.assign(room, { safe: false, enemies: enemiesFor(state, { place: 'ambush', cell, ground }, cfg) });
        events.push({ type: 'ambush' });
      } else state.ambushMarks += 1;
    }
  }

  if (!room.safe) {
    startFight(turn, room.enemies, ground, reasonFor(room, cfg));
    return null;
  }
  if (isNew) roomIsSafe(turn);
  settleMap(turn);
  return null;
}

export function enterRoom(turn: Turn, cell: CellKey): Refusal | null {
  const { state } = turn;
  const { map } = state;
  const notNow = onMap(state);
  if (notNow) return notNow;
  const dir = map.rooms[cell] && DIRS.find((side) => neighbor(map.player, side) === cell);
  if (dir === undefined) return 'notHere';
  const { doors, safe } = map.rooms[map.player]!;
  if (!safe) return 'notSafe';
  if (!doors.includes(dir) || doorStatus(map, map.player, dir) !== 'open') return 'blocked';
  return goTo(turn, cell);
}
