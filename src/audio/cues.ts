/** The sounds of an attack, all put on the audio clock when it begins. So a slow screen cannot make them late. */
import type { Hit } from '../engine/types.ts';
import { playAt } from './player.ts';
import { CUE_BEFORE, CUES, LANDS } from './sounds.ts';
import type { Voice } from './sounds.ts';

/** What sounds when, in times of performance.now(). */
export const planCues = (hits: Hit[], first: number, startedAt: number): { at: number; voices: Voice[] }[] =>
  hits.slice(first).flatMap(({ kind, at }) => [{ at: startedAt + at - CUE_BEFORE, voices: CUES[kind] }, { at: startedAt + at, voices: LANDS }]);

/** Returns how to stop what has not sounded yet, for a pause. */
export function playCues(hits: Hit[], first: number, startedAt: number): () => void {
  const stops = planCues(hits, first, startedAt).map(({ at, voices }) => playAt(voices, at));
  return () => { for (const stop of stops) stop(); };
}
