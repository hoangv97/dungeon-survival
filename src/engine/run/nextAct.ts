/** The next act begins on the same map: other finds, a new countdown, another boss, and stronger enemies. */
import { BOSSES } from '../ids.ts';
import { available } from '../lookup.ts';
import { growMap } from '../map/createMap.ts';
import { rngFor } from '../rng.ts';
import type { BossId, Config, GameState, Turn } from '../types.ts';
import { countdownOf } from './newRun.ts';

/** Every boss comes once before any comes again, and never the same one twice in a row. */
function nextBoss({ seed, act, bosses }: GameState, cfg: Config): BossId {
  const all = available(cfg, 'bosses', BOSSES);
  const round = bosses.slice(Math.floor(bosses.length / all.length) * all.length);
  const left = all.filter((id) => !round.includes(id));
  const others = left.filter((id) => id !== bosses.at(-1));
  return rngFor(seed, act, 'next boss').pick(others.length > 0 ? others : left);
}

export function nextAct({ state, events, cfg }: Turn): void {
  const { map } = state;
  state.act += 1;
  if (state.bosses.length < state.act) state.bosses.push(nextBoss(state, cfg));
  state.countdown = countdownOf(state, cfg);
  state.thisAct = { purchases: 0, counterOffered: false, used: [] };
  for (const room of Object.values(map.rooms)) {
    // Built, but the boss was met somewhere else.
    if (room.room === 'bossRoom' && !room.entered) Object.assign(room, { room: 'nave', safe: true });
    room.enemies = room.enemies.map(({ hp: _, ...enemy }) => ({ ...enemy, rank: enemy.rank + 1 }));
  }
  growMap(state, cfg);
  events.push({ type: 'actStarted', act: state.act });
}
