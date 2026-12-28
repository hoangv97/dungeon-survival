import { startFight } from '../combat/startFight.ts';
import { bossDef, currentBoss } from '../lookup.ts';
import type { Spawn, Turn } from '../types.ts';

/** The boss takes over the room of the player, with its ground. */
export function bossComes(turn: Turn, stuck: boolean): void {
  const { state, events, cfg } = turn;
  const { map } = state;
  const boss = currentBoss(state);
  const spawn: Spawn = { id: boss, element: bossDef(cfg, boss).element, rank: state.act, hpTimes: 1 };
  Object.assign(map.rooms[map.player]!, { entered: true, safe: false, used: false, enemies: [spawn] });
  events.push({ type: 'bossComes', boss, stuck });
  startFight(turn, [spawn], map.ground[map.player] ?? null, stuck ? 'stuck' : 'boss');
}
