import type { BossDef, Config } from '../src/engine/types.ts';
import { hits, opening } from './hits.ts';

/** For acts 1, 2 and 3. Found with the simulator, so every boss is about equally hard: their rules are not equally strong. */
type Numbers = [act1: number, act2: number, act3: number];
const numbers = (hp: Numbers, damage: Numbers): Pick<BossDef, 'hp' | 'damage' | 'speed'> => ({ hp, damage, speed: 10 });

/** Bosses (RULE.md section 11). "secondHalf" is used from half HP on. The rules are in src/engine/combat/rules/bosses.ts. */
export const bosses: Config['bosses'] = {
  furnaceKing: {
    element: 'fire', ...numbers([230, 420, 625], [4, 5, 5.5]), slower: 1.1, window: 0.9,
    patterns: {
      hammer: hits(['heavy', 1100, 1.2], ['quick', 1700, 0.8], ['quick', 2050, 0.8]),
      bellows: opening(['sweep', 900], ['sweep', 1500], ['heavy', 2300, 1.2]),
      sparks: hits(['quick', 700, 0.6], ['quick', 1000, 0.6], ['quick', 1300, 0.6], ['heavy', 2000]),
      slag: hits(['heavy', 1000], ['sweep', 1600], ['heavy', 2200], ['sweep', 2800]),
      anvil: opening(['quick', 750, 0.7], ['heavy', 1400, 1.2], ['quick', 1800, 0.7], ['heavy', 2500, 1.2]),
      /** Only when Heat is full. */
      unleash: opening(['heavy', 1000, 0.8], ['quick', 1500, 0.8], ['sweep', 2000, 0.8], ['quick', 2400, 0.8], ['heavy', 3100, 1.2]),
    },
    order: ['hammer', 'bellows', 'sparks'],
    secondHalf: ['slag', 'anvil', 'hammer', 'bellows', 'sparks'],
    rule: 'heat', values: { full: 5, lessWhenParried: 2 },
  },
  frostMatriarch: {
    element: 'ice', ...numbers([285, 505, 760], [4.5, 5.5, 6]), slower: 1.1, window: 0.9,
    patterns: {
      needles: hits(['quick', 700, 0.7], ['quick', 1000, 0.7], ['quick', 1300, 0.7], ['heavy', 2100, 1.2]),
      veil: opening(['sweep', 1000], ['quick', 1500, 0.8], ['sweep', 2200]),
      crown: hits(['heavy', 1150, 1.1], ['sweep', 1800, 0.9], ['quick', 2250, 0.8]),
      hail: hits(['quick', 650, 0.5], ['quick', 950, 0.5], ['quick', 1250, 0.5], ['quick', 1550, 0.5], ['sweep', 2200, 1.1]),
      glacier: opening(['heavy', 1200, 1.2], ['heavy', 2000, 1.2], ['sweep', 2600, 0.9]),
    },
    order: ['needles', 'veil', 'crown'],
    secondHalf: ['hail', 'glacier', 'needles', 'veil', 'crown'],
    /** Skills frozen each turn. */
    rule: 'frozenSkill', values: { skills: 1 },
  },
  stormCantor: {
    element: 'lightning', ...numbers([265, 475, 715], [4, 5, 5.5]), slower: 1.1, window: 0.9,
    patterns: {
      verse: hits(['quick', 750, 0.7], ['quick', 1150, 0.7], ['sweep', 1700, 0.9]),
      refrain: opening(['quick', 800, 0.7], ['sweep', 1300, 0.9], ['quick', 1800, 0.7], ['sweep', 2300, 0.9]),
      thunder: hits(['heavy', 1200, 1.2], ['quick', 1750, 0.8], ['heavy', 2400, 1.2]),
      crescendo: hits(['quick', 700, 0.6], ['quick', 1100, 0.6], ['quick', 1450, 0.6], ['quick', 1750, 0.6], ['heavy', 2350, 1.2]),
      lastChord: opening(['sweep', 900, 0.9], ['heavy', 1500, 1.1], ['sweep', 2050, 0.9], ['quick', 2450, 0.8]),
    },
    order: ['verse', 'refrain', 'thunder'],
    secondHalf: ['crescendo', 'lastChord', 'verse', 'refrain', 'thunder'],
    rule: 'faster', values: { faster: 0.08 },
  },
  motherBlight: {
    element: 'poison', ...numbers([220, 395, 595], [2.5, 3, 3.5]), slower: 1.08, window: 0.88,
    patterns: {
      spores: hits(['sweep', 800, 0.8], ['sweep', 1250, 0.8], ['sweep', 1700, 0.8]),
      roots: opening(['heavy', 1200, 1.2], ['quick', 1600, 0.8], ['heavy', 2400, 1.2]),
      thorns: hits(['quick', 700, 0.6], ['quick', 1050, 0.6], ['sweep', 1600, 0.9], ['quick', 2000, 0.6]),
      bloom: hits(['sweep', 900, 0.8], ['quick', 1300, 0.6], ['quick', 1600, 0.6], ['sweep', 2150, 0.8], ['heavy', 2800, 1.1]),
      harvest: opening(['heavy', 1100, 1.1], ['sweep', 1700, 0.9], ['heavy', 2350, 1.1]),
    },
    order: ['spores', 'roots', 'thorns'],
    secondHalf: ['bloom', 'harvest', 'spores', 'roots', 'thorns'],
    rule: 'blight', values: { damagePerPoison: 1 },
  },
  unwritten: {
    element: 'arcane', ...numbers([275, 490, 735], [4, 5, 6]), slower: 1.05, window: 0.85,
    patterns: {
      margin: hits(['quick', 800, 0.7], ['heavy', 1450, 1.1], ['quick', 1800, 0.7]),
      erasure: opening(['sweep', 950, 0.9], ['quick', 1350, 0.7], ['quick', 2050, 0.7], ['sweep', 2500, 0.9]),
      blot: hits(['heavy', 1000, 1.1], ['quick', 1700, 0.8], ['sweep', 2100, 0.9]),
      palimpsest: hits(['quick', 700, 0.6], ['sweep', 1150, 0.8], ['quick', 1450, 0.6], ['heavy', 2150, 1.1], ['quick', 2500, 0.6]),
      finalPage: opening(['heavy', 1300, 1.2], ['quick', 1650, 0.7], ['heavy', 2450, 1.2], ['sweep', 2950, 0.9]),
    },
    order: ['margin', 'erasure', 'blot'],
    secondHalf: ['palimpsest', 'finalPage', 'margin', 'erasure', 'blot'],
    rule: 'unwritten', values: {},
  },
  blindSeraph: {
    element: 'light', ...numbers([265, 475, 705], [4, 5, 5.5]), slower: 1.08, window: 0.88,
    patterns: {
      feathers: hits(['quick', 700, 0.7], ['quick', 1000, 0.7], ['sweep', 1500, 0.9]),
      judgment: opening(['heavy', 1200, 1.2], ['sweep', 1900, 0.9], ['heavy', 2600, 1.2]),
      hymn: hits(['sweep', 850, 0.8], ['quick', 1300, 0.7], ['sweep', 1750, 0.8], ['quick', 2200, 0.7]),
      wings: hits(['quick', 700, 0.6], ['quick', 950, 0.6], ['heavy', 1600, 1], ['quick', 2050, 0.6], ['quick', 2300, 0.6]),
      radiance: opening(['sweep', 1000, 1], ['heavy', 1650, 1.2], ['sweep', 2300, 1]),
    },
    order: ['feathers', 'judgment', 'hymn'],
    secondHalf: ['wings', 'radiance', 'feathers', 'judgment', 'hymn'],
    /** Each halo takes this share off the damage. */
    rule: 'halos', values: { halos: 3, less: 0.2, everyRounds: 4 },
  },
  hollowSun: {
    element: 'dark', ...numbers([270, 485, 715], [4, 5, 5.5]), slower: 1.05, window: 0.9,
    patterns: {
      corona: hits(['sweep', 900, 0.9], ['heavy', 1550, 1.1], ['sweep', 2150, 0.9]),
      flare: opening(['quick', 750, 0.7], ['quick', 1150, 0.7], ['heavy', 1900, 1.2]),
      dusk: hits(['heavy', 1100, 1], ['quick', 1550, 0.7], ['quick', 1900, 0.7], ['sweep', 2450, 0.9]),
      totality: hits(['quick', 800, 0.6], ['sweep', 1300, 0.8], ['quick', 1700, 0.6], ['heavy', 2350, 1.1], ['sweep', 2850, 0.8]),
      collapse: opening(['heavy', 1200, 1.2], ['sweep', 1850, 0.9], ['quick', 2250, 0.8], ['heavy', 2900, 1.2]),
    },
    order: ['corona', 'flare', 'dusk'],
    secondHalf: ['totality', 'collapse', 'corona', 'flare', 'dusk'],
    /** Every third combo fades. With no timing, this many more hits are hidden. */
    rule: 'fading', values: { everyCombos: 3, hidden: 1 },
  },
};
