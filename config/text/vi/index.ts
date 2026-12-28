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
import type { en } from '../en/index.ts';

/** Vietnamese. */
export const vi: typeof en = { common, rooms, events, enemies, bosses, gear, map, combat, screens, hints };
