/** Every sound of the game, made in code. A sound is one or more voices that play together. */
import type { HitKind } from '../engine/types.ts';

export interface Voice {
  /** A tone, "noise" through a filter at the same pitches, a plucked "string", or struck "metal". */
  shape: OscillatorType | 'noise' | 'string' | 'metal';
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
  /** Takes away what is above this pitch. Only for tones. */
  dark?: number;
  /** How much of it the stone hall gives back, 0 to 1. */
  echo?: number;
}

const tone = (shape: Voice['shape'], from: number, to: number, seconds: number, volume: number, after = 0, rise = 0.004): Voice => ({ shape, from, to, seconds, volume, after, rise });
/** In the stone hall. Never for the cues of hits: they must be short and clear. */
const hall = (echo: number, voices: Voice[]): Voice[] => voices.map((voice) => ({ ...voice, echo }));
const metal = (pitch: number, seconds: number, volume: number, after = 0) => tone('metal', pitch, pitch, seconds, volume, after);
const string = (pitch: number, seconds: number, volume: number, after = 0) => tone('string', pitch, pitch, seconds, volume, after);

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
  // Answers. Steel that rings upwards is good, a dull fall is not.
  perfect: hall(0.25, [metal(1319, 0.3, 0.26), metal(1976, 0.5, 0.26, 0.06)]),
  good: hall(0.15, [metal(988, 0.22, 0.26)]),
  miss: [tone('triangle', 230, 150, 0.14, 0.2)],
  hurt: hall(0.2, [tone('sine', 130, 50, 0.24, 0.35), tone('noise', 800, 200, 0.14, 0.35)]),
  tick: [tone('triangle', 990, 990, 0.05, 0.24)],
  // Fights: blades, armor and drums
  begin: hall(0.5, [tone('sine', 98, 44, 0.4, 0.34), { ...tone('sawtooth', 98, 98, 0.9, 0.16, 0.06, 0.08), dark: 500 }, metal(196, 1.2, 0.14, 0.06)]),
  strike: hall(0.2, [tone('noise', 3400, 900, 0.1, 0.36), metal(640, 0.22, 0.2, 0.02), tone('sine', 170, 70, 0.12, 0.24)]),
  strong: hall(0.35, [tone('noise', 3800, 700, 0.16, 0.4), metal(430, 0.6, 0.26, 0.02), tone('sine', 150, 48, 0.24, 0.32)]),
  dull: hall(0.15, [tone('noise', 520, 210, 0.1, 0.36), metal(250, 0.1, 0.16)]),
  counter: hall(0.3, [metal(880, 0.4, 0.26), metal(1320, 0.3, 0.14, 0.05), tone('noise', 3200, 900, 0.14, 0.36, 0.08)]),
  shieldBreaks: hall(0.4, [metal(1710, 0.4, 0.2), metal(2380, 0.3, 0.14, 0.05), tone('noise', 5000, 2400, 0.18, 0.3)]),
  reaction: hall(0.5, [tone('sine', 440, 1760, 0.3, 0.18), metal(1175, 0.6, 0.14, 0.12)]),
  // Full effects of elements
  flare: hall(0.4, [tone('noise', 300, 2600, 0.45, 0.4, 0, 0.12), tone('sine', 90, 48, 0.4, 0.3, 0.06)]),
  freeze: hall(0.6, [metal(1568, 0.7, 0.14), metal(2093, 0.7, 0.12, 0.06), metal(2794, 0.9, 0.1, 0.12), tone('noise', 6000, 3000, 0.2, 0.16)]),
  zap: hall(0.35, [tone('noise', 6500, 1200, 0.12, 0.42), tone('sawtooth', 1200, 90, 0.16, 0.16), tone('noise', 5000, 900, 0.16, 0.28, 0.14)]),
  venom: hall(0.3, [tone('sine', 210, 420, 0.12, 0.24), tone('sine', 180, 380, 0.12, 0.22, 0.13), tone('sine', 240, 520, 0.16, 0.22, 0.25)]),
  overload: hall(0.6, [tone('sine', 330, 1320, 0.4, 0.16, 0, 0.05), metal(1480, 0.7, 0.12, 0.3)]),
  blinds: hall(0.7, [metal(1760, 1, 0.14), metal(2637, 1.1, 0.12, 0.03), tone('sine', 880, 1760, 0.3, 0.1)]),
  doom: hall(0.7, [metal(87, 1.6, 0.26), tone('sine', 110, 36, 0.7, 0.36), tone('noise', 260, 90, 0.4, 0.26)]),
  staggers: hall(0.4, [tone('sine', 120, 45, 0.4, 0.36), metal(185, 0.7, 0.24)]),
  dies: hall(0.5, [tone('noise', 1000, 130, 0.5, 0.3), { ...tone('sawtooth', 190, 42, 0.6, 0.2), dark: 700 }]),
  rule: hall(0.5, [metal(294, 0.9, 0.16)]),
  threat: hall(0.7, [{ ...tone('sawtooth', 65, 62, 1.2, 0.26, 0, 0.1), dark: 420 }, metal(98, 2, 0.24), metal(104, 2, 0.14, 0.12)]),
  won: hall(0.5, [string(294, 0.8, 0.24), string(440, 0.8, 0.24, 0.12), string(587, 1.4, 0.26, 0.24)]),
  // The map: boots on stone, wooden doors with iron, coins
  step: hall(0.45, [tone('noise', 380, 180, 0.08, 0.34), tone('noise', 340, 160, 0.08, 0.26, 0.17)]),
  walk: hall(0.45, [0, 0.2, 0.4, 0.6].map((after, i) => tone('noise', i % 2 ? 340 : 380, 170, 0.08, 0.24, after))),
  door: hall(0.4, [tone('noise', 420, 240, 0.26, 0.26, 0, 0.03), tone('triangle', 118, 142, 0.24, 0.16, 0, 0.03), metal(370, 0.3, 0.14, 0.2)]),
  stone: hall(0.5, [tone('noise', 240, 90, 0.34, 0.46), tone('sine', 82, 44, 0.3, 0.32), tone('noise', 420, 200, 0.08, 0.16, 0.28)]),
  safe: hall(0.6, [string(440, 1.2, 0.14)]),
  gain: hall(0.2, [metal(2093, 0.16, 0.16), metal(2637, 0.26, 0.16, 0.07)]),
  lose: hall(0.3, [string(330, 0.4, 0.16), string(294, 0.6, 0.16, 0.1)]),
  treasure: hall(0.5, [string(587, 0.8, 0.2), string(698, 0.8, 0.2, 0.09), string(880, 0.8, 0.2, 0.18), string(1175, 1.4, 0.2, 0.27), metal(2349, 0.6, 0.08, 0.27)]),
  omen: hall(0.8, [metal(185, 1.8, 0.18), metal(277, 1.4, 0.08, 0.1)]),
  curse: hall(0.7, [tone('metal', 156, 139, 1.4, 0.2), { ...tone('sawtooth', 104, 78, 0.8, 0.18, 0, 0.06), dark: 500 }]),
  bell: hall(0.8, [metal(110, 3.2, 0.36), metal(55, 3.2, 0.16), metal(131, 2.4, 0.12, 0.02)]),
  victory: hall(0.6, [string(294, 1.2, 0.18), string(440, 1.2, 0.18, 0.2), string(587, 1.2, 0.18, 0.4), string(740, 2, 0.2, 0.6), metal(147, 2.6, 0.2, 0.6)]),
  defeat: hall(0.8, [string(220, 1.2, 0.24), string(175, 1.2, 0.24, 0.5), string(147, 2.4, 0.26, 1), metal(73, 3, 0.2, 1)]),
  // Presses, very soft
  click: [tone('noise', 1700, 800, 0.03, 0.12), tone('triangle', 340, 240, 0.04, 0.08)],
  card: [tone('noise', 2400, 900, 0.07, 0.14, 0, 0.02)],
} satisfies Record<string, Voice[]>;

export type SoundName = keyof typeof SOUNDS;
