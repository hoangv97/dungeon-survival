import type { Config } from '../src/engine/types.ts';

/** What peaceful rooms do (RULE.md section 7). */
export const roomEffects: Config['roomEffects'] = {
  brokenStair: { energy: 2 },
  emberRest: { heal: 25 },
  manaSpring: { mp: 6 },
  quietChapel: { heal: 8 },
  armory: { choices: 3 },
  skillShrine: { choices: 3 },
  charmReliquary: { choices: 2 },
  elementForge: { shards: 1 },
  gambler: { bets: [5, 10, 15], tries: 3, times: 2, chance: 0.45 },
  altarOfHaste: { countdown: 3, choices: 1, rankBonus: 1 },
  hourglassRoom: { countdown: 2 },
  cursedThrone: { choices: 1, rankBonus: 1 },
  boneOracle: { reach: 5 },
};

/**
 * Events (RULE.md section 8). The texts of the choices are in text/, in the same order.
 * After a fight that is won, the effects behind it follow. "otherwise" happens by chance, in place of the usual effects.
 */
export const events: Config['events'] = {
  strangerAtTheDoor: {
    choices: [
      { needs: { item: 'any' }, effects: [{ do: 'rule', rule: 'giveItem' }, { do: 'offer', kind: 'charm', count: 1 }] },
      { needs: { gold: 10 }, effects: [{ do: 'gold', amount: -10 }, { do: 'energy', amount: 2 }, { do: 'shard', element: 'random', amount: 1 }] },
      { effects: [{ do: 'fight', enemies: 'elite' }] },
      { effects: [] },
    ],
  },
  crackedMirror: {
    choices: [
      { needs: { skill: true }, effects: [{ do: 'rule', rule: 'copySkill' }] },
      { effects: [{ do: 'gold', amount: 20 }, { do: 'curse', curse: 'random' }] },
      { needs: { weapon: ['light', 'dark'] }, effects: [{ do: 'learnPattern' }, { do: 'hp', amount: 10 }] },
    ],
  },
  sealedCoffin: {
    choices: [
      {
        effects: [{ do: 'offer', kind: 'weapon', count: 1 }],
        otherwise: { chance: 0.4, effects: [{ do: 'fight', enemies: 'monsters' }, { do: 'offer', kind: 'weapon', count: 1 }] },
      },
      { needs: { element: ['fire'] }, effects: [{ do: 'offer', kind: 'weapon', count: 1 }] },
      { effects: [] },
    ],
  },
  woundedKnight: {
    choices: [
      { needs: { hp: 10 }, effects: [{ do: 'hp', amount: -10 }, { do: 'offer', kind: 'charm', count: 1 }] },
      { effects: [{ do: 'rule', rule: 'bladeOfAct' }, { do: 'curse', curse: 'random' }] },
      { needs: { item: 'healing' }, effects: [{ do: 'rule', rule: 'giveItem' }, { do: 'offer', kind: 'charm', count: 1 }, { do: 'energy', amount: 3 }] },
      { effects: [] },
    ],
  },
  burningLibrary: {
    choices: [
      { effects: [{ do: 'offer', kind: 'skill', count: 1, element: 'fire' }] },
      { effects: [{ do: 'offer', kind: 'skill', count: 1, element: 'dark' }, { do: 'hp', amount: -6 }] },
      { needs: { element: ['ice'] }, effects: [{ do: 'offer', kind: 'skill', count: 3, upgraded: true }] },
      { effects: [{ do: 'energy', amount: 1 }] },
    ],
  },
};
