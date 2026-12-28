/** Night Peddler and Blood Broker (RULE.md section 13). */
import { TINY } from '../combat/damage.ts';
import { bonus } from '../combat/hooks.ts';
import { change, limitOf } from '../effects.ts';
import { changeGear } from '../gear/charms.ts';
import { counterElement, giveLoot, makeOffer } from '../gear/offers.ts';
import { entry } from '../lookup.ts';
import type { Config, GameState, Loot, LootKind, Refusal, RoomContent, Stock, Turn } from '../types.ts';
import { roomRng } from './effects.ts';

type Shop = Extract<RoomContent, { kind: 'shop' }>;

/** What a shop has, once and for all. */
export function makeStock(turn: Turn, shop: 'nightPeddler' | 'bloodBroker'): Stock[] {
  const { state, cfg } = turn;
  const { peddler, broker } = cfg.shop;
  const some = (kind: LootKind, count: number, element?: ReturnType<typeof counterElement>): Loot[] =>
    makeOffer(state, { kind, rank: state.act, count, purpose: `shop ${state.map.player}`, element }, cfg).choices;
  const sell = (all: Stock['loot'][], price: number, pay: Stock['pay']) => all.map((loot): Stock => ({ loot, price, pay, sold: false }));
  if (shop === 'bloodBroker') {
    return [...sell(some('charm', 1), broker.charmHp, 'hp'), ...sell(some('weapon', 1), broker.weaponHp, 'hp'), ...sell([{ kind: 'energy' }], broker.energyHp, 'hp')];
  }
  // The counter element is on the skill or on the weapon.
  const counter = counterElement(turn);
  const onSkill = roomRng(turn, 'counter').next() < 1 / 2;
  return [
    ...some('item', peddler.items).flatMap((loot) => sell([loot], loot.kind === 'item' ? entry(cfg.items, loot.item).price : 0, 'gold')),
    ...sell(some('skill', peddler.skills, onSkill ? counter : undefined), peddler.skillPrice, 'gold'),
    ...sell(some('charm', peddler.charms), peddler.charmPrice, 'gold'),
    ...sell(some('weapon', peddler.weapons, onSkill ? undefined : counter), peddler.weaponPrice, 'gold'),
    ...sell([{ kind: 'heal' }], peddler.healPrice, 'gold'),
  ];
}

/** What one thing costs now. The Thief's Crown makes the first of each shop free. */
export function priceNow(state: GameState, { stock }: Shop, one: Stock, cfg: Config): number {
  if (stock.filter(({ sold }) => sold).length < bonus(state, cfg, 'freeInShops')) return 0;
  if (one.pay === 'hp') return one.price;
  return Math.ceil(one.price * cfg.shop.priceTimes * (1 + cfg.shop.priceGrowth) ** state.thisAct.purchases - TINY);
}

const isHeld = ({ gear }: GameState, loot: Stock['loot']): boolean =>
  loot.kind === 'skill' ? gear.skills.some(({ id }) => id === loot.skill.id) : loot.kind === 'charm' && gear.charms.some(({ id }) => id === loot.charm.id);

/** Why one thing cannot be bought, or null. Also for the screen. */
export function buyRefusal(turn: Turn, shop: Shop, one: Stock | undefined): Refusal | null {
  const { state, cfg } = turn;
  if (!one) return 'noSuchThing';
  if (one.sold) return 'used';
  // Found somewhere else since then, or no space for any of it.
  if (isHeld(state, one.loot)) return 'slotsFull';
  if (one.loot.kind === 'heal' && state.hp >= limitOf(turn, 'hp')!) return 'slotsFull';
  if (one.loot.kind === 'energy' && state.energy >= limitOf(turn, 'energy')!) return 'slotsFull';
  const price = priceNow(state, shop, one, cfg);
  if (one.pay === 'gold') return state.gold < price ? 'noGold' : null;
  // The last HP cannot be paid.
  return price > 0 && state.hp <= price ? 'noHp' : null;
}

export function buy(turn: Turn, index: number): Refusal | null {
  const { state, events, cfg } = turn;
  const { content } = state.map.rooms[state.map.player]!;
  if (content?.kind !== 'shop') return 'notHere';
  const one = content.stock[index];
  const refusal = buyRefusal(turn, content, one);
  if (refusal) return refusal;
  const { loot, pay } = one!;
  const price = priceNow(state, content, one!, cfg);
  change(turn, pay, -price);
  if (pay === 'gold' && price > 0) state.thisAct.purchases += 1;
  one!.sold = true;
  events.push({ type: 'bought', stock: index });
  if (loot.kind === 'heal') change(turn, 'hp', cfg.shop.peddler.heal);
  else if (loot.kind === 'energy') change(turn, 'energy', cfg.shop.broker.energy);
  else giveLoot(turn, structuredClone(loot as Loot));
  return null;
}

/** Only the Night Peddler buys things. The last weapon stays. */
export function sell(turn: Turn, kind: 'weapon' | 'charm', index: number): Refusal | null {
  const { state, events, cfg } = turn;
  const { gear } = state;
  if (state.map.rooms[state.map.player]!.room !== 'nightPeddler') return 'notHere';
  if (kind === 'weapon') {
    const weapon = gear.weapons[index];
    if (!weapon) return 'noSuchThing';
    if (gear.weapons.length <= 1) return 'requirement';
    gear.weapons.splice(index, 1);
    if (gear.inHand === index) gear.inHand = 0;
    else if (gear.inHand > index) gear.inHand -= 1;
    events.push({ type: 'gaveUp', loot: { kind, weapon } });
  } else {
    const charm = gear.charms[index];
    if (!charm) return 'noSuchThing';
    changeGear(turn, () => void gear.charms.splice(index, 1));
    events.push({ type: 'gaveUp', loot: { kind, charm } });
  }
  change(turn, 'gold', cfg.shop.sellFor);
  return null;
}

/** For "stuck at 0 energy": energy or food can be paid for, here also with what selling brings. */
export function shopGivesEnergy(turn: Turn, shop: Shop): boolean {
  const { state, cfg } = turn;
  const { gear } = state;
  const canSell = state.map.rooms[state.map.player]!.room === 'nightPeddler';
  const things = canSell ? gear.weapons.length - 1 + gear.charms.length : 0;
  const rich: Turn = { ...turn, state: { ...state, gold: state.gold + things * cfg.shop.sellFor } };
  return shop.stock.some((one) => {
    const { loot } = one;
    const food = loot.kind === 'item' && entry(cfg.items, loot.item).effects.some((effect) => effect.do === 'energy' && effect.amount > 0);
    return (food || loot.kind === 'energy') && buyRefusal(rich, shop, one) === null;
  });
}
