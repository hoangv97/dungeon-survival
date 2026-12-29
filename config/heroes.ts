import type { Config } from '../src/engine/types.ts';

/** Heroes and how much they carry (RULE.md sections 9 and 12). */
export const heroes: Config['heroes'] = {
  duelist: {
    hp: 62,
    weapon: { style: 'blade', element: 'lightning', rank: 1, trait: 'keen' },
    skills: ['sparkThrust'],
    items: ['redVial'],
    values: { firstParryMp: 2 },
  },
  weaver: {
    hp: 64,
    weapon: { style: 'staff', element: 'fire', rank: 1, trait: 'resonant' },
    skills: ['kindle', 'venomKiss'],
    items: ['redVial'],
    values: { strongerReactions: 0.3 },
  },
  reaper: {
    hp: 84,
    weapon: { style: 'scythe', element: 'dark', rank: 1, trait: 'thirsty' },
    skills: ['nightTithe'],
    items: ['redVial'],
    values: { hpForMp: 5, healAfterWin: 6 },
  },
  archer: {
    hp: 54,
    weapon: { style: 'bow', element: 'ice', rank: 1, trait: 'keen' },
    skills: ['frostNail'],
    items: ['redVial'],
    values: { freeShots: 2 },
  },
  plagueDoctor: {
    hp: 62,
    weapon: { style: 'daggers', element: 'poison', rank: 1, trait: 'keen' },
    skills: ['venomKiss'],
    items: ['redVial'],
    values: { moreMarkDamage: 0.3 },
  },
  templar: {
    hp: 62,
    weapon: { style: 'hammer', element: 'light', rank: 1, trait: 'heavy' },
    skills: ['dawnLance'],
    items: ['redVial'],
    values: { firstHitTakenLess: 0.5 },
  },
  stargazer: {
    hp: 64,
    weapon: { style: 'orb', element: 'arcane', rank: 1, trait: 'keen' },
    skills: ['hexBolt'],
    items: ['redVial'],
    values: { chargeAtStart: 3 },
  },
  lancer: {
    hp: 55,
    weapon: { style: 'spear', element: 'fire', rank: 1, trait: 'keen' },
    skills: ['cinderCut'],
    items: ['redVial'],
    values: { firstActionDamage: 0.5 },
  },
};

export const slots: Config['slots'] = { weapons: 2, skills: 4, charms: 3, items: 3 };
