/** A quiet background, made note by note: slow on the map, a beat in fights, a heavier one for bosses. */
import { rngFor } from '../engine/rng.ts';
import { clock, playVoices } from './player.ts';
import type { Voice } from './sounds.ts';

export type Scene = { place: 'map'; countdown: number; act: number } | { place: 'fight'; act: number } | { place: 'boss'; act: number; secondHalf: boolean };

export interface Note { at: number; voices: Voice[] }

/** Notes that always fit together, in hertz: D minor without the notes that rub. */
const LOW = [73.4, 87.3, 98, 110];
const HIGH = [293.7, 349.2, 392, 440, 523.3, 587.3];
/** Each act is a little higher. */
const HIGHER = 1.06;

/** Seconds between two beats of the heart on the map: slow at first, fast when the boss is near. */
export function pulseEvery(countdown: number): number {
  const [slowest, fastest, from] = [2.4, 0.62, 12];
  return fastest + (slowest - fastest) * (Math.min(from, Math.max(0, countdown)) / from);
}

const heart = (volume: number): Voice[] => [
  { shape: 'sine', from: 62, to: 44, seconds: 0.2, volume, rise: 0.012 },
  { shape: 'sine', from: 56, to: 40, seconds: 0.2, volume: volume * 0.6, after: 0.2, rise: 0.012 },
];

/** How long one bar of a scene is, in seconds. */
export const barOf = (scene: Scene): number => (scene.place === 'map' ? pulseEvery(scene.countdown) * 4 : scene.place === 'fight' ? 3.2 : scene.secondHalf ? 2.4 : 2.8);

/** The notes of one bar. The same bar always sounds the same. */
export function notesOf(scene: Scene, bar: number): Note[] {
  const rng = rngFor('music', scene.place, scene.act, bar);
  const seconds = barOf(scene);
  const up = HIGHER ** (scene.act - 1);
  const low = LOW[Math.floor(bar / 2) % LOW.length]! * up;
  const notes: Note[] = [];
  const add = (at: number, ...voices: Voice[]) => notes.push({ at, voices });
  const pad = (volume: number, shape: OscillatorType) => add(0, { shape, from: low, to: low, seconds: seconds * 1.15, volume, rise: seconds * 0.4 }, { shape: 'sine', from: low * 1.5, to: low * 1.5, seconds: seconds * 1.15, volume: volume * 0.5, rise: seconds * 0.5 });
  const high = (at: number, volume: number) => add(at, { shape: 'sine', from: rng.pick(HIGH) * up, to: rng.pick(HIGH) * up, seconds: 1.6, volume, rise: 0.05 });
  if (scene.place === 'map') {
    pad(0.1, 'triangle');
    // The heart is louder when the boss is near.
    const volume = 0.1 + 0.16 * (1 - Math.min(12, Math.max(0, scene.countdown)) / 12);
    for (let i = 0; i < 4; i++) add((i * seconds) / 4, ...heart(volume));
    if (rng.next() < 0.5) add(rng.next() * seconds * 0.7, ...[rng.pick(HIGH) * up].map((pitch): Voice => ({ shape: 'sine', from: pitch, to: pitch, seconds: 1.8, volume: 0.05, rise: 0.08 })));
    return notes;
  }
  const isBoss = scene.place === 'boss';
  pad(isBoss ? 0.13 : 0.09, isBoss ? 'sawtooth' : 'triangle');
  const beats = 8;
  for (let i = 0; i < beats; i++) {
    const at = (i * seconds) / beats;
    // Quiet, so the cues of the hits stay clear.
    if (i % 4 === 0 || (isBoss && i % 4 === 3)) add(at, { shape: 'sine', from: 90, to: 46, seconds: 0.18, volume: isBoss ? 0.24 : 0.17 });
    add(at, { shape: 'triangle', from: low * 2, to: low * 2, seconds: 0.16, volume: i % 2 === 0 ? 0.07 : 0.04 });
  }
  if (isBoss && rng.next() < 0.4) high(rng.next() * seconds * 0.6, 0.04);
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
