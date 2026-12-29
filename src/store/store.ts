/** Holds the run, the settings and the Compendium, and saves them. */
import { configFor } from '../../config/index.ts';
import type { Overrides } from '../../config/overrides.ts';
import { applyAction } from '../engine/reducer.ts';
import { actIsOver, settleMap } from '../engine/run/settle.ts';
import type { Action, GameEvent, GameState, Turn } from '../engine/types.ts';
import { addFound, beginCount, EMPTY, loadCompendium } from './compendium.ts';
import { loadRun, saveRun } from './save.ts';
import { loadSettings } from './settings.ts';
import { KEYS, remove, write } from './storage.ts';
import type { SaveStorage } from './storage.ts';
import { DEFAULT_SETTINGS } from './types.ts';
import type { Snapshot, Store } from './types.ts';

/** In older versions a run could be saved between two acts. Now the next one begins by itself. */
function goOn(state: GameState): GameState {
  if (state.phase !== 'map' || !actIsOver(state)) return state;
  const turn: Turn = { state: structuredClone(state), events: [], cfg: configFor(state.difficulty) };
  settleMap(turn);
  return turn.state;
}

/** Without storage everything stays in memory, for tests and sample states. "start" is used in place of a saved run. */
export function createStore({ start = null, storage = null, changes = {} }: { start?: GameState | null; storage?: SaveStorage | null; changes?: Overrides } = {}): Store {
  const loaded = storage && !start ? loadRun(storage) : { kind: 'none' as const };
  const state = loaded.kind === 'ok' ? goOn(loaded.state) : start;
  let now: Snapshot = {
    state, cfg: configFor(state?.difficulty ?? 'normal', changes), changes, settings: storage ? loadSettings(storage) : DEFAULT_SETTINGS,
    compendium: storage ? loadCompendium(storage) : EMPTY, cannotSave: false, unreadable: loaded.kind === 'unreadable',
  };
  const listeners = new Set<() => void>();
  const eventListeners = new Set<(events: GameEvent[]) => void>();
  const listen = <T,>(all: Set<T>, one: T) => {
    all.add(one);
    return () => void all.delete(one);
  };

  /** Saves what is different, then tells the screens. */
  const set = (changes: Partial<Snapshot>) => {
    const before = now;
    now = { ...now, ...changes };
    if (storage) {
      const saved: boolean[] = [];
      if (now.state && now.state !== before.state) saved.push(saveRun(storage, now.state));
      if (now.settings !== before.settings) saved.push(write(storage, KEYS.settings, now.settings));
      if (now.compendium !== before.compendium) saved.push(write(storage, KEYS.compendium, now.compendium));
      if (saved.length > 0) now = { ...now, cannotSave: saved.includes(false) };
    }
    for (const listener of [...listeners]) listener();
  };

  /** The settings decide how the player defends. During a fight it stays as it was. */
  const withDefence = (run: GameState): GameState => {
    const { defence } = now.settings;
    if (run.defence === defence) return run;
    return applyAction(run, { type: 'setDefence', defence }, now.cfg).state;
  };

  return {
    get: () => now,
    subscribe: (listener) => listen(listeners, listener),
    onEvents: (listener) => listen(eventListeners, listener),
    send(action: Action) {
      const isNew = action.type === 'startRun';
      const asked: Action = isNew ? { ...action, learned: [...new Set([...action.learned, ...now.compendium.patterns])] } : action;
      const cfg = isNew ? configFor(action.difficulty, now.changes) : now.cfg;
      const result = applyAction(now.state, asked, cfg);
      if (result.refusal) return result.refusal;
      const { events } = result;
      const after = result.state!;
      set({
        cfg, state: isNew ? after : withDefence(after), compendium: addFound(isNew ? beginCount(now.compendium) : now.compendium, after, events), unreadable: now.unreadable && !isNew,
        ...(isNew && action.defence !== now.settings.defence && { settings: { ...now.settings, defence: action.defence } }),
      });
      for (const listener of [...eventListeners]) listener(events);
      return null;
    },
    changeSettings(changes) {
      set({ settings: { ...now.settings, ...changes } });
      if (now.state) {
        const run = withDefence(now.state);
        if (run !== now.state) set({ state: run });
      }
    },
    deleteRun() {
      if (storage) remove(storage, KEYS.run);
      set({ state: null, cfg: configFor('normal', now.changes) });
    },
    setChanges(next) {
      set({ changes: next, cfg: configFor(now.state?.difficulty ?? 'normal', next) });
    },
    put(state, events = []) {
      set({ state });
      for (const listener of [...eventListeners]) listener(events);
    },
  };
}
