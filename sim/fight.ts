/** What the simulated player does in a fight: tries every action on a small copy and takes the one that looks best. */
import { living } from '../src/engine/combat/clock.ts';
import { fleePrice } from '../src/engine/combat/flee.ts';
import { shotCost, techniqueCost } from '../src/engine/combat/heroActs.ts';
import { weaponOf } from '../src/engine/combat/hooks.ts';
import { enemyDef, isBoss } from '../src/engine/lookup.ts';
import type { CombatAction, Config, Element, Fighter, GameState, HeroStatus, MapRoom } from '../src/engine/types.ts';
import { getsThrough } from './defenders.ts';
import type { Defender, Player } from './defenders.ts';
import { step } from './step.ts';

/** The state with only the part of the map that a fight needs. Copying it is much faster. */
function small(state: GameState): GameState {
  const { map } = state;
  const here = map.rooms[map.player]!;
  const cells = [map.player, map.previous, ...(here.nest === undefined ? [] : map.nests[here.nest]!.cells)];
  const rooms: Record<string, MapRoom> = {};
  for (const cell of cells) rooms[cell] = map.rooms[cell]!;
  return { ...state, learned: [], map: { ...map, rooms, draws: {}, tiles: {}, ground: {} } };
}

const damageOf = (enemy: Fighter) => enemy.damage * 2;

/** What the stacks on an enemy still do, in HP of the enemy or of the hero. The next stack may be the full one, so more are worth more. */
function markWorth({ mark, hp, rank }: Fighter, cfg: Config, power: number, threat: number): number {
  if (!mark) return 0;
  const { marks } = cfg.elements;
  const { stacks, turns, stays, element } = mark;
  const hurts = (each: number, times: number) => Math.min(hp, each * stacks * (1 + (rank - 1) * marks.perRank) * times) * 0.6;
  const near = stacks / cfg.elements.maxStacks;
  const reaction = power * 0.1;
  const own: Record<Element, () => number> = {
    fire: () => hurts(marks.fire.damage, turns) + power * marks.fire.flare * 0.5 * near,
    poison: () => hurts(marks.poison.damage, stays ? 6 : turns),
    ice: () => threat * (stacks * marks.ice.slower * turns * 0.5 + 0.5 * near),
    lightning: () => power * marks.lightning.bolt * 0.6 * near,
    arcane: () => power * (stacks * marks.arcane.moreDamage * turns * 0.7 + marks.arcane.mp * 0.25 * near),
    light: () => threat * (stacks * marks.light.weaker * turns + 0.3 * near),
    dark: () => Math.min(hp, mark.stored) * 0.6 + power * marks.dark.stores * stacks * turns * 0.7,
  };
  return reaction + own[element]();
}

/** What an effect on the hero will still cost. */
function statusCost({ element, turns, hp }: HeroStatus, power: number): number {
  return { fire: hp * turns, poison: hp * turns, dark: hp, ice: 3, lightning: power * 0.3, arcane: power * 0.2 * turns, light: power * 0.15 * turns }[element];
}

/** How good a moment in a fight is, counted in HP. */
function worth(state: GameState, cfg: Config, who: Defender): number {
  const power = cfg.weapons.power[weaponOf(state).rank - 1]!;
  const through = getsThrough(who);
  const { hp, maxHp, mp, gauge, fight } = state;
  // The last HP are worth more than the first.
  let sum = hp + Math.min(hp, maxHp * 0.4) + Math.min(mp, 8) * power * 0.3 + gauge * power * 0.022;
  if (state.phase === 'lost') return -1000;
  if (!fight) return sum + 100;
  const { hero, enemies } = fight;
  sum += hero.tempo * power * 0.12 + hero.motes.length * power * 0.1 + hero.charge * power * 0.08;
  if (hero.status) sum -= statusCost(hero.status, power);
  for (const { hits, damageTimes } of hero.guarded) sum += hits * (1 - damageTimes) * (living(fight)[0]?.damage ?? 0) * through;
  for (const enemy of enemies) {
    if (enemy.hp <= 0) continue;
    const threat = damageOf(enemy) * through;
    // Every round that this enemy lives costs HP. What is left of it takes this many rounds.
    sum -= 6 + threat + enemy.hp * (0.5 + threat / (power * 1.6));
    sum += (enemy.stagger / enemy.staggerMax) * (threat + power * 0.5) * 0.8;
    if (enemy.staggered) sum += threat + power * 0.5;
    sum += markWorth(enemy, cfg, power, threat);
    if (enemy.frozen && !enemy.staggered) sum += threat * 0.8;
    if (enemy.blinded) sum += threat * 0.4;
    sum += enemy.omens * power * cfg.combat.styles.scythe.reap * 0.8;
    sum += Math.min(2, Math.max(0, enemy.nextTurn - hero.nextTurn) * cfg.combat.heroSpeed) * threat * 0.4;
    sum += enemy.fewerHits * threat * 0.4 + (enemy.weakened ? enemy.weakened.share * enemy.weakened.turns * threat : 0);
    sum += enemy.shields * -power * 0.7;
  }
  return sum;
}

