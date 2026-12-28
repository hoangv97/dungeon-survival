import { configFor } from '../../config/index.ts';
import type { CharmId, Config, GameState, OwnedCharm } from '../../src/engine/types.ts';
import { testConfig, TestFight } from '../combat/tools.ts';
import type { Options } from '../combat/tools.ts';

export const real = configFor('normal');

/** The test enemies, with all real gear. */
export function gearConfig(): Config {
  const cfg = testConfig();
  const { heroes, weapons, skills, charms, items, trophies } = configFor('normal');
  return Object.assign(cfg, { heroes: { ...heroes, duelist: { ...heroes.duelist, values: {} } }, weapons, skills, charms, items, trophies });
}

export const charm = (id: CharmId, more: Partial<OwnedCharm> = {}): OwnedCharm => ({ id, worn: true, wins: 0, mastered: false, better: false, ...more });
export const withCharm = (id: CharmId, more: Partial<OwnedCharm> = {}) => (state: GameState) => { state.gear.charms = [charm(id, more)]; };

/** A fight with 8 power, no trait, and enemies that are not weak or strong against Light. */
export const fight = (options: Options = {}) => new TestFight({ cfg: gearConfig(), ...options });
