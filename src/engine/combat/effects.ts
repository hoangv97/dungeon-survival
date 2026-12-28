/** Does the effects of skills and items in a fight. */
import { applyResourceEffect, change } from '../effects.ts';
import type { Condition, Effect, Element, Fighter, FightTurn } from '../types.ts';
import { living, waitOf } from './clock.ts';
import { addStagger, hitEnemy, round } from './damage.ts';
import { activateRule, fightRng } from './hooks.ts';
import { setMark } from './marks.ts';
import { gearActs } from './rules/gear.ts';

export interface EffectSource {
  element: Element;
  target: Fighter;
  /** For all hits on one enemy together. */
  stagger: number;
  times: number;
}

type Damage = Extract<Effect, { do: 'damage' }>;
const isDamage = (effect: Effect): effect is Damage => effect.do === 'damage';
const hitsOf = (effect: Damage) => effect.hits ?? 1;
export const dealsDamage = (effects: Effect[]): boolean => effects.some(isDamage);
/** Enemies that these effects reach, for prices that depend on them. */
export const reached = (effects: Effect[], { fight }: FightTurn, target: Fighter): Fighter[] =>
  effects.some((effect) => isDamage(effect) && (effect.to ?? 'enemy') !== 'enemy') ? living(fight) : [target];

/** Bigger numbers, for upgraded skills and stronger items. Returns null if there is nothing to make bigger. */
export function scaled(effects: Effect[], times: number): Effect[] | null {
  let any = false;
  const bigger = effects.map((effect): Effect => {
    if (effect.do === 'damage') { any = true; return { ...effect, power: effect.power * times }; }
    if ('amount' in effect && effect.do !== 'shard' && effect.amount !== undefined && effect.amount > 0) { any = true; return { ...effect, amount: round(effect.amount * times) }; }
    if (effect.do === 'bonusDamage' || (effect.do === 'rule' && effect.share !== undefined)) { any = true; return { ...effect, share: effect.share! * times }; }
    return effect;
  });
  return any ? bigger : null;
}

/** "lowHp" is about the hero, "marked" and "staggered" about the enemy. */
function holds({ state }: FightTurn, condition: Condition, enemy: Fighter): boolean {
  if (condition.if === 'marked') return enemy.mark?.element === condition.element;
  if (condition.if === 'staggered') return enemy.staggered;
  return state.hp < state.maxHp * condition.below;
}

/** The element of the next hit: that of a broken shard, once, or its own. */
export function useElement({ fight }: FightTurn, own: Element): Element {
  const element = fight.hero.shard ?? own;
  fight.hero.shard = null;
  return element;
}

function targetsOf(turn: FightTurn, to: 'enemy' | 'allEnemies' | 'randomEnemy', target: Fighter, ...name: number[]): Fighter[] {
  const alive = living(turn.fight);
  if (to === 'allEnemies') return alive;
  if (to === 'enemy') return target.hp > 0 ? [target] : [];
  return alive.length > 0 ? [fightRng(turn, 'target', ...name).pick(alive)] : [];
}

/** Does all effects in order. Returns the keys of the enemies that were hit. */
export function runEffects(turn: FightTurn, effects: Effect[], source: EffectSource): Set<number> {
  const { fight, cfg } = turn;
  const { target } = source;
  const allHits = effects.filter(isDamage).reduce((sum, effect) => sum + hitsOf(effect), 0);
  const hit = new Set<number>();
  let lost = 0;
  effects.forEach((effect, index) => {
    switch (effect.do) {
      case 'damage':
        for (let i = 0; i < hitsOf(effect); i++) {
          const targets = targetsOf(turn, effect.to ?? 'enemy', target, index, i);
          if (targets.length === 0) break;
          const element = useElement(turn, source.element);
          for (const enemy of targets) {
            const more = effect.more && holds(turn, effect.more, enemy) ? effect.more.times : 1;
            const result = hitEnemy(turn, enemy, {
              source: 'skill', element, power: effect.power, stagger: source.stagger / allHits, times: source.times * more,
              neverWeak: effect.neverWeak, markTimes: effect.markTimes,
            });
            lost += result.lost;
            if (!result.blocked) hit.add(enemy.key);
          }
        }
        break;
      case 'stagger':
        for (const enemy of targetsOf(turn, effect.to ?? 'enemy', target, index)) addStagger(turn, enemy, effect.amount);
        break;
      case 'mark':
        for (const enemy of targetsOf(turn, effect.to ?? 'enemy', target, index)) setMark(turn, enemy, effect.element, effect.strength);
        break;
      case 'healFromDamage':
        change(turn, 'hp', round(lost * effect.share));
        break;
      case 'removeShields':
        target.shields = 0;
        break;
      case 'turnShift':
        // Positive is later, negative is sooner.
        if (effect.who === 'hero') fight.hero.nextTurn += effect.turns * waitOf(fight, 'hero', cfg);
        else if (target.hp > 0) target.nextTurn += effect.turns * waitOf(fight, target.key, cfg);
        break;
      case 'guardHits':
        fight.hero.guarded.push({ hits: effect.hits, damageTimes: effect.damageTimes });
        break;
      case 'bonusDamage':
        fight.hero.bonusDamage += effect.share;
        break;
      case 'rule':
        if (gearActs[effect.rule]) gearActs[effect.rule]!(turn, target, effect.amount ?? 0);
        else activateRule(turn, effect.rule);
        break;
      default:
        if (!applyResourceEffect(turn, effect)) throw new Error(`The effect "${effect.do}" does not work in a fight`);
    }
  });
  return hit;
}
