/** The course of a fight: whose turn starts, enemy attacks, and how it ends. */
import { bossDef, enemyDef, isBoss, patternKey } from '../lookup.ts';
import { onDied, onFightWon } from '../run/afterFight.ts';
import { timingFor } from '../../shared/timing.ts';
import type { Combo, Fighter, FightTurn, Pattern, Turn } from '../types.ts';
import { enemyByKey, living, nextActor, orderOf, waitOf } from './clock.ts';
import { round } from './damage.ts';
import { callRules, fightRng } from './hooks.ts';
import { ORDER_HIDDEN } from './rules/bosses.ts';
import { statusHurts, statusTurnEnds } from './heroStatus.ts';
import { isStrong, markHurts, markTurnEnds } from './marks.ts';

/** Ends the fight if someone lost. Returns true if it is over. */
export function settle(turn: FightTurn): boolean {
  const { state, fight } = turn;
  if (state.phase !== 'fight' || state.fight !== fight) return true;
  const died = state.hp <= 0;
  if (!died && living(fight).length > 0) return false;
  const by = fight.combo ? enemyByKey(fight, fight.combo.by)!.id : living(fight)[0]?.id ?? null;
  fight.combo = null;
  callRules(turn, (rule, owner) => rule.fightEnd?.(turn, owner, !died), () => true);
  if (died) onDied(turn, by);
  else onFightWon(turn);
  return true;
}

/** Some rules hide the order: then only who acts now is known. */
export const showOrder = ({ fight, cfg }: FightTurn): void => {
  const order = orderOf(fight, cfg);
  fight.order = fight.hero.data[ORDER_HIDDEN] ? order.slice(0, 1) : order;
};

/** The hero may act. Also the start of a fight. */
export function startHeroTurn(turn: FightTurn): void {
  turn.events.push({ type: 'turnStarted', actor: 'hero' });
  callRules(turn, (rule, owner) => rule.turnStart?.(turn, owner, 'hero'));
  statusHurts(turn);
  if (!settle(turn)) showOrder(turn);
}

export function endHeroTurn(turn: FightTurn): void {
  if (settle(turn)) return;
  const { fight, cfg } = turn;
  const { hero } = fight;
  callRules(turn, (rule, owner) => rule.turnEnd?.(turn, owner, 'hero'));
  statusTurnEnds(turn);
  for (const enemy of fight.enemies) enemy.weakPointOpen = false;
  Object.assign(hero, { itemUsed: false, weaponSwapped: false, shardBroken: false, bonusDamage: 0 });
  hero.nextTurn += waitOf(fight, 'hero', cfg);
  goOn(turn);
}

const patternsOf = ({ id, secondHalf }: Fighter, { cfg }: Turn): { patterns: Record<string, Pattern>; order: string[] } => {
  const { patterns, order, secondHalf: later } = isBoss(id) ? bossDef(cfg, id) : enemyDef(cfg, id);
  return { patterns, order: secondHalf && later ? later : order };
};

/** Blind: a part of the hits is gone, but never all. A single one is weaker instead. */
function missSome({ cfg }: FightTurn, enemy: Fighter, combo: Combo): void {
  const { misses } = cfg.elements.marks.light;
  enemy.blinded = false;
  if (combo.hits.length === 1) combo.hits = combo.hits.map((hit) => ({ ...hit, damage: hit.damage * (1 - misses) }));
  else combo.hits.splice(Math.max(1, Math.ceil(combo.hits.length * (1 - misses))));
}

/** The next attack of an enemy, after every rule and reaction that changes it. */
function nextCombo(turn: FightTurn, enemy: Fighter): Combo {
  const { state, fight, cfg } = turn;
  const { patterns, order } = patternsOf(enemy, turn);
  const name = order[enemy.step % order.length]!;
  enemy.step += 1;
  const combo: Combo = {
    by: enemy.key, pattern: patternKey(enemy.id, name), hits: patterns[name]!.hits.map((hit) => ({ ...hit, at: round(hit.at * timingFor(cfg, enemy.id).slower) })),
    hidden: [], next: 0, answers: [], focus: cfg.combat.focus.perCombo,
  };
  callRules(turn, (rule, owner) => rule.comboStart?.(turn, owner, combo));
  combo.hits.splice(Math.max(0, combo.hits.length - enemy.fewerHits));
  enemy.fewerHits = 0;
  if (enemy.blinded) missSome(turn, enemy, combo);

  // What a rule has hidden stays hidden. Half of the others are, until the pattern is learned.
  combo.hidden = combo.hidden.filter((hit) => hit < combo.hits.length);
  if (fight.defence === 'noTiming' && !state.learned.includes(combo.pattern)) {
    const rng = fightRng(turn, 'hidden', enemy.key);
    const open = combo.hits.map((_, i) => i).filter((i) => !combo.hidden.includes(i));
    for (let left = Math.floor(combo.hits.length * cfg.combat.focus.hiddenShare); left > 0 && open.length > 0; left--) {
      combo.hidden.push(...open.splice(rng.int(0, open.length - 1), 1));
    }
  }
  combo.hidden.sort((a, b) => a - b);
  return combo;
}

export function endEnemyTurn(turn: FightTurn, enemy: Fighter): void {
  const { fight, cfg } = turn;
  callRules(turn, (rule, owner) => rule.turnEnd?.(turn, owner, enemy.key));
  enemy.nextTurn += waitOf(fight, enemy.key, cfg);
  if (enemy.weakened && --enemy.weakened.turns <= 0) enemy.weakened = null;
  markTurnEnds(turn, enemy);
}

/** After a lost turn the bar is empty, and longer for the strongest enemies. */
function loseTurn({ cfg }: FightTurn, enemy: Fighter): void {
  enemy.staggered = false;
  enemy.stagger = 0;
  if (isStrong(enemy, cfg)) enemy.staggerMax = round(enemy.staggerMax * (1 + cfg.combat.staggered.longerEachTime));
}

/** Plays enemy turns until there is something to answer, the hero may act, or the fight is over. */
export function goOn(turn: FightTurn): void {
  const { fight, events, cfg } = turn;
  while (!settle(turn)) {
    const actor = nextActor(fight);
    if (actor === 'hero') {
      fight.clock = Math.max(fight.clock, fight.hero.nextTurn);
      fight.round += 1;
      startHeroTurn(turn);
      return;
    }
    const enemy = enemyByKey(fight, actor)!;
    fight.clock = Math.max(fight.clock, enemy.nextTurn);
    events.push({ type: 'turnStarted', actor });
    callRules(turn, (rule, owner) => rule.turnStart?.(turn, owner, actor));
    markHurts(turn, enemy);
    if (enemy.hp <= 0 || settle(turn)) continue;
    if (enemy.staggered) {
      loseTurn(turn, enemy);
      enemy.frozen = false;
    } else if (enemy.frozen) {
      // The pause until it can freeze again counts turns in which it acts.
      enemy.frozen = false;
      enemy.resists.ice = cfg.elements.marks.ice.pause + 1;
    } else {
      const combo = nextCombo(turn, enemy);
      if (combo.hits.length > 0) {
        fight.combo = combo;
        events.push({ type: 'comboStarted', enemy: actor, pattern: combo.pattern });
        showOrder(turn);
        return;
      }
    }
    endEnemyTurn(turn, enemy);
  }
}

/** Whether the pattern that just ended opens a weak point. */
export const opensWeakPoint = (turn: FightTurn, enemy: Fighter, pattern: string): boolean =>
  !!patternsOf(enemy, turn).patterns[pattern.slice(enemy.id.length + 1)]?.opensWeakPoint;
