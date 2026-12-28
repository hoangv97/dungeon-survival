/** Playing on without a copy of the state for every action. The engine does the same, only slower and safer. */
import { handleCombat } from '../src/engine/handlers/combat.ts';
import { handleGear } from '../src/engine/handlers/gear.ts';
import { handleMap } from '../src/engine/handlers/map.ts';
import { handleRooms } from '../src/engine/handlers/rooms.ts';
import { handleRun } from '../src/engine/handlers/run.ts';
import type { Action, Refusal, Turn } from '../src/engine/types.ts';

/** Changes turn.state and adds to turn.events. After a refusal the state may be broken, so only use it for allowed actions. */
export function step(turn: Turn, action: Action): Refusal | null {
  switch (action.type) {
    case 'openDoor': case 'redraw': case 'placeRoom': return handleMap(turn, action);
    case 'startRun': case 'enterRoom': case 'faceBoss': case 'continueToNextAct': case 'setDefence': return handleRun(turn, action);
    case 'chooseOffer': case 'refuseOffer': case 'replaceGear': case 'wearCharm': case 'useItemOnMap': return handleGear(turn, action);
    case 'useRoom': case 'chooseEvent': case 'buy': case 'sell': case 'bet': return handleRooms(turn, action);
    default: return handleCombat(turn, action);
  }
}
