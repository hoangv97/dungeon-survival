import { describe, expect, it } from 'vitest';
import { config } from '../../config/index.ts';
import { BOSSES } from '../../src/engine/ids.ts';
import { SECOND_LOOK } from '../../src/ui/drawings/bosses.ts';
import { isSecond } from '../../src/ui/drawings/Picture.tsx';
import { STYLES } from '../../src/ui/styles/index.tsx';

describe('the final art', () => {
  it('has a second look for every boss, from half HP', () => {
    expect(Object.keys(SECOND_LOOK).sort()).toEqual([...BOSSES].sort());
    const { secondHalfAt } = config.combat;
    expect([isSecond(1), isSecond(secondHalfAt + 0.01), isSecond(secondHalfAt), isSecond(0.1)]).toEqual([false, false, true, true]);
  });

  it('marks the 2 chosen styles as finished', () => {
    expect(Object.values(STYLES).filter(({ rough }) => !rough).map(({ id }) => id)).toEqual(expect.arrayContaining(['glass', 'woodcut']));
  });
});
