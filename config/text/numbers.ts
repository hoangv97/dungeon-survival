/** Numbers of the config for texts, so a text never says something else than the game does. */
import type { Config, Effect, SkillId, WeaponStyle } from '../../src/engine/types.ts';

export const percent = (share: number) => `${Math.round(share * 100)}%`;

/** All numbers of some effects by name. Those of a rule have the name of the rule, and "more" is the factor of a condition. */
export function numbersOf(effects: Effect[]): Record<string, number> {
  const found: Record<string, number> = {};
  for (const effect of effects) {
    if (effect.do === 'rule') {
      found[effect.rule] = effect.amount ?? effect.share ?? 0;
      continue;
    }
    for (const [name, value] of Object.entries(effect)) if (typeof value === 'number') found[name] = Math.abs(value);
    if (effect.do === 'damage' && effect.more) {
      found.more = effect.more.times;
      if ('below' in effect.more) found.below = effect.more.below;
    }
  }
  return found;
}

/** For texts of skills: the number as it is, and as percent. */
export function skillNumbers(cfg: Config, id: SkillId) {
  const numbers = numbersOf(cfg.skills[id]!.effects);
  return { n: (name: string) => numbers[name]!, p: (name: string) => percent(numbers[name]!), stagger: cfg.skills[id]!.stagger ?? cfg.combat.skillStagger };
}

/** The same for the skill of a weapon that has one. */
export function techniqueNumbers(cfg: Config, style: WeaponStyle) {
  const { effects, stagger, omens = 1 } = cfg.weapons.techniques[style]!;
  const numbers = numbersOf(effects);
  return { n: (name: string) => numbers[name]!, p: (name: string) => percent(numbers[name]!), stagger, omens };
}
