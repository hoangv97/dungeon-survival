/** Damage and stagger. Nothing here ends the fight: see settle in flow.ts. */
import { change } from '../effects.ts';
import { enemyDef, isBoss } from '../lookup.ts';
import type { Config, DamageStep, Element, Fight, Fighter, FightTurn, Hit } from '../types.ts';
import { blindTimes } from './heroStatus.ts';
import { bonus, callRules, weaponOf } from './hooks.ts';
import { touch } from './marks.ts';

/** Far smaller than any real difference. Keeps 10 × 1.15 = 11.5 from being rounded down. */
export const TINY = Math.sqrt(Number.EPSILON);
export const round = (value: number): number => Math.round(value + TINY);

export const powerOf = ({ state, cfg }: FightTurn): number => cfg.weapons.power[weaponOf(state).rank - 1]!;

const groundTimes = (fight: Fight, element: Element | null, cfg: Config): number =>
  element && fight.ground?.kind === 'element' && fight.ground.element === element ? 1 + cfg.grounds.element.damage : 1;

/** Rounded once, at least 1, unless something stops it completely. */
const amountOf = ({ base, times, stopped }: DamageStep): number => (stopped || times <= 0 ? 0 : Math.max(1, round(base * times)));

export function addStagger(turn: FightTurn, enemy: Fighter, amount: number): void {
  if (amount <= 0 || enemy.staggered || enemy.hp <= 0) return;
  const { state, events, cfg } = turn;
  const marked = enemy.mark?.element === 'lightning' ? 1 + cfg.elements.marks.lightning.stagger * enemy.mark.stacks : 1;
  enemy.stagger = Math.min(enemy.staggerMax, enemy.stagger + round(amount * marked * (1 + bonus(state, cfg, 'moreStagger'))));
  if (enemy.stagger < enemy.staggerMax) return;
  enemy.staggered = true;
  events.push({ type: 'staggered', enemy: enemy.key });
}

/** Takes the HP and calls the rules. Returns what the enemy really lost. */
function land(turn: FightTurn, enemy: Fighter, step: DamageStep, how: 'strong' | 'weak' | 'normal', weakPoint = false): number {
  const { events, cfg } = turn;
  const damage = amountOf(step);
  if (damage === 0) return 0;
  const lost = Math.min(damage, enemy.hp);
  enemy.hp -= lost;
  events.push({ type: 'enemyHit', enemy: enemy.key, damage, element: step.element, how, ...(weakPoint && { weakPoint }) });
  // Doom keeps a part of it, but not of what bursts out.
  if (enemy.mark?.element === 'dark' && step.source !== 'effect') enemy.mark.stored += lost * cfg.elements.marks.dark.stores * enemy.mark.stacks;
  // The enemy hears about the hit that defeats it, too.
  callRules(turn, (rule, owner) => rule.afterHit?.(turn, owner, step, lost), (one) => one === enemy);
  if (enemy.hp <= 0) {
    enemy.weakPointOpen = false;
    events.push({ type: 'enemyDied', enemy: enemy.key, id: enemy.id });
  } else if (!enemy.secondHalf && enemy.hp <= enemy.maxHp * cfg.combat.secondHalfAt && (isBoss(enemy.id) || enemyDef(cfg, enemy.id).tier === 'miniboss')) {
    Object.assign(enemy, { secondHalf: true, step: 0 });
    events.push({ type: 'secondHalf', enemy: enemy.key });
  }
  return lost;
}

export interface HeroHit {
  source: 'attack' | 'skill' | 'finale' | 'reap' | 'shoot' | 'counter';
  element: Element;
  /** Factor on the power of the weapon. */
  power: number;
  stagger: number;
  /** Other factors. */
  times?: number;
  neverWeak?: boolean;
  /** Stacks of its element, 1 if missing. */
  stacks?: number;
  weakPoint?: boolean;
  /** Goes through shields and leaves them. */
  pierces?: boolean;
}

