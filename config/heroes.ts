import type { Config } from '../src/engine/types.ts';

/** Heroes and how much they carry (RULE.md sections 9 and 12). */
export const heroes: Config['heroes'] = {
  duelist: {
    hp: 55,
    weapon: { style: 'blade', element: 'lightning', rank: 1, trait: 'keen' },
    skills: ['sparkThrust'],
    items: ['redVial'],
    values: { firstParryMp: 2 },
  },
  weaver: {
    hp: 58,
    weapon: { style: 'staff', element: 'fire', rank: 1, trait: 'resonant' },
    skills: ['kindle', 'venomKiss'],
    items: ['redVial'],
    values: { strongerReactions: 0.3 },
  },
  reaper: {
    hp: 72,
    weapon: { style: 'scythe', element: 'dark', rank: 1, trait: 'thirsty' },
    skills: ['nightTithe'],
    items: ['redVial'],
    values: { hpForMp: 5, healAfterWin: 6 },
  },
  archer: {
    hp: 50,
    weapon: { style: 'bow', element: 'ice', rank: 1, trait: 'keen' },
    skills: ['frostNail'],
    items: ['redVial'],
    values: { freeShots: 2 },
  },
};

export const slots: Config['slots'] = { weapons: 2, skills: 4, charms: 3, items: 3 };
