/** Rooms with choices (RULE.md section 8). */
import { entry } from '../lookup.ts';
import type { CellKey, Config, Effect, Element, EventChoice, EventId, GameState, Refusal, Turn } from '../types.ts';
import { rngFor } from '../rng.ts';
import { runRoomEffects } from './effects.ts';

/** Why a choice cannot be taken, or null. Also for the screen. A weapon counts when it is carried, not only in hand. */
export function choiceRefusal({ gear, gold, hp }: GameState, { needs }: EventChoice, cfg: Config): Refusal | null {
  if (!needs) return null;
  const weapons = gear.weapons.map(({ element }) => element);
  const all = [...weapons, ...gear.skills.map(({ id }) => entry(cfg.skills, id).element)];
  const hasOne = (wanted: Element[] | undefined, held: Element[]) => !wanted || wanted.some((element) => held.includes(element));
  if (!hasOne(needs.element, all) || !hasOne(needs.weapon, weapons)) return 'requirement';
  if (needs.item && !gear.items.some((id) => needs.item === 'any' || entry(cfg.items, id).healing)) return 'noItem';
  if (needs.skill && gear.skills.length === 0) return 'requirement';
  if (gold < (needs.gold ?? 0)) return 'noGold';
  if (needs.hp !== undefined && hp <= needs.hp) return 'noHp';
  return null;
}

/** What a choice does here. Luck is always the same for the same room. */
function outcome({ seed, act }: GameState, cell: CellKey, choice: number, { effects, otherwise }: EventChoice): { effects: Effect[]; lucky?: boolean } {
  if (!otherwise) return { effects };
  const lucky = rngFor(seed, act, 'event', cell, choice).next() >= otherwise.chance;
  return { effects: lucky ? effects : otherwise.effects, lucky };
}

const choiceOf = (cfg: Config, event: EventId, choice: number): EventChoice | undefined => entry(cfg.events, event).choices[choice];

/** Returns whether the event is over, which it is not while there is a fight. */
export function chooseEvent(turn: Turn, choice: number, index?: number): Refusal | 'fight' | null {
  const { state, events, cfg } = turn;
  const { content } = state.map.rooms[state.map.player]!;
  if (content?.kind !== 'event') return 'notHere';
  if (content.chosen !== undefined) return 'used';
  const chosen = choiceOf(cfg, content.event, choice);
  if (!chosen) return 'noSuchThing';
  const refusal = choiceRefusal(state, chosen, cfg);
  if (refusal) return refusal;
  const { effects, lucky } = outcome(state, state.map.player, choice, chosen);
  content.chosen = choice;
  events.push({ type: 'eventChosen', event: content.event, choice, ...(lucky !== undefined && { lucky }) });
  return runRoomEffects(turn, effects, index, chosen.needs?.item === 'healing');
}

/** After a won fight: what the choice gives behind it. */
export function finishEvent(turn: Turn, event: EventId, choice: number): void {
  const { state, cfg } = turn;
  const { effects } = outcome(state, state.map.player, choice, choiceOf(cfg, event, choice)!);
  runRoomEffects(turn, effects.slice(effects.findIndex((effect) => effect.do === 'fight') + 1));
}

/** For "stuck at 0 energy": some choice that can be taken gives energy for sure. */
export const eventGivesEnergy = (state: GameState, event: EventId, cfg: Config): boolean =>
  entry(cfg.events, event).choices.some((choice) =>
    !choice.otherwise && choiceRefusal(state, choice, cfg) === null && choice.effects.some((effect) => effect.do === 'energy' && effect.amount > 0));

