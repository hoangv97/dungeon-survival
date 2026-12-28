import type { Config } from '../src/engine/types.ts';

/** Curses (RULE.md section 7). */
export const curses: Config['curses'] = {
  crackedRibs: { values: { maxHp: 10 } },
  /** Good parries give no MP. */
  numbHands: { values: {} },
  heavyLegs: { values: { fleeTimes: 2 } },
  hungryShadow: { values: { gold: 1 } },
};
