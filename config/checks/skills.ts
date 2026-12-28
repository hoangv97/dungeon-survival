import type { Check } from './tools.ts';
import { checkEffects, entries, reporter } from './tools.ts';

export const checkSkills: Check = ({ skills, run, skillUpgrade }) => {
  const r = reporter('config/skills.ts');
  for (const [id, skill] of entries(skills)) {
    r.element(`skills.${id}.element`, skill.element);
    r.whole(`skills.${id}.mp`, skill.mp, 1);
    if (skill.mp > run.mp.max) r.add(`skills.${id}.mp`, `must not be above run.mp.max (${run.mp.max}), but is ${skill.mp}`);
    if (skill.effects.length === 0) r.add(`skills.${id}.effects`, 'needs at least one effect');
    checkEffects(r, `skills.${id}.effects`, skill.effects);
  }
  r.notNegative('skillUpgrade.bigger', skillUpgrade.bigger);
  r.whole('skillUpgrade.cheaper', skillUpgrade.cheaper);
  return r.problems;
};
