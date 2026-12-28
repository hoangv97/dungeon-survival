import { bossComes } from '../run/boss.ts';
import { enterRoom } from '../run/enterRoom.ts';
import { countdownOf, newRun } from '../run/newRun.ts';
import { actIsOver, onMap } from '../run/settle.ts';
import { createMap } from '../map/createMap.ts';
import type { Config, GameEvent, GameState, Refusal, RunAction, Turn } from '../types.ts';

/** At 0 energy the player may call the boss, also when something could still give energy. */
function faceBoss(turn: Turn): Refusal | null {
  const { state, cfg } = turn;
  const notNow = onMap(state);
  if (notNow) return notNow;
  if (state.energy >= cfg.run.energy.enter) return 'wrongPhase';
  bossComes(turn, true);
  return null;
}

function continueToNextAct({ state, events, cfg }: Turn): Refusal | null {
  if (state.phase !== 'map' || !actIsOver(state)) return 'wrongPhase';
  state.act += 1;
  state.countdown = countdownOf(state, cfg);
  state.ambushMarks = 0;
  state.thisAct = { purchases: 0, counterOffered: false, used: [] };
  state.map = createMap(state, cfg);
  events.push({ type: 'actStarted', act: state.act });
  return null;
}

/** Changes turn.state, or returns why the action is not possible. */
export function handleRun(turn: Turn, action: RunAction): Refusal | null {
  switch (action.type) {
    case 'enterRoom': return enterRoom(turn, action.cell);
    case 'faceBoss': return faceBoss(turn);
    case 'continueToNextAct': return continueToNextAct(turn);
    case 'setDefence':
      if (turn.state.phase === 'fight') return 'onlyOnMap';
      turn.state.defence = action.defence;
      return null;
    // Handled by startRun, because it needs no state.
    case 'startRun': return 'wrongPhase';
  }
}

/** Starting a run is the only action without a state. */
export const startRun = (action: Extract<RunAction, { type: 'startRun' }>, cfg: Config): { state: GameState; events: GameEvent[] } | Refusal => {
  const state = newRun(action, cfg);
  return { state, events: [{ type: 'runStarted' }, { type: 'actStarted', act: state.act }] };
};
