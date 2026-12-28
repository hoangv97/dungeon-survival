/** Every sound of the game, made in code. A sound is one or more voices that play together. */
import type { HitKind } from '../engine/types.ts';

export interface Voice {
  /** A tone, or "noise" through a filter at the same pitches. */
  shape: OscillatorType | 'noise';
  /** Pitch in hertz, from start to end. */
  from: number;
  to: number;
  seconds: number;
  /** 0 to 1. */
  volume: number;
  /** Seconds after the sound begins. */
  after?: number;
  /** Seconds until it is loudest. Short is hard, long is soft. */
  rise?: number;
}

const tone = (shape: Voice['shape'], from: number, to: number, seconds: number, volume: number, after = 0, rise = 0.004): Voice => ({ shape, from, to, seconds, volume, after, rise });

/** Every cue begins this many milliseconds before its hit, whatever the kind, so hits can be answered by ear alone. */
export const CUE_BEFORE = 500;

/**
 * What announces a hit. Quick is a high tick, Heavy a low growl, Sweep a rush of air.
 * They differ in pitch, length and kind of sound, so no one has to compare two similar tones.
 */
export const CUES: Record<HitKind, Voice[]> = {
  quick: [tone('triangle', 1500, 1500, 0.06, 0.32), tone('triangle', 2250, 2250, 0.04, 0.12)],
  heavy: [tone('sawtooth', 70, 125, 0.44, 0.34, 0, 0.008), tone('square', 52, 94, 0.44, 0.12, 0, 0.008)],
  sweep: [tone('noise', 500, 3800, 0.34, 0.35, 0, 0.004), tone('noise', 700, 3800, 0.36, 0.65, 0, 0.16)],
};
/** A short beat exactly when the hit lands. */
export const LANDS: Voice[] = [tone('sine', 190, 95, 0.07, 0.2)];

export const SOUNDS = {
  // Answers. Going up is good, going down is not.
  perfect: [tone('triangle', 1319, 1319, 0.1, 0.26), tone('triangle', 1976, 1976, 0.24, 0.24, 0.06)],
  good: [tone('triangle', 988, 988, 0.12, 0.24)],
  miss: [tone('triangle', 230, 150, 0.14, 0.2)],
  hurt: [tone('square', 130, 55, 0.24, 0.2), tone('noise', 900, 200, 0.12, 0.3)],
  tick: [tone('triangle', 990, 990, 0.05, 0.24)],
  // Fights
  begin: [tone('sawtooth', 98, 98, 0.5, 0.12, 0, 0.05), tone('sawtooth', 147, 147, 0.5, 0.1, 0.12, 0.05)],
  strike: [tone('noise', 2600, 700, 0.12, 0.4), tone('triangle', 260, 120, 0.1, 0.2)],
  strong: [tone('noise', 3200, 600, 0.18, 0.5), tone('triangle', 330, 110, 0.2, 0.28)],
  dull: [tone('noise', 700, 300, 0.1, 0.35)],
  counter: [tone('triangle', 523, 1047, 0.22, 0.24), tone('noise', 3000, 900, 0.14, 0.4, 0.08)],
  shieldBreaks: [tone('triangle', 2100, 1300, 0.2, 0.16), tone('noise', 5000, 2500, 0.16, 0.3)],
  reaction: [tone('sine', 440, 1760, 0.3, 0.2), tone('sine', 660, 2640, 0.3, 0.1, 0.04)],
  staggers: [tone('triangle', 196, 98, 0.4, 0.3), tone('triangle', 294, 147, 0.4, 0.2)],
  dies: [tone('sawtooth', 220, 45, 0.5, 0.14), tone('noise', 1200, 150, 0.4, 0.25)],
  rule: [tone('sine', 311, 294, 0.35, 0.16, 0, 0.03)],
  threat: [tone('sawtooth', 65, 62, 0.9, 0.2, 0, 0.1), tone('sawtooth', 92, 87, 0.9, 0.14, 0.1, 0.1)],
  won: [tone('triangle', 392, 392, 0.16, 0.2), tone('triangle', 494, 494, 0.16, 0.2, 0.12), tone('triangle', 587, 587, 0.4, 0.22, 0.24)],
  // The map
  step: [tone('noise', 380, 200, 0.09, 0.3), tone('noise', 340, 180, 0.09, 0.22, 0.16)],
  door: [tone('triangle', 165, 220, 0.18, 0.18), tone('noise', 600, 300, 0.2, 0.18)],
  stone: [tone('noise', 260, 120, 0.3, 0.45), tone('sine', 82, 55, 0.25, 0.28)],
  safe: [tone('sine', 523, 523, 0.3, 0.1, 0, 0.04)],
  gain: [tone('triangle', 784, 784, 0.09, 0.16), tone('triangle', 1175, 1175, 0.16, 0.16, 0.07)],
  lose: [tone('triangle', 440, 330, 0.2, 0.14)],
  treasure: [tone('triangle', 659, 659, 0.12, 0.18), tone('triangle', 880, 880, 0.12, 0.18, 0.1), tone('triangle', 1319, 1319, 0.3, 0.18, 0.2)],
  omen: [tone('sine', 370, 392, 0.6, 0.14, 0, 0.12), tone('sine', 554, 523, 0.6, 0.1, 0.05, 0.12)],
  curse: [tone('sawtooth', 156, 104, 0.6, 0.14, 0, 0.05), tone('sine', 220, 208, 0.6, 0.12)],
  ambush: [tone('sawtooth', 233, 233, 0.12, 0.18), tone('sawtooth', 247, 247, 0.4, 0.2, 0.13)],
  // Bells: a deep tone with others that do not quite fit.
  bell: [tone('sine', 110, 110, 3.2, 0.34), tone('sine', 262, 261, 2.4, 0.16), tone('sine', 311, 310, 1.8, 0.12), tone('sine', 554, 552, 1.1, 0.08)],
  victory: [tone('triangle', 392, 392, 0.3, 0.2), tone('triangle', 523, 523, 0.3, 0.2, 0.22), tone('triangle', 659, 659, 0.3, 0.2, 0.44), tone('triangle', 784, 784, 1.2, 0.22, 0.66)],
  defeat: [tone('sine', 220, 220, 0.6, 0.22), tone('sine', 185, 185, 0.6, 0.22, 0.45), tone('sine', 147, 139, 1.8, 0.26, 0.9)],
} satisfies Record<string, Voice[]>;

export type SoundName = keyof typeof SOUNDS;
