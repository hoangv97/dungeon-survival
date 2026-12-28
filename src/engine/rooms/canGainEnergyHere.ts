import { entry } from '../lookup.ts';
import type { Config, GameState } from '../types.ts';
import { eventGivesEnergy } from './events.ts';
import { shopGivesEnergy } from './shop.ts';

/** Can the player still get energy without moving? If not, at 0 energy the boss comes. Luck does not count. */
export function canGainEnergyHere(state: GameState, cfg: Config): boolean {
  const { gear, map } = state;
  if (gear.items.some((id) => entry(cfg.items, id).effects.some((effect) => effect.do === 'energy' && effect.amount > 0))) return true;
  const { safe, used, content } = map.rooms[map.player]!;
  if (!safe || used || !content) return false;
  if (content.kind === 'shop') return shopGivesEnergy({ state, events: [], cfg }, content);
  return content.kind === 'event' && content.chosen === undefined && eventGivesEnergy(state, content.event, cfg);
}
