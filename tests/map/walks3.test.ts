import { it } from 'vitest';
import { checkWalks } from './tools.ts';

it('250 random walks always find a way on, with fair cards: part 3 of 4', () => checkWalks(3), 120_000);
