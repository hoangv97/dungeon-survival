import type { Config } from '../src/engine/types.ts';

/** Skills (RULE.md section 12). power 1 is 100% of the power of the weapon. Stagger is combat.skillStagger unless it is here. */
export const skills: Config['skills'] = {
  kindle: { element: 'fire', mp: 1, effects: [{ do: 'damage', power: 0.6, markTimes: 2 }] },
  cinderCut: { element: 'fire', mp: 2, effects: [{ do: 'damage', power: 1.6 }] },
  wildfire: { element: 'fire', mp: 4, effects: [{ do: 'damage', power: 1.3, to: 'allEnemies' }] },
  pyre: { element: 'fire', mp: 6, effects: [{ do: 'damage', power: 3.8 }] },

  frostNail: { element: 'ice', mp: 2, stagger: 25, effects: [{ do: 'damage', power: 1.6 }] },
  glacierWall: { element: 'ice', mp: 3, effects: [{ do: 'guardHits', hits: 4, damageTimes: 0.25 }] },
  coldSnap: { element: 'ice', mp: 3, effects: [{ do: 'damage', power: 1.5 }, { do: 'turnShift', who: 'enemy', turns: 0.5 }] },
  avalanche: { element: 'ice', mp: 5, effects: [{ do: 'damage', power: 2.2, to: 'allEnemies' }] },

  sparkThrust: { element: 'lightning', mp: 1, effects: [{ do: 'damage', power: 1.4 }] },
  chainBolt: { element: 'lightning', mp: 3, effects: [{ do: 'damage', power: 0.8, hits: 3, to: 'randomEnemy' }] },
  stormStep: { element: 'lightning', mp: 3, effects: [{ do: 'damage', power: 1.5 }, { do: 'turnShift', who: 'hero', turns: -0.5 }] },
  thunderhead: { element: 'lightning', mp: 5, stagger: 35, effects: [{ do: 'damage', power: 0.6, hits: 5 }] },

  venomKiss: { element: 'poison', mp: 2, effects: [{ do: 'damage', power: 1, markTimes: 2 }] },
  miasma: { element: 'poison', mp: 3, effects: [{ do: 'damage', power: 0.8, to: 'allEnemies' }] },
  lastDrop: { element: 'poison', mp: 3, effects: [{ do: 'damage', power: 1.6, more: { if: 'lowHp', below: 0.3, times: 2 } }] },
  rotBloom: { element: 'poison', mp: 4, effects: [{ do: 'damage', power: 2, more: { if: 'marked', element: 'poison', times: 1.5 } }] },

  borrowedThought: { element: 'arcane', mp: 1, effects: [{ do: 'rule', rule: 'repeatLast', share: 0.7 }] },
  hexBolt: { element: 'arcane', mp: 2, effects: [{ do: 'damage', power: 1.8 }] },
  unravel: { element: 'arcane', mp: 3, effects: [{ do: 'removeShields' }, { do: 'damage', power: 1.7 }] },
  nullStar: { element: 'arcane', mp: 6, effects: [{ do: 'damage', power: 3.4, neverWeak: true }] },

  halo: { element: 'light', mp: 2, effects: [{ do: 'rule', rule: 'halo' }] },
  dawnLance: { element: 'light', mp: 2, effects: [{ do: 'damage', power: 1.9 }] },
  mercy: { element: 'light', mp: 3, effects: [{ do: 'hp', amount: 18 }] },
  judgement: { element: 'light', mp: 5, effects: [{ do: 'damage', power: 2.9, more: { if: 'staggered', times: 1.5 } }] },

  nightTithe: { element: 'dark', mp: 2, effects: [{ do: 'damage', power: 1.4 }, { do: 'healFromDamage', share: 0.25 }] },
  gravePull: {
    element: 'dark', mp: 2,
    effects: [{ do: 'damage', power: 1.3 }, { do: 'rule', rule: 'omens', amount: 2 }, { do: 'rule', rule: 'staggerWithoutScythe', amount: 10 }],
  },
  shadowTwin: { element: 'dark', mp: 3, effects: [{ do: 'rule', rule: 'twinAttacks', amount: 2 }] },
  blackNoon: { element: 'dark', mp: 6, effects: [{ do: 'damage', power: 4.3 }, { do: 'hp', amount: -8 }] },
};

/** An upgraded skill has bigger numbers, or costs less if it has none. */
export const skillUpgrade: Config['skillUpgrade'] = { bigger: 0.3, cheaper: 1 };
