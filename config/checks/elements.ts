import type { Check } from './tools.ts';
import { listNumbers } from '../overrides.ts';
import { reporter } from './tools.ts';
import { ELEMENTS } from '../../src/engine/ids.ts';

export const checkElements: Check = ({ elements }) => {
  const r = reporter('config/elements.ts');
  for (const element of ELEMENTS) {
    const counters = ELEMENTS.filter((other) => elements.beats[other] === element);
    if (counters.length !== 1) {
      const by = counters.length === 0 ? 'none' : counters.join(' and ');
      r.add('elements.beats', `must have exactly one element that beats ${element}, but has ${by}`);
    }
    if (elements.beats[element] === element) r.add(`elements.beats.${element}`, 'must not beat itself');
  }
  if (elements.strong <= 1) r.add('elements.strong', `must be above 1, but is ${elements.strong}`);
  if (elements.weak >= 1 || elements.weak <= 0) r.add('elements.weak', `must be between 0 and 1, but is ${elements.weak}`);
  r.whole('elements.markTurns', elements.markTurns, 1);
  r.whole('elements.maxStacks', elements.maxStacks, 2);
  r.share('elements.bossShare', elements.bossShare);
  for (const [path, value] of listNumbers(elements, 'elements')) r.notNegative(path, value);
  const { marks, maxStacks, onHero } = elements;
  // All stacks together must leave some speed and some damage.
  if (marks.ice.slower * maxStacks >= 1) r.add('elements.marks.ice.slower', `is ${marks.ice.slower}, which is so large that ${maxStacks} stacks would stop the enemy`);
  if (marks.light.weaker * maxStacks >= 1) r.add('elements.marks.light.weaker', `is ${marks.light.weaker}, which is so large that ${maxStacks} stacks would leave no damage`);
  // Nobody may be frozen or blind for good.
  for (const element of ['ice', 'arcane', 'light'] as const) r.whole(`elements.marks.${element}.pause`, marks[element].pause, 1);
  r.whole('elements.marks.arcane.mp', marks.arcane.mp);
  if (marks.arcane.mp > maxStacks) r.add('elements.marks.arcane.mp', `must not be above elements.maxStacks (${maxStacks}), or skills would pay for themselves, but is ${marks.arcane.mp}`);
  // A flare that spreads as many stacks as it uses up would never end.
  if (marks.fire.spreads * 2 >= maxStacks) r.add('elements.marks.fire.spreads', `must be below half of elements.maxStacks (${maxStacks}), or a fire would never end, but is ${marks.fire.spreads}`);
  r.share('elements.marks.light.misses', marks.light.misses);
  r.share('elements.onHero.light.lessDamage', onHero.light.lessDamage);
  r.whole('elements.onHero.turns', onHero.turns, 1);
  r.whole('elements.onHero.poison.turns', onHero.poison.turns, 1);
  r.share('elements.reactions.wither.share', elements.reactions.wither.share);
  const pairs = new Map<string, string>();
  for (const [id, reaction] of Object.entries(elements.reactions)) {
    if (!('pair' in reaction)) continue;
    const [a, b] = reaction.pair;
    r.element(`elements.reactions.${id}.pair.0`, a);
    r.element(`elements.reactions.${id}.pair.1`, b);
    if (a === b) r.add(`elements.reactions.${id}.pair`, 'must have two different elements');
    if (a === 'arcane' || b === 'arcane') r.add(`elements.reactions.${id}.pair`, 'must not have arcane, because Arcane always sets off Echo');
    const key = [a, b].sort().join('+');
    if (pairs.has(key)) r.add(`elements.reactions.${id}.pair`, `is the same as that of ${pairs.get(key)}`);
    pairs.set(key, id);
  }
  return r.problems;
};
