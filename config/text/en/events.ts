import type { Config, Effect, EventId } from '../../../src/engine/types.ts';
import { numbersOf, percent } from '../numbers.ts';
import type { Text } from '../index.ts';

/** A choice with its numbers. "all" are those of its effects, "needs" what it asks for. */
const choice = (event: EventId, index: number, text: (all: Record<string, number>, chance: number) => string) => (cfg: Config) => {
  const { effects, otherwise } = cfg.events[event]!.choices[index]!;
  const named = (effect: Effect) => ('amount' in effect && effect.do !== 'rule' ? { [effect.do]: Math.abs(effect.amount) } : numbersOf([effect]));
  return text(Object.assign({}, ...effects.map(named)), otherwise?.chance ?? 0);
};

/** Stories of events. The choices are in the order of config/events.ts, and say what they cost and give. */
export const events = {
  event: {
    strangerAtTheDoor: {
      story: 'A soaked figure stands in the doorway. "Something warm," it says. "Then I will go."',
      choices: [
        'Give a consumable, for a random charm',
        choice('strangerAtTheDoor', 1, (n) => `Give ${n.gold} gold, for ${n.energy} energy and ${n.shard} random shard`),
        'Attack: fight an elite for its usual loot',
        'Refuse',
      ] as Text[],
    },
    crackedMirror: {
      story: 'You see yourself in the glass. You are holding something you do not own.',
      choices: [
        'Touch it: copy one of your skills as a random skill of another element',
        choice('crackedMirror', 1, (n) => `Break it: ${n.gold} gold and a random curse`),
        choice('crackedMirror', 2, (n) => `Step through, with a Light or Dark weapon: learn an attack of the boss and heal ${n.hp} HP`),
      ] as Text[],
    },
    sealedCoffin: {
      story: 'Red wax holds the lid shut. Something inside knocks, slowly, as if it had time.',
      choices: [
        choice('sealedCoffin', 0, (_, chance) => `Open it: ${percent(1 - chance)} a weapon, ${percent(chance)} a fight against monsters first`),
        'Burn the seal, with a Fire weapon or skill: take the weapon safely',
        'Leave it closed',
      ] as Text[],
    },
    woundedKnight: {
      story: 'A knight sits against a gate, one hand on the wound, one on the blade. "Nobody passes," comes a whisper. The knight cannot stand.',
      choices: [
        choice('woundedKnight', 0, (n) => `Share ${n.hp} of your HP, for a random charm`),
        'Take the Blade, and a random curse',
        choice('woundedKnight', 2, (n) => `Give a healing item, for a random charm and ${n.energy} energy`),
        'Walk on',
      ] as Text[],
    },
    burningLibrary: {
      story: 'Flames climb the shelves. You can reach one book, perhaps.',
      choices: [
        'Save the red book: a random Fire skill',
        choice('burningLibrary', 1, (n) => `Save the black book: a random Dark skill, and lose ${n.hp} HP`),
        'Put out the fire, with an Ice weapon or skill: choose an upgraded skill',
        choice('burningLibrary', 3, (n) => `Run: ${n.energy} energy`),
      ] as Text[],
    },
  },
};
