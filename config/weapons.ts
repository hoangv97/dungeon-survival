import type { Config } from '../src/engine/types.ts';

/** Weapons (RULE.md section 12). The numbers of the 4 styles are in combat.ts. */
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
};
