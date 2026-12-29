/** Sample states for building and testing each part on its own. Every call makes a fresh copy. Open them with ?fixture. */
import { timingFor } from '../src/shared/timing.ts';
import { configFor } from '../config/index.ts';
import { startFight } from '../src/engine/combat/startFight.ts';
import { makeOffer } from '../src/engine/gear/offers.ts';
import { neighbor, THRESHOLD } from '../src/engine/grid.ts';
import { bossDef, currentBoss, patternKey } from '../src/engine/lookup.ts';
import { newRun } from '../src/engine/run/newRun.ts';
import { sampleMap } from './sampleMap.ts';
import type { BossId, CellKey, Dir, Element, FightReason, GameState, MapRoom, RoomId, Spawn } from '../src/engine/types.ts';

const cfg = configFor('normal');
const NORTH: Dir = 0;
const FIRST = neighbor(THRESHOLD, NORTH);
const SECOND = neighbor(FIRST, NORTH);
/** The first cell behind those 2 rooms. */
const BEYOND = neighbor(SECOND, NORTH);

/** Bosses are fixed, so the pictures and tests stay the same while others are added. */
const BOSSES: BossId[] = ['frostMatriarch', 'furnaceKing', 'motherBlight'];

function start(hero: GameState['hero'] = 'duelist'): GameState {
  const state = newRun({ seed: 'sample', hero, difficulty: 'normal', defence: 'normal', learned: [] }, cfg);
  state.bosses = [...BOSSES];
  state.map = sampleMap(state, cfg);
  return state;
}

function enter(state: GameState, cell: CellKey): void {
  Object.assign(state.map.rooms[cell]!, { entered: true, safe: true, enemies: [] });
  state.map.previous = state.map.player;
  state.map.player = cell;
  state.energy -= cfg.run.energy.enter;
  state.countdown -= 1;
  state.stats.roomsEntered += 1;
}

const build = (state: GameState, cell: CellKey, room: RoomId, doors: Dir[], more: Partial<MapRoom> = {}): void => {
  state.map.rooms[cell] = { room, doors, entered: false, safe: true, used: false, enemies: [], ...more };
};

/** Through 2 won Monster Rooms to the north, and 3 rooms beyond them. */
function explored(): GameState {
  const state = start();
  build(state, FIRST, 'monsterRoom', [0, 1, 2]);
  enter(state, FIRST);
  build(state, SECOND, 'monsterRoom', [0, 2, 3]);
  enter(state, SECOND);
  build(state, BEYOND, 'nave', [0, 1, 2, 3]);
  enter(state, BEYOND);
  delete state.map.tiles[BEYOND];
  const east = neighbor(BEYOND, 1);
  build(state, east, 'manaSpring', [1, 3]);
  enter(state, east);
  delete state.map.tiles[east];
  state.map.rooms[east]!.used = true;
  const farther = neighbor(east, 1);
  build(state, farther, 'monsterRoom', [0, 2, 3], {
    safe: false, enemies: [{ id: 'nightHound', element: 'ice', rank: 1, hpTimes: 1 }],
  });
  Object.assign(state, { hp: 41, mp: 6, energy: 13, gold: 26, gauge: 48 });
  state.shards = ['fire'];
  state.gear.skills.push({ id: 'frostNail', upgraded: false }, { id: 'hexBolt', upgraded: true });
  state.gear.charms.push({ id: 'waxHeart', worn: true, wins: 2, mastered: false, better: false });
  state.gear.items.push('blackBread');
  state.stats.fightsWon = 2;
  return state;
}

function fight(state: GameState, enemies: Spawn[], reason: FightReason = 'room'): GameState {
  const { player } = state.map;
  Object.assign(state.map.rooms[player]!, { safe: false, used: false, enemies: structuredClone(enemies) });
  startFight({ state, events: [], cfg }, enemies, state.map.ground[player] ?? null, reason);
  return state;
}

function bossFight(): GameState {
  const state = explored();
  const boss = currentBoss(state);
  state.countdown = 0;
  return fight(state, [{ id: boss, element: bossDef(cfg, boss).element, rank: state.act, hpTimes: 1 }], 'boss');
}

function inRoom(room: RoomId, doors: Dir[], content: MapRoom['content']): GameState {
  const state = explored();
  const cell = neighbor(BEYOND, 3);
  build(state, cell, room, doors, { content });
  state.map.previous = BEYOND;
  delete state.map.tiles[cell];
  enter(state, cell);
  state.phase = 'room';
  return state;
}

function actStart(act: number): GameState {
  const state = explored();
  Object.assign(state, { act, countdown: cfg.run.countdown[act - 1], hp: state.maxHp, mp: cfg.run.mp.max, energy: cfg.run.energy.start });
  state.stats.bossesBeaten = state.bosses.slice(0, act - 1);
  state.gear.trophies.push('quietStep');
  if (act > 2) state.gear.trophies.push('redPact');
  state.map = sampleMap(state, cfg);
  return state;
}