/** One hit of the hero with everything that belongs to it. Says if it was blocked, and the HP the enemy lost. */
export function hitEnemy(turn: FightTurn, enemy: Fighter, hit: HeroHit): { blocked: boolean; lost: number } {
  const { state, events, fight, cfg } = turn;
  if (enemy.hp <= 0) return { blocked: true, lost: 0 };
  if (enemy.shields > 0 && !hit.pierces) {
    enemy.shields -= 1;
    events.push({ type: 'shieldBroken', enemy: enemy.key });
    return { blocked: true, lost: 0 };
  }
  const { elements, combat } = cfg;
  const how = elements.beats[hit.element] === enemy.element ? 'strong'
    : elements.beats[enemy.element] === hit.element && !hit.neverWeak ? 'weak' : 'normal';
  const fits = how === 'strong' ? elements.strong : how === 'weak' ? elements.weak : 1;
  const { tempo, bonusDamage } = fight.hero;
  const step: DamageStep = {
    from: 'hero', to: enemy.key, source: hit.source, element: hit.element, base: powerOf(turn) * hit.power, stopped: false,
    times: fits * groundTimes(fight, hit.element, cfg) * (hit.times ?? 1) * (1 + bonusDamage)
      * (enemy.staggered ? 1 + combat.staggered.damage : 1)
      * (weaponOf(state).style === 'blade' ? 1 + tempo * combat.styles.blade.damage : 1)
      * (enemy.mark?.element === 'arcane' ? 1 + elements.marks.arcane.moreDamage * enemy.mark.stacks : 1) * blindTimes(turn),
  };
  callRules(turn, (rule, owner) => rule.beforeDamage?.(turn, owner, step));
  if (step.stopped) return { blocked: true, lost: 0 };
  const lost = land(turn, enemy, step, how, hit.weakPoint);
  addStagger(turn, enemy, hit.stagger * fits);
  touch(turn, enemy, hit.element, hit.stacks ?? 1);
  return { blocked: false, lost };
}

/** Damage of a reaction, a mark or a full effect. Shields do not stop it, and it is never strong or weak. */
export function hurtEnemy(turn: FightTurn, enemy: Fighter, source: 'reaction' | 'mark' | 'effect', base: number, element: Element | null): void {
  if (enemy.hp <= 0) return;
  const { fight, cfg } = turn;
  const step: DamageStep = {
    from: 'hero', to: enemy.key, source, element, base, stopped: false,
    times: groundTimes(fight, element, cfg) * (enemy.staggered ? 1 + cfg.combat.staggered.damage : 1),
  };
  callRules(turn, (rule, owner) => rule.beforeDamage?.(turn, owner, step));
  land(turn, enemy, step, 'normal');
}

/** One hit of an enemy that was not avoided. Returns the damage. */
export function hitHero(turn: FightTurn, enemy: Fighter, hit: Hit, times: number): number {
  const { fight, cfg } = turn;
  const { hero } = fight;
  const step: DamageStep = {
    from: enemy.key, to: 'hero', source: 'enemyHit', element: enemy.element, base: enemy.damage * hit.damage, stopped: false,
    times: times * groundTimes(fight, enemy.element, cfg) * (enemy.weakened ? 1 - enemy.weakened.share : 1)
      * (enemy.mark?.element === 'light' ? 1 - cfg.elements.marks.light.weaker * enemy.mark.stacks : 1),
  };
  const [guard] = hero.guarded;
  if (guard) {
    step.times *= guard.damageTimes;
    guard.hits -= 1;
    if (guard.hits <= 0) hero.guarded.shift();
  }
  callRules(turn, (rule, owner) => rule.beforeDamage?.(turn, owner, step));
  const damage = amountOf(step);
  if (damage === 0) return 0;
  const lost = -change(turn, 'hp', -damage);
  hero.tempo = Math.max(0, hero.tempo - cfg.combat.styles.blade.lostWhenHit);
  callRules(turn, (rule, owner) => rule.afterHit?.(turn, owner, step, lost));
  return damage;
}
