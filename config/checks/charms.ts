import type { Check } from './tools.ts';
import { checkEffects, checkValues, entries, reporter } from './tools.ts';

export const checkCharms: Check = ({ charms, charmRules }) => {
  const r = reporter('config/charms.ts');
  for (const [id, thing] of entries(charms)) {
    if (!thing.effects && !thing.rule && !thing.values) r.add(`charms.${id}`, 'needs effects, a rule or values');
    checkEffects(r, `charms.${id}.effects`, thing.effects ?? []);
    checkValues(r, `charms.${id}.values`, thing.values);
  }
  r.whole('charmRules.masteryWins', charmRules.masteryWins, 1);
  r.whole('charmRules.betterWins', charmRules.betterWins);
  return r.problems;
};
