import type { Config } from '../src/engine/types.ts';

/** Dodge and Parry (RULE.md section 11), in milliseconds. Windows are this long before and after a hit. */
export const timing: Config['timing'] = {
  /** Every attack takes this many times as long as written in enemies.ts and bosses.ts. Raise it to make all defending slower. */
  slower: 2,
  dodge: { perfect: 90, good: 240 },
  parry: { perfect: 60, good: 140 },
  wideTimes: 1.7,
  /** Limits for the times written in enemies.ts and bosses.ts, before they are made slower. */
  firstHitAfter: 600,
  betweenHits: 250,
  ready: 1500,
};
