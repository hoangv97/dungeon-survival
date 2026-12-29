/** What the hero can do on their turn (RULE.md sections 11 and 12). */
import { change, loseHpButLive } from '../effects.ts';
import { entry } from '../lookup.ts';
import type { CombatAction, Config, Effect, Fighter, FightTurn, OwnedSkill, Refusal, WeaponStyle } from '../types.ts';
import { enemyByKey, living, waitOf } from './clock.ts';
import { hitEnemy } from './damage.ts';
import { dealsDamage, runEffects, scaled, useElement } from './effects.ts';
import { endHeroTurn, settle, showOrder } from './flow.ts';
import { dearerSkills } from './heroStatus.ts';
import { bonus, weaponOf } from './hooks.ts';
import { gearRefusals, TWIN_ATTACKS } from './rules/gear.ts';

type Act<Type extends CombatAction['type']> = Extract<CombatAction, { type: Type }>;

/** Names in the data of the hero with which a rule changes a skill: its place in the list follows. */
export const SKILL_BLOCKED = 'blocked:';
export const SKILL_COST = 'cost:';
const SKILL_USED = 'skillUsed';

/** Why these effects cannot be used now, or null. */
const refusalOf = (turn: FightTurn, effects: Effect[]): Refusal | null =>
  effects.map((effect) => (effect.do === 'rule' ? gearRefusals[effect.rule]?.(turn) : null)).find((refusal) => !!refusal) ?? null;

function find({ fight }: FightTurn, key: number): Fighter | null {
  const enemy = enemyByKey(fight, key);
  return enemy && enemy.hp > 0 ? enemy : null;
}

function leaveOmen({ state, cfg }: FightTurn, enemy: Fighter, count = 1): void {
  if (weaponOf(state).style === 'scythe' && enemy.hp > 0) enemy.omens = Math.min(cfg.combat.styles.scythe.max, enemy.omens + count);
}

/** Every main action ends like this. */
function endMain(turn: FightTurn): null {
  const { state, fight, cfg } = turn;
  if (weaponOf(state).style === 'blade') fight.hero.tempo = Math.min(cfg.combat.styles.blade.max, fight.hero.tempo + 1);
  endHeroTurn(turn);
  return null;
}
/** Every free action ends like this. */
function endFree(turn: FightTurn): null {
  if (!settle(turn)) showOrder(turn);
  return null;
}

/** Power and stagger of a basic attack with this weapon, and how often it strikes. */
function attackOf({ combat }: Config, style: WeaponStyle): { times: number; stagger: number; strikes: number } {
  const { stagger } = combat.attack;
  const { daggers, hammer, orb, bow } = combat.styles;
  if (style === 'daggers') return { times: daggers.attack, stagger: stagger / daggers.strikes, strikes: daggers.strikes };
  if (style === 'hammer') return { times: hammer.attack, stagger: hammer.stagger, strikes: 1 };
  return { times: style === 'bow' ? bow.attack : style === 'orb' ? orb.attack : 1, stagger, strikes: 1 };
}

/** The Spear goes on into the next enemy in the row. */
const behind = ({ fight }: FightTurn, target: Fighter): Fighter | undefined => {
  const others = living(fight).filter((enemy) => enemy !== target);
  return others.find(({ key }) => key > target.key) ?? others[0];
};

