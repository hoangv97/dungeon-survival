import type { Config } from '../src/engine/types.ts';
import { hits, opening } from './hits.ts';

/** Monsters, elites and minibosses (RULE.md section 11), for rank 1. The rules are in src/engine/combat/rules/enemies.ts. */
export const enemies: Config['enemies'] = {
  slowHusk: {
    tier: 'monster', hp: 32, speed: 6, damage: 7, slower: 1.4, window: 1.25,
    patterns: { slam: hits(['heavy', 1100]) },
    order: ['slam'],
    flee: { gold: 3, energy: 1 },
  },
  nightHound: {
    tier: 'monster', hp: 22, speed: 14, damage: 3, slower: 1.25, window: 1.1,
    patterns: { bites: hits(['quick', 700], ['quick', 1050]) },
    order: ['bites'],
    flee: { gold: 9, energy: 2 },
  },
  candleThief: {
    tier: 'monster', hp: 20, speed: 12, damage: 3, slower: 1.3, window: 1.15,
    patterns: { snatch: hits(['quick', 800]) },
    order: ['snatch'],
    flee: { gold: 6, energy: 1 },
    /** Gold for each hit that lands. */
    rule: 'thief', values: { gold: 3 },
  },
  chapelRat: {
    tier: 'monster', hp: 12, speed: 11, damage: 3, slower: 1.4, window: 1.25,
    patterns: { nip: hits(['quick', 750]) },
    order: ['nip'],
    flee: { gold: 2, energy: 1 },
    onlyIn: ['swarm', 'pair'],
  },
  glassLeech: {
    tier: 'monster', hp: 26, speed: 8, damage: 3, slower: 1.25, window: 1.1,
    patterns: { drink: hits(['quick', 800], ['sweep', 1400]) },
    order: ['drink'],
    flee: { gold: 10, energy: 2 },
    /** Share of the damage it deals that heals it. */
    rule: 'leech', values: { share: 1 },
  },
  choirShade: {
    tier: 'monster', hp: 24, speed: 10, damage: 5, slower: 1.3, window: 1.15,
    patterns: { wail: hits(['sweep', 950]) },
    order: ['wail'],
    flee: { gold: 5, energy: 1 },
    /** Damage of the others. */
    rule: 'choir', values: { more: 0.2 },
  },
  boneArcher: {
    tier: 'monster', hp: 20, speed: 9, damage: 3, slower: 1.25, window: 1.1,
    patterns: {
      volley: hits(['quick', 750], ['quick', 1100], ['quick', 1450]),
      aim: opening(['quick', 900], ['quick', 1200], ['quick', 1700]),
    },
    order: ['volley', 'aim'],
    flee: { gold: 4, energy: 1 },
  },
  shieldPenitent: {
    tier: 'monster', hp: 30, speed: 7, damage: 5, slower: 1.3, window: 1.15, shields: 2,
    patterns: { penance: hits(['heavy', 1100], ['quick', 1650]) },
    order: ['penance'],
    flee: { gold: 3, energy: 1 },
  },

  bellGolem: {
    tier: 'elite', hp: 70, speed: 5, damage: 9, slower: 1.25, window: 1.05,
    patterns: { toll: opening(['heavy', 1200], ['heavy', 2100]) },
    order: ['toll'],
    flee: { gold: 9, energy: 2 },
    rule: 'bellGolem', values: { everyTurns: 3, moreHits: 1 },
  },
  twinSeamstress: {
    tier: 'elite', hp: 60, speed: 10, damage: 4, slower: 1.2, window: 1,
    patterns: { needles: hits(['quick', 700], ['quick', 1000], ['quick', 1450]), shears: opening(['sweep', 950], ['sweep', 1600]) },
    order: ['needles', 'shears'],
    flee: { gold: 14, energy: 3 },
  },
  mirrorAcolyte: {
    tier: 'elite', hp: 58, speed: 11, damage: 4, slower: 1.18, window: 1,
    patterns: { reflection: hits(['quick', 750], ['heavy', 1400], ['quick', 1800]), shatter: opening(['quick', 700], ['heavy', 1500], ['quick', 2100]) },
    order: ['reflection', 'shatter'],
    flee: { gold: 12, energy: 3 },
    rule: 'mirror',
  },
  paleHuntsman: {
    tier: 'elite', hp: 55, speed: 15, damage: 5, slower: 1.15, window: 0.95,
    patterns: { chase: hits(['quick', 700], ['quick', 1000], ['heavy', 1700]), snare: opening(['quick', 800], ['quick', 1350], ['heavy', 1950]) },
    order: ['chase', 'snare'],
    flee: { gold: 20, energy: 4 },
    /** After a hit that lands, the next one is this much stronger. */
    rule: 'huntsman', values: { more: 0.5 },
  },

  gatekeeper: {
    tier: 'miniboss', hp: 110, speed: 8, damage: 7, slower: 1.15, window: 0.95,
    patterns: {
      gate: hits(['heavy', 1100], ['heavy', 1900], ['heavy', 2700, 1.2]),
      keys: opening(['quick', 800, 0.7], ['quick', 1150, 0.7], ['heavy', 1900, 1.2]),
    },
    order: ['gate'],
    secondHalf: ['keys', 'gate'],
    /** Never has more than this many of them. */
    rule: 'gatekeeper', values: { everyTurns: 3, shields: 1 },
  },
  drownedChoir: {
    tier: 'miniboss', hp: 95, speed: 10, damage: 5, slower: 1.12, window: 0.92,
    patterns: {
      tide: hits(['sweep', 900], ['sweep', 1450], ['quick', 1900, 0.8]),
      undertow: opening(['sweep', 800, 0.8], ['heavy', 1500, 1.2], ['sweep', 2000], ['sweep', 2500]),
    },
    order: ['tide'],
    secondHalf: ['undertow', 'tide'],
    rule: 'drownedChoir', values: { more: 0.1 },
  },
  ashenTwins: {
    tier: 'miniboss', hp: 60, speed: 12, damage: 4, slower: 1.1, window: 0.9, count: 2,
    patterns: {
      cinders: hits(['quick', 750], ['quick', 1100], ['sweep', 1650]),
      pyre: opening(['heavy', 1000, 1.3], ['quick', 1450], ['quick', 1800]),
    },
    order: ['cinders'],
    secondHalf: ['pyre', 'cinders'],
    /** Rounds to defeat the second after the first, and the share of HP with which the first returns. */
    rule: 'twins', values: { rounds: 3, returns: 0.5 },
  },
};
