import { DIRS, neighbor, THRESHOLD, turn } from '../src/engine/grid.ts';
import type { Dir } from '../src/engine/grid.ts';
import { enemiesFor } from '../src/engine/combat/choose.ts';
import type { SpawnPlace } from '../src/engine/combat/choose.ts';
import type { WithoutMap } from '../src/engine/map/createMap.ts';
import type { ActMap, CellKey, Config, MapRoom } from '../src/engine/types.ts';

const walk = (cell: CellKey, dir: Dir, steps: number): CellKey => {
  let at = cell;
  for (let i = 0; i < steps; i++) at = neighbor(at, dir);
  return at;
};

/**
 * The map of the sample states: small, always the same, with one of each tile and ground.
 * So their pictures and tests stay the same when the real maps change.
 */
export function sampleMap(state: WithoutMap, cfg: Config): ActMap {
  const [north, east, south, west] = DIRS as [Dir, Dir, Dir, Dir];
  const rooms: Record<CellKey, MapRoom> = {
    [THRESHOLD]: { room: 'threshold', doors: [...DIRS], entered: true, safe: true, used: true, enemies: [] },
  };
  const withEnemies = (place: SpawnPlace, cell: CellKey) => enemiesFor(state, { place, cell, ground: null }, cfg);
  const corner = neighbor(walk(THRESHOLD, east, cfg.map.nests.nearest), north);
  const beside = neighbor(corner, north);
  rooms[corner] = { room: 'monsterRoom', doors: [north, south, west], entered: false, safe: false, used: false, nest: 0, enemies: withEnemies('monsterRoom', corner) };
  rooms[beside] = { room: 'swarmRoom', doors: [south, west], entered: false, safe: false, used: false, nest: 0, enemies: withEnemies('swarmRoom', beside) };

  const nearest = cfg.map.tiles.nearest;
  const up = walk(THRESHOLD, north, nearest);
  const right = walk(THRESHOLD, east, nearest);
  const left = walk(THRESHOLD, west, nearest);
  const side = (cell: CellKey, dir: Dir) => neighbor(cell, turn(dir, 1));
  return {
    rooms,
    draws: {},
    tiles: {
      [up]: { kind: 'energy' },
      [side(up, north)]: { kind: 'gold' },
      [right]: { kind: 'energy' },
      [side(right, east)]: { kind: 'healing' },
      [left]: { kind: 'mana' },
      [side(left, west)]: { kind: 'shard', element: 'ice' },
    },
    ground: {
      [neighbor(up, north)]: { kind: 'element', element: 'fire' },
      [walk(up, north, 2)]: { kind: 'blood' },
      [neighbor(right, east)]: { kind: 'rift' },
      [neighbor(left, west)]: { kind: 'fog' },
      [neighbor(side(left, west), west)]: { kind: 'collapse' },
    },
    nests: [{ kind: 'monsters', cells: [corner, beside], cleared: false, revealed: false }],
    center: THRESHOLD,
    player: THRESHOLD,
    previous: THRESHOLD,
  };
}
