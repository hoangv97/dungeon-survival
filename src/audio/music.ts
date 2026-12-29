/** The music of a dark dungeon, made note by note: a harp over low strings on the map, drums in fights, bells and voices for bosses. */
import { rngFor } from '../engine/rng.ts';
import { clock, playVoices } from './player.ts';
import type { Voice } from './sounds.ts';

export type Scene =
  | { place: 'start' } | { place: 'map'; countdown: number; act: number } | { place: 'fight'; act: number } | { place: 'boss'; act: number; secondHalf: boolean };

export interface Note { at: number; voices: Voice[] }

/** The deep D that everything is built on, in hertz. */
const D2 = 73.42;
const pitchOf = (steps: number) => D2 * 2 ** (steps / 12);

/** One deep note, and the notes above it that fit. Counted in half steps from the deep D. */
interface Chord { low: number; notes: number[] }
const D_MINOR: Chord = { low: 0, notes: [24, 27, 31, 36] };
/** One mood for each act, then again from the first: sad, threatening, uneasy. Two bars for each chord. */
const MOODS: Chord[][] = [
  [D_MINOR, { low: -4, notes: [20, 24, 27, 32] }, { low: 5, notes: [24, 29, 32, 36] }, { low: 7, notes: [26, 31, 34, 38] }],
  [D_MINOR, { low: 1, notes: [25, 29, 32, 37] }, { low: -2, notes: [22, 25, 29, 34] }, { low: 0, notes: [24, 31, 36, 39] }],
  [D_MINOR, { low: -3, notes: [24, 27, 30, 33] }, { low: -4, notes: [20, 24, 27, 32] }, { low: 7, notes: [23, 26, 31, 35] }],
];
const chordOf = (act: number, bar: number): Chord => {
  const mood = MOODS[(act - 1) % MOODS.length]!;
  return mood[Math.floor(bar / 2) % mood.length]!;
};

/** Seconds between two beats of the heart on the map: slow at first, fast when the boss is near. */
export function pulseEvery(countdown: number): number {
  const [slowest, fastest, from] = [2.4, 0.62, 12];
  return fastest + (slowest - fastest) * (Math.min(from, Math.max(0, countdown)) / from);
}

const heart = (volume: number): Voice[] => [
  { shape: 'sine', from: 62, to: 44, seconds: 0.2, volume, rise: 0.012 },
  { shape: 'sine', from: 56, to: 40, seconds: 0.2, volume: volume * 0.6, after: 0.2, rise: 0.012 },
];
const drum = (volume: number): Voice[] => [
  { shape: 'sine', from: 98, to: 44, seconds: 0.26, volume, echo: 0.25 }, { shape: 'noise', from: 220, to: 90, seconds: 0.12, volume: volume * 0.8, echo: 0.25 },
];
/** Bows on low strings: a note and its fifth, that come and go slowly. */
const strings = (pitch: number, seconds: number, volume: number, dark = 340): Voice[] => [
  { shape: 'sawtooth', from: pitch, to: pitch, seconds: seconds * 1.15, volume, rise: seconds * 0.4, dark, echo: 0.4 },
  { shape: 'sawtooth', from: pitch * 1.503, to: pitch * 1.503, seconds: seconds * 1.15, volume: volume * 0.55, rise: seconds * 0.5, dark, echo: 0.4 },
];
const harp = (steps: number, volume: number): Voice => ({ shape: 'string', from: pitchOf(steps), to: pitchOf(steps), seconds: 2.6, volume, echo: 0.55 });
/** Each note is sung twice, slightly apart, so it sounds like more than one. */
const choir = (steps: number, seconds: number, volume: number): Voice[] => [0.996, 1.004].map((apart) => (
  { shape: 'triangle', from: pitchOf(steps) * apart, to: pitchOf(steps) * apart, seconds: seconds * 1.1, volume, rise: seconds * 0.35, dark: 1100, echo: 0.7 }));

/** How long one bar of a scene is, in seconds. */
export function barOf(scene: Scene): number {
  switch (scene.place) {
    case 'start': return 7.2;
    case 'map': return pulseEvery(scene.countdown) * 4;
    case 'fight': return 3.2;
    case 'boss': return scene.secondHalf ? 2.4 : 2.8;
  }
}

