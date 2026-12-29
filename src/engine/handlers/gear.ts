import { bonus } from '../combat/hooks.ts';
import { scaled } from '../combat/effects.ts';
import { applyResourceEffect, change } from '../effects.ts';
import { wearCharm } from '../gear/charms.ts';
import { giveLoot, putAway } from '../gear/offers.ts';
import { entry } from '../lookup.ts';
import { goTo } from '../run/enterRoom.ts';
import { onMap, settleMap } from '../run/settle.ts';
import type { CellKey, GearAction, Loot, Refusal, Turn, Weapon } from '../types.ts';

function chooseOffer(turn: Turn, choice: number): Refusal | null {
  const { state } = turn;
  if (!state.offer || state.replacing) return 'wrongPhase';
  const loot = state.offer.choices[choice];
  if (!loot) return 'noSuchThing';
  state.offer = null;
  giveLoot(turn, loot);
  return null;
}

function refuseOffer(turn: Turn): Refusal | null {
  const { state } = turn;
  if (!state.offer || state.replacing) return 'wrongPhase';
  change(turn, 'gold', state.offer.refuseGold);
  state.offer = null;
  return null;
}

/** The new weapon takes the place of the old one, also in hand. */
function swapFor({ state }: Turn, weapon: Weapon, index: number): Loot | null {
  const old = state.gear.weapons[index];
  if (!old) return null;
  state.gear.weapons[index] = weapon;
  return { kind: 'weapon', weapon: old };
}

/** Takes the old thing out of its list, and says what it was. */
function takeOut({ state }: Turn, kind: Exclude<Loot['kind'], 'weapon'>, index: number): Loot | null {
  const { gear, shards } = state;
  switch (kind) {
    case 'skill': { const [skill] = gear.skills.splice(index, 1); return skill ? { kind, skill } : null; }
    case 'item': { const [item] = gear.items.splice(index, 1); return item ? { kind, item } : null; }
    case 'shard': { const [element] = shards.splice(index, 1); return element ? { kind, element } : null; }
    // Charms and trophies always fit.
    case 'charm': case 'trophy': return null;
  }
}

function replaceGear(turn: Turn, giveUp?: number): Refusal | null {
  const { state, events } = turn;
  const loot = state.replacing;
  if (!loot) return 'wrongPhase';
  if (giveUp === undefined) events.push({ type: 'gaveUp', loot });
  else {
    const old = giveUp < 0 ? null : loot.kind === 'weapon' ? swapFor(turn, loot.weapon, giveUp) : takeOut(turn, loot.kind, giveUp);
    if (!old) return 'noSuchThing';
    events.push({ type: 'gaveUp', loot: old });
    if (loot.kind !== 'weapon') putAway(turn, loot);
    if (loot.kind !== 'shard') events.push({ type: 'gained', loot });
  }
  state.replacing = null;
  return null;
}

function useItemOnMap(turn: Turn, index: number, cell?: CellKey): Refusal | null {
  const { state, events, cfg } = turn;
  if (state.phase === 'fight') return 'onlyOnMap';
  if (state.phase !== 'map' && state.phase !== 'room') return 'wrongPhase';
  const id = state.gear.items[index];
  if (!id) return 'noItem';
  const { when, effects } = entry(cfg.items, id);
  if (when === 'fight') return 'onlyInFight';
  state.gear.items.splice(index, 1);
  events.push({ type: 'itemUsed', item: id });
  for (const effect of scaled(effects, 1 + bonus(state, cfg, 'strongerItems')) ?? effects) {
    if (effect.do === 'rule' && effect.rule === 'goBack') {
      const refusal = goBack(turn, cell);
      if (refusal) return refusal;
    } else if (!applyResourceEffect(turn, effect)) throw new Error(`The effect "${effect.do}" does not work on the map`);
  }
  return null;
}

/** Chalk of Return: to any safe room that was visited, as if entering it. */
function goBack(turn: Turn, cell?: CellKey): Refusal | null {
  const { state } = turn;
  const { map } = state;
  const notNow = onMap(state);
  if (notNow) return notNow;
  const room = cell === undefined ? undefined : map.rooms[cell];
  if (cell === undefined || !room || !room.entered || cell === map.player) return 'notHere';
  if (!room.safe) return 'notSafe';
  return goTo(turn, [cell]);
}

function handle(turn: Turn, action: GearAction): Refusal | null {
  switch (action.type) {
    case 'chooseOffer': return chooseOffer(turn, action.choice);
    case 'refuseOffer': return refuseOffer(turn);
    case 'replaceGear': return replaceGear(turn, action.giveUp);
    case 'wearCharm': return wearCharm(turn, action.charm, action.worn);
    case 'useItemOnMap': return useItemOnMap(turn, action.item, action.cell);
  }
}

/** Changes turn.state, or returns why the action is not possible. */
export function handleGear(turn: Turn, action: GearAction): Refusal | null {
  const refusal = handle(turn, action);
  if (!refusal) settleMap(turn);
  return refusal;
}
