/**
 * What the simulated player does outside fights. It gets only seenState, so it cannot use anything a player does not see.
 * It plays simply: enough energy, a safe amount of HP, and the element that beats the boss.
 */
import { enemyDef, isBoss } from '../src/engine/lookup.ts';
import { doorKey, doorStatus, neighbor, nextRooms, stepsBetween } from '../src/engine/grid.ts';
import { redrawPrice } from '../src/engine/handlers/map.ts';
import { limitOf } from '../src/engine/effects.ts';
import { walkable } from '../src/engine/map/waysOn.ts';
import { choiceRefusal } from '../src/engine/rooms/events.ts';
import { buyRefusal, priceNow } from '../src/engine/rooms/shop.ts';
import { actIsOver } from '../src/engine/run/settle.ts';
import { ENEMIES } from '../src/engine/ids.ts';
import type { ActMap, Action, CellKey, Config, Dir, Loot, RoomContent, SeenRoom, SeenState, Spawn } from './types.ts';
import type { Defender } from './defenders.ts';
import { dangerOf } from './fight.ts';
import { effectsValue, elementTimes, energyValue, gainOf, goldValue, hpValue, itemValue, known, lootValue, roomValue, skillValue, spare, TYPE_VALUE, weaponValue } from './value.ts';

/** What a thing is worth in this run: everyone likes some things more than others. */
export type Taste = (name: string) => number;

export interface Mind {
  cfg: Config;
  who: Defender;
  taste: Taste;
}

const mapOf = (state: SeenState) => state.map as unknown as ActMap;
const best = <T>(all: T[], value: (one: T) => number): { one: T; value: number } | null => {
  let found: { one: T; value: number } | null = null;
  for (const one of all) {
    const now = value(one);
    if (!found || now > found.value) found = { one, value: now };
  }
  return found;
};

// ---------------------------------------------------------------- Danger

const numbersOf = ({ id, rank, hpTimes, hp }: Spawn, cfg: Config, act: number) => {
  if (isBoss(id)) return { hp: cfg.bosses[id]!.hp[act - 1]!, damage: cfg.bosses[id]!.damage[act - 1]!, speed: cfg.bosses[id]!.speed };
  const def = enemyDef(cfg, id);
  const { rank: more, enemyHp, enemyDamage } = cfg.combat;
  return { hp: hp ?? def.hp * (1 + (rank - 1) * more.hp) * hpTimes * enemyHp, damage: def.damage * (1 + (rank - 1) * more.damage) * enemyDamage, speed: def.speed };
};

/** HP that an unknown fight costs on average: a middle enemy of its kind. */
function usualDanger(state: SeenState, kind: 'monsters' | 'swarm' | 'elite' | 'miniboss', blood: boolean, { cfg, who }: Mind): number {
  const tier = kind === 'swarm' || kind === 'monsters' ? 'monster' : kind;
  const inTier = ENEMIES.filter((id) => cfg.enemies[id]?.tier === tier).sort((a, b) => cfg.enemies[a]!.hp - cfg.enemies[b]!.hp);
  // Swarms are made of weak ones.
  const all = kind === 'swarm' ? inTier.slice(0, inTier.length / 2) : inTier;
  const rank = state.act + (blood ? cfg.grounds.blood.ranks : 0);
  const count = kind === 'swarm' ? 3 : kind === 'monsters' ? 1.5 : 1;
  const sums = all.map((id) => {
    const one = numbersOf({ id, rank, hpTimes: 1, element: 'fire' }, cfg, state.act);
    const group = Array.from({ length: Math.ceil(count) }, () => one);
    return dangerOf(known(state), group, cfg, who) * (count === 1.5 ? 0.7 : 1);
  });
  return sums.reduce((sum, one) => sum + one, 0) / sums.length;
}

