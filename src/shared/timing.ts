/** Judging a press. Used by the test arena and the combat screen, so both feel the same. */
import type { Config, DefenceMode, FighterId, TimingResult } from '../engine/types.ts';

export interface Windows {
  /** Milliseconds before and after the hit. */
  perfect: number;
  good: number;
}

/** Both times are in milliseconds on the same clock. Take the press from the time of the input event, not of a frame. */
export function judge(pressTime: number, hitTime: number, windows: Windows): TimingResult {
  const off = Math.abs(pressTime - hitTime);
  if (off <= windows.perfect) return 'perfect';
  return off <= windows.good ? 'good' : 'miss';
}

/** config/timing.ts as it is against this enemy: how slow its attacks are, and how long the player can press. */
export function timingFor(cfg: Config, id: FighterId): Config['timing'] {
  const { timing } = cfg;
  const { slower, window } = { ...cfg.enemies, ...cfg.bosses }[id]!;
  const times = timing.windowTimes * window;
  const scaled = ({ perfect, good }: Windows): Windows => ({ perfect: perfect * times, good: good * times });
  return { ...timing, slower: timing.slower * slower, dodge: scaled(timing.dodge), parry: scaled(timing.parry) };
}

/** The windows for an answer. Without timing the screen does not call this: every answer counts as "good". */
export function windowsFor(answer: 'dodge' | 'parry', mode: DefenceMode, timing: Config['timing']): Windows {
  const { perfect, good } = timing[answer];
  const times = mode === 'wide' ? timing.wideTimes : 1;
  return { perfect: perfect * times, good: good * times };
}
