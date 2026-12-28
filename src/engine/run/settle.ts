/** What happens by itself between the actions of the player. */
import { currentBoss, hasTrophy } from '../lookup.ts';
import { isPeaceful, typeOf } from '../map/roomType.ts';
import { breakWall } from '../map/waysOn.ts';
import { canGainEnergyHere } from '../rooms/canGainEnergyHere.ts';
import type { Config, GameState, Refusal, Turn } from '../types.ts';
import { bossComes } from './boss.ts';

/** The boss of this act is beaten. Only the trophy and continueToNextAct are left. */
export const actIsOver = ({ stats, bosses, act }: Pick<GameState, 'stats' | 'bosses' | 'act'>): boolean => stats.bossesBeaten.includes(currentBoss({ bosses, act }));

/** Why the player cannot do something on the map now, or null. */
export function onMap(state: GameState): Refusal | null {
  if (state.phase === 'fight') return 'onlyOnMap';
  return (state.phase === 'map' || state.phase === 'room') && !actIsOver(state) ? null : 'wrongPhase';
}

/** HP for entering a room without energy, or null without the Red Pact. */
export const hpForEntering = (state: GameState, cfg: Config): number | null => (hasTrophy(state, 'redPact') ? cfg.trophies.redPact!.values!.hp! : null);

/** No way to move, and none to change that. */
export function isStuck(state: GameState, cfg: Config): boolean {
  if (state.energy >= cfg.run.energy.enter || canGainEnergyHere(state, cfg)) return false;
  const hp = hpForEntering(state, cfg);
  return hp === null || state.hp <= hp;
}

/** The current room still has something for the player. */
function wantsAttention({ map }: GameState, cfg: Config): boolean {
  const { room, used } = map.rooms[map.player]!;
  return !used && isPeaceful(room, cfg) && typeOf(room, cfg) !== 'path';
}

/**
 * Must be called at the end of every action outside fights. Shows the next offer or goes back to the map,
 * breaks a wall if nothing leads on, and calls the boss if the player is stuck.
 */
export function settleMap(turn: Turn): void {
  const { state, events, cfg } = turn;
  if (state.phase === 'fight' || state.phase === 'won' || state.phase === 'lost') return;
  if (!state.offer && !state.replacing && state.moreOffers.length > 0) {
    state.offer = state.moreOffers.shift()!;
    events.push({ type: 'offered', offer: state.offer });
  }
  if (state.offer || state.replacing) {
    state.phase = 'loot';
    return;
  }
  if (actIsOver(state)) {
    state.phase = 'map';
    return;
  }
  state.phase = wantsAttention(state, cfg) ? 'room' : 'map';
  breakWall(turn);
  if (isStuck(state, cfg)) bossComes(turn, true);
}
