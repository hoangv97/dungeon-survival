/** Plays one run from start to end, and writes down what matters for balance. */
import { currentBoss } from '../src/engine/lookup.ts';
import { seenState } from '../src/engine/map/seenState.ts';
import { newRun } from '../src/engine/run/newRun.ts';
import { rngFor } from '../src/engine/rng.ts';
import type { Action, BossId, Config, Difficulty, FightReason, FighterId, GameEvent, GameState, HeroId } from '../src/engine/types.ts';
import { answer } from './defenders.ts';
import type { Defender, Player } from './defenders.ts';
import { fightAction } from './fight.ts';
import { mapAction, nameOf } from './player.ts';
import type { Taste } from './player.ts';
import { step } from './step.ts';

export interface Wish {
  seed: string;
  hero: HeroId;
  difficulty: Difficulty;
  who: Defender;
  player: Player;
}

export interface BossFight {
  boss: BossId;
  act: number;
  stuck: boolean;
  rounds: number;
  won: boolean;
  /** At its start. HP as a share. */
  hp: number;
  energy: number;
  mp: number;
  gold: number;
  /** Won fights in this act before it. */
  fights: number;
  masteredCharms: number;
}
export interface RunRecord {
  won: boolean;
  act: number;
  diedTo: FighterId | null;
  diedIn: FightReason | null;
  bosses: BossFight[];
  /** The longest fight against monsters. */
  longest: number;
  /** By name: how often offered, and taken. */
  offers: Record<string, [offered: number, taken: number]>;
  actions: number;
  /** An action the engine refused. Must not happen. */
  fault?: string;
}

/** No run needs so many. */
const TOO_MANY = 6000;

/** Everyone likes some things more: a factor from 0.5 to 1.5 that stays the same in a run. */
const tasteOf = (seed: string): Taste => {
  const known = new Map<string, number>();
  return (name) => {
    let found = known.get(name);
    if (found === undefined) known.set(name, found = 0.5 + rngFor(seed, 0, 'taste', name).next());
    return found;
  };
};

export function playRun(wish: Wish, cfg: Config, apply: (state: GameState, action: Action, events: GameEvent[]) => { state: GameState; refusal?: string | null } =
  (state, action, events) => ({ state, refusal: step({ state, events, cfg }, action) })): RunRecord {
  const { seed, hero, difficulty, who, player } = wish;
  const luck = rngFor(seed, 0, 'defence', who);
  const mind = { cfg, who, taste: tasteOf(seed) };
  let state = newRun({ seed, hero, difficulty, defence: 'normal', learned: [] }, cfg);
  const record: RunRecord = { won: false, act: 1, diedTo: null, diedIn: null, bosses: [], longest: 0, offers: {}, actions: 0 };
  const count = (name: string, which: 0 | 1) => { (record.offers[name] ??= [0, 0])[which] += 1; };
  let fightsBefore = 0;
  let boss: BossFight | null = null;

  while (state.phase !== 'won' && state.phase !== 'lost') {
    const { fight, phase } = state;
    const seen = fight ? null : seenState(state, cfg);
    const action = fight ? (fight.combo ? answer(state, fight.combo, who, luck) : fightAction(state, cfg, who, player)) : mapAction(seen!, mind);

    if (action.type === 'chooseOffer' || action.type === 'refuseOffer') {
      state.offer!.choices.forEach((loot, i) => {
        count(`${loot.kind} ${nameOf(loot)}`, 0);
        if (action.type === 'chooseOffer' && action.choice === i) count(`${loot.kind} ${nameOf(loot)}`, 1);
      });
    } else if (action.type === 'placeRoom' && state.countdown > 0) {
      const draw = state.map.draws[`${state.map.player},${action.dir}`]!;
      draw.cards.forEach(({ room }, i) => { count(`room ${room}`, 0); if (i === action.card) count(`room ${room}`, 1); });
    } else if (action.type === 'chooseEvent') {
      const { content } = state.map.rooms[state.map.player]!;
      if (content?.kind === 'event') cfg.events[content.event]!.choices.forEach((_, i) => { count(`choice ${content.event} ${i + 1}`, 0); if (i === action.choice) count(`choice ${content.event} ${i + 1}`, 1); });
    } else if (action.type === 'buy') count('bought anything', 1);

    const events: GameEvent[] = [];
    const before = { reason: fight?.reason ?? null, round: fight?.round ?? 0, monsters: fight?.enemies.every(({ id }) => cfg.enemies[id as never] && (cfg.enemies as Record<string, { tier: string }>)[id]!.tier === 'monster') };
    const result = apply(state, action, events);
    state = result.state;
    record.actions += 1;
    if (result.refusal) return { ...record, fault: `${seed}: ${JSON.stringify(action)} in ${phase}: ${result.refusal}` };
    if (record.actions > TOO_MANY) return { ...record, fault: `${seed}: does not end` };

    if (state.fight) before.round = Math.max(before.round, state.fight.round);
    for (const event of events) {
      if (event.type === 'bossComes') {
        const { hp, maxHp, energy, mp, gold, gear } = state;
        boss = {
          boss: currentBoss(state), act: state.act, stuck: event.stuck, rounds: 0, won: false, hp: hp / maxHp, energy, mp, gold,
          fights: state.stats.fightsWon - fightsBefore, masteredCharms: gear.charms.filter(({ mastered }) => mastered).length,
        };
        record.bosses.push(boss);
      }
      if (event.type === 'fightWon' || event.type === 'runLost' || event.type === 'fled') {
        if (before.reason === 'boss' || before.reason === 'stuck') Object.assign(boss!, { rounds: before.round, won: event.type === 'fightWon' });
        else if (before.monsters) record.longest = Math.max(record.longest, before.round);
        if (event.type === 'fightWon' && (before.reason === 'boss' || before.reason === 'stuck')) fightsBefore = state.stats.fightsWon;
      }
      if (event.type === 'runLost') Object.assign(record, { diedTo: event.by, diedIn: before.reason });
    }
  }
  return { ...record, won: state.phase === 'won', act: state.act };
}
