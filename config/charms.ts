import type { Config } from '../src/engine/types.ts';

/** Charms (RULE.md section 12). The names of the values are explained in src/engine/combat/bonuses.ts. */
export const charms: Config['charms'] = {
  ironRosary: { values: { maxHp: 10 } },
  waxHeart: { values: { healAfterWin: 3 } },
  lastCandle: { rule: 'lastCandle', values: { hpLeft: 1 } },
  pilgrimsShoes: { values: { everyRooms: 5 } },
  beggarsBowl: { values: { moreFightGold: 0.25 } },
  smugglersKnot: { values: { cheaperFlee: 0.5 } },
  fencersRing: { values: { perfectParryMp: 1 } },
  featherPin: { values: { perfectDodgeMp: 1 } },
  crackedBell: { values: { counterStagger: 15 } },
  huntersEye: { values: { shotDamage: 0.4 } },
  gluttonsTooth: { values: { strongerItems: 0.5 } },
  emberThread: { values: { moreMarkDamage: 0.5 } },
  prism: { values: { moreReactionDamage: 0.4 } },
  twinKnot: { values: { firstSwapMp: 2 } },
  ashMask: { values: { below: 0.3, lowHpDamage: 0.3 } },
  glassCrown: { values: { moreDamage: 0.25, moreDamageTaken: 0.25 } },
  wardingSigil: { rule: 'ward', values: { lessDamage: 0.3 } },
  slowClock: { rule: 'slowClock', values: { fewerHits: 1 } },
};

/** better: a charm one rank better has numbers this much larger, or starts with betterWins towards mastery. */
export const charmRules: Config['charmRules'] = { masteryWins: 4, better: 0.5, betterWins: 2 };
