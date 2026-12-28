import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { FIXTURES } from '../../fixtures/index.ts';
import { DEFENDER_NAMES } from '../../sim/defenders.ts';
import { playRun } from '../../sim/play.ts';
import type { Wish } from '../../sim/play.ts';
import { mapAction } from '../../sim/player.ts';
import { reportOf } from '../../sim/report.ts';
import { BOSSES } from '../../src/engine/ids.ts';
import { seenState } from '../../src/engine/map/seenState.ts';
import { applyAction } from '../../src/engine/reducer.ts';
import type { GameState } from '../../src/engine/types.ts';
import { cfgs } from '../map/tools.ts';

const cfg = cfgs.normal;
const wish = (more: Partial<Wish> = {}): Wish => ({ seed: 'one', hero: 'reaper', difficulty: 'normal', who: 'average', player: 'plan', ...more });
const runOf = (...options: string[]) => {
  const { status, stdout, stderr } = spawnSync(process.execPath, ['sim/run.ts', ...options], { encoding: 'utf8' });
  return { status, text: stdout + stderr };
};

describe('the simulator', () => {
  it('plays the same run twice, and the same way as the real engine', () => {
    for (const who of DEFENDER_NAMES) {
      const first = playRun(wish({ who }), cfg);
      expect(first.fault).toBeUndefined();
      expect(playRun(wish({ who }), cfg)).toEqual(first);
      const real = playRun(wish({ who }), cfg, (state, action, events) => {
        const result = applyAction(state, action, cfg);
        events.push(...result.events);
        return { state: result.state, refusal: result.refusal };
      });
      expect(real).toEqual(first);
    }
  });

  it('decides without anything that is hidden from the player', () => {
    const mind = { cfg, who: 'average' as const, taste: () => 1 };
    for (const make of [FIXTURES.realMap, FIXTURES.explored, FIXTURES.cards, FIXTURES.shop]) {
      const state: GameState = make();
      const before = mapAction(seenState(state, cfg), mind);
      // Other bosses later, and other enemies in nests that were not looked into.
      const [boss] = state.bosses;
      state.bosses = [boss!, ...BOSSES.filter((id) => id !== boss).slice(-2)];
      for (const room of Object.values(state.map.rooms)) {
        if (room.nest !== undefined && !state.map.nests[room.nest]!.revealed && !room.entered) for (const enemy of room.enemies) enemy.element = 'light';
      }
      expect(mapAction(seenState(state, cfg), mind)).toEqual(before);
    }
  });

  it('reports every goal', () => {
    const runs = DEFENDER_NAMES.flatMap((who) => (['duelist', 'weaver'] as const).map((hero) => ({ ...wish({ who, hero }), ...playRun(wish({ who, hero }), cfg) })));
    const text = reportOf(runs, true);
    for (const what of ['Runs won, weak', 'Heroes, average', 'being stuck', 'against each boss', 'Offered and taken']) expect(text).toContain(what);
    expect(text).not.toMatch(/undefined/);
  });

  it('takes numbers from the command line, and explains mistakes', () => {
    const fine = runOf('--runs', '1', '--hero', 'duelist', '--defender', 'weak', '--set', 'run.countdown.0=8');
    expect(fine.text).toContain('Changed: run.countdown.0 = 8');
    expect(fine.status).toBe(0);
    for (const [options, reason] of [[['--set', 'run.x=1'], 'not a number in the config'], [['--hero', 'wizard'], 'does not exist'], [['--runs', '0'], 'whole number'], [['--set', 'run.energy.start=-4'], 'mistakes']] as const) {
      const wrong = runOf(...options);
      expect(wrong.status, wrong.text).toBe(1);
      expect(wrong.text).toContain(reason);
    }
  });
});
