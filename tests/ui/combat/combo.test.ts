import { describe, expect, it } from 'vitest';
import { config } from '../../../config/index.ts';
import type { Hit } from '../../../src/engine/types.ts';
import type { Judged } from '../../../src/shared/comboJudge.ts';
import { comboPlayer, LEAD, measureDelay, startOf } from '../../../src/ui/combat/comboPlayer.ts';

const hits = (Object.values(config.enemies).flatMap(({ patterns }) => Object.values(patterns)).find((pattern) => pattern.hits.length >= 3)!.hits) as Hit[];
const { timing } = config;

/** Plays a combo with these times between frames. Every press is a little off, in a fixed way. */
function play(frames: (i: number) => number, delay = 0, late = 0) {
  const judged: Judged[] = [];
  const landed: Judged[] = [];
  const startedAt = 5000;
  const player = comboPlayer({ hits, first: 0, startedAt, mode: 'normal', timing, delay, onJudged: (one) => judged.push(one), onLanded: (one) => landed.push(one) });
  const presses = hits.map(({ at, kind }, i) => ({ at: startedAt + at + [10, -60, 90, 300][i % 4]! + late, answer: kind === 'heavy' ? 'dodge' as const : 'parry' as const }));
  let now = startedAt;
  for (let i = 0; now < startedAt + hits.at(-1)!.at + 3000; i++) {
    const next = now + frames(i);
    // Inputs arrive between frames, with their own time.
    for (const press of presses) if (press.at > now && press.at <= next) player.press(press.answer, press.at);
    now = next;
    player.frame(now);
  }
  return { judged, landed };
}

describe('judging a combo', () => {
  it('gives the same results with slow and uneven frames', () => {
    const smooth = play(() => 1000 / 60);
    expect(smooth.landed.map(({ hit }) => hit)).toEqual(hits.map((_, i) => i));
    expect(new Set(smooth.landed.map(({ result }) => result)).size).toBeGreaterThan(1);
    expect(play(() => 200).landed).toEqual(smooth.landed);
    expect(play((i) => [16, 400, 33, 7][i % 4]!).landed).toEqual(smooth.landed);
  });

  it('allows for the measured delay', () => {
    expect(play(() => 16, 80, 80).landed.map(({ result, answer }) => [result, answer])).toEqual(play(() => 16).landed.map(({ result, answer }) => [result, answer]));
  });

  it('starts with a look at the enemy, and after a break with "Ready"', () => {
    expect(startOf(hits, 0, 1000, false, timing)).toBe(1000 + LEAD);
    expect(startOf(hits, 1, 1000, true, timing) + hits[1]!.at).toBeGreaterThan(1000 + timing.ready);
  });
});

describe('the timing check', () => {
  const beats = [0, 900, 1800, 2700, 3600, 4500, 5400, 6300];
  it('measures the usual delay, also with a few bad taps', () => {
    expect(measureDelay(beats, beats.map((beat) => beat + 70))).toBe(70);
    expect(measureDelay(beats, [60, 970, 1870, 2990, 3670, 4570, 5460, 6370])).toBe(70);
    expect(measureDelay(beats, beats.map((beat) => beat - 20))).toBe(-20);
  });
  it('gives up on too few or uneven taps', () => {
    expect(measureDelay(beats, [70, 970])).toBe(null);
    expect(measureDelay(beats, [0, 1250, 1500, 3050, 3300, 4850, 5100, 6650])).toBe(null);
  });
});
