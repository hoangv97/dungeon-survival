/** What the store offers to the screens. */
import type { Language } from '../../config/text/index.ts';
import type { Overrides } from '../../config/overrides.ts';
import type { Action, Config, DefenceMode, GameEvent, GameState, PatternKey, Refusal } from '../engine/types.ts';

export interface Settings {
  language: 'device' | Language;
  defence: DefenceMode;
  /** Milliseconds between an input and what the player saw or heard, from the timing check. */
  delay: number;
  sound: boolean;
  /** 0 to 1. */
  effectsVolume: number;
  musicVolume: number;
  lessMotion: boolean;
  largeText: boolean;
  hints: boolean;
  hintsSeen: string[];
}

export const DEFAULT_SETTINGS: Settings = {
  language: 'device', defence: 'normal', delay: 0, sound: true, effectsVolume: 0.8, musicVolume: 0.5,
  lessMotion: false, largeText: false, hints: true, hintsSeen: [],
};

export const COMPENDIUM_GROUPS = [
  'rooms', 'grounds', 'elements', 'reactions', 'enemies', 'bosses', 'weapons', 'traits', 'skills', 'charms', 'items', 'trophies', 'curses',
] as const;
export type CompendiumGroup = (typeof COMPENDIUM_GROUPS)[number];

/** What was found in all runs. */
export interface Compendium {
  /** Ids by group. */
  found: Partial<Record<CompendiumGroup, string[]>>;
  patterns: PatternKey[];
  /** How many entries there were when the current run began, to tell at its end what is new. */
  before?: number;
}

export interface Snapshot {
  /** Null without a run. */
  state: GameState | null;
  /** The config of the run, or of Normal difficulty without one. */
  cfg: Config;
  /** Numbers changed in the playtest panel. Empty in the normal game. */
  changes: Overrides;
  settings: Settings;
  compendium: Compendium;
  /** The browser refused to save. The game goes on, but closing the page loses it. */
  cannotSave: boolean;
  /** A saved run could not be read. It was kept as a backup. Until the next run starts. */
  unreadable: boolean;
}

export interface Store {
  get(): Snapshot;
  subscribe(listener: () => void): () => void;
  /** Does an action, and saves. Returns why it was refused, or null. A new run also knows every attack in the Compendium. */
  send(action: Action): Refusal | null;
  onEvents(listener: (events: GameEvent[]) => void): () => void;
  /** A new defence mode is used at once, or after the current fight. */
  changeSettings(changes: Partial<Settings>): void;
  deleteRun(): void;
  /** For the playtest panel: other numbers from now on, also in the current run. */
  setChanges(changes: Overrides): void;
  /** For the playtest panel: any state, without an action. The events are only told to the screens. */
  put(state: GameState, events?: GameEvent[]): void;
}
