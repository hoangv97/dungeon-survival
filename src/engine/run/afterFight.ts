/** What follows a fight. Step 3 calls one of these when a fight ends. */
import { living } from '../combat/clock.ts';
import { bonus } from '../combat/hooks.ts';
import { change } from '../effects.ts';
import { makeOffer } from '../gear/offers.ts';
import { currentBoss, enemyDef, isBoss, lastAct } from '../lookup.ts';
import { rngFor } from '../rng.ts';
import type { Config, Fight, FighterId, LootKind, Spawn, Turn } from '../types.ts';
import { roomIsSafe, takeTile } from './roomIsSafe.ts';
import { settleMap } from './settle.ts';

type Won = keyof Config['loot']['choices'];
const OFFERED: Record<Won, LootKind> = { monsters: 'skill', elite: 'charm', miniboss: 'weapon', boss: 'trophy' };

/** The strongest enemy decides. */
function wonAgainst({ enemies }: Fight, cfg: Config): Won {
  const tiers = enemies.map(({ id }) => (isBoss(id) ? 'boss' : enemyDef(cfg, id).tier));
  return (['boss', 'miniboss', 'elite'] as const).find((tier) => tiers.includes(tier)) ?? 'monsters';
}

function queueOffer({ state, cfg }: Turn, kind: LootKind, count: number, rank: number, purpose: string): void {
  const offer = makeOffer(state, { kind, rank: Math.min(rank, cfg.loot.maxRank), count, purpose }, cfg);
  if (offer.choices.length > 0) state.moreOffers.push(offer);
}

/** Better ground gives better loot. */
const rankOf = ({ state, cfg }: Turn, { ground }: Fight): number => state.act + (ground?.kind === 'blood' ? cfg.grounds.blood.lootRanks : 0);

function takeGold(turn: Turn, won: Won): void {
  const { state, cfg } = turn;
  const { player, rooms } = state.map;
  const { min, max } = cfg.loot.gold[won === 'monsters' && rooms[player]!.room === 'swarmRoom' ? 'swarm' : won];
  change(turn, 'gold', Math.round(rngFor(state.seed, state.act, 'fight gold', player).int(min, max) * (1 + bonus(state, cfg, 'moreFightGold'))));
}

/** The extra reward of a nest, once all of its rooms are safe. */
function clearNest(turn: Turn): void {
  const { state, events, cfg } = turn;
  const { rooms, nests, player } = state.map;
  const index = rooms[player]!.nest;
  const nest = index === undefined ? undefined : nests[index];
  if (index === undefined || !nest || nest.cleared || nest.cells.some((cell) => !rooms[cell]!.safe)) return;
  nest.cleared = true;
  events.push({ type: 'nestCleared', nest: index });
  const { monsters, elites, miniboss } = cfg.map.nests.reward;
  const purpose = `nest ${index}`;
  if (nest.kind === 'monsters') {
    change(turn, 'gold', monsters.gold);
    change(turn, 'energy', monsters.energy);
  } else if (nest.kind === 'elites') queueOffer(turn, 'charm', elites.charmChoices, state.act, purpose);
  else {
    change(turn, 'gold', miniboss.gold);
    queueOffer(turn, 'charm', 1, state.act + miniboss.charmRankBonus, purpose);
  }
}

function bossBeaten(turn: Turn): void {
  const { state, events, cfg } = turn;
  state.stats.bossesBeaten.push(currentBoss(state));
  const room = state.map.rooms[state.map.player]!;
  Object.assign(room, { safe: true, enemies: [] });
  // Where the boss came to a stuck player, a shop or an event is still there.
  if (room.room === 'bossRoom') room.used = true;
  if (state.act === lastAct(cfg)) {
    state.phase = 'won';
    events.push({ type: 'runWon' });
    return;
  }
  rewardForBoss(turn);
}

/** Healing and a trophy, then the next act. After the last boss of a normal run only if the player goes on. */
export function rewardForBoss(turn: Turn): void {
  const { state, cfg } = turn;
  const { map } = state;
  const { energy } = cfg.run;
  state.phase = 'map';
  takeGold(turn, 'boss');
  change(turn, 'hp', Math.max(0, state.maxHp - state.hp));
  change(turn, 'mp', cfg.run.mp.max);
  change(turn, 'energy', Math.max(0, energy.start - state.energy));
  const more = map.ground[map.player]?.kind === 'blood' ? cfg.grounds.blood.moreTrophies : 0;
  queueOffer(turn, OFFERED.boss, cfg.loot.choices.boss + more, state.act, 'boss');
  takeTile(turn);
  clearNest(turn);
  settleMap(turn);
}

/** The room is safe: loot, tile, nest, and what the room does. After a boss: healing and a trophy. */
export function onFightWon(turn: Turn): void {
  const { state, events, cfg } = turn;
  const fight = state.fight!;
  state.fight = null;
  state.phase = 'map';
  state.stats.fightsWon += 1;
  events.push({ type: 'fightWon' });
  if (fight.reason === 'boss' || fight.reason === 'stuck') {
    bossBeaten(turn);
    return;
  }
  const won = wonAgainst(fight, cfg);
  takeGold(turn, won);
  queueOffer(turn, OFFERED[won], cfg.loot.choices[won], rankOf(turn, fight), `fight ${state.map.player}`);
  roomIsSafe(turn);
  clearNest(turn);
  settleMap(turn);
}

/** Back to the previous room. The enemies stay and heal part of the HP they lost. The price was already paid. */
export function onFled(turn: Turn): void {
  const { state, events, cfg } = turn;
  const { map } = state;
  const from = map.player;
  const room = map.rooms[from]!;
  room.safe = false;
  room.used = false;
  room.enemies = living(state.fight!).map(({ key, id, element, rank, hp, maxHp }): Spawn => {
    const healed = Math.min(maxHp, Math.round(hp + (maxHp - hp) * cfg.run.fledHeal));
    return { id, element, rank, hpTimes: room.enemies[key]?.hpTimes ?? 1, ...(healed < maxHp ? { hp: healed } : {}) };
  });
  state.fight = null;
  state.phase = 'map';
  state.stats.fled += 1;
  map.player = map.previous;
  events.push({ type: 'moved', from, to: map.player, way: [map.player] });
  settleMap(turn);
}

/** The end of the run. */
export function onDied(turn: Turn, by: FighterId | null): void {
  turn.state.phase = 'lost';
  if (by) turn.state.stats.defeatedBy = by;
  turn.events.push({ type: 'runLost', by });
}
