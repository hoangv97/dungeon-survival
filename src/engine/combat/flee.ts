/** Fleeing (RULE.md section 5). */
import { change } from '../effects.ts';
import { enemyDef, isBoss } from '../lookup.ts';
import { onFled } from '../run/afterFight.ts';
import type { CombatAction, Config, FighterId, FightTurn, GameState, Refusal } from '../types.ts';
import { living } from './clock.ts';
import { TINY } from './damage.ts';
import { bonus, callRules } from './hooks.ts';

/** What fleeing from these enemies costs, or null if it is not possible. Also for the map, before a fight. */
export function fleePrice(state: GameState, enemies: { id: FighterId }[], cfg: Config): { gold: number; energy: number } | null {
  const prices = enemies.map(({ id }) => (isBoss(id) ? undefined : enemyDef(cfg, id).flee));
  if (prices.length === 0 || prices.includes(undefined)) return null;
  const times = (state.curses.includes('heavyLegs') ? cfg.curses.heavyLegs.values.fleeTimes! : 1) * Math.max(0, 1 - bonus(state, cfg, 'cheaperFlee'));
  const price = (all: number[]) => Math.ceil(Math.max(...all) * times - TINY);
  return { gold: price(prices.map((one) => one!.gold)), energy: price(prices.map((one) => one!.energy)) };
}

/** Leaves the fight. The price was paid. Also for items such as the Smoke Pot. */
export function escape(turn: FightTurn, paid: 'gold' | 'energy' | 'item', amount: number): void {
  callRules(turn, (rule, owner) => rule.fightEnd?.(turn, owner, false), () => true);
  turn.events.push({ type: 'fled', paid, amount });
  onFled(turn);
}

export function flee(turn: FightTurn, { pay }: Extract<CombatAction, { type: 'flee' }>): Refusal | null {
  const { state, fight, cfg } = turn;
  const price = fleePrice(state, living(fight), cfg);
  if (!price) return 'cannotFlee';
  if (state[pay] < price[pay]) return pay === 'gold' ? 'noGold' : 'noEnergy';
  change(turn, pay, -price[pay]);
  escape(turn, pay, price[pay]);
  return null;
}
