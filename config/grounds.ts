import type { Config } from '../src/engine/types.ts';

/** Special ground (RULE.md section 6). */
export const grounds: Config['grounds'] = {
  /** Cells in each area. */
  size: { min: 2, max: 4 },
  /** counterChance: for each area, to have the element that counters the boss. */
  element: { areas: 2, damage: 0.25, counterChance: 0.5 },
  blood: { areas: 1, ranks: 1, lootRanks: 1, bossStronger: 0.25, moreTrophies: 1 },
  rift: { areas: 1 },
  fog: { areas: 2 },
  collapse: { areas: 3 },
};
