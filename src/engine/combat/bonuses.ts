/** Bonuses that need no code: anything special can have one of these names in its "values", and all of them add up. */
import type { Config, Special } from '../types.ts';

export const BONUSES = [
  // Shares: 0.3 is 30% more, or less where the name says so.
  'moreDamage', 'moreDamageTaken', 'lowHpDamage', 'firstActionDamage', 'shotDamage', 'counterDamage', 'lessAttackDamage', 'moreMarkDamage',
  'moreStagger', 'strongerReactions', 'moreReactionDamage', 'strongerItems', 'moreFightGold',
  /** Share off the price of fleeing, rounded up. */
  'cheaperFlee',
  'firstHitTakenLess',
  /** Power of the Blast of Seventh Seal, compared with a real one. */
  'sealBlast',
  // Whole numbers.
  'maxHp', 'healOnKill', 'healAfterWin', 'goldAfterWin', 'attackMp', 'firstParryMp', 'perfectParryMp', 'perfectDodgeMp', 'firstSwapMp',
  'counterStagger', 'gaugeAtStart', 'cheaperSkills', 'skillHp', 'longerMarks', 'shorterCounter', 'firstSkillAgain', 'moreWeapons', 'moreSkills', 'freeInShops', 'chargeAtStart',
] as const;
export type Bonus = (typeof BONUSES)[number];

/** Values that belong to one thing only, and are read by the code of that thing. */
export const OWN_VALUES = [
  /** For lowHpDamage: below this share of HP. */
  'below',
  'everyRooms', 'lessDamage', 'fewerHits', 'hpLeft', 'hpForMp', 'freeShots', 'countdown', 'hp',
] as const;

/** A better charm has bigger numbers, but not these: they are limits, not strength. */
const NEVER_BIGGER: readonly string[] = ['below', 'everyRooms', 'hpLeft', 'fewerHits'];

/** A single one of something cannot be half as large again. */
const canGrow = (name: string, value: number): boolean => !NEVER_BIGGER.includes(name) && value > 0 && value !== 1;

/** Whether being one rank better changes any number. If not, the charm starts with won fights instead. */
export const growsWhenBetter = ({ values = {} }: Special): boolean => Object.entries(values).some(([name, value]) => canGrow(name, value));

/** One number of something special. Whole numbers stay whole. */
export function valueOf({ charmRules }: Config, { values }: Special, name: string, better = false): number {
  const value = values?.[name] ?? 0;
  if (!better || !canGrow(name, value)) return value;
  const more = value * (1 + charmRules.better);
  return Number.isInteger(value) ? Math.round(more) : more;
}
