import { expect } from 'vitest';
import { doorKey, doorStatus } from '../../src/engine/grid.ts';
import { drawAt } from '../../src/engine/map/draw.ts';
import { DIFFICULTIES, HEROES } from '../../src/engine/ids.ts';
import { waysOn } from '../../src/engine/map/waysOn.ts';
import { rngFor } from '../../src/engine/rng.ts';
import type { Rng } from '../../src/engine/rng.ts';
import type { Action } from '../../src/engine/types.ts';
import { startRun } from '../../src/engine/handlers/run.ts';
import { cfgs } from '../map/tools.ts';
import { around, TestRun } from './tools.ts';

const pick = (rng: Rng, count: number) => rng.int(0, Math.max(0, count - 1));

/** Something with gear or with the current room, if the dice and the rules allow it. */
function tryAny(run: TestRun, rng: Rng): boolean {
  const { state } = run;
  if (state.phase === 'fight' || rng.next() < 0.4) return false;
  const { gear, shards, map } = state;
  const { content } = run.room;
  const index = pick(rng, 4);
  const actions: Action[] = state.phase === 'loot'
    ? [{ type: 'chooseOffer', choice: pick(rng, 3) }, { type: 'refuseOffer' }, { type: 'replaceGear', giveUp: index }]
    : [
        { type: 'useRoom', choice: rng.pick(['heal', 'upgrade']), index: pick(rng, 2), shard: pick(rng, shards.length) },
        ...(content?.kind === 'event' ? [{ type: 'chooseEvent', choice: index, index: pick(rng, 3) } as const] : []),
        ...(content?.kind === 'shop' ? [{ type: 'buy', stock: pick(rng, content.stock.length) }, { type: 'sell', kind: rng.pick(['weapon', 'charm'] as const), index: pick(rng, 2) }] as const : []),
        ...(content?.kind === 'gambler' ? [{ type: 'bet', gold: rng.pick([5, 10, 15]) } as const] : []),
        { type: 'wearCharm', charm: pick(rng, gear.charms.length), worn: rng.next() < 0.7 },
        { type: 'useItemOnMap', item: pick(rng, 3), cell: rng.pick(Object.keys(map.rooms)) },
      ];
  const action = rng.pick(actions);
  if (run.refused(action) !== undefined) return false;
  run.act(action);
  return true;
}

/**
 * Whole runs of random steps, with random loot, rooms, shops and events. Every fight is won or fled from at once,
 * so this is about everything between the fights.
 * The state is checked after each action. Half of the runs always have energy, so the boss comes by the countdown.
 */
export function playWholeRuns(part: number, count = 100): void {
  const seen = { stuck: 0, boss: 0, later: 0, far: 0, fled: 0 };
  for (let i = 0; i < count; i++) {
    const rng = rngFor('whole runs', part, i);
    const difficulty = rng.pick(DIFFICULTIES);
    const started = startRun({ type: 'startRun', seed: `whole ${part}/${i}`, hero: rng.pick(HEROES), difficulty, defence: 'normal', learned: [] }, cfgs[difficulty]);
    if (typeof started === 'string') throw new Error(started);
    const run = new TestRun(started.state, cfgs[difficulty]);
    // Some go on after the third boss.
    const last = i % 4 === 0 ? 5 : 3;
    for (let steps = 0; run.state.stats.bossesBeaten.length < last; steps++) {
      if (steps > 3_000) throw new Error(`Run ${part}/${i} does not end`);
      const { state } = run;
      if (i % 2 === 0) state.energy = Math.max(state.energy, 5);
      if (state.phase === 'won') { seen.later += 1; run.act({ type: 'keepExploring' }); continue; }
      if (tryAny(run, rng)) continue;
      if (state.phase === 'loot') run.act(state.replacing ? { type: 'replaceGear' } : { type: 'refuseOffer' });
      else if (state.phase === 'fight') {
        const { reason } = state.fight!;
        if (reason === 'stuck' || reason === 'boss') seen[reason] += 1;
        if (rng.next() < 0.15 && run.refused({ type: 'flee', pay: 'energy' }) === undefined) {
          seen.fled += 1;
          run.act({ type: 'flee', pay: 'energy' });
        } else run.win();
      }
      else if (state.energy === 0) run.act({ type: 'faceBoss' });
      else {
        const ways = waysOn(state);
        expect(ways.length).toBeGreaterThan(0);
        const { map } = state;
        // Sometimes far, to where something is left to do.
        const far = rng.pick(ways).cell;
        if (rng.next() < 0.2 && run.refused({ type: 'enterRoom', cell: far }) === undefined) {
          seen.far += 1;
          run.enter(far);
          continue;
        }
        const dirs = run.room.doors.filter((dir) => doorStatus(map, map.player, dir) === 'unopened');
        const dir = dirs.length > 0 ? rng.pick(dirs) : undefined;
        if (dir !== undefined && rng.next() < 0.7) {
          const draw = drawAt(state, doorKey(map.player, dir));
          if (draw) run.act({ type: 'placeRoom', dir, card: rng.int(0, draw.cards.length - 1) });
          else run.act({ type: 'openDoor', dir });
        } else {
          const next = around(run);
          const fresh = next.filter((cell) => !map.rooms[cell]!.entered);
          if (next.length > 0) run.enter(rng.pick(fresh.length > 0 ? fresh : next));
        }
      }
    }
    expect(run.state.stats.bossesBeaten).toHaveLength(last);
  }
  for (const [what, times] of Object.entries(seen)) expect(times, what).toBeGreaterThan(10);
}