/** What losing this many HP means now, including the chance to die. */
function costOf(state: SeenState, danger: number): number {
  const share = danger / state.hp;
  return -hpValue(state, -Math.min(danger, state.hp)) * 0.7 + (share > 0.45 ? (share - 0.45) * 90 : 0);
}

// ----------------------------------------------------------------- Rooms

const KINDS = { monsterRoom: 'monsters', swarmRoom: 'swarm', eliteRoom: 'elite', minibossSanctum: 'miniboss' } as const;

/** A card, or a room that stands already. */
type Known = Pick<SeenRoom, 'room' | 'type'>;

function insideValue(state: SeenState, cell: CellKey, { room, type }: Known, seen: SeenRoom | null, mind: Mind): number {
  const { cfg, taste, who } = mind;
  const blood = state.map.ground[cell]?.kind === 'blood';
  if (room === null) return TYPE_VALUE[type!] - (type === 'threat' ? 0 : 1);
  if (room === 'threshold' || room === 'bossRoom') return 0;
  const kind = room in KINDS ? KINDS[room as keyof typeof KINDS] : null;
  const value = roomValue(state, cfg, room) * taste(room);
  if (!kind) {
    // The next peaceful room holds monsters.
    return seen?.entered ? value : state.ambushMarks >= cfg.run.ambushAfter ? value + 13 - costOf(state, usualDanger(state, 'monsters', blood, mind)) : value;
  }
  const danger = seen && seen.enemies.length > 0
    ? dangerOf(known(state), seen.enemies.map((one) => numbersOf(one, cfg, state.act)), cfg, who) : usualDanger(state, kind, blood, mind);
  return value * (blood ? 1.35 : 1) - costOf(state, danger);
}

function tileValue(state: SeenState, cell: CellKey, cfg: Config): number {
  const tile = state.map.tiles[cell];
  if (!tile) return 0;
  const { gives } = cfg.map.tiles;
  switch (tile.kind) {
    case 'energy': return energyValue(state, cfg, gives.energy);
    case 'gold': return goldValue(state, gives.gold);
    case 'healing': return hpValue(state, gives.healing);
    case 'mana': return Math.min(gives.mana, cfg.run.mp.max - state.mp) * 1.2;
    case 'shard': return elementTimes(state, cfg, tile.element) > 1 ? 8 : 3;
  }
}

/** The boss gets the ground of the room where it comes. */
function bossGround(state: SeenState, cell: CellKey, cfg: Config): number {
  const ground = state.map.ground[cell];
  if (!ground) return 0;
  if (ground.kind === 'blood') return -40;
  if (ground.kind !== 'element') return 0;
  const boss = cfg.bosses[state.bosses[state.act - 1]!]!.element;
  return ground.element === boss ? -20 : state.gear.weapons.some(({ element }) => element === ground.element) ? 15 : 0;
}

/** How good it is to be near a place later on. */
function aheadOf(state: SeenState, cell: CellKey, cfg: Config): number {
  let found = 0;
  for (const place of Object.keys(state.map.tiles)) {
    const steps = stepsBetween(cell, place);
    if (steps > 0 && steps <= state.countdown && !state.map.rooms[place]) found = Math.max(found, tileValue(state, place, cfg) * 0.72 ** steps);
  }
  return found;
}

/** What going into this new room brings. */
function newRoomValue(state: SeenState, cell: CellKey, card: Known & Pick<SeenRoom, 'doors'>, seen: SeenRoom | null, mind: Mind): number {
  const { cfg } = mind;
  if (state.countdown <= 0) return bossGround(state, cell, cfg);
  const ground = state.map.ground[cell]?.kind;
  const ways = card.doors.filter((dir) => { const status = doorStatus(mapOf(state), cell, dir); return status === 'unopened' || (status === 'open' && !state.map.rooms[neighbor(cell, dir)]!.entered); }).length;
  let value = insideValue(state, cell, card, seen, mind) + tileValue(state, cell, cfg) + aheadOf(state, cell, cfg);
  // From a dead end the way back costs energy.
  value += ways === 0 ? -energyCost(state) * 2 : Math.min(ways, 3) * 2.2;
  if (ground === 'rift') value += spare(state) > 1 ? 9 : -6;
  if (state.countdown === 1) value += 4;
  return value;
}
const energyCost = (state: SeenState) => (spare(state) < 0 ? 9 : spare(state) < 4 ? 6 : 2);

