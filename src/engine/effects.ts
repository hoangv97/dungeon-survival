/** Changes to the resources of the player. Everything that gives or takes goes through here, so limits always hold. */
import type { CurseId, Effect, Element, Resource, Turn } from './types.ts';

/** The most the player can have, or null without a limit. */
export function limitOf({ state, cfg }: Turn, what: Resource): number | null {
  if (what === 'hp') return state.maxHp;
  if (what === 'mp') return cfg.run.mp.max;
  if (what === 'energy') return cfg.run.energy.max;
  if (what === 'gauge') return cfg.combat.finale.full;
  return null;
}

/** Adds or takes away, never below 0 or above the limit. Returns what really changed. */
export function change(turn: Turn, what: Resource, amount: number): number {
  const { state, events } = turn;
  const before = state[what];
  const limit = limitOf(turn, what) ?? Infinity;
  // Someone above the limit, for example after losing maximum HP, never loses more by gaining.
  const after = amount > 0 ? Math.max(before, Math.min(before + amount, limit)) : Math.max(before + amount, 0);
  state[what] = after;
  if (after !== before) events.push({ type: 'changed', what, amount: after - before });
  return after - before;
}

/** Paying with HP, which never takes the last one. */
export const loseHpButLive = (turn: Turn, amount: number): number =>
  change(turn, 'hp', -Math.min(amount, Math.max(turn.state.hp - 1, 0)));

/** Returns how many shards there was space for. */
export function gainShards({ state, events, cfg }: Turn, element: Element, amount: number): number {
  const fits = Math.min(amount, cfg.run.maxShards - state.shards.length);
  if (fits <= 0) return 0;
  for (let i = 0; i < fits; i++) state.shards.push(element);
  events.push({ type: 'shardsChanged', element, amount: fits });
  return fits;
}

/** Maximum HP changes at once. Every curse is held at most once. */
export function gainCurse(turn: Turn, curse: CurseId): void {
  const { state, events, cfg } = turn;
  if (state.curses.includes(curse)) return;
  state.curses.push(curse);
  events.push({ type: 'curseGained', curse });
  if (curse === 'crackedRibs') {
    state.maxHp -= cfg.curses.crackedRibs.values.maxHp!;
    const over = state.hp - state.maxHp;
    if (over > 0) change(turn, 'hp', -over);
  }
}

export function removeCurse({ state, events, cfg }: Turn, curse: CurseId): void {
  if (!state.curses.includes(curse)) return;
  state.curses = state.curses.filter((held) => held !== curse);
  events.push({ type: 'curseRemoved', curse });
  if (curse === 'crackedRibs') state.maxHp += cfg.curses.crackedRibs.values.maxHp!;
}

/**
 * Does an effect that only changes resources, and returns true.
 * Returns false for all others: combat, gear and rooms do those themselves.
 */
export function applyResourceEffect(turn: Turn, effect: Effect): boolean {
  switch (effect.do) {
    case 'hp':
      if (effect.amount < 0) loseHpButLive(turn, -effect.amount);
      else change(turn, 'hp', effect.amount);
      return true;
    case 'mp': case 'energy': case 'gold': case 'countdown': case 'gauge':
      change(turn, effect.do, effect.amount);
      return true;
    case 'shard':
      if (effect.element === 'random') return false;
      gainShards(turn, effect.element, effect.amount);
      return true;
    case 'curse':
      if (effect.curse === 'random') return false;
      gainCurse(turn, effect.curse);
      return true;
    default:
      return false;
  }
}
