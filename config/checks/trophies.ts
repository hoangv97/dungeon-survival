import type { Check } from './tools.ts';
import { checkEffects, checkValues, entries, reporter } from './tools.ts';

export const checkTrophies: Check = ({ trophies }) => {
  const r = reporter('config/trophies.ts');
  for (const [id, thing] of entries(trophies)) {
    if (!thing.effects && !thing.rule && !thing.values) r.add(`trophies.${id}`, 'needs effects, a rule or values');
    checkEffects(r, `trophies.${id}.effects`, thing.effects ?? []);
    checkValues(r, `trophies.${id}.values`, thing.values);
  }
  return r.problems;
};
