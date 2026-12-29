import type { Config } from '../src/engine/types.ts';

/** Weapons (RULE.md section 12). The numbers of the styles are in combat.ts. */
export const weapons: Config['weapons'] = {
  /** For ranks 1 to 4. */
  power: [8, 11, 15, 20],
  /** The names of the values are explained in src/engine/combat/bonuses.ts. */
  traits: {
    keen: { values: { moreDamage: 0.1 } },
    heavy: { values: { moreStagger: 0.3 } },
    thirsty: { values: { healOnKill: 2 } },
    flowing: { values: { attackMp: 1, lessAttackDamage: 0.25 } },
    patient: { values: { firstActionDamage: 0.5 } },
    resonant: { values: { longerMarks: 1 } },
    vengeful: { values: { counterDamage: 1 } },
    gilded: { values: { goldAfterWin: 3 } },
  },
  /** They have the element of the weapon and need no slot. stagger is for all hits on one enemy together. */
  techniques: {
    daggers: { mp: 3, stagger: 8, effects: [{ do: 'damage', power: 0.65, to: 'allEnemies', stacks: 2 }] },
    hammer: { mp: 3, stagger: 15, effects: [{ do: 'damage', power: 0.8, to: 'allEnemies' }] },
    orb: { mp: 2, stagger: 8, effects: [{ do: 'damage', power: 0.4, perCharge: 0.15, to: 'allEnemies' }] },
    spear: { mp: 3, stagger: 8, effects: [{ do: 'damage', power: 0.95, to: 'allEnemies', pierces: true }] },
    bow: { mp: 3, stagger: 8, effects: [{ do: 'damage', power: 0.75, to: 'allEnemies' }] },
    scythe: { mp: 3, stagger: 8, omens: 2, effects: [{ do: 'damage', power: 0.65, to: 'allEnemies' }] },
  },
};