/** A fight of 3 with these stacks. 0 is an effect that has just filled: frozen or blind. */
function withEffects(hero: GameState['hero'], effects: [Element, number][], onHero: Element): GameState {
  const state = fight(explored(), effects.map(([element]) => ({ id: 'slowHusk', element, rank: 1, hpTimes: 1 })), 'room');
  state.hero = hero;
  state.gear.weapons = [structuredClone(cfg.heroes[hero].weapon)];
  effects.forEach(([element, stacks], i) => Object.assign(state.fight!.enemies[i]!, stacks > 0
    ? { mark: { element, stacks, turns: 2, echoed: false, stored: element === 'dark' ? 14 : 0, stays: element === 'poison' && stacks === cfg.elements.maxStacks } }
    : { frozen: element === 'ice', blinded: element === 'light' }));
  Object.assign(state.fight!.hero, { charge: 5, status: { element: onHero, turns: 2, hp: 2 } });
  return state;
}

export const FIXTURES = {
  newRun: () => start(),
  /** The only one with a map as the game makes it. */
  realMap: () => newRun({ seed: 'real', hero: 'archer', difficulty: 'normal', defence: 'normal', learned: [] }, cfg),
  explored,
  countdownZero: () => ({ ...explored(), countdown: 0 }),
  /** No energy, and nothing that gives any. */
  stuck: () => {
    const state = explored();
    state.energy = 0;
    state.gear.items = state.gear.items.filter((item) => item !== 'blackBread');
    return state;
  },
  cards: () => {
    const state = explored();
    state.map.player = BEYOND;
    state.map.draws[`${BEYOND},0`] = {
      cards: [{ room: 'nave', doors: [0, 2, 3] }, { room: 'eliteRoom', doors: [1, 2] }, { room: 'skillShrine', doors: [0, 2] }], redraws: 0,
    };
    return state;
  },
  fightTurn: () => fight(explored(), [
    { id: 'nightHound', element: 'ice', rank: 1, hpTimes: 1 }, { id: 'slowHusk', element: 'poison', rank: 1, hpTimes: 1 },
  ]),
  fightCombo: () => {
    const state = fight(explored(), [{ id: 'nightHound', element: 'ice', rank: 1, hpTimes: 1 }]);
    const { hits } = cfg.enemies.nightHound!.patterns.bites!;
    state.fight!.order = [0, 'hero', 0, 0, 'hero', 0];
    state.fight!.combo = {
      by: 0, pattern: patternKey('nightHound', 'bites'), hits: hits.map((hit) => ({ ...hit, at: Math.round(hit.at * timingFor(cfg, 'nightHound').slower) })), hidden: [1], next: 1,
      answers: [{ answer: 'parry', result: 'good', damage: 0 }], focus: cfg.combat.focus.perCombo,
    };
    return state;
  },
  /** Every effect of an element, on enemies and on the hero. */
  effects1: () => withEffects('stargazer', [['fire', 2], ['poison', 3], ['dark', 3]], 'fire'),
  effects2: () => withEffects('lancer', [['lightning', 2], ['arcane', 2], ['ice', 0]], 'ice'),
  effects3: () => withEffects('templar', [['light', 2], ['ice', 2], ['light', 0]], 'dark'),
  bossHalf: () => {
    const state = bossFight();
    const [boss] = state.fight!.enemies;
    Object.assign(boss!, { hp: Math.floor(boss!.maxHp / 2), secondHalf: true, stagger: 60, mark: { element: 'fire', turns: 2, stacks: 1, echoed: false, stored: 0, stays: false } });
    state.fight!.round = 6;
    return state;
  },
  loot: () => {
    const state = explored();
    state.phase = 'loot';
    state.offer = makeOffer(state, { kind: 'skill', rank: 1, count: 3, purpose: 'sample' }, cfg);
    return state;
  },
  shop: () => inRoom('nightPeddler', [1, 3], {
    kind: 'shop',
    stock: [
      { loot: { kind: 'item', item: 'redVial' }, price: 12, pay: 'gold', sold: false },
      { loot: { kind: 'item', item: 'blackBread' }, price: 10, pay: 'gold', sold: true },
      { loot: { kind: 'skill', skill: { id: 'kindle', upgraded: false } }, price: 25, pay: 'gold', sold: false },
      { loot: { kind: 'weapon', weapon: { style: 'bow', element: 'fire', rank: 1, trait: 'keen' } }, price: 40, pay: 'gold', sold: false },
      { loot: { kind: 'heal' }, price: 8, pay: 'gold', sold: false },
    ],
  }),
  event: () => inRoom('strangerAtTheDoor', [1, 0], { kind: 'event', event: 'strangerAtTheDoor' }),
  act2: () => actStart(2),
  act3: () => actStart(3),
  won: () => {
    const state = actStart(3);
    state.phase = 'won';
    state.stats.bossesBeaten = [...state.bosses];
    return state;
  },
  lost: () => {
    const state = bossFight();
    Object.assign(state, { phase: 'lost', hp: 0 });
    state.stats.defeatedBy = currentBoss(state);
    return state;
  },
} satisfies Record<string, () => GameState>;

export type FixtureName = keyof typeof FIXTURES;
