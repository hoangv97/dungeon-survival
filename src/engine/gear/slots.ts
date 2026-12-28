import { bonus } from '../combat/hooks.ts';
import type { Config, GameState } from '../types.ts';

/** How many the player can carry, or wear for charms. */
export function slotsFor(state: GameState, cfg: Config, what: keyof Config['slots']): number {
  const more = what === 'weapons' ? bonus(state, cfg, 'moreWeapons') : what === 'skills' ? bonus(state, cfg, 'moreSkills') : 0;
  return cfg.slots[what] + more;
}
