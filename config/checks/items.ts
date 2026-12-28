import type { Check } from './tools.ts';
import { checkEffects, entries, reporter } from './tools.ts';

export const checkItems: Check = ({ items, loot }) => {
  const r = reporter('config/items.ts');
  for (const [id, item] of entries(items)) {
    r.whole(`items.${id}.price`, item.price, 1);
    checkEffects(r, `items.${id}.effects`, item.effects);
  }
  for (const [who, gold] of entries(loot.gold)) r.range(`loot.gold.${who}`, gold);
  for (const [who, n] of entries(loot.choices)) r.whole(`loot.choices.${who}`, n, 1);
  r.whole('loot.refuseGold', loot.refuseGold);
  return r.problems;
};
