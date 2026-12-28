import { change } from '../effects.ts';
import { doorKey, doorStatus, neighbor } from '../grid.ts';
import type { Dir } from '../grid.ts';
import { drawAt, drawCards } from '../map/draw.ts';
import { buildRoom } from '../map/place.ts';
import { onMap, settleMap } from '../run/settle.ts';
import type { Config, GameState, MapAction, Refusal, Turn } from '../types.ts';

/** Only doors of the current room can be opened, and only once it is safe. */
function whyNot(state: GameState, dir: Dir): Refusal | null {
  const { map } = state;
  const notNow = onMap(state);
  if (notNow) return notNow;
  const here = map.rooms[map.player]!;
  if (!here.safe) return 'notSafe';
  if (!here.doors.includes(dir)) return 'noDoor';
  const status = doorStatus(map, map.player, dir);
  return status === 'unopened' ? null : status === 'open' ? 'used' : 'blocked';
}

/** Energy for the next redraw of a door. */
export const redrawPrice = (redraws: number, { map }: Config): number => map.redraw[Math.min(redraws, map.redraw.length - 1)]!;

/** Changes turn.state, or returns why the action is not possible. */
export function handleMap(turn: Turn, action: MapAction): Refusal | null {
  const { state, events, cfg } = turn;
  const { map } = state;
  const { dir } = action;
  const refusal = whyNot(state, dir);
  if (refusal) return refusal;
  const cell = map.player;
  const door = doorKey(cell, dir);
  const drawn = drawAt(state, door);

  switch (action.type) {
    case 'openDoor':
      if (drawn) return 'used';
      map.draws[door] = { cards: drawCards(state, cell, dir, 0, cfg), redraws: 0 };
      events.push({ type: 'cardsDrawn', cell, dir });
      break;
    case 'redraw': {
      if (!drawn || state.countdown <= 0) return 'noSuchThing';
      const price = redrawPrice(drawn.redraws, cfg);
      if (state.energy < price) return 'noEnergy';
      change(turn, 'energy', -price);
      const redraws = drawn.redraws + 1;
      map.draws[door] = { cards: drawCards(state, cell, dir, redraws, cfg), redraws };
      events.push({ type: 'cardsDrawn', cell, dir });
      break;
    }
    case 'placeRoom': {
      const card = drawn?.cards[action.card];
      if (!card) return 'noSuchThing';
      buildRoom(turn, neighbor(cell, dir), card);
      break;
    }
  }
  settleMap(turn);
  return null;
}
