/** What things are worth to the simulated player, roughly counted in HP. Taste differs a little from run to run. */
import { counterOf, currentBoss, bossDef } from '../src/engine/lookup.ts';
import { limitOf } from '../src/engine/effects.ts';
import type { CharmId, Config, CurseId, Effect, Element, GameState, ItemId, Loot, OwnedCharm, OwnedSkill, RoomId, RoomType, SeenState, TrophyId, Weapon, WeaponStyle } from './types.ts';

/** Effects read only what a player can see, so a seen state is enough for them. */
export const known = (state: SeenState): GameState => state as unknown as GameState;

/** The hero's damage changes by this against the boss of the act. */
export function elementTimes(state: SeenState, cfg: Config, element: Element): number {
  const boss = bossDef(cfg, currentBoss(known(state))).element;
  return element === counterOf(cfg, boss) ? 1.35 : cfg.elements.beats[boss] === element ? 0.85 : 1;
}

const TRAIT = { keen: 1.1, heavy: 1.08, thirsty: 1.06, flowing: 1, patient: 1.05, resonant: 1.06, vengeful: 1.04, gilded: 1.03 };
/** Mostly for the skill of the weapon. */
const STYLE: Record<WeaponStyle, number> = { blade: 1.02, staff: 1.02, scythe: 1.04, bow: 1, daggers: 1.06, hammer: 1.02, orb: 1, spear: 1.05 };
export const weaponValue = (state: SeenState, cfg: Config, { rank, element, trait, style }: Weapon): number =>
  cfg.weapons.power[rank - 1]! * 5 * (0.4 + 0.6 * elementTimes(state, cfg, element)) * TRAIT[trait] * STYLE[style] * (style === cfg.heroes[state.hero].weapon.style ? 1.08 : 1);

/** What the mark of an element does, in powers of the weapon. */
const MARK: Record<Element, number> = { fire: 0.8, poison: 1, ice: 0.35, lightning: 0.35, arcane: 0.35, light: 0.25, dark: 0.3 };

/** A skill in powers of the weapon. Targets are counted as in a mixed run. */
function powerOf(effects: Effect[], element: Element): number {
  let sum = 0;
  for (const effect of effects) {
    if (effect.do === 'damage') {
      const targets = effect.to === 'allEnemies' ? 1.35 : 1;
      sum += (effect.power * (effect.hits ?? 1) * (effect.more ? 1 + (effect.more.times - 1) * 0.4 : 1) + MARK[element] * (effect.stacks ?? 1)) * targets;
    }
    if (effect.do === 'healFromDamage') sum += 0.5;
    if (effect.do === 'turnShift') sum += Math.abs(effect.turns) * 0.9;
    if (effect.do === 'removeShields') sum += 0.2;
    if (effect.do === 'hp') sum += effect.amount * 0.12;
    if (effect.do === 'guardHits') sum += effect.hits * (1 - effect.damageTimes) * 0.7;
    if (effect.do === 'rule') sum += { halo: 1.7, twinAttacks: 2.6, omens: 0.7, repeatLast: 1.4 }[effect.rule] ?? 0;
  }
  return sum;
}
export function skillValue(state: SeenState, cfg: Config, { id, upgraded }: OwnedSkill): number {
  const { element, mp, stagger, effects } = cfg.skills[id]!;
  const power = powerOf(effects, element) * (upgraded ? 1 + cfg.skillUpgrade.bigger : 1) + ((stagger ?? cfg.combat.skillStagger) - cfg.combat.skillStagger) * 0.03;
  // More than an attack in the same turn. An attack would also give 1 MP.
  const better = power * elementTimes(state, cfg, element) - 1;
  const others = state.gear.skills.filter((one) => one.id !== id && cfg.skills[one.id]!.element === element).length;
  return Math.max(1, 4 + better * 5 + (better * 14) / (mp + 1) - others * 3);
}

