import { it } from 'vitest';
import { playFullRuns } from './fullRuns.ts';

it('250 full runs with real fights end, and every state is valid: part 2 of 4', () => playFullRuns(2), 240_000);
