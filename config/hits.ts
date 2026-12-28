import type { HitKind, Pattern } from '../src/engine/types.ts';

/**
 * Writes an attack pattern in one line. Each hit is its kind, its time in milliseconds after the attack starts,
 * and its share of the damage of the enemy (1 if left out). timing.slower stretches the times later.
 */
export const hits = (...all: [kind: HitKind, at: number, damage?: number][]): Pattern => ({ hits: all.map(([kind, at, damage = 1]) => ({ kind, at, damage })) });
/** The same, and its weak point is open during the next turn of the hero. */
export const opening = (...all: [kind: HitKind, at: number, damage?: number][]): Pattern => ({ ...hits(...all), opensWeakPoint: true });
