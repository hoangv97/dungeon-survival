/** Settings are kept apart from the run, so a new run does not lose them. */
import { TEXTS } from '../../config/text/index.ts';
import type { Language } from '../../config/text/index.ts';
import { DEFENCE_MODES } from '../engine/ids.ts';
import { isObject, KEYS, read, texts } from './storage.ts';
import type { SaveStorage } from './storage.ts';
import { DEFAULT_SETTINGS } from './types.ts';
import type { Settings } from './types.ts';

/** Takes only what fits, so old or damaged settings never break the game. */
export function toSettings(saved: unknown): Settings {
  if (!isObject(saved)) return DEFAULT_SETTINGS;
  const usual = DEFAULT_SETTINGS;
  const yes = (name: 'sound' | 'lessMotion' | 'largeText' | 'hints') => (typeof saved[name] === 'boolean' ? saved[name] : usual[name]);
  const volume = (name: 'effectsVolume' | 'musicVolume') => {
    const value = saved[name];
    return typeof value === 'number' && value >= 0 && value <= 1 ? value : usual[name];
  };
  return {
    language: typeof saved.language === 'string' && Object.hasOwn(TEXTS, saved.language) ? (saved.language as Language) : 'device',
    defence: DEFENCE_MODES.find((mode) => mode === saved.defence) ?? usual.defence,
    delay: typeof saved.delay === 'number' && Number.isFinite(saved.delay) ? saved.delay : usual.delay,
    sound: yes('sound'), effectsVolume: volume('effectsVolume'), musicVolume: volume('musicVolume'),
    lessMotion: yes('lessMotion'), largeText: yes('largeText'), hints: yes('hints'), hintsSeen: texts(saved.hintsSeen),
  };
}

export const loadSettings = (storage: SaveStorage): Settings => toSettings(read(storage, KEYS.settings));
