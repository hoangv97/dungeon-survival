import { it } from 'vitest';
import { checkMaps } from './tools.ts';

it('1,000 maps of act 3 on each difficulty follow every rule', () => checkMaps(3), 120_000);
