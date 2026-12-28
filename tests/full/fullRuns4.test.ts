import { it } from 'vitest';
import { playFullRuns } from './fullRuns.ts';

it('250 full runs with real fights end, and every state is valid: part 4 of 4', () => playFullRuns(4), 240_000);
