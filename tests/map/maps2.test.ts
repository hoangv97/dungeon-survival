import { it } from 'vitest';
import { checkMaps } from './tools.ts';

it('1,000 maps of act 2 on each difficulty follow every rule', () => checkMaps(2), 120_000);
