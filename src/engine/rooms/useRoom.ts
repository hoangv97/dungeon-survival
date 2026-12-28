/** Rooms where the player decides something, once (RULE.md section 7). */
import { change, removeCurse } from '../effects.ts';
import { counterElement } from '../gear/offers.ts';
import type { Refusal, RoomAction, RoomContent, Turn } from '../types.ts';
import { markUsed } from './applyRoom.ts';
import { offerHere, randomCurse, roomRng } from './effects.ts';

type Use = Extract<RoomAction, { type: 'useRoom' }>;

function upgradeSkill({ state, events }: Turn, index: number | undefined): Refusal | null {
  const skill = state.gear.skills[index ?? -1];
  if (!skill) return 'noSuchThing';
  if (skill.upgraded) return 'used';
  skill.upgraded = true;
  events.push({ type: 'skillUpgraded', skill: skill.id });
  return null;
}

/** The weapon takes the element of the shard. */
function forge({ state, events, cfg }: Turn, { index, shard }: Use): Refusal | null {
  const { shards } = cfg.roomEffects.elementForge;
  const weapon = state.gear.weapons[index ?? -1];
  if (!weapon) return 'noSuchThing';
  const element = state.shards[shard ?? -1];
  if (!element || state.shards.filter((one) => one === element).length < shards) return 'noShard';
  // It would change nothing.
  if (weapon.element === element) return 'requirement';
  for (let left = shards; left > 0; left--) state.shards.splice(state.shards.indexOf(element), 1);
  events.push({ type: 'shardsChanged', element, amount: -shards });
  weapon.element = element;
  return null;
}

function use(turn: Turn, action: Use): Refusal | null {
  const { state, cfg } = turn;
  const { emberRest, armory, skillShrine, charmReliquary, altarOfHaste, cursedThrone } = cfg.roomEffects;
  switch (state.map.rooms[state.map.player]!.room) {
    case 'emberRest':
      if (action.choice === 'upgrade') return upgradeSkill(turn, action.index);
      if (action.choice !== 'heal') return 'noSuchThing';
      change(turn, 'hp', emberRest.heal);
      return null;
    case 'quietChapel': {
      const curse = state.curses[action.index ?? -1];
      if (!curse) return 'noCurse';
      removeCurse(turn, curse);
      return null;
    }
    case 'armory': offerHere(turn, 'weapon', armory.choices, { element: counterElement(turn) }); return null;
    case 'skillShrine': offerHere(turn, 'skill', skillShrine.choices, { element: counterElement(turn) }); return null;
    case 'charmReliquary': offerHere(turn, 'charm', charmReliquary.choices); return null;
    case 'elementForge': return forge(turn, action);
    case 'altarOfHaste':
      change(turn, 'countdown', -altarOfHaste.countdown);
      offerHere(turn, 'charm', altarOfHaste.choices, altarOfHaste);
      return null;
    case 'cursedThrone':
      offerHere(turn, 'weapon', cursedThrone.choices, cursedThrone);
      randomCurse(turn);
      return null;
    default: return 'notHere';
  }
}

export function useRoom(turn: Turn, action: Use): Refusal | null {
  if (turn.state.map.rooms[turn.state.map.player]!.used) return 'used';
  const refusal = use(turn, action);
  if (!refusal) markUsed(turn);
  return refusal;
}

type Gambler = Extract<RoomContent, { kind: 'gambler' }>;

/** Chance to win each bet. The result of every bet is fixed, so reloading does not help. */
export function bet(turn: Turn, gold: number): Refusal | null {
  const { state, events, cfg } = turn;
  const { bets, tries, times, chance } = cfg.roomEffects.gambler;
  const { content } = state.map.rooms[state.map.player]!;
  if (content?.kind !== 'gambler') return 'notHere';
  const game: Gambler = content;
  if (game.bets >= tries) return 'used';
  if (!bets.includes(gold)) return 'noSuchThing';
  if (state.gold < gold) return 'noGold';
  change(turn, 'gold', -gold);
  const won = roomRng(turn, 'bet', game.bets).next() < chance;
  if (won) change(turn, 'gold', gold * times);
  Object.assign(game, { bets: game.bets + 1, lastWon: won });
  events.push({ type: 'betEnded', won });
  if (game.bets >= tries) markUsed(turn);
  return null;
}