const CHARM: Record<CharmId, number> = {
  ironRosary: 15, waxHeart: 15, lastCandle: 16, pilgrimsShoes: 13, beggarsBowl: 9, smugglersKnot: 8,
  fencersRing: 10, featherPin: 12, crackedBell: 9, huntersEye: 10, gluttonsTooth: 9, emberThread: 10,
  prism: 10, twinKnot: 11, ashMask: 12, glassCrown: 13, wardingSigil: 12, slowClock: 16,
};
export const charmValue = ({ id, better }: Pick<OwnedCharm, 'id' | 'better'>): number => CHARM[id] * (better ? 1.4 : 1);

const ITEM: Record<ItemId, number> = { redVial: 14, blueVial: 9, blackBread: 11, smokePot: 8, whetstone: 7, shieldSalt: 7, bellShard: 8, chalkOfReturn: 5 };
export function itemValue({ energy, countdown }: SeenState, id: ItemId): number {
  return ITEM[id] + (id === 'blackBread' && energy < countdown + 2 ? 10 : 0);
}
const TROPHY: Record<TrophyId, number> = {
  secondShadow: 14, openWound: 18, patientBlade: 13, seventhSeal: 15, brokenHourglass: 17, hollowLantern: 11,
  thiefsCrown: 14, redPact: 13, standingOvation: 18, quietStep: 11, mirrorSoul: 19, endlessThread: 15,
};
export const CURSE: Record<CurseId | 'random', number> = { crackedRibs: 14, numbHands: 10, heavyLegs: 4, hungryShadow: 9, random: 9 };

/** Gold is worth more once it buys something. */
export const goldValue = (state: SeenState, amount: number): number => amount * (state.gold < 40 ? 0.45 : 0.25);

/** HP are worth more the fewer there are. */
export function hpValue({ hp, maxHp }: SeenState, amount: number): number {
  const now = Math.max(0, Math.min(maxHp, hp + amount));
  const worth = (at: number) => at + Math.min(at, maxHp * 0.6) * 0.8;
  return worth(now) - worth(hp);
}
/** Energy that is left when the boss comes, if every step leads to a new room. */
export const spare = (state: SeenState): number => state.energy - state.countdown - 1;
export function energyValue(state: SeenState, cfg: Config, amount: number): number {
  const left = Math.min(limitOf({ state: known(state), cfg, events: [] }, 'energy')! - state.energy, amount);
  let sum = 0;
  // Up to a few more than needed are important.
  for (let i = 0; i < left; i++) sum += spare(state) + i < 0 ? 8 : spare(state) + i < 5 ? 4 : 0.8;
  return amount < 0 ? amount * (spare(state) < 3 ? 6 : 1.5) : sum;
}

export function lootValue(state: SeenState, cfg: Config, loot: Loot): number {
  switch (loot.kind) {
    case 'weapon': return weaponValue(state, cfg, loot.weapon);
    case 'skill': return skillValue(state, cfg, loot.skill);
    case 'charm': return charmValue(loot.charm);
    case 'item': return itemValue(state, loot.item);
    case 'trophy': return TROPHY[loot.trophy];
    case 'shard': return 3 + (elementTimes(state, cfg, loot.element) > 1 ? 5 : 0);
  }
}

/** What the player would carry with it instead of the worst thing of its kind. */
export function gainOf(state: SeenState, cfg: Config, loot: Loot): number {
  const value = lootValue(state, cfg, loot);
  const { gear } = state;
  const full = (count: number, slots: number) => count >= slots;
  const worst = (values: number[]) => Math.min(...values);
  switch (loot.kind) {
    case 'weapon': {
      const values = gear.weapons.map((weapon) => weaponValue(state, cfg, weapon));
      const best = Math.max(...values);
      // A second weapon is mostly for its element.
      return value > best ? value - best : full(values.length, cfg.slots.weapons) ? Math.max(0, value - worst(values)) * 0.3 : value * 0.12;
    }
    case 'skill': {
      const values = gear.skills.map((skill) => skillValue(state, cfg, skill));
      return full(values.length, cfg.slots.skills) ? value - worst(values) : value;
    }
    case 'item': return full(gear.items.length, cfg.slots.items) ? value - worst(gear.items.map((id) => itemValue(state, id))) : value;
    case 'shard': return state.shards.length >= cfg.run.maxShards ? 0 : value;
    case 'charm': return gear.charms.filter(({ worn, mastered }) => worn && !mastered).length < cfg.slots.charms ? value : value * 0.4;
    case 'trophy': return value;
  }
}

