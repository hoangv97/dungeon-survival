import { DIRS, distance, neighbor, THRESHOLD } from '../grid.ts';
import { enemiesFor } from '../combat/choose.ts';
import { ELEMENTS } from '../ids.ts';
import { bossDef, counterOf, currentBoss, forAct, hasTrophy } from '../lookup.ts';
import { rngFor } from '../rng.ts';
import type { Rng } from '../rng.ts';
import type { ActMap, CellKey, Config, GameState, Ground, GroundKind, Nest, NestKind, Tile, TileKind } from '../types.ts';
import { cellsWithin, growArea, reachableFrom, shuffled } from './areas.ts';

/** The state while the map of its act does not exist yet. */
export type WithoutMap = Omit<GameState, 'map'>;

type ThreatRoom = 'monsterRoom' | 'swarmRoom' | 'eliteRoom' | 'minibossSanctum';

/** Everything on the map while it is made. */
interface Draft {
  state: WithoutMap;
  cfg: Config;
  map: ActMap;
  /** Cells behind the doors of rooms that stand already. Nothing is put there. */
  kept: Set<CellKey>;
  /** Open cells that can be reached from far outside. Everything new lies on them. */
  reachable: Set<CellKey>;
}

/** Each decision has its own name, so changing one does not move the others. */
const rngOf = ({ state }: Draft, ...name: (string | number)[]): Rng => rngFor(state.seed, state.act, 'map', ...name);

const isCollapse = ({ map }: Draft, cell: CellKey) => map.ground[cell]?.kind === 'collapse';
/** A room can be built here later. */
const isOpen = (draft: Draft, cell: CellKey) => !draft.map.rooms[cell] && !isCollapse(draft, cell);

/** Tiles, nests and special ground lie on these cells around the center. They have the same order in every run. */
const placesFrom = ({ cfg, map, kept, reachable }: Draft, nearest: number) =>
  cellsWithin(nearest, cfg.map.tiles.farthest, map.center).filter((cell) => reachable.has(cell) && !kept.has(cell));

/** True if every open cell can still be reached once these are filled. */
function staysWhole(draft: Draft, filled: CellKey[]): boolean {
  const { reachable } = draft;
  const left = (cell: CellKey) => reachable.has(cell) && isOpen(draft, cell) && !filled.includes(cell);
  const all = [...reachable].filter(left);
  return reachableFrom(all[0]!, left).size === all.length;
}

/** The first good place for an area, or null if there is none at all. */
function findArea(draft: Draft, rng: Rng, size: number, nearest: number, isFree: (cell: CellKey) => boolean, fits: (area: CellKey[]) => boolean): CellKey[] | null {
  const allowed = new Set(placesFrom(draft, nearest));
  for (const start of shuffled(rng, [...allowed])) {
    const area = growArea(rng, size, start, (cell) => allowed.has(cell) && isFree(cell));
    if (area && fits(area)) return area;
  }
  return null;
}

/** Areas of the same kind never touch, so none gets larger than the config says. */
function makeGround(draft: Draft, kind: GroundKind, groundOf: (rng: Rng) => Ground): void {
  const { cfg, map } = draft;
  const isFree = (cell: CellKey) =>
    isOpen(draft, cell) && !map.ground[cell] && (kind !== 'collapse' || !map.tiles[cell]) && DIRS.every((dir) => map.ground[neighbor(cell, dir)]?.kind !== kind);
  for (let i = 0; i < cfg.grounds[kind].areas; i++) {
    const rng = rngOf(draft, 'ground', kind, i);
    const ground = groundOf(rng);
    const size = rng.int(cfg.grounds.size.min, cfg.grounds.size.max);
    const area = findArea(draft, rng, size, 0, isFree, (cells) => kind !== 'collapse' || staysWhole(draft, cells));
    for (const cell of area ?? []) map.ground[cell] = { ...ground };
  }
}

function roomsOf(kind: NestKind, rng: Rng, { rooms }: Config): ThreatRoom[] {
  if (kind === 'monsters') {
    // 2 or 3 rooms.
    return Array.from({ length: 2 + rng.int(0, 1) }, () => rng.weighted(['monsterRoom', 'swarmRoom'] as const, (room) => rooms[room].ratio));
  }
  return shuffled(rng, [kind === 'elites' ? 'eliteRoom' : 'minibossSanctum', 'monsterRoom'] as const);
}

