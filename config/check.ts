import { DIFFICULTIES } from '../src/engine/ids.ts';
import type { Config } from '../src/engine/types.ts';
import { checkBosses } from './checks/bosses.ts';
import { checkCharms } from './checks/charms.ts';
import { checkCombat } from './checks/combat.ts';
import { checkCurses } from './checks/curses.ts';
import { checkElements } from './checks/elements.ts';
import { checkEnemies } from './checks/enemies.ts';
import { checkEvents } from './checks/events.ts';
import { checkGrounds } from './checks/grounds.ts';
import { checkHeroes } from './checks/heroes.ts';
import { checkItems } from './checks/items.ts';
import { checkMap } from './checks/map.ts';
import { checkRooms } from './checks/rooms.ts';
import { checkRun } from './checks/run.ts';
import { checkShop } from './checks/shop.ts';
import { checkSkills } from './checks/skills.ts';
import { checkTiming } from './checks/timing.ts';
import { checkTrophies } from './checks/trophies.ts';
import { checkWeapons } from './checks/weapons.ts';
import { checkDifficulty } from './checks/difficulty.ts';
import { toText } from './checks/tools.ts';
import type { Check, Problem } from './checks/tools.ts';
import { difficulty } from './difficulty.ts';
import { configFor } from './index.ts';

const CHECKS: Check[] = [
  checkRun,
  checkMap,
  checkGrounds,
  checkRooms,
  checkEvents,
  checkShop,
  checkCurses,
  checkElements,
  checkCombat,
  checkTiming,
  checkEnemies,
  checkBosses,
  checkHeroes,
  checkWeapons,
  checkSkills,
  checkCharms,
  checkItems,
  checkTrophies,
];

/** Mistakes in one finished config. */
export const checkConfig = (cfg: Config): Problem[] => CHECKS.flatMap((check) => check(cfg));

/** Mistakes in the config files, on any difficulty, in plain words and each only once. */
export function problemsInConfig(base?: Config): string[] {
  const all = [
    ...checkDifficulty(base ?? configFor('normal'), difficulty),
    ...DIFFICULTIES.flatMap((level) => checkConfig(configFor(level, {}, base))),
  ];
  return [...new Set(all.map(toText))];
}