/** What some effects of an event are worth. */
export function effectsValue(state: SeenState, cfg: Config, effects: Effect[], danger: (enemies: 'monsters' | 'elite') => number): number {
  let sum = 0;
  for (const effect of effects) {
    switch (effect.do) {
      case 'hp': sum += hpValue(state, effect.amount); break;
      case 'mp': sum += effect.amount * 1.2; break;
      case 'gold': sum += effect.amount < 0 ? effect.amount * 0.45 : goldValue(state, effect.amount); break;
      case 'energy': sum += energyValue(state, cfg, effect.amount); break;
      case 'shard': sum += 4; break;
      case 'curse': sum -= CURSE[effect.curse]; break;
      case 'offer': sum += { skill: 8, weapon: 14, charm: 13, item: 9, trophy: 15, shard: 4 }[effect.kind] * (effect.upgraded ? 1.8 : 1); break;
      case 'learnPattern': sum += 1; break;
      case 'fight': sum -= danger(effect.enemies) - (effect.enemies === 'elite' ? 20 : 11); break;
      case 'rule': sum += { copySkill: 8, bladeOfAct: 16, giveItem: -9 }[effect.rule] ?? 0; break;
    }
  }
  return sum;
}

/** What a room is worth without its fights, before entering it. */
export function roomValue(state: SeenState, cfg: Config, room: RoomId): number {
  const { hp, maxHp, mp, gold, curses, shards, gear, countdown } = state;
  const missing = maxHp - hp;
  const weak = gear.weapons.every(({ rank }) => rank < state.act + 1);
  switch (room) {
    case 'nave': return 3;
    case 'brokenStair': return 3 + energyValue(state, cfg, cfg.roomEffects.brokenStair.energy);
    // Fights bring a skill, gold and progress of the charms.
    case 'monsterRoom': return 15 + (gear.skills.length < cfg.slots.skills ? 6 : 0);
    case 'swarmRoom': return 20 + (gear.skills.length < cfg.slots.skills ? 6 : 0);
    case 'eliteRoom': return 27;
    case 'minibossSanctum': return 46;
    case 'emberRest': return Math.max(9, hpValue(state, Math.min(missing, cfg.roomEffects.emberRest.heal)));
    case 'manaSpring': return Math.min(10 - mp, cfg.roomEffects.manaSpring.mp) * 1.4 + 2;
    case 'quietChapel': return curses.length > 0 ? 12 : Math.min(10, hpValue(state, Math.min(missing, cfg.roomEffects.quietChapel.heal))) + 2;
    case 'armory': return weak ? 24 : 12;
    case 'skillShrine': return gear.skills.length < cfg.slots.skills ? 17 : 9;
    case 'charmReliquary': return 14;
    case 'elementForge': return shards.some((element) => elementTimes(state, cfg, element) > 1) ? 20 : shards.length > 0 ? 5 : 2;
    case 'nightPeddler': return gold >= 35 ? 20 : gold >= 12 ? 11 : 3;
    case 'bloodBroker': return hp > maxHp * 0.6 ? 11 + (spare(state) < 1 ? 14 : 0) : 3;
    case 'gambler': return 3;
    case 'strangerAtTheDoor': return 12;
    case 'crackedMirror': return 10;
    case 'sealedCoffin': return 12;
    case 'woundedKnight': return 12;
    case 'burningLibrary': return 9;
    case 'altarOfHaste': return countdown > 6 ? 4 : countdown > 3 ? 2 : 14;
    case 'hourglassRoom': return spare(state) > 3 ? 14 : 5;
    case 'cursedThrone': return weak ? 14 : 5;
    case 'watchersEye': return 4;
    case 'boneOracle': return 4;
  }
}
export const TYPE_VALUE: Record<RoomType, number> = { path: 3, threat: 5, haven: 9, arsenal: 14, market: 9, fate: 10, rite: 7, omen: 4 };
