import { markUsed } from '../rooms/applyRoom.ts';
import { chooseEvent } from '../rooms/events.ts';
import { buy, sell } from '../rooms/shop.ts';
import { bet, useRoom } from '../rooms/useRoom.ts';
import { onMap, settleMap } from '../run/settle.ts';
import type { Refusal, RoomAction, Turn } from '../types.ts';

function handle(turn: Turn, action: RoomAction): Refusal | null {
  switch (action.type) {
    case 'useRoom': return useRoom(turn, action);
    case 'chooseEvent': {
      const result = chooseEvent(turn, action.choice, action.index);
      if (result === null) markUsed(turn);
      return result === 'fight' ? null : result;
    }
    case 'buy': return buy(turn, action.stock);
    case 'sell': return sell(turn, action.kind, action.index);
    case 'bet': return bet(turn, action.gold);
  }
}

/** Changes turn.state, or returns why the action is not possible. */
export function handleRooms(turn: Turn, action: RoomAction): Refusal | null {
  const { state } = turn;
  const notNow = onMap(state);
  if (notNow) return notNow;
  if (!state.map.rooms[state.map.player]!.safe) return 'notSafe';
  const refusal = handle(turn, action);
  if (!refusal) settleMap(turn);
  return refusal;
}
