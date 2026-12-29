import type { Config } from '../src/engine/types.ts';

/** Dodge and Parry (RULE.md section 11), in milliseconds. Windows are this long before and after a hit. */
export const timing: Config['timing'] = {
  /** Every attack takes this many times as long as written in enemies.ts and bosses.ts. Raise it to make all defending slower. Each enemy has its own factor on top: "slower" there. */
  slower: 2,
  dodge: { perfect: 90, good: 240 },
  parry: { perfect: 60, good: 140 },
  wideTimes: 1.7,
  /** Factor on all windows. The difficulty changes it, and each enemy has its own: "window" in enemies.ts and bosses.ts. */
  windowTimes: 1,
  /** Limits for the times written in enemies.ts and bosses.ts, before they are made slower. */
  firstHitAfter: 600,
  betweenHits: 250,
  /** The least that may be left in a real fight, after "slower" of the enemy and of the difficulty. */
  least: { first: 1080, between: 450 },
  ready: 1500,
};
