/** Answering the hits of an enemy (RULE.md section 11, "Defending"). */
import { change } from '../effects.ts';
import type { Answer, CombatAction, Fighter, FightTurn, HitKind, Refusal, TimingResult } from '../types.ts';
import { enemyByKey } from './clock.ts';
import { addStagger, hitEnemy, hitHero } from './damage.ts';
import { useElement } from './effects.ts';
import { endEnemyTurn, goOn, opensWeakPoint, settle } from './flow.ts';
import { afflict, clearStatus } from './heroStatus.ts';
import { bonus, callRules, weaponOf } from './hooks.ts';
import { HALO } from './rules/gear.ts';

/** A Heavy hit cannot be parried, and a Sweep cannot be dodged. */
export const canAnswer = (kind: HitKind, answer: Answer): boolean =>
  answer === 'dodge' ? kind !== 'sweep' : answer === 'parry' ? kind !== 'heavy' : false;

/** Strikes back at once. Also for rules that allow more counterattacks. */
export function counterattack(turn: FightTurn, enemy: Fighter): void {
  const { state, events, fight, cfg } = turn;
  const { counter, styles } = cfg.combat;
  const weapon = weaponOf(state);
  const element = useElement(turn, weapon.element);
  events.push({ type: 'heroActed', action: 'counter', element });
  hitEnemy(turn, enemy, { source: 'counter', element, power: counter.power, stagger: bonus(state, cfg, 'counterStagger') });
  change(turn, 'gauge', counter.gauge);
  if (weapon.style === 'blade') fight.hero.tempo = Math.min(styles.blade.max, fight.hero.tempo + 1);
}

function parried(turn: FightTurn, enemy: Fighter, result: TimingResult): void {
  const { state, fight, cfg } = turn;
  const { parry } = cfg.combat;
  // After Halo the parry counts twice.
  for (let times = fight.hero.data[HALO] ? 2 : 1; times > 0; times--) {
    if (result === 'perfect' || !state.curses.includes('numbHands')) change(turn, 'mp', parry.mp);
    change(turn, 'gauge', parry.gauge);
    addStagger(turn, enemy, result === 'perfect' ? parry.perfectStagger : parry.stagger);
  }
  delete fight.hero.data[HALO];
}

export function defend(turn: FightTurn, action: Extract<CombatAction, { type: 'defend' }>): Refusal | null {
  const { state, events, fight, cfg } = turn;
  const { combat } = cfg;
  const { combo } = fight;
  const { answer } = action;
  if (!combo || action.hit !== combo.next) return 'wrongHit';
  if (fight.defence === 'noTiming') {
    const costs = answer === 'parry' ? combat.focus.parry : answer === 'dodge' ? combat.focus.dodge : 0;
    if (costs > combo.focus) return 'noFocus';
    combo.focus -= costs;
  } else if (answer === 'guard') return 'requirement';

  const enemy = enemyByKey(fight, combo.by)!;
  const hit = combo.hits[combo.next]!;
  const given = fight.defence === 'noTiming' ? 'good' : action.result;
  const result = canAnswer(hit.kind, answer) ? given : 'miss';
  let damage = 0;
  if (result === 'miss') damage = hitHero(turn, enemy, hit, answer === 'guard' ? combat.guard.damageTimes : 1);
  else if (answer === 'parry') parried(turn, enemy, result);
  else if (result === 'perfect') change(turn, 'gauge', combat.dodge.perfectGauge);

  const index = combo.next;
  combo.answers.push({ answer, result, damage });
  events.push({ type: 'hitAnswered', hit: index, kind: hit.kind, answer, result, damage });
  callRules(turn, (rule, owner) => rule.afterDefence?.(turn, owner, combo, index));
  if (damage > 0) afflict(turn, enemy, combo);
  combo.next += 1;
  if (settle(turn)) return null;
  if (combo.next < combo.hits.length && enemy.hp > 0) return null;

  // The attack is over.
  if (!state.learned.includes(combo.pattern)) {
    state.learned.push(combo.pattern);
    events.push({ type: 'patternLearned', pattern: combo.pattern });
  }
  const allParried = combo.answers.every((one) => one.answer === 'parry' && one.result !== 'miss');
  if (allParried) clearStatus(turn, 'parried');
  if (enemy.hp > 0 && allParried && combo.hits.length >= combat.counter.minHits - bonus(state, cfg, 'shorterCounter')) {
    events.push({ type: 'comboParried', enemy: enemy.key });
    counterattack(turn, enemy);
  }
  if (enemy.hp > 0 && opensWeakPoint(turn, enemy, combo.pattern)) enemy.weakPointOpen = true;
  fight.combo = null;
  if (enemy.hp > 0) endEnemyTurn(turn, enemy);
  goOn(turn);
  return null;
}
