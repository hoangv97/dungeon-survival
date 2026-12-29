import type { Config } from '../src/engine/types.ts';

/** Elements, their effects and reactions (RULE.md section 10). */
export const elements: Config['elements'] = {
  /** The element on the left deals more damage to the one on the right. */
  beats: {
    fire: 'ice',
    ice: 'lightning',
    lightning: 'poison',
    poison: 'arcane',
    arcane: 'fire',
    light: 'dark',
    dark: 'light',
  },
  strong: 1.5,
  weak: 0.75,
  /** The last stack sets off the full effect. */
  maxStacks: 3,
  markTurns: 2,
  marks: {
    /** For each stack, then the full effect. Shares of power are of the weapon in hand. */
    fire: { damage: 3, flare: 1, spreads: 1 },
    ice: { slower: 0.08, strongLater: 0.5, pause: 2 },
    lightning: { stagger: 0.08, bolt: 0.6, jump: 0.4, boltStagger: 10 },
    poison: { damage: 2, turns: 4 },
    arcane: { moreDamage: 0.06, mp: 3, pause: 2 },
    light: { weaker: 0.06, misses: 0.5, pause: 2 },
    dark: { stores: 0.1 },
    perRank: 0.5,
  },
  reactions: {
    blast: { pair: ['fire', 'poison'], power: 0.8 },
    shatter: { pair: ['ice', 'lightning'], stagger: 25 },
    steam: { pair: ['fire', 'ice'], fewerHits: 1 },
    contagion: { pair: ['lightning', 'poison'], stacks: 2 },
    wither: { pair: ['dark', 'poison'], share: 0.3, turns: 2 },
    sunfire: { pair: ['light', 'fire'], heal: 8 },
    eclipse: { pair: ['light', 'dark'], power: 1.5, stagger: 15 },
    /** Arcane with any other element. */
    echo: { stacks: 1, turns: 1 },
  },
  onHero: {
    turns: 2,
    fire: { hp: 2 },
    poison: { hp: 1, turns: 4 },
    dark: { hp: 6 },
    lightning: { mp: 1 },
    arcane: { dearer: 1 },
    light: { lessDamage: 0.15 },
    notFrom: ['frostMatriarch', 'motherBlight'],
  },
  bossShare: 0.5,
};
