/** Looking things up in the config and the state. */
import type { BossDef, BossId, Config, Element, EnemyDef, EnemyId, FighterId, GameState, PatternKey, Table, TrophyId } from './types.ts';
import { BOSSES, ELEMENTS } from './ids.ts';

/** An entry that must exist. Throws with a clear message if a build step has not added it yet. */
export function entry<Id extends string, Entry>(table: Table<Id, Entry>, id: Id): Entry {
  const found = table[id];
  if (found === undefined) throw new Error(`"${id}" is not in the config yet`);
  return found;
}

/** Ids that are in the config and switched on. */
export function available(cfg: Config, what: keyof Config['enabled']): string[];
export function available<Id extends string>(cfg: Config, what: keyof Config['enabled'], ids: readonly Id[]): Id[];
export function available(cfg: Config, what: keyof Config['enabled'], ids?: readonly string[]): string[] {
  const on = cfg.enabled[what] as Record<string, boolean>;
  return (ids ?? Object.keys(on)).filter((id) => on[id] && id in cfg[what]);
}

export const isBoss = (id: FighterId): id is BossId => (BOSSES as readonly string[]).includes(id);
export const enemyDef = (cfg: Config, id: EnemyId): EnemyDef => entry(cfg.enemies, id);
export const bossDef = (cfg: Config, id: BossId): BossDef => entry(cfg.bosses, id);
export const patternKey = (id: FighterId, pattern: string): PatternKey => `${id}.${pattern}`;

/** The boss of the current act, the only one the player may know. */
export const currentBoss = (state: Pick<GameState, 'bosses' | 'act'>): BossId => state.bosses[state.act - 1]!;

/** The entry for this act in a list with one for each. Later acts are like the last one. */
export const forAct = <T>(list: readonly T[], act: number): T => list[Math.min(act, list.length) - 1]!;
/** The boss of this act ends a normal run. */
export const lastAct = ({ run }: Config): number => run.countdown.length;

/** HP and damage of a boss that comes in this act. */
export function bossNumbers(cfg: Config, id: BossId, act: number): Pick<BossDef, 'speed'> & { hp: number; damage: number } {
  const { hp, damage, speed } = bossDef(cfg, id);
  const later = Math.max(0, act - lastAct(cfg));
  const { bossHp, bossDamage } = cfg.run.endless;
  return { hp: forAct(hp, act) * (1 + bossHp) ** later, damage: forAct(damage, act) * (1 + bossDamage) ** later, speed };
}

/** The element that deals more damage to this one. */
export const counterOf = (cfg: Config, element: Element): Element => ELEMENTS.find((other) => cfg.elements.beats[other] === element)!;

export const hasTrophy = (state: Pick<GameState, 'gear'>, id: TrophyId) => state.gear.trophies.includes(id);
