import type { Config } from '../src/engine/types.ts';

/** Consumables (RULE.md section 12). Prices are in gold. */
export const items: Config['items'] = {
  redVial: { price: 12, when: 'always', healing: true, effects: [{ do: 'hp', amount: 18 }] },
  blueVial: { price: 10, when: 'always', effects: [{ do: 'mp', amount: 5 }] },
  blackBread: { price: 10, when: 'map', effects: [{ do: 'energy', amount: 4 }] },
  smokePot: { price: 9, when: 'fight', effects: [{ do: 'rule', rule: 'escape' }] },
  whetstone: { price: 8, when: 'fight', effects: [{ do: 'bonusDamage', share: 0.4 }] },
  shieldSalt: { price: 8, when: 'fight', effects: [{ do: 'guardHits', hits: 1, damageTimes: 0 }] },
  bellShard: { price: 11, when: 'fight', effects: [{ do: 'stagger', amount: 25 }] },
  chalkOfReturn: { price: 14, when: 'map', effects: [{ do: 'rule', rule: 'goBack' }] },
};

/** What won fights give. */
export const loot: Config['loot'] = {
  gold: {
    monsters: { min: 6, max: 10 },
    swarm: { min: 18, max: 18 },
    elite: { min: 15, max: 20 },
    miniboss: { min: 35, max: 35 },
    boss: { min: 30, max: 30 },
  },
  choices: { monsters: 3, elite: 2, miniboss: 3, boss: 3 },
  refuseGold: 5,
  maxRank: 4,
};
