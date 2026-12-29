import { expect } from 'vitest';
import { configFor } from '../../config/index.ts';
import { DIRS, distance, doorKey, isEmptyCell, neighbor, opposite, THRESHOLD } from '../../src/engine/grid.ts';
import { DIFFICULTIES, EVENTS } from '../../src/engine/ids.ts';
import { cellsWithin, reachableFrom } from '../../src/engine/map/areas.ts';
import { createMap } from '../../src/engine/map/createMap.ts';
import { breakWall, openDoors, waysOn } from '../../src/engine/map/waysOn.ts';
import { applyAction } from '../../src/engine/reducer.ts';
import { rngFor } from '../../src/engine/rng.ts';
import { nextAct } from '../../src/engine/run/nextAct.ts';
import { newRun } from '../../src/engine/run/newRun.ts';
import type { Action, CellKey, Config, Dir, GameEvent, GameState, RoomId } from '../../src/engine/types.ts';
import { problemsInState } from '../../src/engine/validate.ts';

export const cfgs = { easy: configFor('easy'), normal: configFor('normal'), hard: configFor('hard') };

export function stateFor(seed: string, act = 1, difficulty: keyof typeof cfgs = 'normal', cfg: Config = cfgs[difficulty]): GameState {
  const state = newRun({ seed, hero: 'duelist', difficulty, defence: 'normal', learned: [] }, cfg);
  if (act > 1) {
    state.act = act;
    state.map = createMap(state, cfg);
  }
  return state;
}

export function mapProblems({ map, act }: GameState, cfg: Config): string[] {
  const problems: string[] = [];
  const must = (fine: boolean, text: string) => { if (!fine) problems.push(text); };
  const { tiles: rules, nests: nestRules } = cfg.map;
  const cells = Object.keys(map.rooms);
  const kindAt = (cell: CellKey) => map.ground[cell]?.kind;

  must(map.rooms[THRESHOLD]!.doors.length === 4, 'the Threshold needs 4 doors');
  for (const dir of DIRS) must(isEmptyCell(map, neighbor(THRESHOLD, dir)) && !map.ground[neighbor(THRESHOLD, dir)], `something is beside the Threshold: ${dir}`);
  for (const cell of cells) must(!map.ground[cell] && !map.tiles[cell], `${cell} is a room and something else`);
  for (const [cell, { kind }] of Object.entries(map.tiles)) {
    must(kindAt(cell) !== 'collapse', `a tile on Collapse at ${cell}`);
    must(distance(cell) >= rules.nearest && distance(cell) <= rules.farthest, `${kind} at ${distance(cell)} steps`);
  }
  for (const [kind, count] of Object.entries(rules.perAct)) must(Object.values(map.tiles).filter((tile) => tile.kind === kind).length === count, `not ${count} ${kind} tiles`);
  must(Object.entries(map.tiles).filter(([cell, { kind }]) => kind === 'energy' && distance(cell) <= 5).length >= 2, 'too little energy near');

  // Ground: areas are found again by joining touching cells of one kind.
  for (const kind of ['element', 'blood', 'rift', 'fog', 'collapse'] as const) {
    const left = new Set(Object.keys(map.ground).filter((cell) => kindAt(cell) === kind));
    let areas = 0;
    for (const cell of left) {
      const area = reachableFrom(cell, (one) => left.has(one));
      for (const one of area) left.delete(one);
      must(area.size >= 2 && area.size <= 4, `${kind} of ${area.size} cells`);
      areas += 1;
    }
    must(areas === cfg.grounds[kind].areas, `${areas} areas of ${kind}`);
  }

  must(map.nests.map(({ kind }) => kind).join() === nestRules.perAct[act - 1]!.join(), 'wrong nests');
  map.nests.forEach(({ kind, cells: nest }, i) => {
    const rooms = nest.map((cell) => map.rooms[cell]!.room).sort();
    const count = (id: RoomId) => rooms.filter((room) => room === id).length;
    must(kind === 'monsters' ? [2, 3].includes(nest.length) && count('monsterRoom') + count('swarmRoom') === nest.length
      : nest.length === 2 && count('monsterRoom') === 1 && count(kind === 'elites' ? 'eliteRoom' : 'minibossSanctum') === 1, `nest ${kind} has ${rooms}`);
    must(nest.every((cell) => distance(cell) >= 4 && map.rooms[cell]!.nest === i && map.rooms[cell]!.enemies.length > 0), `nest ${kind} is too near or empty`);
    const joined = reachableFrom(nest[0]!, (cell) => nest.includes(cell));
    must(joined.size === nest.length, `nest ${kind} is in parts`);
    for (const cell of nest) for (const dir of DIRS) {
      const next = neighbor(cell, dir);
      const has = map.rooms[cell]!.doors.includes(dir);
      if (nest.includes(next)) must(has && map.rooms[next]!.doors.includes(opposite(dir)), `nest ${kind} is not joined`);
      else must(!has || isEmptyCell(map, next), `nest ${kind} has a door to a wall`);
    }
    must(nest.some((cell) => map.rooms[cell]!.doors.some((dir) => isEmptyCell(map, neighbor(cell, dir)))), `nest ${kind} has no way in`);
  });

  // Every open cell can be reached from the doors of the Threshold. Tiles and nest doors are beside or on open cells, so they can too.
  const open = new Set(cellsWithin(0, rules.farthest + 3).filter((cell) => isEmptyCell(map, cell)));
  must(reachableFrom(neighbor(THRESHOLD, DIRS[0]!), (cell) => open.has(cell)).size === open.size, 'some open cells are cut off');
  return problems;
}

