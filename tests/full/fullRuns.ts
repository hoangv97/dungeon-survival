/** Whole runs with real fights. Split over 4 files, which run at the same time. */
import { expect } from 'vitest';
import { DEFENDER_NAMES, PLAYERS } from '../../sim/defenders.ts';
import { playRun } from '../../sim/play.ts';
import { DIFFICULTIES, HEROES } from '../../src/engine/ids.ts';
import { nextRooms } from '../../src/engine/grid.ts';
import { applyAction } from '../../src/engine/reducer.ts';
import { rngFor } from '../../src/engine/rng.ts';
import type { Rng } from '../../src/engine/rng.ts';
import { newRun } from '../../src/engine/run/newRun.ts';
import type { Action, Config, GameEvent, GameState } from '../../src/engine/types.ts';
import { problemsInState } from '../../src/engine/validate.ts';
import { loadRun, saveRun } from '../../src/store/save.ts';
import type { SaveStorage } from '../../src/store/storage.ts';
import { randomAction } from '../combat/randomFights.ts';
import { cfgs } from '../map/tools.ts';

export function memory(): SaveStorage {
  const kept = new Map<string, string>();
  return { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => void kept.set(key, value), removeItem: (key) => void kept.delete(key) };
}

/** Does the action the way the game does, and checks what it leaves. */
function careful(cfg: Config, name: string, wild = false) {
  const storage = memory();
  let actions = 0;
  return (state: GameState, action: Action, events: GameEvent[] = []): GameState => {
    const result = applyAction(state, action, cfg);
    if (result.refusal && wild) return state;
    if (result.refusal) throw new Error(`${name}: ${JSON.stringify(action)} was refused: ${result.refusal}`);
    const problems = problemsInState(result.state, cfg);
    if (problems.length > 0) throw new Error(`${name}: after ${JSON.stringify(action)}: ${problems.join(', ')}`);
    events.push(...result.events);
    actions += 1;
    // Now and then the page is closed and opened again.
    if (actions % 25 === 0 && result.state.phase !== 'won' && result.state.phase !== 'lost') {
      saveRun(storage, result.state);
      expect(loadRun(storage)).toEqual({ kind: 'ok', state: result.state });
    }
    return result.state;
  };
}

/** Anything, without knowing the rules. Most of these are refused. */
function wildAction(state: GameState, rng: Rng): Action {
  if (state.phase === 'fight') return randomAction(state, rng);
  const some = (count: number) => rng.int(0, count - 1);
  if (state.phase === 'loot') return rng.pick<Action>([{ type: 'chooseOffer', choice: some(3) }, { type: 'refuseOffer' }, { type: 'replaceGear', giveUp: some(5) }, { type: 'replaceGear' }]);
  const { map } = state;
  const { doors, content } = map.rooms[map.player]!;
  const dir = rng.pick(doors);
  const next = nextRooms(map, map.player);
  return rng.pick<Action>([
    { type: 'openDoor', dir }, { type: 'placeRoom', dir, card: some(3) }, { type: 'placeRoom', dir, card: some(3) }, { type: 'redraw', dir },
    ...(next.length > 0 ? [{ type: 'enterRoom', cell: rng.pick(next) }, { type: 'enterRoom', cell: rng.pick(next) }] as const : []),
    { type: 'useRoom', choice: rng.pick(['heal', 'upgrade']), index: some(3), shard: some(3) },
    ...(content?.kind === 'event' ? [{ type: 'chooseEvent', choice: some(4), index: some(3) }] as const : []),
    ...(content?.kind === 'shop' ? [{ type: 'buy', stock: some(7) }, { type: 'sell', kind: rng.pick(['weapon', 'charm'] as const), index: some(3) }] as const : []),
    { type: 'bet', gold: 5 }, { type: 'wearCharm', charm: some(4), worn: rng.next() < 0.7 }, { type: 'useItemOnMap', item: some(3), cell: rng.pick(Object.keys(map.rooms)) },
    { type: 'faceBoss' }, { type: 'continueToNextAct' },
  ]);
}

export function playWild(name: string, rng: Rng): GameState {
  const difficulty = rng.pick(DIFFICULTIES);
  const cfg = cfgs[difficulty];
  const go = careful(cfg, name, true);
  let state = newRun({ seed: name, hero: rng.pick(HEROES), difficulty, defence: rng.pick(['normal', 'wide', 'noTiming']), learned: [] }, cfg);
  // Some are strong enough to see all 3 acts.
  if (rng.next() < 0.25) Object.assign(state, { hp: 900, maxHp: 900 });
  for (let tries = 0; state.phase !== 'won' && state.phase !== 'lost'; tries++) {
    if (tries > 60_000) throw new Error(`${name} does not end`);
    const action = wildAction(state, rng);
    state = go(state, action);
  }
  return state;
}

/** All parts together are 1,000 runs: some know what they do, the others press anything. */
export function playFullRuns(part: number, count = 250): void {
  const seen = { won: 0, lost: 0, act3: 0 };
  for (let i = 0; i < count; i++) {
    const name = `full ${part}/${i}`;
    const rng = rngFor(name);
    if (i % 5 < 3) {
      const state = playWild(name, rng);
      seen[state.phase === 'won' ? 'won' : 'lost'] += 1;
      if (state.act === 3) seen.act3 += 1;
      continue;
    }
    const difficulty = rng.pick(DIFFICULTIES);
    const go = careful(cfgs[difficulty], name);
    const record = playRun({ seed: name, hero: rng.pick(HEROES), difficulty, who: rng.pick(DEFENDER_NAMES), player: rng.pick(PLAYERS) }, cfgs[difficulty], (state, action, events) => ({ state: go(state, action, events) }));
    expect(record.fault).toBeUndefined();
    seen[record.won ? 'won' : 'lost'] += 1;
    if (record.act === 3) seen.act3 += 1;
  }
  for (const [what, times] of Object.entries(seen)) expect(times, what).toBeGreaterThan(15);
}