/** The notes of one bar. The same bar always sounds the same. */
export function notesOf(scene: Scene, bar: number): Note[] {
  const act = scene.place === 'start' ? 1 : scene.act;
  const rng = rngFor('music', scene.place, act, bar);
  const seconds = barOf(scene);
  const chord = chordOf(act, bar);
  const low = pitchOf(chord.low);
  const notes: Note[] = [];
  // In fights it stays behind the cues of the hits.
  const share = scene.place === 'fight' || scene.place === 'boss' ? 0.7 : 1;
  const add = (at: number, ...voices: Voice[]) => notes.push({ at, voices: voices.map((voice) => ({ ...voice, volume: voice.volume * share })) });
  /** A melody that goes to a neighbor each time, with pauses. The first note always sounds. */
  const melody = (slots: number, chance: number, volume: number) => {
    let which = rng.int(0, chord.notes.length - 1);
    for (let i = 0; i < slots; i++) {
      if (i > 0 && rng.next() > chance) continue;
      add((i * seconds) / slots, harp(chord.notes[which]!, i === 0 ? volume : volume * 0.8));
      which = Math.min(chord.notes.length - 1, Math.max(0, which + rng.pick([-1, 1, 1, -1, 2])));
    }
  };

  if (scene.place === 'start') {
    add(0, ...strings(low, seconds, 0.07));
    add(0, { shape: 'noise', from: 320, to: 210, seconds: seconds, volume: 0.04, rise: seconds * 0.5, echo: 0.5 });
    melody(8, 0.42, 0.15);
    return notes;
  }
  if (scene.place === 'map') {
    add(0, ...strings(low, seconds, 0.08));
    // The heart is louder when the boss is near.
    const near = 1 - Math.min(12, Math.max(0, scene.countdown)) / 12;
    for (let i = 0; i < 4; i++) add((i * seconds) / 4, ...heart(0.1 + 0.11 * near));
    // Every fourth bar only the strings, so the melody can breathe.
    if (bar % 4 !== 3) melody(8, 0.45 - 0.2 * near, 0.16);
    return notes;
  }

  const isBoss = scene.place === 'boss';
  const second = scene.place === 'boss' && scene.secondHalf;
  const beats = 8;
  // Quiet and low, so the cues of the hits stay clear.
  const drums = !isBoss ? [0, 3, 4] : second ? [0, 2, 3, 5, 6, 7] : [0, 3, 6];
  add(0, ...strings(low, seconds, isBoss ? 0.09 : 0.06));
  for (let i = 0; i < beats; i++) {
    const at = (i * seconds) / beats;
    if (drums.includes(i)) add(at, ...drum((isBoss ? 0.2 : 0.15) * (i === 0 ? 1 : 0.75)));
    // The driving string.
    add(at, { shape: 'sawtooth', from: low * 2, to: low * 2, seconds: 0.2, volume: i % 4 === 0 ? 0.11 : 0.07, dark: isBoss ? 620 : 480, echo: 0.15 });
  }
  if (!isBoss) {
    if (bar % 2 === 0) add(0, harp(chord.notes[0]!, 0.1), harp(chord.notes[2]!, 0.08));
    return notes;
  }
  if (bar % 2 === 0) add(0, { shape: 'metal', from: low * 2, to: low * 2, seconds: 3.4, volume: 0.15, echo: 0.8 });
  for (const steps of chord.notes.slice(0, second ? 4 : 2)) add(0, ...choir(steps, seconds, second ? 0.028 : 0.024));
  return notes;
}

const LOOK = 250;
/** Seconds that are planned ahead, so a busy page leaves no gap. */
const AHEAD = 0.9;

/** Plays scenes until told otherwise. A new scene begins at once, and the old notes fade by themselves. */
export function createMusic() {
  let scene: Scene | null = null;
  let bar = 0;
  let next = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  let stops: { at: number; stop: () => void }[] = [];
  const plan = () => {
    const now = clock();
    if (now === null || !scene) return;
    // After a pause, or at the start.
    if (next < now) next = now + 0.05;
    stops = stops.filter(({ at }) => at > now);
    while (next < now + AHEAD) {
      for (const { at, voices } of notesOf(scene, bar)) stops.push({ at: next + at, stop: playVoices(voices, 'music', next + at) });
      next += barOf(scene);
      bar += 1;
    }
  };
  return {
    play(wanted: Scene | null): void {
      const changed = wanted?.place !== scene?.place;
      scene = wanted;
      if (changed) {
        const now = clock() ?? 0;
        for (const { at, stop } of stops) if (at > now) stop();
        stops = [];
        next = 0;
        bar = 0;
      }
      clearInterval(timer);
      if (wanted) { timer = setInterval(plan, LOOK); plan(); }
    },
  };
}
