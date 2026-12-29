import type { Difficulty } from '../src/engine/types.ts';

/**
 * What each difficulty changes (RULE.md section 14). Everything else is the same.
 * On the left is the path of a number in the config: file, then names, joined with dots.
 */
export const difficulty: Record<Difficulty, Record<string, number>> = {
  easy: {
    'run.energy.start': 20,
    'map.tiles.perAct.energy': 5,
    'combat.enemyHp': 0.85,
    'combat.enemyDamage': 0.75,
    'timing.slower': 2.3,
    'timing.windowTimes': 1.25,
    'shop.priceTimes': 0.8,
    'grounds.collapse.areas': 2,
  },
  normal: {},
  hard: {
    'run.energy.start': 16,
    'map.tiles.perAct.energy': 3,
    'combat.enemyHp': 1.15,
    'combat.enemyDamage': 1.25,
    'timing.slower': 1.8,
    'timing.windowTimes': 0.85,
    'shop.priceTimes': 1.2,
    'grounds.collapse.areas': 4,
  },
};
