/** The own rule of each boss (RULE.md section 11). The names are those of "rule" in config/bosses.ts. */
import { change } from '../../effects.ts';
import { bossDef, isBoss, patternKey } from '../../lookup.ts';
import { timingFor } from '../../../shared/timing.ts';
import type { ActorKey, BossDef, Combo, CombatRule, Fighter, FightTurn } from '../../types.ts';
import { enemyByKey } from '../clock.ts';
import { round } from '../damage.ts';
import { SKILL_BLOCKED, SKILL_COST, skillNow } from '../heroActs.ts';
import { fightRng } from '../hooks.ts';
import { count } from './enemies.ts';

const self = ({ fight }: FightTurn, owner: ActorKey): Fighter => enemyByKey(fight, owner as number)!;
const defOf = ({ cfg }: FightTurn, { id }: Fighter): BossDef => {
  if (!isBoss(id)) throw new Error(`${id} is not a boss`);
  return bossDef(cfg, id);
};
const valueOf = (turn: FightTurn, enemy: Fighter, name: string): number => defOf(turn, enemy).values[name] ?? 0;
const show = ({ events }: FightTurn, owner: ActorKey, rule: string, value?: number) =>
  void events.push({ type: 'ruleShown', enemy: owner as number, rule, ...(value !== undefined && { value }) });

const parriedNow = ({ answers }: Combo, hit: number) => answers[hit]!.answer === 'parry' && answers[hit]!.result !== 'miss';
const allParried = (combo: Combo) => combo.answers.length === combo.hits.length && combo.answers.every((_, hit) => parriedNow(combo, hit));

/** Where the numbers of these rules are, for the fight screen. */
export const HEAT = 'heat';
export const HALOS = 'halos';
/** True while the current combo of the Hollow Sun fades. */
export const FADED = 'faded';
/** In the data of the hero: poison of Mother Blight, and whether the turn order is hidden. */
export const BLIGHT = 'blight';
export const ORDER_HIDDEN = 'orderHidden';