function mainActions(state: GameState, cfg: Config): CombatAction[] {
  const { gear, gauge, fight } = state;
  const enemies = living(fight!);
  const all: CombatAction[] = [];
  // It reaches everyone, or does not care who is aimed at.
  if ((techniqueCost({ state, fight: fight!, cfg, events: [] }) ?? Infinity) <= state.mp) all.push({ type: 'technique', target: enemies[0]!.key });
  for (const { key, omens } of enemies) {
    all.push({ type: 'attack', target: key });
    gear.skills.forEach((_, skill) => {
      all.push({ type: 'skill', skill, target: key });
      if (cfg.heroes[state.hero].values.hpForMp && state.hp > state.maxHp * 0.5) all.push({ type: 'skill', skill, target: key, payHp: true });
    });
    if (gauge >= cfg.combat.finale.full) all.push({ type: 'finale', target: key });
    if (omens > 0 && weaponOf(state).style === 'scythe') all.push({ type: 'reap', target: key });
  }
  return all;
}

function freeActions(state: GameState, cfg: Config): CombatAction[] {
  const { gear, shards, fight } = state;
  const { hero } = fight!;
  const enemies = living(fight!);
  const all: CombatAction[] = [];
  if (state.mp >= shotCost({ state, fight: fight!, cfg })) {
    for (const { key, weakPointOpen, shields } of enemies) {
      if (weakPointOpen || shields > 0 || shotCost({ state, fight: fight!, cfg }) === 0 || weaponOf(state).style === 'bow' || isBoss(enemies[0]!.id)) {
        all.push({ type: 'shoot', target: key, ...(weakPointOpen && { weakPoint: true }) });
      }
    }
  }
  if (!hero.weaponSwapped) gear.weapons.forEach((_, weapon) => { if (weapon !== gear.inHand) all.push({ type: 'swapWeapon', weapon }); });
  if (!hero.shardBroken && isHard(state, cfg)) [...new Set(shards)].forEach((element) => all.push({ type: 'breakShard', shard: shards.indexOf(element) }));
  return all;
}

const isHard = ({ fight }: GameState, cfg: Config) => living(fight!).some(({ id }) => isBoss(id) || enemyDef(cfg, id).tier !== 'monster');

/** Items are used by simple rules, because saving them has a worth that is hard to count. */
function itemAction(state: GameState, cfg: Config): CombatAction | null {
  const { gear, hp, maxHp, mp, fight } = state;
  if (fight!.hero.itemUsed) return null;
  const hard = isHard(state, cfg);
  const use = (id: string): CombatAction | null => {
    const item = gear.items.findIndex((one) => one === id);
    return item < 0 ? null : { type: 'useItem', item, target: living(fight!)[0]!.key };
  };
  if (hp < maxHp * (hard ? 0.45 : 0.25)) return use('redVial') ?? (hard ? use('shieldSalt') : null);
  if (!hard) return null;
  if (mp <= 2 && fight!.round > 1) { const blue = use('blueVial'); if (blue) return blue; }
  if (gear.skills.length > 0 && mp >= 4) { const stone = use('whetstone'); if (stone) return stone; }
  return living(fight!)[0]!.stagger > living(fight!)[0]!.staggerMax * 0.6 ? use('bellShard') : null;
}

