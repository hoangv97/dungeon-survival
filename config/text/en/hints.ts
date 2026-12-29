import type { Config } from '../../../src/engine/types.ts';
import { percent } from '../numbers.ts';

/** First-time hints, shown one at a time. */
export const hints = {
  title: 'Hint',
  close: 'Got it',
  hint: {
    firstDoor: ({ map }: Config) => `Press a glowing door to see ${map.cards} cards. Choose the room behind it, build it, then go in.`,
    energy: ({ run }: Config) => `Press any room you can walk to. Every room on the way costs ${run.energy.enter} energy, also when you go back. Without energy, the boss comes at once.`,
    countdown: () => 'Every new room brings the boss closer. The number beside its picture shows how many are left.',
    fog: () => 'There is Fog ahead. Cards show only the type of a room, and enemies stay hidden until you enter.',
    nest: () => 'A nest is close. Enemies fill its rooms, but clearing all of them gives an extra reward.',
    firstFight: () => 'Your turn. Shooting and items do not end it. Attacks and skills do. A basic attack gives MP for skills.',
    dodge: () => 'An attack. A ring closes on the circle beside you. Press the button that lights up: blue is dodge, gold is parry. It starts when you close this.',
    parry: ({ combat: { parry } }: Config) => `Try to parry: the time is shorter, but it gives ${parry.mp} MP and staggers. Parry the whole combo to strike back.`,
    focus: () => 'An attack. Choose an answer for every hit. Stronger answers use up Focus, so save it for the worst hits.',
    elements: ({ elements }: Config) => `Every element beats one other and deals ${percent(elements.strong - 1)} more damage to it. The number on a button already counts this.`,
    effect: ({ elements }: Config) => `Your hit left a stack of its element. At ${elements.maxStacks} stacks its full effect goes off, such as freezing the enemy.`,
    reaction: () => 'This enemy carries an element. Hit it with another one that fits, and a reaction uses it up.',
    stagger: ({ combat: { staggered } }: Config) => `The stagger bar is half full. When it is full, the enemy loses a turn and takes ${percent(staggered.damage)} more damage.`,
    boss: () => 'You cannot flee from a boss. At half HP it gets new attacks. HP and MP are full again after you win.',
  },
};
