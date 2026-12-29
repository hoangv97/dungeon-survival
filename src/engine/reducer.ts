import { handleCombat } from './handlers/combat.ts';
import { handleGear } from './handlers/gear.ts';
import { handleMap } from './handlers/map.ts';
import { handleRooms } from './handlers/rooms.ts';
import { handleRun, startRun } from './handlers/run.ts';
import type { Action, Config, GameEvent, GameState, Refusal, Turn } from './types.ts';

export type Result<State extends GameState | null = GameState> =
  | { state: State; events: GameEvent[]; refusal?: undefined }
  /** The state is the same as before. */
  | { state: State; events: []; refusal: Refusal };

function handle(turn: Turn, action: Action): Refusal | null {
  switch (action.type) {
    case 'openDoor': case 'redraw': case 'placeRoom':
      return handleMap(turn, action);
    case 'startRun': case 'enterRoom': case 'faceBoss': case 'keepExploring': case 'setDefence':
      return handleRun(turn, action);
    case 'attack': case 'skill': case 'technique': case 'finale': case 'reap': case 'shoot': case 'swapWeapon':
    case 'breakShard': case 'useItem': case 'defend': case 'flee':
      return handleCombat(turn, action);
    case 'chooseOffer': case 'refuseOffer': case 'replaceGear': case 'wearCharm': case 'useItemOnMap':
      return handleGear(turn, action);
    case 'useRoom': case 'chooseEvent': case 'buy': case 'sell': case 'bet':
      return handleRooms(turn, action);
  }
}

/** The only way to change a run. The given state is never changed. cfg is the config of the run: see configFor. */
export function applyAction(state: GameState, action: Action, cfg: Config): Result;
export function applyAction(state: GameState | null, action: Action, cfg: Config): Result<GameState | null>;
export function applyAction(state: GameState | null, action: Action, cfg: Config): Result<GameState | null> {
  if (action.type === 'startRun') {
    const started = startRun(action, cfg);
    return typeof started === 'string' ? { state, events: [], refusal: started } : started;
  }
  if (!state) return { state, events: [], refusal: 'noRun' };
  const turn: Turn = { state: structuredClone(state), events: [], cfg };
  const refusal = handle(turn, action);
  return refusal ? { state, events: [], refusal } : { state: turn.state, events: turn.events };
}