export const bossesRules: Record<string, CombatRule> = {
  /** Furnace King. */
  heat: {
    turnStart(turn, owner, actor) {
      if (actor !== 'hero') return;
      const enemy = self(turn, owner);
      enemy.data[HEAT] = Math.min(valueOf(turn, enemy, 'full'), Number(enemy.data[HEAT] ?? 0) + 1);
      show(turn, owner, 'heat', enemy.data[HEAT]);
    },
    comboStart(turn, owner, combo) {
      const enemy = self(turn, owner);
      const { unleash } = defOf(turn, enemy).patterns;
      if (combo.by !== owner || !unleash || Number(enemy.data[HEAT] ?? 0) < valueOf(turn, enemy, 'full')) return;
      enemy.data[HEAT] = 0;
      combo.pattern = patternKey(enemy.id, 'unleash');
      combo.hits = unleash.hits.map((hit) => ({ ...hit, at: round(hit.at * timingFor(turn.cfg, enemy.id).slower) }));
      show(turn, owner, 'unleash');
    },
    afterDefence(turn, owner, combo) {
      const enemy = self(turn, owner);
      if (combo.by !== owner || !allParried(combo)) return;
      enemy.data[HEAT] = Math.max(0, Number(enemy.data[HEAT] ?? 0) - valueOf(turn, enemy, 'lessWhenParried'));
      show(turn, owner, 'heat', enemy.data[HEAT]);
    },
  },
  /** Frost Matriarch. */
  frozenSkill: {
    turnStart(turn, owner, actor) {
      if (actor !== 'hero') return;
      const { data } = turn.fight.hero;
      const free = turn.state.gear.skills.map((_, i) => i).filter((i) => !data[SKILL_BLOCKED + i]);
      const rng = fightRng(turn, 'frozen');
      for (let left = valueOf(turn, self(turn, owner), 'skills'); left > 0 && free.length > 0; left--) {
        const [skill] = free.splice(rng.int(0, free.length - 1), 1);
        data[SKILL_BLOCKED + skill!] = true;
        show(turn, owner, 'frozenSkill', skill);
      }
    },
    afterDefence(turn, owner, combo, hit) {
      if (!parriedNow(combo, hit)) return;
      const { data } = turn.fight.hero;
      const frozen = Object.keys(data).filter((key) => key.startsWith(SKILL_BLOCKED));
      for (const key of frozen) delete data[key];
      if (frozen.length > 0) show(turn, owner, 'thawed');
    },
  },
  /** Storm Cantor. */
  faster: {
    turnStart(turn, owner, actor) {
      const enemy = self(turn, owner);
      if (actor === owner && enemy.staggered) enemy.data.combos = 0;
    },
    comboStart(turn, owner, combo) {
      if (combo.by !== owner) return;
      const enemy = self(turn, owner);
      const { slower, firstHitAfter, betweenHits } = timingFor(turn.cfg, enemy.id);
      const combos = Number(enemy.data.combos ?? 0);
      const times = (1 - valueOf(turn, enemy, 'faster')) ** combos;
      let before = 0;
      let at = 0;
      combo.hits = combo.hits.map((hit, i) => {
        at += Math.max(round((hit.at - before) * times), round((i === 0 ? firstHitAfter : betweenHits) * slower));
        before = hit.at;
        return { ...hit, at };
      });
      enemy.data.combos = combos + 1;
      if (combos > 0) show(turn, owner, 'faster', combos);
    },
  },
  /** Mother Blight. */
  blight: {
    turnStart(turn, owner, actor) {
      const { data } = turn.fight.hero;
      if (actor !== 'hero' || !data[BLIGHT]) return;
      show(turn, owner, 'blight', Number(data[BLIGHT]));
      change(turn, 'hp', -Number(data[BLIGHT]) * valueOf(turn, self(turn, owner), 'damagePerPoison'));
    },
    afterDefence({ fight }, _owner, combo, hit) {
      const { damage, result } = combo.answers[hit]!;
      const now = Number(fight.hero.data[BLIGHT] ?? 0);
      fight.hero.data[BLIGHT] = Math.max(0, now + (damage > 0 ? 1 : result === 'perfect' ? -1 : 0));
    },
  },
  unwritten: {
    fightStart({ fight }) {
      fight.hero.data[ORDER_HIDDEN] = true;
    },
    turnStart(turn, owner, actor) {
      if (actor !== 'hero') return;
      const { skills } = turn.state.gear;
      const costs = skills.map((skill) => skillNow(turn, skill).mp);
      const rng = fightRng(turn, 'costs');
      skills.forEach((_, i) => { turn.fight.hero.data[SKILL_COST + i] = costs.splice(rng.int(0, costs.length - 1), 1)[0]!; });
      show(turn, owner, 'unwritten');
    },
  },
  /** Blind Seraph. */
  halos: {
    fightStart(turn, owner) {
      const enemy = self(turn, owner);
      enemy.data[HALOS] = valueOf(turn, enemy, 'halos');
    },
    turnStart(turn, owner, actor) {
      const enemy = self(turn, owner);
      if (actor !== 'hero' || turn.fight.round === 1 || (turn.fight.round - 1) % valueOf(turn, enemy, 'everyRounds') !== 0) return;
      enemy.data[HALOS] = valueOf(turn, enemy, 'halos');
      show(turn, owner, 'halos', enemy.data[HALOS]);
    },
    beforeDamage(turn, owner, step) {
      const enemy = self(turn, owner);
      if (step.to === owner) step.times *= Math.max(0, 1 - Number(enemy.data[HALOS]) * valueOf(turn, enemy, 'less'));
    },
    afterHit(turn, owner, step) {
      const enemy = self(turn, owner);
      if (step.to !== owner || step.source !== 'shoot' || !enemy.data[HALOS]) return;
      show(turn, owner, 'halos', count(enemy, HALOS, -1));
    },
  },
  /** Hollow Sun. With timing, the screen lets the combo fade. */
  fading: {
    comboStart(turn, owner, combo) {
      if (combo.by !== owner) return;
      const enemy = self(turn, owner);
      enemy.data[FADED] = count(enemy, 'combos') % valueOf(turn, enemy, 'everyCombos') === 0;
      if (!enemy.data[FADED]) return;
      show(turn, owner, 'fading');
      if (turn.fight.defence !== 'noTiming') return;
      const open = combo.hits.map((_, i) => i);
      const rng = fightRng(turn, 'faded');
      for (let left = valueOf(turn, enemy, 'hidden'); left > 0 && open.length > 0; left--) combo.hidden.push(...open.splice(rng.int(0, open.length - 1), 1));
    },
  },
};
