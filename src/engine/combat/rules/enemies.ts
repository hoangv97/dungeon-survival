/** Special rules of monsters, elites and minibosses (RULE.md section 11). The names are those of "rule" in config/enemies.ts. */
import { change } from '../../effects.ts';
import { enemyDef, isBoss } from '../../lookup.ts';
import type { ActorKey, CombatRule, Fighter, FightTurn, Hit } from '../../types.ts';
import { enemyByKey, waitOf } from '../clock.ts';
import { round } from '../damage.ts';

const self = ({ fight }: FightTurn, owner: ActorKey): Fighter => enemyByKey(fight, owner as number)!;
const valueOf = ({ cfg }: FightTurn, { id }: Fighter, name: string): number => (isBoss(id) ? undefined : enemyDef(cfg, id).values?.[name]) ?? 0;
/** Counts up in the data of a fighter, and returns the new number. */
export const count = (enemy: Fighter, name: string, by = 1): number => (enemy.data[name] = Number(enemy.data[name] ?? 0) + by);

/** One more hit like the last, after the same pause. */
const again = (hits: Hit[]): Hit => {
  const [last, before] = [hits.at(-1)!, hits.at(-2)];
  return { ...last, at: last.at + (before ? last.at - before.at : last.at) };
};

export const enemiesRules: Record<string, CombatRule> = {
  /** Candle Thief: takes gold, and gives it back if the hero wins. */
  thief: {
    afterHit(turn, owner, { from }) {
      if (from !== owner) return;
      const enemy = self(turn, owner);
      const stolen = -change(turn, 'gold', -valueOf(turn, enemy, 'gold'));
      if (stolen > 0) turn.events.push({ type: 'ruleShown', enemy: enemy.key, rule: 'thief', value: count(enemy, 'stolen', stolen) });
    },
    fightEnd(turn, owner, won) {
      if (won) change(turn, 'gold', Number(self(turn, owner).data.stolen ?? 0));
    },
  },
  leech: {
    afterHit(turn, owner, { from }, dealt) {
      if (from !== owner) return;
      const enemy = self(turn, owner);
      const healed = Math.min(enemy.maxHp - enemy.hp, round(dealt * valueOf(turn, enemy, 'share')));
      enemy.hp += healed;
      if (healed > 0) turn.events.push({ type: 'ruleShown', enemy: enemy.key, rule: 'leech', value: healed });
    },
  },
  choir: {
    beforeDamage(turn, owner, step) {
      if (step.source === 'enemyHit' && step.from !== owner) step.times *= 1 + valueOf(turn, self(turn, owner), 'more');
    },
  },
  bellGolem: {
    comboStart(turn, owner, combo) {
      if (combo.by !== owner) return;
      const enemy = self(turn, owner);
      if (count(enemy, 'turns') % valueOf(turn, enemy, 'everyTurns') !== 0) return;
      for (let i = 0; i < valueOf(turn, enemy, 'moreHits'); i++) combo.hits.push(again(combo.hits));
      turn.events.push({ type: 'ruleShown', enemy: enemy.key, rule: 'bellGolem' });
    },
  },
  /** Takes the element of the last skill. */
  mirror: {
    turnEnd(turn, owner, actor) {
      const { lastSkill } = turn.fight.hero;
      if (actor !== 'hero' || !lastSkill) return;
      const enemy = self(turn, owner);
      const { element } = turn.cfg.skills[lastSkill]!;
      if (enemy.element === element) return;
      enemy.element = element;
      turn.events.push({ type: 'ruleShown', enemy: enemy.key, rule: 'mirror' });
    },
  },
  /** A hit that lands makes the next one stronger. One that is avoided ends it. */
  huntsman: {
    beforeDamage(turn, owner, step) {
      const enemy = self(turn, owner);
      if (step.from === owner && enemy.data.hunting) step.times *= 1 + valueOf(turn, enemy, 'more');
    },
    afterDefence(turn, owner, combo, hit) {
      if (combo.by === owner) self(turn, owner).data.hunting = combo.answers[hit]!.damage > 0;
    },
  },

  gatekeeper: {
    turnStart(turn, owner, actor) {
      if (actor !== owner) return;
      const enemy = self(turn, owner);
      if (count(enemy, 'turns') % valueOf(turn, enemy, 'everyTurns') !== 0 || enemy.shields >= valueOf(turn, enemy, 'shields')) return;
      enemy.shields += 1;
      turn.events.push({ type: 'ruleShown', enemy: enemy.key, rule: 'gatekeeper' });
    },
  },
  drownedChoir: {
    beforeDamage(turn, owner, step) {
      const enemy = self(turn, owner);
      if (step.from === owner) step.times *= 1 + Number(enemy.data.sweeps ?? 0) * valueOf(turn, enemy, 'more');
    },
    afterDefence(turn, owner, combo, hit) {
      if (combo.by !== owner || combo.hits[hit]!.kind !== 'sweep' || combo.answers[hit]!.result !== 'miss') return;
      turn.events.push({ type: 'ruleShown', enemy: owner as number, rule: 'drownedChoir', value: count(self(turn, owner), 'sweeps') });
    },
  },
  /** The one that is left calls the other back. */
  twins: {
    afterHit({ fight }, owner, { to }) {
      const enemy = enemyByKey(fight, owner as number)!;
      if (to === owner && enemy.hp <= 0) enemy.data.fell = fight.round;
    },
    turnStart(turn, owner, actor) {
      if (actor !== 'hero') return;
      const { fight, events, cfg } = turn;
      const enemy = self(turn, owner);
      for (const other of fight.enemies) {
        if (other.id !== enemy.id || other.hp > 0 || fight.round - Number(other.data.fell) <= valueOf(turn, enemy, 'rounds')) continue;
        Object.assign(other, { hp: Math.max(1, round(other.maxHp * valueOf(turn, enemy, 'returns'))), mark: null, omens: 0, stagger: 0, staggered: false, weakened: null, fewerHits: 0, frozen: false, blinded: false, resists: {} });
        other.nextTurn = fight.clock + waitOf(fight, other.key, cfg);
        events.push({ type: 'ruleShown', enemy: other.key, rule: 'twins' });
      }
    },
  },
};
