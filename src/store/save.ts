/** Saving and loading the current run. */
import {
  BOSSES, CHARMS, CURSES, DEFENCE_MODES, DIFFICULTIES, ELEMENTS, ENEMIES, EVENTS, FIXED_ROOMS, GROUNDS, HEROES, ITEMS, ROOMS, SKILLS, TILES, TRAITS, TROPHIES, WEAPON_STYLES,
} from '../engine/ids.ts';
import { DIRS, THRESHOLD } from '../engine/grid.ts';
import { STATE_VERSION } from '../engine/run/newRun.ts';
import type { GameState, Phase } from '../engine/types.ts';
import { isObject, KEYS, remove, write } from './storage.ts';
import type { SaveStorage } from './storage.ts';

export type LoadResult = { kind: 'none' } | { kind: 'ok'; state: GameState } | { kind: 'unreadable' };

type Upgrade = (old: Record<string, unknown>) => Record<string, unknown>;
/**
 * How to make a run of the next version out of an older one: the key is the old version.
 * Whoever raises STATE_VERSION adds a line here.
 */
const UPGRADES: Record<number, Upgrade> = {
  // Guard Rooms and their paths are gone. Those of a run that has begun become Monster Rooms with the same enemies.
  1: (old) => {
    if (!isObject(old.map) || !isObject(old.map.rooms)) return old;
    const { paths: _, ...map } = old.map;
    const rooms = Object.fromEntries(Object.entries(old.map.rooms).map(([cell, room]) => {
      if (!isObject(room)) return [cell, room];
      const { path: __, ...rest } = room;
      return [cell, rest.room === 'guardRoom' ? { ...rest, room: 'monsterRoom' } : rest];
    }));
    return { ...old, map: { ...map, rooms } };
  },
  // No ambushes any more, and all acts are on one map. An ambush that has begun is a normal fight.
  2: ({ ambushMarks: _, ...old }) => {
    if (!isObject(old.map)) return old;
    const act = Number(old.act);
    const rooms = isObject(old.map.rooms)
      ? Object.fromEntries(Object.entries(old.map.rooms).map(([cell, room]) => [cell, isObject(room) && room.nest === undefined ? { ...room, act } : room])) : old.map.rooms;
    const fight = isObject(old.fight) && old.fight.reason === 'ambush' ? { ...old.fight, reason: 'room' } : old.fight;
    return { ...old, fight, map: { ...old.map, rooms, center: THRESHOLD } };
  },
  // Marks have whole stacks, elites and bosses leave effects on the hero, and the Orb has a charge.
  3: (old) => {
    if (!isObject(old.fight) || !isObject(old.fight.hero) || !Array.isArray(old.fight.enemies)) return old;
    const enemies = old.fight.enemies.map((enemy) => {
      if (!isObject(enemy)) return enemy;
      const { strength, ...mark } = isObject(enemy.mark) ? enemy.mark : {};
      const stacks = Math.max(1, Math.min(2, Math.round(Number(strength) || 1)));
      return { ...enemy, mark: isObject(enemy.mark) ? { ...mark, stacks, stored: 0, stays: false } : null, frozen: false, blinded: false, resists: {} };
    });
    return { ...old, fight: { ...old.fight, enemies, hero: { ...old.fight.hero, charge: 0, status: null } } };
  },
};

/** Goes from version to version until it fits. */
export function upgrade(value: unknown, steps: Record<number, Upgrade> = UPGRADES, to = STATE_VERSION): unknown {
  let now = value;
  while (isObject(now) && typeof now.version === 'number' && now.version < to) {
    const { version } = now;
    const step = steps[version];
    if (!step) break;
    now = { ...step(now), version: version + 1 };
  }
  return now;
}

const PHASES: Phase[] = ['map', 'room', 'fight', 'loot', 'won', 'lost'];
const oneOf = (all: readonly string[], value: unknown) => typeof value === 'string' && all.includes(value);
const listOf = (value: unknown, fits: (one: unknown) => boolean) => Array.isArray(value) && value.every(fits);
const tableOf = (value: unknown, fits: (one: unknown) => boolean) => isObject(value) && Object.values(value).every(fits);
const isDirs = (value: unknown) => listOf(value, (dir) => (DIRS as readonly unknown[]).includes(dir));

const isWeapon = (value: unknown) => isObject(value) && oneOf(WEAPON_STYLES, value.style) && oneOf(ELEMENTS, value.element) && oneOf(TRAITS, value.trait) && Number.isInteger(value.rank);
const isSkill = (value: unknown) => isObject(value) && oneOf(SKILLS, value.id);
const isCharm = (value: unknown) => isObject(value) && oneOf(CHARMS, value.id);
const isLoot = (value: unknown): boolean => isObject(value) && ({
  weapon: () => isWeapon(value.weapon), skill: () => isSkill(value.skill), charm: () => isCharm(value.charm), item: () => oneOf(ITEMS, value.item),
  trophy: () => oneOf(TROPHIES, value.trophy), shard: () => oneOf(ELEMENTS, value.element), heal: () => true, energy: () => true,
} as Record<string, () => boolean>)[String(value.kind)]?.() === true;
const isOffer = (value: unknown) => isObject(value) && listOf(value.choices, isLoot) && Number.isInteger(value.refuseGold);
const isFighter = (value: unknown) => isObject(value) && oneOf([...ENEMIES, ...BOSSES], value.id) && oneOf(ELEMENTS, value.element);
const isContent = (value: unknown) => value === undefined || (isObject(value) && (
  value.kind === 'shop' ? listOf(value.stock, (one) => isObject(one) && isLoot(one.loot) && Number.isFinite(one.price))
    : value.kind === 'event' ? oneOf(EVENTS, value.event) : value.kind === 'gambler' && Number.isInteger(value.bets)));
