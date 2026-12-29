import type { Config } from '../src/engine/types.ts';

/** Fights (RULE.md section 11, and the weapon styles of section 12). power 1 is 100% of the weapon's power. */
export const combat: Config['combat'] = {
  heroSpeed: 10,
  ordersShown: 6,
  attack: { power: 1, stagger: 8, mp: 1 },
  skillStagger: 12,
  counter: { power: 1.2, gauge: 10, minHits: 2 },
  finale: { full: 100, power: 4, stagger: 40, perSkill: 12 },
  shot: { mp: 1, power: 0.35, stagger: 4, weakPointTimes: 3, weakPointStagger: 12 },
  parry: { mp: 1, stagger: 10, perfectStagger: 20, gauge: 8 },
  dodge: { perfectGauge: 4 },
  guard: { damageTimes: 0.5 },
  /** Only without timing. */
  focus: { perCombo: 4, parry: 2, dodge: 1, hiddenShare: 0.5 },
  staggered: { damage: 0.5, longerEachTime: 0.2 },
  staggerMax: { monster: 30, elite: 60, miniboss: 80, boss: 100 },
  /** More for each rank above 1. */
  rank: { hp: 0.45, damage: 0.3 },
  secondHalfAt: 0.5,
  enemyHp: 0.96,
  enemyDamage: 1,
  styles: {
    blade: { max: 4, damage: 0.08, lostWhenHit: 2 },
    staff: { max: 4, damage: 0.15 },
    scythe: { max: 10, reap: 0.35 },
    bow: { shot: 0.6, attack: 0.7 },
    daggers: { strikes: 2, attack: 0.55 },
    hammer: { attack: 1.15, stagger: 16, later: 0.2 },
    orb: { max: 8, attack: 0.8 },
    spear: { behind: 0.5, alone: 0.1 },
  },
  /** Enemies in a fight. */
  groups: { monsterRoom: { min: 1, max: 2 }, swarmRoom: 3, event: 2 },
};
