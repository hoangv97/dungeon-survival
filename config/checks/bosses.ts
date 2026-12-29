import type { Check } from './tools.ts';
import { entries, reporter } from './tools.ts';

import { checkPatterns, checkAttackTiming } from './patterns.ts';

export const checkBosses: Check = ({ bosses, enabled, run, timing }) => {
  const r = reporter('config/bosses.ts');
  for (const [id, boss] of entries(bosses)) {
    const path = `bosses.${id}`;
    boss.hp.forEach((hp, act) => r.positive(`${path}.hp.${act}`, hp));
    boss.damage.forEach((damage, act) => r.positive(`${path}.damage.${act}`, damage));
    r.positive(`${path}.speed`, boss.speed);
    r.element(`${path}.element`, boss.element);
    checkAttackTiming(r, path, boss, timing);
    checkPatterns(r, path, boss.patterns, { order: boss.order, secondHalf: boss.secondHalf }, timing);
  }
  const ready = entries(bosses).filter(([id]) => enabled.bosses[id]).length;
  if (ready < run.countdown.length) r.add('enabled.bosses', `must leave at least ${run.countdown.length} bosses on, one for each act, but leaves ${ready}`);
  return r.problems;
};