export function attack(turn: FightTurn, action: Act<'attack'>): Refusal | null {
  const { state, events, cfg } = turn;
  const { combat } = cfg;
  const target = find(turn, action.target);
  if (!target) return 'noSuchThing';
  const weapon = weaponOf(state);
  const { data, shard } = turn.fight.hero;
  events.push({ type: 'heroActed', action: 'attack', element: shard ?? weapon.element });
  // Shadow Twin lets it hit twice.
  const twins = Number(data[TWIN_ATTACKS] ?? 0);
  if (twins > 0) data[TWIN_ATTACKS] = twins - 1;
  const { times, stagger, strikes } = attackOf(cfg, weapon.style);
  const { spear, hammer } = combat.styles;
  const isSpear = weapon.style === 'spear';
  const second = isSpear ? behind(turn, target) : undefined;
  let landed = false;
  for (let hits = twins > 0 ? strikes + strikes : strikes; hits > 0; hits--) {
    const element = useElement(turn, weapon.element);
    const hit = { source: 'attack', element, power: combat.attack.power, stagger } as const;
    const { blocked } = hitEnemy(turn, target, { ...hit, times: isSpear && !second ? 1 + spear.alone : times });
    if (!blocked) landed = true;
    if (second) hitEnemy(turn, second, { ...hit, times: spear.behind });
  }
  if (landed) leaveOmen(turn, target);
  if (weapon.style === 'hammer') turn.fight.hero.nextTurn += hammer.later * waitOf(turn.fight, 'hero', cfg);
  change(turn, 'mp', combat.attack.mp + bonus(state, cfg, 'attackMp'));
  return endMain(turn);
}

/** What a skill does and costs before marks and rules. An upgraded one has bigger numbers, or costs less if it has none. */
export function skillNow({ cfg }: Pick<FightTurn, 'cfg'>, { id, upgraded }: OwnedSkill): { effects: Effect[]; mp: number } {
  const { effects, mp } = entry(cfg.skills, id);
  if (!upgraded) return { effects, mp };
  const bigger = scaled(effects, 1 + cfg.skillUpgrade.bigger);
  return bigger ? { effects: bigger, mp } : { effects, mp: mp - cfg.skillUpgrade.cheaper };
}

/** Borrowed Thought becomes the last skill, only weaker. What that costs in HP is not paid again. */
function withLastSkill(turn: FightTurn, effects: Effect[]): Effect[] {
  const last = turn.state.gear.skills.find(({ id }) => id === turn.fight.hero.lastSkill);
  return effects.flatMap((effect) => {
    if (effect.do !== 'rule' || effect.rule !== 'repeatLast') return [effect];
    const again = last ? withoutCosts(skillNow(turn, last).effects) : [];
    return scaled(again, effect.share ?? 1) ?? again;
  });
}
const withoutCosts = (effects: Effect[]) => effects.filter((effect) => !(effect.do === 'hp' && effect.amount < 0));

/** MP for a skill now. A discount never goes below 1. */
export function skillCost(turn: FightTurn, index: number): number {
  const { state, fight, cfg } = turn;
  const { mp } = skillNow(turn, state.gear.skills[index]!);
  const swapped = fight.hero.data[SKILL_COST + index];
  const cost = typeof swapped === 'number' ? swapped : mp;
  return Math.max(Math.min(cost, 1), cost - bonus(state, cfg, 'cheaperSkills')) + dearerSkills(turn);
}

