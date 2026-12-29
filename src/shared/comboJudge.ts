/** Turns presses into answers for the hits of a combo. Knows no screen, so the arena and the combat screen feel the same. */
import type { Answer, Config, DefenceMode, Hit, TimingResult } from '../engine/types.ts';
import { judge, windowsFor } from './timing.ts';

export interface Judged {
  hit: number;
  answer: Answer;
  result: TimingResult;
  /** When the hit lands. Send the answer to the engine then, not before. */
  at: number;
  /** Milliseconds from the hit to the press: negative is early. Missing without a press. */
  off?: number;
}

export interface ComboJudge {
  /**
   * One press answers one hit: the next one that has no answer, or the one after it if that is nearer.
   * Outside the window it is a miss, so pressing again and again wastes every answer. Returns nothing after the last hit.
   */
  press(answer: 'dodge' | 'parry', time: number): Judged[];
  /** Whether a press now would be in time, and for which hit. Changes nothing. */
  peek(answer: 'dodge' | 'parry', time: number): number | null;
  /** Call often, with the time now. Returns hits that passed without an answer. */
  pass(time: number): Judged[];
}

/** hits before "first" were answered already. All times are milliseconds on one clock; startedAt is when "at" was 0. */
export function comboJudge(hits: Hit[], first: number, startedAt: number, mode: DefenceMode, timing: Config['timing']): ComboJudge {
  let next = first;
  const landing = (hit: number) => startedAt + hits[hit]!.at;
  const longest = Math.max(windowsFor('dodge', mode, timing).good, windowsFor('parry', mode, timing).good);
  const unanswered = (): Judged => ({ hit: next, answer: 'none', result: 'miss', at: landing(next++) });

  const pass = (time: number): Judged[] => {
    const passed: Judged[] = [];
    while (next < hits.length && time > landing(next) + longest) passed.push(unanswered());
    return passed;
  };
  return {
    pass,
    peek(answer, time) {
      let hit = next;
      while (hit < hits.length && time > landing(hit) + longest) hit++;
      while (hit + 1 < hits.length && time - landing(hit) > landing(hit + 1) - time) hit++;
      return hit < hits.length && judge(time, landing(hit), windowsFor(answer, mode, timing)) !== 'miss' ? hit : null;
    },
    press(answer, time) {
      const judged = pass(time);
      while (next + 1 < hits.length && time - landing(next) > landing(next + 1) - time) judged.push(unanswered());
      if (next >= hits.length) return judged;
      const at = landing(next);
      judged.push({ hit: next++, answer, result: judge(time, at, windowsFor(answer, mode, timing)), at, off: time - at });
      return judged;
    },
  };
}
