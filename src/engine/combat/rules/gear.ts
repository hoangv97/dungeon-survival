/** Heroes, traits, charms, trophies, skills and items. The names are those of "rule" in the config. */
import { change } from '../../effects.ts';
import { countWonFight } from '../../gear/charms.ts';
import type { CombatRule, DamageStep, Fighter, FightTurn, Refusal } from '../../types.ts';
import { valueOf } from '../bonuses.ts';
import type { Bonus } from '../bonuses.ts';
import { enemyByKey, living } from '../clock.ts';
import { addStagger } from '../damage.ts';
import { escape, fleePrice } from '../flee.ts';
import { bonus, weaponOf, workingCharm } from '../hooks.ts';

/** Names in the data of the hero. */
export const HALO = 'halo';
export const TWIN_ATTACKS = 'twinAttacks';
const PARRIED = 'parried';
const CLOCK_STOPPED = 'clockStopped';

/** Main actions, for "Patient". */
const MAIN: DamageStep['source'][] = ['attack', 'skill', 'finale', 'reap'];

/** Always active: does what the simple bonuses of all gear say. Damage over time and reactions are not hits of the hero. */
export const bonuses: CombatRule = {
  fightStart(turn) {
    const least = bonus(turn.state, turn.cfg, 'gaugeAtStart');
    if (turn.state.gauge < least) change(turn, 'gauge', least - turn.state.gauge);
    turn.fight.hero.charge = Math.min(turn.cfg.combat.styles.orb.max, bonus(turn.state, turn.cfg, 'chargeAtStart'));
    const less = bonus(turn.state, turn.cfg, 'firstHitTakenLess');
    if (less > 0) turn.fight.hero.guarded.push({ hits: 1, damageTimes: Math.max(0, 1 - less) });
  },
  beforeDamage({ state, fight, cfg }, _, step) {
    const more = (name: Bonus) => 1 + bonus(state, cfg, name);
    if (step.from !== 'hero') {
      step.times *= more('moreDamageTaken');
      return;
    }
    if (step.source === 'mark') step.times *= more('moreMarkDamage');
    if (step.source === 'mark' || step.source === 'reaction' || step.source === 'effect') return;
    step.times *= more('moreDamage');
    if (state.hp < state.maxHp * (cfg.charms.ashMask?.values?.below ?? 0)) step.times *= more('lowHpDamage');
    if (step.source === 'shoot') step.times *= more('shotDamage');
    if (step.source === 'counter') step.times *= more('counterDamage');
    if (step.source === 'attack') step.times *= Math.max(0, 1 - bonus(state, cfg, 'lessAttackDamage'));
    if (fight.round === 1 && MAIN.includes(step.source)) step.times *= more('firstActionDamage');
  },
  afterHit(turn, _, step) {
    if (typeof step.to === 'number' && enemyByKey(turn.fight, step.to)!.hp <= 0) change(turn, 'hp', bonus(turn.state, turn.cfg, 'healOnKill'));
  },
  afterDefence(turn, _, combo, hit) {
    const { state, fight, cfg } = turn;
    const { answer, result } = combo.answers[hit]!;
    if (result === 'miss') return;
    if (answer === 'parry' && !fight.hero.data[PARRIED]) {
      fight.hero.data[PARRIED] = true;
      change(turn, 'mp', bonus(state, cfg, 'firstParryMp'));
    }
    if (result === 'perfect') change(turn, 'mp', bonus(state, cfg, answer === 'parry' ? 'perfectParryMp' : 'perfectDodgeMp'));
  },
  fightEnd(turn, _, won) {
    if (!won) return;
    change(turn, 'hp', bonus(turn.state, turn.cfg, 'healAfterWin'));
    change(turn, 'gold', bonus(turn.state, turn.cfg, 'goldAfterWin'));
    countWonFight(turn);
  },
};

export const gearRules: Record<string, CombatRule> = {
  /** Last Candle: a deadly hit leaves some HP, once per act. */
  lastCandle: {
    afterHit(turn, _, step) {
      const { state, events, cfg } = turn;
      if (step.to !== 'hero' || state.hp > 0 || state.thisAct.used.includes('lastCandle')) return;
      state.thisAct.used.push('lastCandle');
      change(turn, 'hp', valueOf(cfg, cfg.charms.lastCandle!, 'hpLeft'));
      events.push({ type: 'ruleShown', rule: 'lastCandle' });
    },
  },
  /** Warding Sigil: less damage from the element on the charm. */
  ward: {
    beforeDamage({ state, cfg }, _, step) {
      const charm = workingCharm(state, 'wardingSigil');
      if (step.to === 'hero' && charm && step.element === charm.element) step.times *= Math.max(0, 1 - valueOf(cfg, cfg.charms.wardingSigil!, 'lessDamage', charm.better));
    },
  },
  /** Slow Clock: the first enemy combo of the fight is shorter, but never gone. */
  slowClock: {
    comboStart({ fight, cfg }, _, combo) {
      if (fight.hero.data[CLOCK_STOPPED]) return;
      fight.hero.data[CLOCK_STOPPED] = true;
      combo.hits.splice(Math.max(1, combo.hits.length - cfg.charms.slowClock!.values!.fewerHits!));
    },
  },
};

/** What { do: 'rule' } of a skill or item does at once. All others are a CombatRule from then on. */
export const gearActs: Record<string, (turn: FightTurn, target: Fighter, amount: number) => void> = {
  omens({ state, cfg }, target, amount) {
    if (weaponOf(state).style === 'scythe' && target.hp > 0) target.omens = Math.min(cfg.combat.styles.scythe.max, target.omens + amount);
  },
  staggerWithoutScythe(turn, target, amount) {
    if (weaponOf(turn.state).style !== 'scythe') addStagger(turn, target, amount);
  },
  twinAttacks({ fight }, _, amount) {
    fight.hero.data[TWIN_ATTACKS] = Number(fight.hero.data[TWIN_ATTACKS] ?? 0) + amount;
  },
  halo({ fight }) {
    fight.hero.data[HALO] = true;
  },
  escape(turn) {
    escape(turn, 'item', 0);
  },
};

/** Why such a rule cannot be used now, or null. */
export const gearRefusals: Record<string, (turn: FightTurn) => Refusal | null> = {
  repeatLast: ({ fight }) => (fight.hero.lastSkill ? null : 'requirement'),
  escape: ({ state, fight, cfg }) => (fleePrice(state, living(fight), cfg) ? null : 'cannotFlee'),
};
