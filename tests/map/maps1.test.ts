import { it } from 'vitest';
import { checkMaps } from './tools.ts';

it('1,000 maps of act 1 on each difficulty follow every rule', () => checkMaps(1), 120_000);