/** Rooms on the way to a cell through safe rooms, without the start. Null if there is no way. */
function wayTo(state: SeenState, goal: CellKey): CellKey[] | null {
  const map = mapOf(state);
  const from = new Map<CellKey, CellKey | null>([[map.player, null]]);
  for (const cell of from.keys()) {
    if (cell === goal) {
      const way: CellKey[] = [];
      for (let at: CellKey | null = goal; at !== null && at !== map.player; at = from.get(at)!) way.unshift(at);
      return way;
    }
    for (const next of nextRooms(map, cell)) if (!from.has(next) && map.rooms[next]!.entered && map.rooms[next]!.safe) from.set(next, cell);
  }
  return null;
}

function move(state: SeenState, mind: Mind): Action {
  const { cfg } = mind;
  const map = mapOf(state);
  const { player } = map;
  const here = map.rooms[player]!;
  const unopened = (cell: CellKey) => map.rooms[cell]!.doors.filter((dir) => doorStatus(map, cell, dir) === 'unopened');
  // Looking costs nothing.
  const closed = unopened(player).find((dir) => !map.draws[doorKey(player, dir)]);
  if (closed !== undefined) return { type: 'openDoor', dir: closed };

  interface Plan { value: number; act: Action }
  const plans: Plan[] = [];
  const cards = (cell: CellKey, dir: Dir) => {
    const draw = state.map.draws[doorKey(cell, dir)];
    const target = neighbor(cell, dir);
    // Behind a door that was never opened, something usual waits.
    if (!draw) return { value: 11 + tileValue(state, target, cfg) + aheadOf(state, target, cfg) * 0.8, card: 0 };
    const found = best(draw.cards.map((card, i) => ({ card, i })), ({ card }) => newRoomValue(state, target, card, null, mind))!;
    return { value: found.value, card: found.one.i };
  };
  for (const cell of walkable(map)) {
    const way = wayTo(state, cell)!;
    if (way.length + 1 > state.energy) continue;
    const far = way.length * energyCost(state) * 1.6;
    const go = (act: Action): Action => (way.length > 0 ? { type: 'enterRoom', cell: way[0]! } : act);
    for (const dir of unopened(cell)) {
      const { value, card } = cards(cell, dir);
      plans.push({ value: value - far, act: go({ type: 'placeRoom', dir, card }) });
    }
    for (const next of nextRooms(map, cell)) {
      const room = state.map.rooms[next]!;
      if (room.entered && room.safe) {
        if (state.countdown <= 0 && way.length === 0) plans.push({ value: bossGround(state, next, cfg), act: { type: 'enterRoom', cell: next } });
        continue;
      }
      const value = room.entered ? insideValue(state, next, room, room, mind) : newRoomValue(state, next, room, room, mind);
      plans.push({ value: value - far, act: go({ type: 'enterRoom', cell: next }) });
    }
  }
  const found = best(plans, ({ value }) => value);
  // A bad hand: draw again if there is energy for it.
  if (found && found.value < 4 && state.countdown > 0) {
    const dir = unopened(player)[0];
    const draw = dir === undefined ? undefined : state.map.draws[doorKey(player, dir)];
    if (dir !== undefined && draw && draw.redraws < 1 && spare(state) > 4 && state.energy > redrawPrice(draw.redraws, cfg)) return { type: 'redraw', dir };
  }
  if (found) return found.one.act;
  // Nothing in reach: any step, or the boss.
  const next = nextRooms(map, player)[0];
  return state.energy >= cfg.run.energy.enter && next && here.safe ? { type: 'enterRoom', cell: next } : { type: 'faceBoss' };
}

