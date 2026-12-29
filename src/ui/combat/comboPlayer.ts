/**
 * Plays a combo on a clock. It knows no screen: the frames only say what time it is.
 * So presses are judged by the time of the input, and a slow screen changes nothing.
 */
import { comboJudge } from '../../shared/comboJudge.ts';
import type { Judged } from '../../shared/comboJudge.ts';
import type { Config, DefenceMode, Hit } from '../../engine/types.ts';

/** Time to look at the enemy before its attack starts. */
export const LEAD = 700;

/** When the time 0 of the attack is. After a break the hits that are left come after a short "Ready". */
export const startOf = (hits: Hit[], first: number, now: number, isBreak: boolean, timing: Config['timing']): number =>
  (first === 0 && !isBreak ? now + LEAD : now + timing.ready - (hits[first - 1]?.at ?? 0));

interface Options {
  hits: Hit[];
  /** The next hit to answer. Those before it are over. */
  first: number;
  startedAt: number;
  mode: DefenceMode;
  timing: Config['timing'];
  /** From the timing check: how much later than on the clock the player sees and presses. */
  delay: number;
  /** At once, for the answer on screen. */
  onJudged: (judged: Judged) => void;
  /** When the hit lands: now the engine may know. */
  onLanded: (judged: Judged) => void;
}

export interface ComboPlayer {
  /** "time" is that of the input event. */
  press(answer: 'dodge' | 'parry', time: number): void;
  /** The hit that a press now would be in time for, or null. */
  inTime(answer: 'dodge' | 'parry', now: number): number | null;
  /** Once per frame. */
  frame(now: number): void;
  /** Before a break: answers that were given count, also when their hit has not landed yet. */
  finish(): void;
}

export function comboPlayer({ hits, first, startedAt, mode, timing, delay, onJudged, onLanded }: Options): ComboPlayer {
  const judge = comboJudge(hits, first, startedAt, mode, timing);
  const waiting: Judged[] = [];
  const add = (all: Judged[]) => {
    for (const one of all) {
      waiting.push(one);
      onJudged(one);
    }
  };
  return {
    press: (answer, time) => add(judge.press(answer, time - delay)),
    inTime: (answer, now) => judge.peek(answer, now - delay),
    frame(now) {
      add(judge.pass(now - delay));
      while (waiting[0] && waiting[0].at <= now) onLanded(waiting.shift()!);
    },
    finish() {
      while (waiting[0]) onLanded(waiting.shift()!);
    },
  };
}

/** What the timing check measures: the middle of all taps, so single bad ones do not matter. Null if they are too uneven or too few. */
export function measureDelay(beats: number[], taps: number[]): number | null {
  const offs = taps.map((tap) => beats.map((beat) => tap - beat).reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a))).sort((a, b) => a - b);
  if (offs.length < beats.length / 2) return null;
  const at = (share: number) => offs[Math.min(offs.length - 1, Math.floor(offs.length * share))]!;
  const uneven = 160;
  return at(3 / 4) - at(1 / 4) > uneven ? null : Math.round(at(1 / 2));
}
