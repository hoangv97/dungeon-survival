/** For texts, which take their numbers from the config: the config as it is for one thing the player has. */
import { valueOf } from '../combat/bonuses.ts';
import { skillNow } from '../combat/heroActs.ts';
import { entry } from '../lookup.ts';
import type { Config, OwnedCharm, OwnedSkill } from '../types.ts';

export const cfgForSkill = (cfg: Config, owned: OwnedSkill): Config =>
  ({ ...cfg, skills: { ...cfg.skills, [owned.id]: { ...entry(cfg.skills, owned.id), ...skillNow({ cfg }, owned) } } });

export function cfgForCharm(cfg: Config, { id, better }: OwnedCharm): Config {
  const charm = entry(cfg.charms, id);
  const values = Object.fromEntries(Object.keys(charm.values ?? {}).map((name) => [name, valueOf(cfg, charm, name, better)]));
  return { ...cfg, charms: { ...cfg.charms, [id]: { ...charm, values } } };
}