const isRoom = (value: unknown) => isObject(value) && oneOf([...ROOMS, ...FIXED_ROOMS], value.room) && isDirs(value.doors) && listOf(value.enemies, isFighter) && isContent(value.content);
const isMap = (value: unknown) => isObject(value) && tableOf(value.rooms, isRoom)
  && tableOf(value.draws, (draw) => isObject(draw) && Number.isInteger(draw.redraws) && listOf(draw.cards, (card) => isObject(card) && oneOf(ROOMS, card.room) && isDirs(card.doors)))
  && tableOf(value.tiles, (tile) => isObject(tile) && oneOf(TILES, tile.kind)) && tableOf(value.ground, (ground) => isObject(ground) && oneOf(GROUNDS, ground.kind))
  && listOf(value.nests, (nest) => isObject(nest) && Array.isArray(nest.cells));
const isFight = (value: unknown) => value === null || (isObject(value) && isObject(value.hero) && isObject(value.hero.data) && Array.isArray(value.hero.motes)
  && Array.isArray(value.hero.guarded) && Array.isArray(value.order) && oneOf(DEFENCE_MODES, value.defence) && Number.isFinite(value.clock)
  && listOf(value.enemies, (enemy) => isFighter(enemy) && isObject(enemy) && isObject(enemy.data))
  && (value.combo === null || (isObject(value.combo) && Array.isArray(value.combo.hits) && Array.isArray(value.combo.answers) && Array.isArray(value.combo.hidden))));

const NUMBERS = ['act', 'countdown', 'hp', 'maxHp', 'mp', 'energy', 'gold', 'gauge'] as const;

/** Things that must belong together. */
function fitsTogether({ act, bosses, gear, map, phase, fight, offer, replacing }: GameState): boolean {
  const combo = fight?.combo;
  return bosses[act - 1] !== undefined && gear.weapons[gear.inHand] !== undefined
    && map.rooms[map.player] !== undefined && map.rooms[map.previous] !== undefined && map.rooms[map.center] !== undefined
    && map.nests.every(({ cells }) => cells.every((cell) => map.rooms[cell]))
    && Object.values(map.rooms).every(({ nest }) => nest === undefined || map.nests[nest])
    && (phase === 'fight') === (!!fight && phase !== 'lost') && (phase === 'loot') === !!(offer || replacing)
    && (!combo || (fight.enemies.some(({ key }) => key === combo.by) && combo.hits[combo.next] !== undefined));
}

/**
 * Whether the game can go on with it. Only checks what would break the game: a run above a limit that was lowered
 * in the config is still a good run.
 */
function isRun(value: unknown): value is GameState {
  if (!isObject(value) || value.version !== STATE_VERSION || typeof value.seed !== 'string') return false;
  const { gear, stats, thisAct } = value;
  const isFine = oneOf(DIFFICULTIES, value.difficulty) && oneOf(HEROES, value.hero) && oneOf(PHASES, value.phase) && oneOf(DEFENCE_MODES, value.defence)
    && isObject(gear) && listOf(gear.weapons, isWeapon) && listOf(gear.skills, isSkill) && listOf(gear.charms, isCharm)
    && listOf(gear.items, (id) => oneOf(ITEMS, id)) && listOf(gear.trophies, (id) => oneOf(TROPHIES, id))
    && listOf(value.shards, (id) => oneOf(ELEMENTS, id)) && listOf(value.curses, (id) => oneOf(CURSES, id)) && listOf(value.bosses, (id) => oneOf(BOSSES, id))
    && listOf(value.learned, (key) => typeof key === 'string') && isMap(value.map) && isFight(value.fight)
    && (value.offer === null || isOffer(value.offer)) && listOf(value.moreOffers, isOffer) && (value.replacing === null || isLoot(value.replacing))
    && isObject(stats) && ['roomsEntered', 'fightsWon', 'fled'].every((name) => Number.isInteger(stats[name])) && Array.isArray(stats.bossesBeaten)
    && isObject(thisAct) && Number.isInteger(thisAct.purchases) && Array.isArray(thisAct.used);
  if (!isFine) return false;
  return NUMBERS.every((name) => Number.isInteger(value[name]) && Number(value[name]) >= 0) && fitsTogether(value as unknown as GameState);
}

/** A save that cannot be read is kept aside, never thrown away. */
export function loadRun(storage: SaveStorage): LoadResult {
  let text: string | null = null;
  try {
    text = storage.getItem(KEYS.run);
  } catch {
    return { kind: 'none' };
  }
  if (text === null) return { kind: 'none' };
  try {
    const state = upgrade(JSON.parse(text));
    if (isRun(state)) return { kind: 'ok', state };
  } catch {
    // Not even JSON, or something no check thought of.
  }
  try {
    storage.setItem(KEYS.unreadable, text);
    storage.removeItem(KEYS.run);
  } catch {
    // No space for a backup: it stays where it is until a new run starts.
  }
  return { kind: 'unreadable' };
}

/** A lost run is removed. One that was won stays, because it can go on. Returns false if the browser would not save. */
export function saveRun(storage: SaveStorage, state: GameState): boolean {
  if (state.phase !== 'lost') return write(storage, KEYS.run, state);
  remove(storage, KEYS.run);
  return true;
}
