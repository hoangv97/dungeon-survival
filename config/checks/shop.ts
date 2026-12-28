import type { Check } from './tools.ts';
import { reporter } from './tools.ts';

export const checkShop: Check = ({ shop }) => {
  const r = reporter('config/shop.ts');
  r.positive('shop.priceTimes', shop.priceTimes);
  r.notNegative('shop.priceGrowth', shop.priceGrowth);
  for (const price of ['skillPrice', 'charmPrice', 'weaponPrice', 'healPrice'] as const) r.whole(`shop.peddler.${price}`, shop.peddler[price], 1);
  for (const price of ['charmHp', 'weaponHp', 'energyHp'] as const) r.whole(`shop.broker.${price}`, shop.broker[price], 1);
  r.whole('shop.sellFor', shop.sellFor);
  const cheapest = Math.min(shop.peddler.charmPrice, shop.peddler.weaponPrice) * shop.priceTimes;
  if (shop.sellFor >= cheapest) r.add('shop.sellFor', `must be below the cheapest weapon or charm (${cheapest}), or buying and selling makes gold`);
  return r.problems;
};
