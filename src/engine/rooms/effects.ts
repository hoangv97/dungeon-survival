/** The effects of rooms and events. Those that only change resources are in engine/effects.ts. */
import { applyResourceEffect, gainCurse, removeCurse } from '../effects.ts';
import { enemiesFor } from '../combat/choose.ts';
import { startFight } from '../combat/startFight.ts';
import { giveLoot, makeOffer } from '../gear/offers.ts';
import { CURSES, ELEMENTS, SKILLS, TRAITS } from '../ids.ts';
import { available, bossDef, currentBoss, entry, patternKey } from '../lookup.ts';
import { rngFor } from '../rng.ts';
import type { Rng } from '../rng.ts';
import { takeShards } from '../run/roomIsSafe.ts';
import type { Effect, Element, LootKind, OwnedSkill, Refusal, Turn } from '../types.ts';

/** A random decision of the room where the player is. */
export const roomRng = ({ state }: Turn, ...name: (string | number)[]): Rng => rngFor(state.seed, state.act, 'room', state.map.player, ...name);

/** Things to choose from. A single one is given at once. */
export function offerHere(turn: Turn, kind: LootKind, count: number, more: { rankBonus?: number; element?: Element; upgraded?: boolean } = {}): void {
  const { state, cfg } = turn;
  const { rankBonus = 0, element, upgraded } = more;
  const rank = Math.min(state.act + rankBonus, cfg.loot.maxRank);
  const { choices } = makeOffer(state, { kind, rank, count, purpose: `room ${state.map.player}`, element, upgraded }, cfg);
  if (count === 1) for (const loot of choices) giveLoot(turn, loot);
  else if (choices.length > 0) state.moreOffers.push({ choices, refuseGold: 0 });
}

/** One attack of this act's boss that the player does not know. Nothing if all are known. */
export function learnPattern(turn: Turn): void {
  const { state, events, cfg } = turn;
  const boss = currentBoss(state);
  const unknown = Object.keys(bossDef(cfg, boss).patterns).map((name) => patternKey(boss, name)).filter((key) => !state.learned.includes(key));
  if (unknown.length === 0) return;
  const pattern = roomRng(turn, 'pattern').pick(unknown);
  state.learned.push(pattern);
  events.push({ type: 'patternLearned', pattern });
}

/** One that the player does not have. Nothing if all are held. */
export function randomCurse(turn: Turn): void {
  const free = CURSES.filter((curse) => !turn.state.curses.includes(curse));
  if (free.length > 0) gainCurse(turn, roomRng(turn, 'curse').pick(free));
}

/** A random skill of another element, as good as the one that is copied. */
function copyOf(turn: Turn, { id, upgraded }: OwnedSkill): OwnedSkill | null {
  const { state, cfg } = turn;
  const others = available(cfg, 'skills', SKILLS)
    .filter((one) => entry(cfg.skills, one).element !== entry(cfg.skills, id).element && !state.gear.skills.some((held) => held.id === one));
  return others.length > 0 ? { id: roomRng(turn, 'copy').pick(others), upgraded } : null;
}

/** Rules of events. "index" is what the player chose for it. */
const ACTS: Record<string, (turn: Turn, index: number | undefined, healing: boolean) => Refusal | null> = {
  giveItem({ state, events, cfg }, index, healing) {
    const { items } = state.gear;
    const item = items[index ?? -1];
    if (!item) return 'noItem';
    if (healing && !entry(cfg.items, item).healing) return 'requirement';
    items.splice(index!, 1);
    events.push({ type: 'gaveUp', loot: { kind: 'item', item } });
    return null;
  },
  copySkill(turn, index) {
    const skill = turn.state.gear.skills[index ?? -1];
    if (!skill) return 'noSuchThing';
    const copy = copyOf(turn, skill);
    if (copy) giveLoot(turn, { kind: 'skill', skill: copy });
    return null;
  },
  bladeOfAct(turn) {
    const rng = roomRng(turn, 'blade');
    const trait = rng.pick(TRAITS.filter((id) => turn.cfg.weapons.traits[id]));
    giveLoot(turn, { kind: 'weapon', weapon: { style: 'blade', element: rng.pick(ELEMENTS), rank: Math.min(turn.state.act, turn.cfg.loot.maxRank), trait } });
    return null;
  },
};

/** What a rule of an event is called, for checks. */
export const EVENT_RULES = Object.keys(ACTS);

/**
 * Does them in order. A fight stops there: the others follow when it is won.
 * Returns a refusal if the player chose nothing that fits, and then the action must be refused as a whole.
 */
export function runRoomEffects(turn: Turn, effects: Effect[], index?: number, healing = false): Refusal | 'fight' | null {
  const { state, cfg } = turn;
  const { map } = state;
  for (const effect of effects) {
    if (applyResourceEffect(turn, effect)) continue;
    switch (effect.do) {
      case 'shard': takeShards(turn, roomRng(turn, 'shard').pick(ELEMENTS), effect.amount); break;
      case 'curse': randomCurse(turn); break;
      case 'removeCurse': if (state.curses[0]) removeCurse(turn, state.curses[0]); break;
      case 'offer': offerHere(turn, effect.kind, effect.count, effect); break;
      case 'learnPattern': learnPattern(turn); break;
      case 'fight': {
        const ground = map.ground[map.player] ?? null;
        const enemies = enemiesFor(state, { place: effect.enemies === 'elite' ? 'eliteRoom' : 'event', cell: map.player, ground }, cfg);
        Object.assign(map.rooms[map.player]!, { safe: false, enemies });
        startFight(turn, enemies, ground, 'event');
        return 'fight';
      }
      case 'rule': {
        const refusal = ACTS[effect.rule]!(turn, index, healing);
        if (refusal) return refusal;
        break;
      }
      default: throw new Error(`The effect "${effect.do}" does not work in a room`);
    }
  }
  return null;
}
