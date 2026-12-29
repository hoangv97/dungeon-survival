import type { Check } from './tools.ts';
import { listNumbers } from '../overrides.ts';
import { entries, reporter } from './tools.ts';

export const checkCombat: Check = ({ combat }) => {
  const r = reporter('config/combat.ts');
  for (const path of ['heroSpeed', 'enemyHp', 'enemyDamage'] as const) r.positive(`combat.${path}`, combat[path]);
  r.whole('combat.ordersShown', combat.ordersShown, 1);
  for (const what of ['attack', 'counter', 'finale', 'shot'] as const) r.positive(`combat.${what}.power`, combat[what].power);
  r.whole('combat.finale.full', combat.finale.full, 1);
  r.whole('combat.shot.mp', combat.shot.mp);
  r.whole('combat.focus.perCombo', combat.focus.perCombo);
  r.share('combat.focus.hiddenShare', combat.focus.hiddenShare);
  r.share('combat.guard.damageTimes', combat.guard.damageTimes);
  r.share('combat.secondHalfAt', combat.secondHalfAt);
  for (const [tier, n] of entries(combat.staggerMax)) r.positive(`combat.staggerMax.${tier}`, n);
  r.range('combat.groups.monsterRoom', combat.groups.monsterRoom);
  r.whole('combat.groups.event', combat.groups.event, 1);
  r.whole('combat.groups.swarmRoom', combat.groups.swarmRoom, 1);
  for (const [path, value] of listNumbers(combat, 'combat')) r.notNegative(path, value);
  if (combat.focus.dodge > combat.focus.perCombo) r.add('combat.focus.dodge', `must not be above combat.focus.perCombo (${combat.focus.perCombo}), or nothing can be dodged without timing`);
  return r.problems;
};
