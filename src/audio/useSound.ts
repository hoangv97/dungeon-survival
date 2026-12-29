import { useEffect, useRef } from 'preact/hooks';
import type { SeenState } from '../engine/map/seenState.ts';
import { isBoss } from '../engine/lookup.ts';
import type { Settings, Store } from '../store/types.ts';
import { createMusic } from './music.ts';
import type { Scene } from './music.ts';
import { playFor, playForPress } from './playFor.ts';
import { setVolumes, wakeWithInput } from './player.ts';

/** The background for what is on screen. None at the end of a run. */
export function sceneOf(state: SeenState | null): Scene | null {
  if (!state) return { place: 'start' };
  if (state.phase === 'won' || state.phase === 'lost') return null;
  const boss = state.fight?.enemies.find(({ id }) => isBoss(id));
  if (boss) return { place: 'boss', act: state.act, secondHalf: boss.secondHalf };
  return state.phase === 'fight' ? { place: 'fight', act: state.act } : { place: 'map', act: state.act, countdown: state.countdown };
}

/** All sound of the game that is not about a single hit. */
export function useSound(store: Store, settings: Settings, state: SeenState | null): void {
  const music = useRef<ReturnType<typeof createMusic> | null>(null);
  music.current ??= createMusic();
  useEffect(() => wakeWithInput(() => store.get().settings), [store]);
  useEffect(() => store.onEvents((events) => playFor(events)), [store]);
  useEffect(() => {
    // Before anything else can stop the event.
    window.addEventListener('click', playForPress, true);
    return () => window.removeEventListener('click', playForPress, true);
  }, []);
  useEffect(() => setVolumes(settings), [settings.sound, settings.effectsVolume, settings.musicVolume]);
  const scene = sceneOf(state);
  useEffect(() => music.current!.play(scene), [JSON.stringify(scene)]);
  useEffect(() => () => music.current!.play(null), []);
}
