import type { Config } from '../src/engine/types.ts';

/** Changes on top of the config, by path, such as { "run.countdown.0": 12 }. */
export type Overrides = Record<string, number>;

/** Every number in the config with its path. */
export function listNumbers(value: unknown, path = ''): [path: string, value: number][] {
  if (typeof value === 'number') return [[path, value]];
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, child]) => listNumbers(child, path ? `${path}.${key}` : key));
}

/** A copy of the config with the changes applied. Paths that are not numbers in the config are ignored. */
export function applyOverrides(base: Config, overrides: Overrides): Config {
  const cfg = structuredClone(base);
  for (const [path] of listNumbers(base)) {
    const value = Object.hasOwn(overrides, path) ? overrides[path] : undefined;
    if (value === undefined) continue;
    const keys = path.split('.');
    const last = keys.pop()!;
    const parent = keys.reduce<any>((at, key) => at[key], cfg);
    parent[last] = value;
  }
  return cfg;
}
