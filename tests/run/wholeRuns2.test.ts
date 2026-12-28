import { it } from 'vitest';
import { playWholeRuns } from './wholeRuns.ts';

it('100 whole runs of random steps reach the end: part 2 of 2', () => playWholeRuns(2), 120_000);
