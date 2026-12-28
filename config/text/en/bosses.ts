import type { Config } from '../../../src/engine/types.ts';

/** Bosses. */
export const bosses = {
  boss: {
    furnaceKing: {
      name: 'The Furnace King',
      effect: (cfg: Config) => `Heat rises each round. At ${cfg.bosses.furnaceKing?.values.full} he unleashes a long combo. Parry a whole combo to cool him.`,
    },
    frostMatriarch: {
      name: 'The Frost Matriarch',
      effect: 'Freezes one of your skills each turn. A parry thaws them all.',
    },
    stormCantor: {
      name: 'The Storm Cantor',
      effect: 'Each combo is faster than the last. Stagger them to start over.',
    },
    motherBlight: {
      name: 'Mother Blight',
      effect: (cfg: Config) => `Each hit you take adds poison: ${cfg.bosses.motherBlight?.values.damagePerPoison} damage at the start of your turn. A perfect dodge or parry removes one.`,
    },
    unwritten: {
      name: 'The Unwritten',
      effect: 'Hides the turn order, and swaps the MP costs of your skills each round.',
    },
    blindSeraph: {
      name: 'The Blind Seraph',
      effect: (cfg: Config) => `Has ${cfg.bosses.blindSeraph?.values.halos} halos that weaken your hits. Only precision shots break them. They regrow every ${cfg.bosses.blindSeraph?.values.everyRounds} rounds.`,
    },
    hollowSun: {
      name: 'The Hollow Sun',
      effect: 'Every third combo fades from sight just before it lands. Listen for it.',
    },
  },
};
