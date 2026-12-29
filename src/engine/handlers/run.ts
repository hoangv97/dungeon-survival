import { bossComes } from '../run/boss.ts';
import { enterRoom } from '../run/enterRoom.ts';
import { newRun } from '../run/newRun.ts';
import { onMap } from '../run/settle.ts';
import { rewardForBoss } from '../run/afterFight.ts';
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

/** The run is won, but the player wants to see how far they get. */
function keepExploring(turn: Turn): Refusal | null {
  if (turn.state.phase !== 'won') return 'wrongPhase';
  rewardForBoss(turn);
  return null;
}

/** Changes turn.state, or returns why the action is not possible. */
export function handleRun(turn: Turn, action: RunAction): Refusal | null {
  switch (action.type) {
    case 'enterRoom': return enterRoom(turn, action.cell);
    case 'faceBoss': return faceBoss(turn);
    case 'keepExploring': return keepExploring(turn);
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
