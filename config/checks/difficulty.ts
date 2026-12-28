import type { Config, Difficulty } from '../../src/engine/types.ts';
import { listNumbers } from '../overrides.ts';
import { reporter } from './tools.ts';
import type { Problem } from './tools.ts';

/** Every path must lead to a number that exists. */
export function checkDifficulty(base: Config, difficulty: Record<Difficulty, Record<string, number>>): Problem[] {
  const r = reporter('config/difficulty.ts');
  const known = new Set(listNumbers(base).map(([path]) => path));
  for (const [level, changes] of Object.entries(difficulty)) {
    for (const path of Object.keys(changes)) if (!known.has(path)) r.add(`${level} "${path}"`, 'is not the path of a number in the config');
  }
  return r.problems;
}