// ------------------------------------------------------------- This room

type Content<Kind extends RoomContent['kind']> = Extract<RoomContent, { kind: Kind }>;

function shopping(state: SeenState, shop: Content<'shop'>, { cfg, taste }: Mind): Action | null {
  const turn = { state: known(state), cfg, events: [] };
  const value = (one: Content<'shop'>['stock'][number]): number => {
    if (buyRefusal(turn, shop, one)) return -1;
    const price = priceNow(known(state), shop, one, cfg);
    const cost = one.pay === 'hp' ? -hpValue(state, -price) + (state.hp - price < state.maxHp * 0.35 ? 30 : 0) : price * 0.4;
    const { loot } = one;
    if (loot.kind === 'heal') return hpValue(state, cfg.shop.peddler.heal) - cost;
    if (loot.kind === 'energy') return energyValue(state, cfg, cfg.shop.broker.energy) - cost;
    return gainOf(state, cfg, loot as Loot) * taste(nameOf(loot as Loot)) - cost;
  };
  const found = best(shop.stock.map((one, i) => ({ one, i })), ({ one }) => value(one));
  return found && found.value > 0 ? { type: 'buy', stock: found.one.i } : null;
}

export function nameOf(loot: Loot): string {
  switch (loot.kind) {
    case 'weapon': return loot.weapon.style;
    case 'skill': return loot.skill.id;
    case 'charm': return loot.charm.id;
    case 'item': return loot.item;
    case 'trophy': return loot.trophy;
    case 'shard': return 'shard';
  }
}

function eventChoice(state: SeenState, content: Content<'event'>, mind: Mind): Action {
  const { cfg, taste } = mind;
  const danger = (kind: 'monsters' | 'elite') => costOf(state, usualDanger(state, kind, false, mind));
  const { choices } = cfg.events[content.event]!;
  const all = choices.map((choice, i) => ({ choice, i })).filter(({ choice }) => !choiceRefusal(known(state), choice, cfg));
  const found = best(all, ({ choice, i }) => {
    const usual = effectsValue(state, cfg, choice.effects, danger);
    const { otherwise } = choice;
    return (otherwise ? usual * (1 - otherwise.chance) + effectsValue(state, cfg, otherwise.effects, danger) * otherwise.chance : usual) * taste(`${content.event} ${i}`);
  })!;
  const { effects } = found.one.choice;
  const has = (rule: string) => effects.some((effect) => effect.do === 'rule' && effect.rule === rule);
  let index: number | undefined;
  if (has('giveItem')) {
    const items = state.gear.items.map((id, i) => ({ id, i })).filter(({ id }) => found.one.choice.needs?.item !== 'healing' || cfg.items[id]!.healing);
    index = best(items, ({ id }) => -itemValue(state, id))!.one.i;
  } else if (has('copySkill')) index = bestSkill(state, cfg, () => true);
  return { type: 'chooseEvent', choice: found.one.i, ...(index !== undefined && { index }) };
}

const bestSkill = (state: SeenState, cfg: Config, fits: (i: number) => boolean): number | undefined =>
  best(state.gear.skills.map((skill, i) => ({ skill, i })).filter(({ i }) => fits(i)), ({ skill }) => skillValue(state, cfg, skill))?.one.i;

