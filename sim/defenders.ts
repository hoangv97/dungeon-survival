/** How well a simulated player defends, and which habits it has. */
import type { Rng } from '../src/engine/rng.ts';
import type { Combo, GameState, TimingResult, CombatAction } from '../src/engine/types.ts';

export const DEFENDERS = {
  weak: { parry: 0.15, dodge: 0.45 },
  average: { parry: 0.35, dodge: 0.65 },
  strong: { parry: 0.65, dodge: 0.85 },
} as const;
export type Defender = keyof typeof DEFENDERS;
export const DEFENDER_NAMES = Object.keys(DEFENDERS) as Defender[];

/** plan plays simply and sensibly. stretch does the same, but makes weak fights last to heal and fill MP. */
export const PLAYERS = ['plan', 'stretch'] as const;
export type Player = (typeof PLAYERS)[number];

/** Share of successful answers that are perfect. */
const PERFECT = 1 / 3;
/** Parrying a Quick hit is only worth it for those who mostly succeed, and while a mistake is not deadly. */
const PARRY_FROM = 0.5;
const SAFE_HP = 0.3;

/** The answer to the next hit. */
export function answer({ hp, maxHp }: GameState, combo: Combo, who: Defender, rng: Rng): CombatAction {
  const { parry, dodge } = DEFENDERS[who];
  const { kind } = combo.hits[combo.next]!;
  const how = kind === 'heavy' ? 'dodge' : kind === 'sweep' ? 'parry' : parry >= PARRY_FROM && hp > maxHp * SAFE_HP ? 'parry' : 'dodge';
  const lands = rng.next() < (how === 'parry' ? parry : dodge);
  const result: TimingResult = !lands ? 'miss' : rng.next() < PERFECT ? 'perfect' : 'good';
  return { type: 'defend', hit: combo.next, answer: how, result };
}

/** Share of the damage of a usual attack that gets through. About a quarter of all hits are Sweeps. */
export const getsThrough = (who: Defender): number => {
  const { parry, dodge } = DEFENDERS[who];
  return 1 - (parry / 4 + (Math.max(dodge, parry >= PARRY_FROM ? parry : 0) * 3) / 4);
};
