import { describe, expect, it } from 'vitest';
import { checkConfig } from '../../config/check.ts';
import { toText } from '../../config/checks/tools.ts';
import { PRACTICE, startPractice } from '../../src/arena/practice.ts';
import { fighters } from './randomFights.ts';

describe('the test arena', () => {
  it.each([...Object.keys(PRACTICE), ...fighters])('can start %s in every act, with a valid config', (opponent) => {
    for (const act of [1, 2, 3]) {
      const { state, cfg } = startPractice({ opponent, count: 3, act, style: 'blade', element: 'fire', defence: 'normal', slower: 1.6, cannotLose: false }, 'x');
      expect(state.phase).toBe('fight');
      expect(checkConfig(cfg).map(toText)).toEqual([]);
    }
  });
});