export function skill(turn: FightTurn, action: Act<'skill'>): Refusal | null {
  const { state, events, fight, cfg } = turn;
  const { hero } = fight;
  const { staff } = cfg.combat.styles;
  const owned = state.gear.skills[action.skill];
  const target = find(turn, action.target);
  if (!owned || !target) return 'noSuchThing';
  if (hero.data[SKILL_BLOCKED + action.skill]) return 'requirement';
  const { effects: written } = skillNow(turn, owned);
  const refusal = refusalOf(turn, written);
  if (refusal) return refusal;

  const cost = skillCost(turn, action.skill);
  let withHp = 0;
  if (action.payHp) {
    // The Reaper pays HP for what is missing, or for 1 MP if nothing is.
    const hpForMp = cfg.heroes[state.hero].values.hpForMp;
    if (!hpForMp) return 'requirement';
    withHp = Math.min(cost, Math.max(1, cost - state.mp));
    if (state.hp <= withHp * hpForMp) return 'noHp';
    change(turn, 'hp', -withHp * hpForMp);
  } else if (state.mp < cost) return 'noMp';
  change(turn, 'mp', -(cost - withHp));
  if (weaponOf(state).style === 'orb') hero.charge = Math.min(cfg.combat.styles.orb.max, hero.charge + cost);

  const { element, stagger } = entry(cfg.skills, owned.id);
  const effects = withLastSkill(turn, written);
  events.push({ type: 'heroActed', action: 'skill', skill: owned.id, element: hero.shard ?? element });
  const isStaff = weaponOf(state).style === 'staff';
  let times = 1;
  if (isStaff && dealsDamage(effects)) {
    const same = hero.motes.filter((mote) => mote === element);
    times += (hero.motes.length - same.length) * staff.damage;
    hero.motes = same;
  }
  const source = { element, target, stagger: stagger ?? cfg.combat.skillStagger, times };
  const hit = runEffects(turn, effects, source);
  // Mirror Soul: the first skill of the fight works twice. What it costs is paid once.
  if (!hero.data[SKILL_USED] && bonus(state, cfg, 'firstSkillAgain') > 0) for (const key of runEffects(turn, withoutCosts(effects), source)) hit.add(key);
  hero.data[SKILL_USED] = true;
  for (const key of hit) leaveOmen(turn, enemyByKey(fight, key)!);
  const hp = bonus(state, cfg, 'skillHp');
  if (hp > 0) loseHpButLive(turn, hp);
  if (isStaff && hero.motes.length < staff.max) hero.motes.push(element);
  if (!written.some((effect) => effect.do === 'rule' && effect.rule === 'repeatLast')) hero.lastSkill = owned.id;
  change(turn, 'gauge', cfg.combat.finale.perSkill);
  return endMain(turn);
}

/** MP for the skill of the weapon in hand, or null if it has none. */
export function techniqueCost(turn: FightTurn): number | null {
  const technique = turn.cfg.weapons.techniques[weaponOf(turn.state).style];
  return technique ? technique.mp + dearerSkills(turn) : null;
}

/** The skill of the weapon in hand, with the element of the weapon. */
export function technique(turn: FightTurn, action: Act<'technique'>): Refusal | null {
  const { state, events, fight, cfg } = turn;
  const weapon = weaponOf(state);
  const own = cfg.weapons.techniques[weapon.style];
  const target = find(turn, action.target);
  if (!target) return 'noSuchThing';
  const cost = techniqueCost(turn);
  if (!own || cost === null) return 'requirement';
  if (state.mp < cost) return 'noMp';
  change(turn, 'mp', -cost);
  events.push({ type: 'heroActed', action: 'technique', element: fight.hero.shard ?? weapon.element });
  const hit = runEffects(turn, own.effects, { element: weapon.element, target, stagger: own.stagger, times: 1 });
  for (const key of hit) leaveOmen(turn, enemyByKey(fight, key)!, own.omens);
  if (weapon.style === 'orb') fight.hero.charge = 0;
  change(turn, 'gauge', cfg.combat.finale.perSkill);
  return endMain(turn);
}

export function finale(turn: FightTurn, action: Act<'finale'>): Refusal | null {
  const { state, events, cfg } = turn;
  const { full, power, stagger } = cfg.combat.finale;
  const target = find(turn, action.target);
  if (!target) return 'noSuchThing';
  if (state.gauge < full) return 'gaugeNotFull';
  change(turn, 'gauge', -full);
  const element = useElement(turn, weaponOf(state).element);
  events.push({ type: 'heroActed', action: 'finale', element });
  hitEnemy(turn, target, { source: 'finale', element, power, stagger });
  return endMain(turn);
}

/** Takes all omens of one enemy. */
export function reap(turn: FightTurn, action: Act<'reap'>): Refusal | null {
  const { state, events, cfg } = turn;
  const target = find(turn, action.target);
  if (!target) return 'noSuchThing';
  if (weaponOf(state).style !== 'scythe' || target.omens === 0) return 'requirement';
  const element = useElement(turn, weaponOf(state).element);
  events.push({ type: 'heroActed', action: 'reap', element });
  // A shield blocks the hit, and the omens stay.
  const { omens } = target;
  const { blocked } = hitEnemy(turn, target, { source: 'reap', element, power: omens * cfg.combat.styles.scythe.reap, stagger: 0 });
  if (!blocked) target.omens = 0;
  return endMain(turn);
}

