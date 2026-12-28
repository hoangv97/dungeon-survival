/** Seeded random numbers. The large constants are part of the algorithms, not balance numbers. */
export interface Rng {
  /** From 0 up to, but not including, 1. */
  next(): number;
  /** Whole number from min to max, both included. */
  int(min: number, max: number): number;
  pick<T>(items: readonly T[]): T;
  weighted<T>(items: readonly T[], weightOf: (item: T) => number): T;
}

/** FNV-1a followed by a final mix, so similar names give unrelated numbers. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

/**
 * Makes a fresh generator for one named decision, such as
 * rngFor(seed, day, 'draw', '1,0', 2). The same name always gives the same rolls.
 */
export function rngFor(...name: (string | number)[]): Rng {
  let a = hash(name.join('|'));

  // mulberry32
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = <T,>(items: readonly T[]): T => {
    if (items.length === 0) throw new Error('Cannot pick from an empty list');
    return items[Math.floor(next() * items.length)]!;
  };

  return {
    next,
    pick,
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    weighted: (items, weightOf) => {
      const sum = items.reduce((s, item) => s + weightOf(item), 0);
      if (!(sum > 0)) return pick(items);
      let roll = next() * sum;
      for (const item of items) {
        roll -= weightOf(item);
        if (roll < 0) return item;
      }
      return items[items.length - 1]!;
    },
  };
}