function makeNest(draft: Draft, kind: NestKind, index: number): void {
  const { state, cfg, map } = draft;
  const rng = rngOf(draft, 'nest', index);
  const rooms = roomsOf(kind, rng, cfg);
  const isFree = (cell: CellKey) => isOpen(draft, cell) && !map.tiles[cell] && !map.ground[cell] && DIRS.every((dir) => map.rooms[neighbor(cell, dir)]?.nest === undefined);
  /** Doors between its rooms, then to the outside on every side, or until each room has as many as usual. */
  const doorsIn = (area: CellKey[]) => area.map((cell, i) => {
    const inside = DIRS.filter((dir) => area.includes(neighbor(cell, dir)));
    const outside = DIRS.filter((dir) => !inside.includes(dir) && isOpen(draft, neighbor(cell, dir)));
    const count = rng.next() < cfg.map.nests.allDoors ? DIRS.length : cfg.rooms[rooms[i]!].doors;
    return { inside, outside: shuffled(rng, outside).slice(0, Math.max(0, count - inside.length)) };
  });
  let doors: ReturnType<typeof doorsIn> = [];
  const area = findArea(draft, rng, rooms.length, cfg.map.nests.nearest, isFree, (cells) => {
    if (!staysWhole(draft, cells)) return false;
    doors = doorsIn(cells);
    // At least 2 ways in, so a nest can be crossed.
    return doors.reduce((sum, { outside }) => sum + outside.length, 0) >= 2;
  });
  if (!area) return;
  const nest = map.nests.length;
  area.forEach((cell, i) => {
    const room = rooms[i]!;
    map.rooms[cell] = {
      room, doors: [...doors[i]!.inside, ...doors[i]!.outside].sort(), entered: false, safe: false, used: false, nest,
      enemies: enemiesFor(state, { place: room, cell, ground: null }, cfg),
    };
  });
  map.nests.push({ kind, cells: area, cleared: false, revealed: false } satisfies Nest);
}

function makeTiles(draft: Draft): void {
  const { cfg, map } = draft;
  const { nearest, energyNear, perAct } = cfg.map.tiles;
  const places = placesFrom(draft, nearest);
  for (const kind of ['energy', 'gold', 'healing', 'mana', 'shard'] satisfies TileKind[]) {
    for (let i = 0; i < perAct[kind]; i++) {
      const rng = rngOf(draft, 'tile', kind, i);
      const tile: Tile = kind === 'shard' ? { kind, element: rng.pick(ELEMENTS) } : { kind };
      const near = kind === 'energy' && i < energyNear.count;
      const place = shuffled(rng, places).find((cell) => isOpen(draft, cell) && !map.tiles[cell] && (!near || distance(cell, map.center) <= energyNear.within));
      if (place) map.tiles[place] = tile;
    }
  }
}

/** Everything an act adds around the center of the map. What stands already is never changed. */
function addFinds(state: WithoutMap, map: ActMap, cfg: Config): void {
  const { farthest } = cfg.map.tiles;
  const kept = new Set(Object.entries(map.rooms).flatMap(([cell, { doors }]) => doors.map((dir) => neighbor(cell, dir))));
  const draft: Draft = { state, cfg, map, kept, reachable: new Set() };
  // Two rings around everything new, so there is a way around the outside.
  const all = new Set(cellsWithin(0, farthest + 2, map.center).filter((cell) => isOpen(draft, cell)));
  const seen = new Set<CellKey>();
  for (const start of all) {
    if (seen.has(start)) continue;
    const part = reachableFrom(start, (cell) => all.has(cell));
    for (const cell of part) seen.add(cell);
    if (part.size > draft.reachable.size) draft.reachable = part;
  }
  const lantern = hasTrophy(state, 'hollowLantern');
  if (!lantern) makeGround(draft, 'collapse', () => ({ kind: 'collapse' }));
  forAct(cfg.map.nests.perAct, state.act).forEach((kind, i) => makeNest(draft, kind, i));
  makeGround(draft, 'blood', () => ({ kind: 'blood' }));
  makeGround(draft, 'rift', () => ({ kind: 'rift' }));
  if (!lantern) makeGround(draft, 'fog', () => ({ kind: 'fog' }));
  const counter = counterOf(cfg, bossDef(cfg, currentBoss(state)).element);
  const others = ELEMENTS.filter((element) => element !== counter);
  makeGround(draft, 'element', (rng) => ({ kind: 'element', element: rng.next() < cfg.grounds.element.counterChance ? counter : rng.pick(others) }));
  makeTiles(draft);
}

/** The map at the start of a run: the Threshold with a door on every side, and finds around it. The player builds everything else. */
export function createMap(state: WithoutMap, cfg: Config): ActMap {
  const threshold = { room: 'threshold' as const, doors: [...DIRS], entered: true, safe: true, used: true, enemies: [] };
  const map: ActMap = { rooms: { [THRESHOLD]: threshold }, draws: {}, tiles: {}, ground: {}, nests: [], center: THRESHOLD, player: THRESHOLD, previous: THRESHOLD };
  addFinds(state, map, cfg);
  return map;
}

/** For the next act: the same map with new finds around the player. */
export function growMap(state: GameState, cfg: Config): void {
  const { map } = state;
  map.center = map.player;
  // The cards of an earlier act are gone, so every door offers rooms of this one.
  map.draws = {};
  if (hasTrophy(state, 'hollowLantern')) {
    for (const [cell, { kind }] of Object.entries(map.ground)) if (kind === 'fog' || kind === 'collapse') delete map.ground[cell];
  }
  addFinds(state, map, cfg);
}
