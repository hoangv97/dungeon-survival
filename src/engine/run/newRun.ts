import { available, entry, hasTrophy } from '../lookup.ts';
import { createMap } from '../map/createMap.ts';
import type { WithoutMap } from '../map/createMap.ts';
import { rngFor } from '../rng.ts';
import type { Action, BossId, Config, GameState } from '../types.ts';
import { BOSSES } from '../ids.ts';

/** Raise this when the shape of GameState changes, and upgrade older saves in src/store. */
export const STATE_VERSION = 2;

function bossOrder(seed: string, cfg: Config): BossId[] {
  const rng = rngFor(seed, 0, 'bosses');
  const left = available(cfg, 'bosses', BOSSES);
  return cfg.run.countdown.map(() => left.splice(rng.int(0, left.length - 1), 1)[0]!);
}

/** New rooms until the boss of state.act comes. */
export const countdownOf = (state: Pick<GameState, 'act' | 'gear'>, { run, trophies }: Config): number =>
  run.countdown[state.act - 1]! + (hasTrophy(state, 'brokenHourglass') ? trophies.brokenHourglass!.values!.countdown! : 0);

/** A new run at the start of act 1. */
export function newRun({ seed, hero, difficulty, defence, learned }: Omit<Extract<Action, { type: 'startRun' }>, 'type'>, cfg: Config): GameState {
  const chosen = cfg.heroes[hero];
  for (const skill of chosen.skills) entry(cfg.skills, skill);
  const state: WithoutMap = {
    version: STATE_VERSION, seed, difficulty, hero, phase: 'map', act: 1,
    countdown: cfg.run.countdown[0], ambushMarks: 0,
    hp: chosen.hp, maxHp: chosen.hp, mp: cfg.run.mp.start, energy: cfg.run.energy.start, gold: cfg.run.gold.start, shards: [], gauge: 0,
    gear: {
      weapons: [{ ...chosen.weapon }], inHand: 0,
      skills: chosen.skills.map((id) => ({ id, upgraded: false })),
      charms: [], items: [...chosen.items], trophies: [],
    },
    curses: [], bosses: bossOrder(seed, cfg), learned: [...learned], defence,
    fight: null, offer: null, moreOffers: [], replacing: null,
    thisAct: { purchases: 0, counterOffered: false, used: [] },
    stats: { roomsEntered: 0, fightsWon: 0, fled: 0, bossesBeaten: [] },
  };
  return { ...state, map: createMap(state, cfg) };
}
