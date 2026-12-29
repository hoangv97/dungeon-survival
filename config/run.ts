import type { Config } from '../src/engine/types.ts';

/** The run and its resources (RULE.md sections 2 and 3). Difficulty changes some of these: see difficulty.ts. */
export const run: Config['run'] = {
  /** New rooms until the boss comes, for each act. */
  countdown: [14, 15, 16],
  energy: { start: 18, max: 20, enter: 1 },
  mp: { start: 3, max: 10, atFightStart: 3 },
  gold: { start: 10 },
  maxShards: 5,
  stuckBossStronger: 0.2,
  fledHeal: 0.5,
  endless: { bossHp: 0.35, bossDamage: 0.2 },
};
