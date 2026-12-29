import type { Config, Effect, Element } from '../../src/engine/types.ts';
import { BONUSES, OWN_VALUES } from '../../src/engine/combat/bonuses.ts';
import { ELEMENTS } from '../../src/engine/ids.ts';

/** A mistake in the config, for people who change numbers and not code. */
export interface Problem {
  file: string;
  path: string;
  message: string;
}
export type Check = (cfg: Config) => Problem[];

export const toText = ({ file, path, message }: Problem) => `${file}: ${path} ${message}`;

/** Collects the problems of one file. Every function returns nothing and only adds what is wrong. */
export function reporter(file: string) {
  const problems: Problem[] = [];
  const add = (path: string, message: string) => void problems.push({ file, path, message });
  const need = (path: string, value: number, fine: boolean, message: string) => {
    if (!Number.isFinite(value)) add(path, `must be a number, but is ${value}`);
    else if (!fine) add(path, `${message}, but is ${value}`);
  };
  return {
    problems,
    add,
    /** A whole number, at least min. */
    whole: (path: string, value: number, min = 0) =>
      need(path, value, Number.isInteger(value) && value >= min, `must be a whole number of ${min} or more`),
    /** Any number above 0. */
    positive: (path: string, value: number) => need(path, value, value > 0, 'must be above 0'),
    notNegative: (path: string, value: number) => need(path, value, value >= 0, 'must not be negative'),
    /** A share or chance. */
    share: (path: string, value: number) => need(path, value, value >= 0 && value <= 1, 'must be from 0 to 1'),
    range: (path: string, { min, max }: { min: number; max: number }) => {
      need(`${path}.min`, min, Number.isInteger(min) && min >= 0, 'must be a whole number of 0 or more');
      need(`${path}.max`, max, Number.isInteger(max) && max >= min, `must be a whole number, at least as large as min (${min})`);
    },
    sumsToOne: (path: string, values: Record<string, number>) => {
      const sum = Object.values(values).reduce((a, b) => a + b, 0);
      if (Math.abs(sum - 1) > 1e-6) add(path, `must add up to 1, but adds up to ${Number(sum.toFixed(3))}`);
    },
    element: (path: string, value: Element) => {
      if (!ELEMENTS.includes(value)) add(path, `must be an element (${ELEMENTS.join(', ')}), but is ${value}`);
    },
  };
}
export type Reporter = ReturnType<typeof reporter>;

/** Entries of a table that has all or some ids. */
export const entries = <Id extends string, Entry>(table: Partial<Record<Id, Entry>>) =>
  Object.entries(table) as [Id, Entry][];

/** Numbers of heroes, traits, charms and trophies. A wrong name would do nothing, so it is a mistake. */
export function checkValues(r: Reporter, path: string, values: Record<string, number> = {}): void {
  const known: readonly string[] = [...BONUSES, ...OWN_VALUES];
  for (const [name, n] of entries(values)) {
    if (!known.includes(name)) r.add(`${path}.${name}`, 'is not a name the game knows. They are in src/engine/combat/bonuses.ts');
    r.notNegative(`${path}.${name}`, n);
  }
}

export function checkEffects(r: Reporter, path: string, effects: Effect[]): void {
  effects.forEach((effect, i) => {
    const at = `${path}.${i}`;
    if (effect.do === 'damage') {
      r.positive(`${at}.power`, effect.power);
      if (effect.hits !== undefined) r.whole(`${at}.hits`, effect.hits, 1);
      if (effect.stacks !== undefined) r.whole(`${at}.stacks`, effect.stacks, 1);
    } else if (effect.do === 'stagger') r.positive(`${at}.amount`, effect.amount);
    else if (effect.do === 'healFromDamage') r.share(`${at}.share`, effect.share);
    else if (effect.do === 'offer') r.whole(`${at}.count`, effect.count, 1);
    else if ('amount' in effect && effect.amount !== undefined && (!Number.isInteger(effect.amount) || effect.amount === 0)) {
      r.add(`${at}.amount`, `must be a whole number that is not 0, but is ${effect.amount}`);
    }
  });
}
