import { it } from 'vitest';
import { checkWalks } from './tools.ts';

it('250 random walks always find a way on, with fair cards: part 4 of 4', () => checkWalks(4), 120_000);
