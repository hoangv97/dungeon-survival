import { applyOverrides } from './overrides.ts';
import type { Overrides } from './overrides.ts';
import { bosses } from './bosses.ts';
import { charmRules, charms } from './charms.ts';
import { combat } from './combat.ts';
import { curses } from './curses.ts';
import { difficulty } from './difficulty.ts';
import { elements } from './elements.ts';
import { enabled } from './enabled.ts';
import { enemies } from './enemies.ts';
import { events, roomEffects } from './events.ts';
import { grounds } from './grounds.ts';
import { heroes, slots } from './heroes.ts';
import { items, loot } from './items.ts';
import { map } from './map.ts';
import { rooms } from './rooms.ts';
import { run } from './run.ts';
import { shop } from './shop.ts';
import { skillUpgrade, skills } from './skills.ts';
import { timing } from './timing.ts';
import { trophies } from './trophies.ts';
import { weapons } from './weapons.ts';
import type { Config, Difficulty } from '../src/engine/types.ts';

/** All numbers, for Normal difficulty. */
export const config: Config = {
  run, map, grounds, rooms, roomEffects, events, shop, curses, elements, combat, timing, enemies, bosses,
  heroes, slots, weapons, skills, skillUpgrade, charms, charmRules, items, loot, trophies, enabled,
};

/** The config of a run: its difficulty, then playtest changes on top. */
export const configFor = (level: Difficulty, changes: Overrides = {}, base: Config = config): Config =>
  applyOverrides(applyOverrides(base, difficulty[level]), changes);
