import type { Check } from './tools.ts';
import { entries, reporter } from './tools.ts';

export const checkCurses: Check = ({ curses, heroes }) => {
  const r = reporter('config/curses.ts');
  for (const [id, curse] of entries(curses)) for (const [name, n] of entries(curse.values)) r.notNegative(`curses.${id}.values.${name}`, n);
  const lowest = Math.min(...Object.values(heroes).map((hero) => hero.hp));
  if (curses.crackedRibs.values.maxHp! >= lowest) r.add('curses.crackedRibs.values.maxHp', `must be below the HP of every hero (${lowest})`);
  return r.problems;
};
