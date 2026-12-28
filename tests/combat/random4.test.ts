import { it } from 'vitest';
import { playRandomFights } from './randomFights.ts';

it('2,500 random fights end, with every number inside its limits: part 4 of 4', () => playRandomFights(3));