export function checkMaps(act: number, count = 1_000): void {
  for (const difficulty of DIFFICULTIES) {
    const cfg = cfgs[difficulty];
    for (let i = 0; i < count; i++) {
      const state = stateFor(`map ${i}`, act, difficulty);
      const problems = [...mapProblems(state, cfg), ...problemsInState(state, cfg)];
      if (problems.length > 0) throw new Error(`Map ${i}, act ${act}, ${difficulty}: ${problems.join(', ')}`);
    }
  }
}

/** The next act on a map where the player walked and built for a while. */
export function checkGrowing(count = 60): void {
  for (let i = 0; i < count; i++) {
    const { state } = randomWalk(`grow ${i}`, i % 2 === 1, 14);
    const name = `Map ${i}, act ${state.act}`;
    const before = structuredClone(state.map);
    const act = state.act + 1;
    nextAct({ state, events: [], cfg: cfgs.normal });
    const { map } = state;
    expect(map.center, name).toBe(before.player);
    expect(problemsInState(state, cfgs.normal), name).toEqual([]);
    for (const [cell, { doors, entered }] of Object.entries(before.rooms)) {
      expect(map.rooms[cell], name).toMatchObject({ doors, entered });
      // What an open door leads to is as it was: a place for a room of the player.
      for (const dir of doors) {
        const next = neighbor(cell, dir);
        if (!before.rooms[next]) expect([map.rooms[next], map.ground[next], map.tiles[next]], name).toEqual([undefined, before.ground[next], before.tiles[next]]);
      }
    }
    const fresh = map.nests.slice(before.nests.length);
    expect(fresh.length, name).toBeGreaterThan(0);
    for (const nest of fresh) for (const cell of nest.cells) {
      expect(distance(cell, map.center), name).toBeGreaterThanOrEqual(cfgs.normal.map.nests.nearest);
      expect(map.rooms[cell]!.enemies.every(({ rank }) => rank >= Math.min(act, 3)), name).toBe(true);
    }
    const tiles = Object.keys(map.tiles).filter((cell) => !before.tiles[cell]);
    expect(tiles.length, name).toBeGreaterThan(3);
    for (const cell of tiles) expect(distance(cell, map.center), name).toBeLessThanOrEqual(cfgs.normal.map.tiles.farthest);
    // New Collapse and nests never close off a way that was open before.
    const { farthest } = cfgs.normal.map.tiles;
    const wide = cellsWithin(0, farthest + 12, map.center);
    const parts = (one: GameState['map']) => {
      const open = new Set(wide.filter((cell) => isEmptyCell(one, cell)));
      let found = 0;
      while (open.size > 0) { for (const cell of reachableFrom([...open][0]!, (next) => open.has(next))) open.delete(cell); found += 1; }
      return found;
    };
    expect(parts(map), name).toBeLessThanOrEqual(parts(before));
    expect(waysOn(state).length, name).toBeGreaterThan(0);
  }
}

