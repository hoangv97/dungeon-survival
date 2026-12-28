/** Where things are kept. Everything here can fail: the browser may block storage, or it may be full. */
export type SaveStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** Names in the storage of the browser. They must never change, and never contain the name of the game. */
export const KEYS = {
  run: 'mz2.run',
  /** The last run that could not be read. */
  unreadable: 'mz2.run.unreadable',
  settings: 'mz2.settings',
  compendium: 'mz2.compendium',
  /** Only for playtests. */
  changes: 'mz2.changes',
} as const;

/** The browser may block localStorage completely. The game then runs without saving. */
export function browserStorage(): SaveStorage {
  try {
    return window.localStorage;
  } catch {
    const blocked = () => { throw new Error('Storage is blocked'); };
    return { getItem: () => null, setItem: blocked, removeItem: blocked };
  }
}

/** The same storage under other names, so playtests never touch the real run. */
export const apart = (storage: SaveStorage, name: string): SaveStorage => {
  const own = (key: string) => `mz2.${name}.${key.replace('mz2.', '')}`;
  return { getItem: (key) => storage.getItem(own(key)), setItem: (key, value) => storage.setItem(own(key), value), removeItem: (key) => storage.removeItem(own(key)) };
};

/** Returns false if it was not saved. */
export function write(storage: SaveStorage, key: string, value: unknown): boolean {
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function remove(storage: SaveStorage, key: string): void {
  try {
    storage.removeItem(key);
  } catch {
    // Nothing was saved in the first place.
  }
}

/** The saved value, or null if there is none or it is not readable. */
export function read(storage: SaveStorage, key: string): unknown {
  try {
    return JSON.parse(storage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

export const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
/** Only the texts of a list, and an empty list for anything else. */
export const texts = (value: unknown): string[] => (Array.isArray(value) ? value.filter((one) => typeof one === 'string') : []);