function useHere(state: SeenState, mind: Mind): Action | null {
  const { cfg, taste } = mind;
  const { room, used, content, safe } = state.map.rooms[state.map.player]!;
  if (!safe || used) return null;
  if (content?.kind === 'shop') return shopping(state, content, mind);
  if (content?.kind === 'event') return content.chosen === undefined ? eventChoice(state, content, mind) : null;
  switch (room) {
    case 'emberRest': {
      const index = bestSkill(state, cfg, (i) => !state.gear.skills[i]!.upgraded);
      const heals = hpValue(state, cfg.roomEffects.emberRest.heal);
      return heals > 16 || index === undefined ? (state.hp < state.maxHp ? { type: 'useRoom', choice: 'heal' } : null) : { type: 'useRoom', choice: 'upgrade', index };
    }
    case 'quietChapel': return state.curses.length > 0 ? { type: 'useRoom', index: 0 } : null;
    case 'armory': case 'skillShrine': case 'charmReliquary': return { type: 'useRoom' };
    case 'elementForge': {
      const { weapons, inHand } = state.gear;
      const shard = state.shards.findIndex((element) => elementTimes(state, cfg, element) > elementTimes(state, cfg, weapons[inHand]!.element));
      return shard < 0 ? null : { type: 'useRoom', index: inHand, shard };
    }
    case 'altarOfHaste': return state.countdown <= 4 || (state.hp > state.maxHp * 0.8 && taste('altar') > 1.1) ? { type: 'useRoom' } : null;
    case 'cursedThrone': return 16 * taste('throne') > 14 ? { type: 'useRoom' } : null;
    default: return null;
  }
}

/** Food and medicine on the way. */
function useItems(state: SeenState, cfg: Config): Action | null {
  const { items } = state.gear;
  const limit = (what: 'energy' | 'mp') => limitOf({ state: known(state), cfg, events: [] }, what)!;
  const use = (id: (typeof items)[number], when: boolean): Action | null => {
    const item = items.indexOf(id);
    return item >= 0 && when ? { type: 'useItemOnMap', item } : null;
  };
  return use('blackBread', state.energy <= limit('energy') - 4 && (spare(state) < 1 || state.energy <= 2))
    ?? use('redVial', state.hp < state.maxHp * 0.4)
    ?? use('blueVial', state.countdown <= 0 && state.mp < limit('mp') - 4);
}

function charms(state: SeenState, cfg: Config): Action | null {
  const free = state.gear.charms.filter(({ worn, mastered }) => worn && !mastered).length < cfg.slots.charms;
  const charm = free ? state.gear.charms.findIndex(({ worn, mastered }) => !worn && !mastered) : -1;
  return charm >= 0 ? { type: 'wearCharm', charm, worn: true } : null;
}

function answerLoot(state: SeenState, { cfg, taste }: Mind): Action {
  const { offer, replacing, gear } = state;
  if (replacing) {
    const value = lootValue(state, cfg, replacing);
    const mine = replacing.kind === 'weapon' ? gear.weapons.map((weapon) => weaponValue(state, cfg, weapon))
      : replacing.kind === 'skill' ? gear.skills.map((skill) => skillValue(state, cfg, skill))
      : replacing.kind === 'item' ? gear.items.map((id) => itemValue(state, id))
      : replacing.kind === 'shard' ? state.shards.map((element) => lootValue(state, cfg, { kind: 'shard', element })) : [];
    const worst = mine.indexOf(Math.min(...mine));
    return worst >= 0 && mine[worst]! < value * taste(nameOf(replacing)) ? { type: 'replaceGear', giveUp: worst } : { type: 'replaceGear' };
  }
  const found = best(offer!.choices.map((loot, i) => ({ loot, i })), ({ loot }) => gainOf(state, cfg, loot) * taste(nameOf(loot)));
  return found && found.value > goldValue(state, offer!.refuseGold) ? { type: 'chooseOffer', choice: found.one.i } : { type: 'refuseOffer' };
}

/** The next action outside a fight. */
export function mapAction(state: SeenState, mind: Mind): Action {
  if (state.phase === 'loot') return answerLoot(state, mind);
  if (actIsOver(known(state))) return { type: 'continueToNextAct' };
  return useItems(state, mind.cfg) ?? charms(state, mind.cfg) ?? useHere(state, mind) ?? move(state, mind);
}
