import type { Check } from './tools.ts';
import { reporter } from './tools.ts';

export const checkGrounds: Check = ({ grounds }) => {
  const r = reporter('config/grounds.ts');
  r.range('grounds.size', grounds.size);
  if (grounds.size.min < 1) r.add('grounds.size.min', `must be at least 1, but is ${grounds.size.min}`);
  for (const kind of ['element', 'blood', 'rift', 'fog', 'collapse'] as const) r.whole(`grounds.${kind}.areas`, grounds[kind].areas);
  r.notNegative('grounds.element.damage', grounds.element.damage);
  r.share('grounds.element.counterChance', grounds.element.counterChance);
  r.notNegative('grounds.blood.bossStronger', grounds.blood.bossStronger);
  return r.problems;
};
