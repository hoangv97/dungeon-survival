/** When each first-time hint is of use. Texts are in config/text/{en,vi}/hints.ts. */
import type { hints } from '../../../config/text/en/hints.ts';
import { neighbor, parseCell } from '../../engine/grid.ts';
import { wayTo } from '../map/places.ts';
import { ambushAfter } from '../../engine/run/enterRoom.ts';
import { actIsOver } from '../../engine/run/settle.ts';
import type { SeenState } from '../../engine/map/seenState.ts';
import type { CellKey, Config } from '../../engine/types.ts';

export type HintId = keyof typeof hints.hint;

const NEAR = 2;
const isNear = (a: CellKey, b: CellKey) => {
  const [[ax, ay], [bx, by]] = [parseCell(a), parseCell(b)];
  return Math.abs(ax - bx) + Math.abs(ay - by) <= NEAR;
};
const half = (part: number, whole: number) => part * 2 >= whole;

/** The first one that fits and was not seen is shown. Those about an attack stop it until they are closed. */
const WHEN: Record<HintId, (state: SeenState, cfg: Config) => boolean> = {
  // Fights. "round" is 1 in the first round.
  dodge: ({ fight }) => !!fight?.combo && fight.defence !== 'noTiming',
  parry: ({ fight, stats }) => !!fight?.combo && fight.defence !== 'noTiming' && (stats.fightsWon > 0 || fight.round > 2),
  focus: ({ fight }) => !!fight?.combo && fight.defence === 'noTiming',
  firstFight: ({ fight }) => !!fight && !fight.combo,
  boss: ({ fight }) => !!fight && !fight.combo && (fight.reason === 'boss' || fight.reason === 'stuck'),
  reaction: ({ fight }) => !!fight && !fight.combo && fight.enemies.some(({ hp, mark }) => hp > 0 && mark),
  stagger: ({ fight }) => !!fight && !fight.combo && fight.enemies.some(({ hp, stagger, staggerMax }) => hp > 0 && half(stagger, staggerMax)),
  elements: ({ fight }) => !!fight && !fight.combo && fight.round > 1,
  // On the map.
  firstDoor: (state) => state.phase === 'map' && !actIsOver(state) && Object.keys(state.map.draws).length === 0 && state.map.rooms[state.map.player]!.doors.some((dir) => wayTo(state.map, neighbor(state.map.player, dir))?.kind === 'door'),
  energy: (state) => state.phase === 'map' && !actIsOver(state) && state.map.rooms[state.map.player]!.doors.some((dir) => wayTo(state.map, neighbor(state.map.player, dir))?.kind === 'room'),
  countdown: (state) => state.phase === 'map' && !actIsOver(state) && state.stats.roomsEntered > 1,
  ambush: (state, cfg) => state.phase === 'map' && !actIsOver(state) && state.ambushMarks > 0 && state.ambushMarks < ambushAfter(state, cfg) + 1,
  fog: ({ phase, map }) => phase === 'map' && map.rooms[map.player]!.doors.some((dir) => {
    const cell = neighbor(map.player, dir);
    return map.ground[cell]?.kind === 'fog' && !map.rooms[cell]?.entered;
  }),
  nest: ({ phase, map }) => phase === 'map' && Object.entries(map.rooms).some(([cell, { nest, entered }]) => nest !== undefined && !entered && isNear(cell, map.player)),
};

export const HINT_IDS = Object.keys(WHEN) as HintId[];
export const hintFits = (id: HintId, state: SeenState, cfg: Config): boolean => WHEN[id](state, cfg);
export const nextHint = (state: SeenState, cfg: Config, seen: readonly string[]): HintId | null => HINT_IDS.find((id) => !seen.includes(id) && hintFits(id, state, cfg)) ?? null;
/** After one was closed, the next one waits until something has changed. */
export const momentOf = ({ fight, map, phase, stats }: SeenState): string =>
  (fight ? `fight ${fight.round} ${fight.clock} ${fight.combo?.by}` : `${phase} ${map.player} ${stats.roomsEntered}`);
