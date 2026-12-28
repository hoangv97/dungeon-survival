/** Fights with random choices. Split over 4 files, which run at the same time. */
import { expect } from 'vitest';
import { config, configFor } from '../../config/index.ts';
import { living } from '../../src/engine/combat/clock.ts';
import { startFight } from '../../src/engine/combat/startFight.ts';
import { CHARMS, CURSES, DEFENCE_MODES, DIFFICULTIES, ELEMENTS, HEROES, TRAITS, TROPHIES, WEAPON_STYLES } from '../../src/engine/ids.ts';
import { isBoss } from '../../src/engine/lookup.ts';
import { applyAction } from '../../src/engine/reducer.ts';
import { rngFor } from '../../src/engine/rng.ts';
import type { Rng } from '../../src/engine/rng.ts';
import { newRun } from '../../src/engine/run/newRun.ts';
import type { Action, FighterId, GameState, ItemId, SkillId } from '../../src/engine/types.ts';
import { problemsInState } from '../../src/engine/validate.ts';

const configs = { easy: configFor('easy'), normal: configFor('normal'), hard: configFor('hard') };
const skills = Object.keys(config.skills) as SkillId[];
const items = (Object.keys(config.items) as ItemId[]).filter((id) => config.items[id]!.when !== 'map');
export const fighters = [...Object.keys(config.enemies), ...Object.keys(config.bosses)] as FighterId[];

const different = <Id,>(rng: Rng, ids: readonly Id[], count: number): Id[] => {
  const left = [...ids];
  return Array.from({ length: count }, () => left.splice(rng.int(0, left.length - 1), 1)[0]!);
};

function randomFight(rng: Rng, seed: string): { state: GameState; cfg: typeof config } {
  const difficulty = rng.pick(DIFFICULTIES);
  const cfg = configs[difficulty];
  const state = newRun({ seed, hero: rng.pick(HEROES), difficulty, defence: rng.pick(DEFENCE_MODES), learned: [] }, cfg);
  state.act = rng.int(1, 3);
  state.gear.weapons = [0, 1].map(() => ({ style: rng.pick(WEAPON_STYLES), element: rng.pick(ELEMENTS), rank: rng.int(1, 4), trait: rng.pick(TRAITS) }));
  state.gear.skills = different(rng, skills, 4).map((id) => ({ id, upgraded: rng.next() < 0.3 }));
  state.gear.items = Array.from({ length: 3 }, () => rng.pick(items));
  state.shards = Array.from({ length: 5 }, () => rng.pick(ELEMENTS));
  state.gear.charms = different(rng, CHARMS, 5).map((id, i) => ({
    id, worn: i < 3, wins: i < 3 ? rng.int(0, 3) : 4, mastered: i >= 3, better: rng.next() < 0.3, ...(id === 'wardingSigil' && { element: rng.pick(ELEMENTS) }),
  }));
  state.gear.trophies = different(rng, TROPHIES, rng.int(0, 2));
  state.curses = different(rng, CURSES, rng.int(0, 1));
  state.gauge = rng.int(0, 100);
  const id = rng.pick(fighters);
  const count = isBoss(id) ? 1 : rng.int(1, 3);
  const spawns = Array.from({ length: count }, () => ({ id, element: rng.pick(ELEMENTS), rank: state.act, hpTimes: 1 }));
  startFight({ state, events: [], cfg }, spawns, rng.next() < 0.5 ? { kind: 'element', element: rng.pick(ELEMENTS) } : null, isBoss(id) ? 'boss' : 'room');
  return { state, cfg };
}

export function randomAction(state: GameState, rng: Rng): Action {
  const { combo } = state.fight!;
  if (combo) return { type: 'defend', hit: combo.next, answer: rng.pick(['dodge', 'parry', 'guard', 'none']), result: rng.pick(['perfect', 'good', 'miss']) };
  const target = rng.pick(living(state.fight!)).key;
  return rng.pick<Action>([
    { type: 'attack', target }, { type: 'skill', skill: rng.int(0, 3), target, payHp: rng.next() < 0.2 }, { type: 'skill', skill: rng.int(0, 3), target },
    { type: 'finale', target }, { type: 'reap', target }, { type: 'shoot', target, weakPoint: rng.next() < 0.5 },
    { type: 'swapWeapon', weapon: rng.int(0, 1) }, { type: 'breakShard', shard: rng.int(0, 4) }, { type: 'useItem', item: rng.int(0, 2), target },
    ...(rng.next() < 0.05 ? [{ type: 'flee', pay: rng.pick(['gold', 'energy'] as const) } as const] : []),
  ]);
}

/** All parts together are 10,000 fights. */
export function playRandomFights(part: number, count = 2_500): void {
  const ends = { over: 0, lost: 0 };
  for (let i = 0; i < count; i++) {
    const name = `${part}/${i}`;
    const rng = rngFor('random fights', name);
    let { state, cfg } = randomFight(rng, name);
    let steps = 0;
    while (state.phase === 'fight') {
      if (++steps > 3_000) throw new Error(`Fight ${name} does not end`);
      const result = applyAction(state, randomAction(state, rng), cfg);
      if (result.refusal) continue;
      state = result.state;
      const problems = problemsInState(state, cfg);
      if (problems.length > 0) throw new Error(`Fight ${name}: ${problems.join(', ')}`);
    }
    ends[state.phase === 'lost' ? 'lost' : 'over'] += 1;
  }
  expect(ends.over + ends.lost).toBe(count);
  // Both ends really happen.
  expect(Math.min(ends.over, ends.lost)).toBeGreaterThan(100);
}