/** Counts the shots of this fight, in the data of the hero. */
const SHOTS = 'shots';
/** MP for a precision shot now. The Archer's first ones are free. */
export function shotCost({ state, fight, cfg }: Pick<FightTurn, 'state' | 'fight' | 'cfg'>): number {
  return Number(fight.hero.data[SHOTS] ?? 0) < (cfg.heroes[state.hero].values.freeShots ?? 0) ? 0 : cfg.combat.shot.mp;
}

export function shoot(turn: FightTurn, action: Act<'shoot'>): Refusal | null {
  const { state, events, cfg } = turn;
  const { shot, styles } = cfg.combat;
  const target = find(turn, action.target);
  if (!target) return 'noSuchThing';
  if (action.weakPoint && !target.weakPointOpen) return 'requirement';
  const cost = shotCost(turn);
  if (state.mp < cost) return 'noMp';
  change(turn, 'mp', -cost);
  turn.fight.hero.data[SHOTS] = Number(turn.fight.hero.data[SHOTS] ?? 0) + 1;
  const weapon = weaponOf(state);
  const element = useElement(turn, weapon.element);
  events.push({ type: 'heroActed', action: 'shoot', element });
  hitEnemy(turn, target, {
    source: 'shoot', element, power: weapon.style === 'bow' ? styles.bow.shot : shot.power,
    stagger: action.weakPoint ? shot.weakPointStagger : shot.stagger, times: action.weakPoint ? shot.weakPointTimes : 1, weakPoint: action.weakPoint,
  });
  return endFree(turn);
}

export function swapWeapon(turn: FightTurn, action: Act<'swapWeapon'>): Refusal | null {
  const { state, fight, cfg } = turn;
  const { gear } = state;
  const { hero } = fight;
  if (!gear.weapons[action.weapon] || action.weapon === gear.inHand) return 'noSuchThing';
  if (hero.weaponSwapped) return 'oncePerTurn';
  gear.inHand = action.weapon;
  hero.weaponSwapped = true;
  if (!hero.data.swapped) change(turn, 'mp', bonus(state, cfg, 'firstSwapMp'));
  hero.data.swapped = true;
  return endFree(turn);
}

export function breakShard(turn: FightTurn, action: Act<'breakShard'>): Refusal | null {
  const { state, events, fight } = turn;
  const element = state.shards[action.shard];
  if (!element) return 'noShard';
  if (fight.hero.shardBroken) return 'oncePerTurn';
  state.shards.splice(action.shard, 1);
  events.push({ type: 'shardsChanged', element, amount: -1 });
  Object.assign(fight.hero, { shard: element, shardBroken: true });
  return endFree(turn);
}

export function useItem(turn: FightTurn, action: Act<'useItem'>): Refusal | null {
  const { state, events, fight, cfg } = turn;
  const id = state.gear.items[action.item];
  if (!id) return 'noItem';
  const target = action.target === undefined ? living(fight)[0]! : find(turn, action.target);
  if (!target) return 'noSuchThing';
  const item = entry(cfg.items, id);
  if (item.when === 'map') return 'onlyOnMap';
  if (fight.hero.itemUsed) return 'oncePerTurn';
  const refusal = refusalOf(turn, item.effects);
  if (refusal) return refusal;
  state.gear.items.splice(action.item, 1);
  fight.hero.itemUsed = true;
  events.push({ type: 'itemUsed', item: id });
  const stronger = 1 + bonus(state, cfg, 'strongerItems');
  runEffects(turn, scaled(item.effects, stronger) ?? item.effects, { element: weaponOf(state).element, target, stagger: 0, times: 1 });
  return endFree(turn);
}
