import { createContext } from 'preact';
import type { ComponentChildren } from 'preact';
import { useContext, useEffect, useState } from 'preact/hooks';
import { TEXTS } from '../../config/text/index.ts';
import type { Language, Texts } from '../../config/text/index.ts';
import { seenState } from '../engine/map/seenState.ts';
import { applyAction } from '../engine/reducer.ts';
import type { SeenState } from '../engine/map/seenState.ts';
import type { Action, Config, GameState } from '../engine/types.ts';
import type { Settings, Snapshot, Store } from '../store/types.ts';

const StoreContext = createContext<Store>(null!);
export const GameProvider = ({ store, children }: { store: Store; children: ComponentChildren }) => (
  <StoreContext.Provider value={store}>{children}</StoreContext.Provider>
);

/** Something outside the game covers it, so attacks must wait. */
export const Paused = createContext(false);

export interface Game extends Omit<Snapshot, 'state'> {
  /** Without anything the player should not know. */
  state: SeenState | null;
  store: Store;
}

/** Everything a screen needs. It updates by itself. */
export function useGame(): Game {
  const store = useContext(StoreContext);
  const [snapshot, setSnapshot] = useState(store.get());
  useEffect(() => {
    setSnapshot(store.get());
    return store.subscribe(() => setSnapshot(store.get()));
  }, [store]);
  return { ...snapshot, state: snapshot.state && seenState(snapshot.state, snapshot.cfg), store };
}

export function languageOf(settings: Settings, wanted: readonly string[] = navigator.languages): Language {
  if (settings.language !== 'device') return settings.language;
  const found = wanted.map((tag) => tag.slice(0, 2)).find((tag) => Object.hasOwn(TEXTS, tag));
  return (found as Language | undefined) ?? 'en';
}

export const useText = (): Texts => TEXTS[languageOf(useGame().settings)];

/**
 * For asking the engine what an action would do. "state" is the whole truth, so never show anything from it:
 * screens show SeenState, and from here only prices and refusals.
 */
export function useEngine() {
  const { store } = useGame();
  const { common } = useText();
  const now = (): { state: GameState; cfg: Config } => ({ state: store.get().state!, cfg: store.get().cfg });
  return {
    now,
    send: store.send,
    /** Why it is not possible, in words, or null. */
    why: (action: Action): string | null => {
      const { state, cfg } = now();
      const { refusal } = applyAction(state, action, cfg);
      return refusal ? common.refusal[refusal] : null;
    },
    /** What would happen. */
    ask: (action: Action) => applyAction(now().state, action, now().cfg),
  };
}

/** From the settings or from the device. */
export const wantsLessMotion = (settings: Settings): boolean => settings.lessMotion || !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
