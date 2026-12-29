import type { Config } from '../src/engine/types.ts';

/** Building the map (RULE.md section 4). */
export const map: Config['map'] = {
  cards: 3,
  redraw: [1, 2, 3],
  zones: {
    nearMax: 4,
    middleMax: 6,
    /** Near, middle, far. */
    factor: {
      path: [1.2, 1, 0.8],
      threat: [0.8, 1, 1.3],
      haven: [0.8, 1, 1.1],
      arsenal: [1, 1.1, 1],
      market: [0.7, 1.2, 1],
      fate: [1, 1, 1],
      rite: [0.4, 1, 1.4],
      omen: [1.2, 1, 0.6],
    },
  },
  /** Multiplied once for each copy already placed in this act. */
  repeat: { usual: 0.6, room: { nave: 1, monsterRoom: 0.9 } },
  /** Chances of each shape. */
  shapes: { nave: { straight: 0.2, bend: 0.25, tee: 0.35, cross: 0.2 }, twoDoors: { straight: 0.5, bend: 0.5 } },
  fewDoors: 2,
  /** Miniboss Sanctums from cards: at most this many, and only farther than this many steps. */
  miniboss: { perAct: 1, beyond: 4 },
  tiles: {
    nearest: 3,
    /** Nests and special ground are no farther away than this either. */
    farthest: 7,
    energyNear: { count: 2, within: 5 },
    perAct: { energy: 4, gold: 3, healing: 2, mana: 2, shard: 2 },
    gives: { energy: 5, gold: 8, healing: 12, mana: 4, shard: 1 },
  },
  nests: {
    nearest: 4,
    perAct: [['monsters', 'elites'], ['monsters', 'elites', 'miniboss'], ['monsters', 'elites', 'miniboss']],
    allDoors: 0.8,
    reward: { monsters: { gold: 15, energy: 5 }, elites: { charmChoices: 3 }, miniboss: { gold: 20, charmRankBonus: 1 } },
  },
};
