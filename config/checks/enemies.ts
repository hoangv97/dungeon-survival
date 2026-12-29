import type { Check } from './tools.ts';
import { entries, reporter } from './tools.ts';

import { checkPatterns, checkAttackTiming } from './patterns.ts';

export const checkEnemies: Check = ({ enemies, timing }) => {
  const r = reporter('config/enemies.ts');
  for (const [id, enemy] of entries(enemies)) {
    const path = `enemies.${id}`;
    r.positive(`${path}.hp`, enemy.hp);
    r.positive(`${path}.speed`, enemy.speed);
    r.positive(`${path}.damage`, enemy.damage);
    if (enemy.tier === 'miniboss') {
      if (enemy.flee) r.add(`${path}.flee`, 'must not exist, because nobody flees from a miniboss');
    } else if (!enemy.flee) r.add(`${path}.flee`, 'is missing');
    else {
      r.whole(`${path}.flee.gold`, enemy.flee.gold, 1);
      r.whole(`${path}.flee.energy`, enemy.flee.energy, 1);
    }
    checkAttackTiming(r, path, enemy, timing);
    checkPatterns(r, path, enemy.patterns, { order: enemy.order, secondHalf: enemy.secondHalf }, timing);
  }
  return r.problems;
};
