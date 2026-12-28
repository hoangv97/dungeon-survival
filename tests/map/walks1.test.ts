import { it } from 'vitest';
import { checkWalks } from './tools.ts';

it('250 random walks always find a way on, with fair cards: part 1 of 4', () => checkWalks(1), 120_000);
