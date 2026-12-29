import type { Check } from './tools.ts';
import { checkEffects, checkValues, entries, reporter } from './tools.ts';

export const checkWeapons: Check = ({ weapons, loot, run, elements }) => {
  const r = reporter('config/weapons.ts');
  weapons.power.forEach((power, i) => {
    r.whole(`weapons.power.${i}`, power, 1);
    if (i > 0 && power <= weapons.power[i - 1]!) r.add(`weapons.power.${i}`, `must be above the rank before it (${weapons.power[i - 1]}), but is ${power}`);
  });
  for (const [id, trait] of entries(weapons.traits)) checkValues(r, `weapons.traits.${id}.values`, trait.values);
  for (const [style, { mp, stagger, effects }] of entries(weapons.techniques)) {
    const path = `weapons.techniques.${style}`;
    r.whole(`${path}.mp`, mp, 1);
    if (mp > run.mp.max) r.add(`${path}.mp`, `must not be above run.mp.max (${run.mp.max}), but is ${mp}`);
    r.notNegative(`${path}.stagger`, stagger);
    checkEffects(r, `${path}.effects`, effects);
    for (const effect of effects) if (effect.do === 'damage' && (effect.stacks ?? 1) > elements.maxStacks) r.add(`${path}.effects`, `gives more stacks than elements.maxStacks (${elements.maxStacks})`);
  }
  if (weapons.power.length < loot.maxRank) r.add('weapons.power', `needs a number for each rank up to loot.maxRank (${loot.maxRank}), but has ${weapons.power.length}`);
  return r.problems;
};