/** HP that this fight will probably still cost. */
export function dangerOf(state: GameState, enemies: { hp: number; damage: number; speed: number }[], cfg: Config, who: Defender): number {
  const power = cfg.weapons.power[weaponOf(state).rank - 1]!;
  let rounds = 0;
  let danger = 0;
  for (const { hp, damage, speed } of [...enemies].sort((a, b) => a.hp - b.hp)) {
    rounds += hp / (power * 1.35);
    danger += rounds * (speed / cfg.combat.heroSpeed) * damage * 1.7 * getsThrough(who);
  }
  return danger;
}

/** Leaves when the fight will probably be lost and leaving is affordable. */
function fleeAction(state: GameState, cfg: Config, who: Defender): CombatAction | null {
  const { fight, gold, energy, hp } = state;
  const price = fleePrice(state, living(fight!), cfg);
  if (!price || dangerOf(state, living(fight!), cfg, who) < hp * 1.1) return null;
  const smoke = state.gear.items.indexOf('smokePot');
  if (smoke >= 0 && !fight!.hero.itemUsed) return { type: 'useItem', item: smoke };
  if (gold >= price.gold) return { type: 'flee', pay: 'gold' };
  return energy > price.energy + state.countdown + 1 ? { type: 'flee', pay: 'energy' } : null;
}

/** Skills that make a weak fight useful for longer: they heal, or do no damage while parries fill MP. */
const HEALING = ['mercy', 'nightTithe'];
const WAITING = ['halo', 'glacierWall'];
/** Rounds after which even this player ends a fight. */
const PATIENCE = 25;

function stretchAction(state: GameState, cfg: Config): CombatAction | null {
  const { fight, gear, mp, hp, maxHp } = state;
  const [enemy, ...others] = living(fight!);
  if (!enemy || others.length > 0 || isHard(state, cfg) || fight!.round > PATIENCE || (hp > maxHp * 0.95 && mp >= cfg.run.mp.max - 1)) return null;
  const find = (ids: string[]) => gear.skills.findIndex(({ id }) => ids.includes(id) && mp >= (cfg.skills[id]?.mp ?? 99));
  const heal = hp < maxHp * 0.95 ? find(HEALING) : -1;
  const skill = heal >= 0 ? heal : find(WAITING);
  return skill >= 0 ? { type: 'skill', skill, target: enemy.key } : null;
}

/** The next action on the hero's turn. */
export function fightAction(state: GameState, cfg: Config, who: Defender, player: Player): CombatAction {
  const simple = (state.fight!.round === 1 || state.hp < state.maxHp * 0.4 ? fleeAction(state, cfg, who) : null) ?? itemAction(state, cfg)
    ?? (player === 'stretch' ? stretchAction(state, cfg) : null);
  if (simple) return simple;
  const base = small(state);
  const text = JSON.stringify(base);
  const after = (first: CombatAction[]): GameState | null => {
    const next = JSON.parse(text) as GameState;
    for (const action of first) if (next.phase !== 'fight' || step({ state: next, events: [], cfg }, action)) return first.length > 1 && next.phase !== 'fight' ? next : null;
    return next;
  };
  const best = (actions: CombatAction[], before: CombatAction[] = []) => {
    let found: { action: CombatAction; score: number } | null = null;
    for (const action of actions) {
      const next = after([...before, action]);
      if (!next) continue;
      const score = worth(next, cfg, who);
      if (!found || score > found.score) found = { action, score };
    }
    return found;
  };
  // A fight that takes this long goes on only because healing looks better than winning.
  const all = mainActions(state, cfg);
  const main = best(state.fight!.round > PATIENCE ? all.filter(({ type }) => type !== 'skill') : all)!;
  // A free action is good if what follows is better than without it.
  let chosen = main;
  for (const free of freeActions(state, cfg)) {
    const then = best(mainActions(state, cfg), [free]);
    if (then && then.score > chosen.score + 0.5) chosen = { action: free, score: then.score };
  }
  return chosen.action;
}
