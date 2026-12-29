import type { Config } from '../src/engine/types.ts';

/** Boss trophies (RULE.md section 12). The names of the values are explained in src/engine/combat/bonuses.ts. */
export const trophies: Config['trophies'] = {
  secondShadow: { values: { moreWeapons: 1 } },
  openWound: { values: { cheaperSkills: 1, skillHp: 2 } },
  patientBlade: { values: { shorterCounter: 1 } },
  seventhSeal: { values: { sealBlast: 0.5 } },
  brokenHourglass: { values: { countdown: 3 } },
  /** The map looks for it by its id. It has no numbers. */
  hollowLantern: { effects: [] },
  thiefsCrown: { values: { freeInShops: 1 } },
  redPact: { values: { hp: 8 } },
  standingOvation: { values: { gaugeAtStart: 40 } },
  quietStep: { values: { cheaperFlee: 0.5 } },
  mirrorSoul: { values: { firstSkillAgain: 1 } },
  endlessThread: { values: { moreSkills: 1 } },
};
