/** The cards behind a door (RULE.md section 4). */
import { DIRS, distance, doorKey, isEmptyCell, neighbor, opposite, SHAPE_TURNS } from '../grid.ts';
import type { Dir, Shape } from '../grid.ts';
import { EVENTS, ROOMS } from '../ids.ts';
import { available } from '../lookup.ts';
import { rngFor } from '../rng.ts';
import type { Rng } from '../rng.ts';
import type { CellKey, Config, DoorCard, DoorKey, GameState, RoomCard, RoomId } from '../types.ts';
import { openDoors } from './waysOn.ts';

export interface Candidate {
  room: RoomId;
  weight: number;
  /** Shapes that fit, each with every turn that fits. */
  fits: { chance: number; turns: Dir[][] }[];
}

function shapesOf(room: RoomId, { rooms, map }: Config): [Shape, number][] {
  switch (rooms[room].doors) {
    case 0: return Object.entries(map.shapes.nave) as [Shape, number][];
    case 1: return [['end', 1]];
    case 2: return Object.entries(map.shapes.twoDoors) as [Shape, number][];
    default: return [[rooms[room].doors === SHAPE_TURNS.cross[0]!.length ? 'cross' : 'tee', 1]];
  }
}

function zoneOf(cell: CellKey, center: CellKey, { nearMax, middleMax }: Config['map']['zones']): 0 | 1 | 2 {
  const steps = distance(cell, center);
  return steps <= nearMax ? 0 : steps <= middleMax ? 1 : 2;
}

/** How many of this room came from cards in this act. Those in nests were there before. */
const placedCopies = ({ map, act }: GameState, room: RoomId) => Object.values(map.rooms).filter((one) => one.room === room && one.nest === undefined && (one.act ?? 1) === act).length;

/** Some rooms have a limit for each act. Those that wait on the card of another door count too, or both could be placed. */
function isUsedUp({ map }: GameState, room: RoomId, copies: number, cell: CellKey, dir: Dir, cfg: Config): boolean {
  const isEvent = (EVENTS as readonly RoomId[]).includes(room);
  if (!isEvent && room !== 'minibossSanctum') return false;
  if (room === 'minibossSanctum' && distance(neighbor(cell, dir), map.center) <= cfg.map.miniboss.beyond) return true;
  const here = doorKey(cell, dir);
  const waiting = Object.entries(map.draws).filter(([door, { cards }]) => door !== here && cards.some((card) => card.room === room)).length;
  return copies + waiting >= (isEvent ? 1 : cfg.map.miniboss.perAct);
}

/** Every room that can go behind this door, with its weight. */
export function candidatesFor(state: GameState, cell: CellKey, dir: Dir, cfg: Config): Candidate[] {
  const { zones, repeat } = cfg.map;
  const zone = zoneOf(neighbor(cell, dir), state.map.center, zones);
  return available(cfg, 'rooms', ROOMS).flatMap((room) => {
    const { type, ratio } = cfg.rooms[room];
    const copies = placedCopies(state, room);
    const weight = ratio * zones.factor[type][zone] * (repeat.room[room] ?? repeat.usual) ** copies;
    if (!(weight > 0) || isUsedUp(state, room, copies, cell, dir, cfg)) return [];
    const fits = shapesOf(room, cfg)
      .map(([shape, chance]) => ({ chance, turns: SHAPE_TURNS[shape].filter((doors) => doors.includes(opposite(dir))) }))
      .filter(({ chance }) => chance > 0);
    return [{ room, weight, fits }];
  });
}

const toCard = ({ room, fits }: Candidate, rng: Rng): RoomCard => ({ room, doors: [...rng.pick(rng.weighted(fits, ({ chance }) => chance).turns)] });

/** Behind every door when the boss is due. */
const BOSS_CARD: DoorCard = { room: 'bossRoom', doors: [...DIRS] };
/** What an opened door offers now: the cards drawn there, or only the boss room once the countdown is at 0. Undefined if it is closed. */
export function drawAt({ map, countdown }: Pick<GameState, 'map' | 'countdown'>, door: DoorKey): { cards: DoorCard[]; redraws: number } | undefined {
  const drawn = map.draws[door];
  return drawn && countdown <= 0 ? { ...drawn, cards: [BOSS_CARD] } : drawn;
}

/** The cards of a door. The same state, door and number of redraws always give the same ones. */
export function drawCards(state: GameState, cell: CellKey, dir: Dir, redraws: number, cfg: Config): RoomCard[] {
  const rng = rngFor(state.seed, state.act, 'draw', cell, dir, redraws);
  const candidates = candidatesFor(state, cell, dir, cfg);
  const one = (from: Candidate[]) => rng.weighted(from, ({ weight }) => weight);
  const pool = [...candidates];
  const cards: RoomCard[] = [];
  while (cards.length < cfg.map.cards && pool.length > 0) cards.push(toCard(pool.splice(pool.indexOf(one(pool)), 1)[0]!, rng));

  const isThreat = ({ room }: { room: RoomId }) => cfg.rooms[room].type === 'threat';
  /** Never a Threat, so both promises below can be kept at once. */
  const replaceLast = (from: Candidate[]) => {
    const fine = from.filter((candidate) => !isThreat(candidate) && !cards.some(({ room }) => room === candidate.room));
    if (fine.length > 0) cards[cards.length - 1] = toCard(one(fine), rng);
  };

  // Always true: not every card is a Threat.
  if (cards.every(isThreat)) replaceLast(candidates);

  // Always true: while few doors are left, a card leads on to an empty cell. A miniboss does not count.
  if (openDoors(state) <= cfg.map.fewDoors) {
    const target = neighbor(cell, dir);
    const leadsOn = (doors: Dir[]) => doors.some((side) => side !== opposite(dir) && isEmptyCell(state.map, neighbor(target, side)));
    if (!cards.some(({ room, doors }) => room !== 'minibossSanctum' && leadsOn(doors))) {
      const onward = candidates
        .filter(({ room }) => room !== 'minibossSanctum')
        .map((candidate) => ({ ...candidate, fits: candidate.fits.map((fit) => ({ ...fit, turns: fit.turns.filter(leadsOn) })).filter(({ turns }) => turns.length > 0) }))
        .filter(({ fits }) => fits.length > 0);
      // Rather another shape of a room that was drawn than another room.
      const at = cards.findIndex(({ room }) => onward.some((candidate) => candidate.room === room));
      if (at >= 0) cards[at] = toCard(onward.find(({ room }) => room === cards[at]!.room)!, rng);
      else replaceLast(onward);
    }
  }
  return cards;
}
