/** Wearing, mastering and losing charms (RULE.md section 12). */
import { bonus } from '../combat/hooks.ts';
import { change } from '../effects.ts';
import type { GameState, OwnedCharm, Refusal, Turn } from '../types.ts';
import { slotsFor } from './slots.ts';

const inSlot = ({ worn, mastered }: OwnedCharm) => worn && !mastered;
export const hasFreeCharmSlot = (state: GameState, cfg: Turn['cfg']): boolean => state.gear.charms.filter(inSlot).length < slotsFor(state, cfg, 'charms');

/** Changes gear, and maximum HP with it. More of it does not heal, so taking a charm on and off gains nothing. */
export function changeGear(turn: Turn, doIt: () => void): void {
  const { state, cfg } = turn;
  const before = bonus(state, cfg, 'maxHp');
  doIt();
  state.maxHp += bonus(state, cfg, 'maxHp') - before;
  if (state.hp > state.maxHp) change(turn, 'hp', state.maxHp - state.hp);
}

export function wearCharm(turn: Turn, index: number, worn: boolean): Refusal | null {
  const { state, cfg } = turn;
  if (state.phase === 'fight') return 'onlyOnMap';
  if (state.phase === 'won' || state.phase === 'lost') return 'wrongPhase';
  const charm = state.gear.charms[index];
  if (!charm) return 'noSuchThing';
  if (charm.mastered) return 'used';
  if (worn && !charm.worn && !hasFreeCharmSlot(state, cfg)) return 'slotsFull';
  changeGear(turn, () => { charm.worn = worn; });
  return null;
}

/** After each won fight. A mastered charm works for the rest of the run and leaves its slot. */
export function countWonFight({ state, events, cfg }: Turn): void {
  for (const charm of state.gear.charms.filter(inSlot)) {
    charm.wins += 1;
    if (charm.wins < cfg.charmRules.masteryWins) continue;
    Object.assign(charm, { mastered: true, worn: false });
    events.push({ type: 'charmMastered', charm: charm.id });
  }
}
