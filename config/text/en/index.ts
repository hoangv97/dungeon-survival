import { common } from './common.ts';
import { rooms } from './rooms.ts';
import { events } from './events.ts';
import { enemies } from './enemies.ts';
import { bosses } from './bosses.ts';
import { gear } from './gear.ts';
import { map } from './map.ts';
import { combat } from './combat.ts';
import { screens } from './screens.ts';
import { hints } from './hints.ts';

/** English. It decides which texts exist: the build fails if another language misses one. */
export const en = { common, rooms, events, enemies, bosses, gear, map, combat, screens, hints };