/** What must be true for the cards of a door that was just opened. The door itself still counts as open. */
export function cardProblems(state: GameState, cell: CellKey, dir: Dir, cfg: Config): string[] {
  const problems: string[] = [];
  const { map } = state;
  const { cards } = map.draws[doorKey(cell, dir)]!;
  const target = neighbor(cell, dir);
  if (cards.length !== 3 || new Set(cards.map(({ room }) => room)).size !== 3) problems.push('not 3 different cards');
  if (cards.every(({ room }) => cfg.rooms[room].type === 'threat')) problems.push('only Threats');
  if (cards.some(({ doors }) => !doors.includes(opposite(dir)))) problems.push('a card that does not fit');
  const count = (doors: Dir[], wanted: number) => (wanted === 0 ? doors.length >= 2 : doors.length === wanted);
  if (cards.some(({ room, doors }) => !count(doors, cfg.rooms[room].doors))) problems.push('a card with a wrong number of doors');
  if (distance(target) <= 4 && cards.some(({ room }) => room === 'minibossSanctum')) problems.push('a miniboss too near');
  const onward = DIRS.filter((side) => side !== opposite(dir) && isEmptyCell(map, neighbor(target, side)));
  if (openDoors(state) <= 2 && onward.length > 0 && !cards.some(({ room, doors }) => room !== 'minibossSanctum' && doors.some((side) => onward.includes(side)))) problems.push('no card leads on');
  return problems;
}

/** Doors whose cards were checked when they were drawn. */
const seen = new Set<string>();

/**
 * Random rooms, without fights: a room counts as won once it is entered. Never enters a miniboss. Returns how many walls broke.
 * A narrow walk always takes the card with the fewest doors, so it often runs into dead ends.
 */
export function randomWalk(name: string, narrow: boolean, rooms = 25): { walls: number; state: GameState } {
  const rng = rngFor('walk', name);
  const act = rng.int(1, 3);
  const cfg = cfgs.normal;
  let state = stateFor(name, act);
  let walls = 0;
  const fail = (text: string): never => { throw new Error(`Walk ${name}: ${text}`); };
  const play = (action: Action): GameEvent[] => {
    state.energy = cfg.run.energy.max;
    const result = applyAction(state, action, cfg);
    if (result.refusal) fail(`${action.type} refused: ${result.refusal}`);
    state = result.state;
    walls += result.events.filter(({ type }) => type === 'wallBroke').length;
    return result.events;
  };
  for (let entered = 0; entered < rooms;) {
    const ways = waysOn(state);
    if (ways.length === 0) fail('no way on');
    const way = rng.pick(ways);
    if (way.kind === 'room') {
      const { map } = state;
      if (map.rooms[way.cell]!.room === 'minibossSanctum') fail('needs a miniboss');
      map.player = way.cell;
      Object.assign(map.rooms[way.cell]!, { entered: true, safe: true, used: true, enemies: [] });
      entered += 1;
      const turn = { state, events: [] as GameEvent[], cfg };
      breakWall(turn);
      walls += turn.events.length;
    } else {
      state.map.player = way.cell;
      const { dir, cell } = way;
      if (!state.map.draws[doorKey(cell, dir)]) play({ type: 'openDoor', dir });
      if (rng.next() < 0.3) play({ type: 'redraw', dir });
      const { player } = state.map;
      if (player !== cell) fail('moved by opening a door');
      const problems = cardProblems(state, cell, dir, cfg);
      // Cards that were drawn earlier stay, also when fewer doors are left now.
      const now = state.map.draws[doorKey(cell, dir)]!;
      const firstTime = !seen.has(`${name}|${cell},${dir}|${now.redraws}`);
      seen.add(`${name}|${cell},${dir}|${now.redraws}`);
      if (firstTime && problems.length > 0) fail(problems.join(', '));
      const doors = state.map.draws[doorKey(cell, dir)]!.cards.map((card) => card.doors.length);
      if (narrow) play({ type: 'placeRoom', dir, card: doors.indexOf(Math.min(...doors)) });
      else if (rng.next() < 0.9) play({ type: 'placeRoom', dir, card: rng.int(0, 2) });
    }
    const wrong = problemsInState(state, cfg);
    if (wrong.length > 0) fail(wrong.join(', '));
  }
  for (const id of EVENTS) if (Object.values(state.map.rooms).filter(({ room }) => room === id).length > 1) fail(`${id} twice`);
  if (Object.values(state.map.rooms).filter(({ room, nest }) => room === 'minibossSanctum' && nest === undefined).length > 1) fail('2 minibosses from cards');
  return { walls, state };
}
export function checkWalks(part: number, count = 250): void {
  let walls = 0;
  for (let i = 0; i < count; i++) walls += randomWalk(`${part}/${i}`, i % 2 === 1).walls;
  // Walls really break in these walks.
  expect(walls).toBeGreaterThan(5);
}
