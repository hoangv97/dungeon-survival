import type { Config } from '../src/engine/types.ts';

/** Shops (RULE.md section 13). */
export const shop: Config['shop'] = {
  /** For difficulty. */
  priceTimes: 1,
  /** All gold prices rise by this share with each purchase, until the act ends. */
  priceGrowth: 0.2,
  peddler: { items: 3, skills: 1, charms: 1, weapons: 1, skillPrice: 25, charmPrice: 35, weaponPrice: 40, heal: 10, healPrice: 8 },
  /** Prices in HP. */
  broker: { charmHp: 12, weaponHp: 15, energy: 4, energyHp: 8 },
  sellFor: 10,
};
