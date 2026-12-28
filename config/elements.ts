import type { Config } from '../src/engine/types.ts';

/** Elements, marks and reactions (RULE.md section 10). */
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
  markTurns: 2,
  marks: {
    fire: { damage: 3 },
    ice: { slower: 0.2 },
    lightning: { stagger: 0.25 },
    poison: { damage: 4 },
    arcane: { cheaper: 1 },
    light: { shots: 0.5 },
    dark: { heal: 0.1 },
    perRank: 0.5,
  },
  reactions: {
    blast: { pair: ['fire', 'poison'], power: 0.8 },
    shatter: { pair: ['ice', 'lightning'], stagger: 25 },
    steam: { pair: ['fire', 'ice'], fewerHits: 1 },
    contagion: { pair: ['lightning', 'poison'], strength: 2 },
    wither: { pair: ['dark', 'poison'], share: 0.3, turns: 2 },
    sunfire: { pair: ['light', 'fire'], heal: 8 },
    eclipse: { pair: ['light', 'dark'], power: 1.5, stagger: 15 },
    /** Arcane with any other element. */
    echo: { stronger: 0.5, turns: 1 },
  },
  bossShare: 0.5,
};
