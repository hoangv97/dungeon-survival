import type { Check } from './tools.ts';
import { checkValues, entries, reporter } from './tools.ts';

export const checkHeroes: Check = ({ heroes, slots, skills, items, weapons }) => {
  const r = reporter('config/heroes.ts');
  for (const [name, n] of entries(slots)) r.whole(`slots.${name}`, n, 1);
  for (const [id, hero] of entries(heroes)) {
    const path = `heroes.${id}`;
    r.whole(`${path}.hp`, hero.hp, 1);
    r.element(`${path}.weapon.element`, hero.weapon.element);
    if (!weapons.power[hero.weapon.rank - 1]) r.add(`${path}.weapon.rank`, `has no power in weapons.power, and is ${hero.weapon.rank}`);
    if (!weapons.traits[hero.weapon.trait]) r.add(`${path}.weapon.trait`, `names "${hero.weapon.trait}", which is not in config/weapons.ts`);
    checkValues(r, `${path}.values`, hero.values);
    if (hero.skills.length > slots.skills) r.add(`${path}.skills`, `has more skills than slots.skills (${slots.skills})`);
    if (hero.items.length > slots.items) r.add(`${path}.items`, `has more items than slots.items (${slots.items})`);
    for (const skill of hero.skills) if (!skills[skill]) r.add(`${path}.skills`, `names "${skill}", which is not in config/skills.ts`);
    for (const item of hero.items) if (!items[item]) r.add(`${path}.items`, `names "${item}", which is not in config/items.ts`);
  }
  return r.problems;
};
