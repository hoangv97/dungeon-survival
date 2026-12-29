import { describe, expect, it } from 'vitest';
import { FIXTURES } from '../../../fixtures/index.ts';
import { BOSSES, CHARMS, CURSES, ITEMS, SKILLS, TROPHIES } from '../../../src/engine/ids.ts';
import type { GameState, Loot } from '../../../src/engine/types.ts';
import { problemsInState } from '../../../src/engine/validate.ts';
import { apart, KEYS } from '../../../src/store/storage.ts';
import { createStore } from '../../../src/store/store.ts';
import { callBoss, curse, give, jumpToAct, setResource, weakenEnemies } from '../../../src/ui/playtest/cheats.ts';
import type { Cheat } from '../../../src/ui/playtest/cheats.ts';
import { playtestStore, readChanges } from '../../../src/ui/playtest/Playtest.tsx';
import { memory } from '../../full/fullRuns.ts';
import { cfgs } from '../../map/tools.ts';

const cfg = cfgs.normal;
const good = (result: Cheat): GameState => {
  expect(problemsInState(result!.state, cfg)).toEqual([]);
  return result!.state;
};

describe('the playtest panel', () => {
  it('jumps to every act and calls every boss', () => {
    for (const act of [2, 3, 4]) for (const make of [FIXTURES.explored, FIXTURES.fightTurn, FIXTURES.loot]) {
      const state = good(jumpToAct(make(), cfg, act));
      expect(state).toMatchObject({ act, phase: 'map', fight: null });
      for (const boss of BOSSES) {
        const fight = good(callBoss(state, cfg, boss));
        expect(fight).toMatchObject({ phase: 'fight', fight: { reason: 'boss', enemies: [{ id: boss }] } });
        expect(good(weakenEnemies(fight, cfg)).fight!.enemies[0]!.hp).toBe(1);
      }
    }
    // The map cannot shrink again.
    expect(jumpToAct(FIXTURES.act2(), cfg, 1)).toBeNull();
    expect(callBoss(FIXTURES.fightTurn(), cfg, 'furnaceKing')).toBeNull();
  });

  it('gives everything, but nothing unique twice', () => {
    const all: Loot[] = [
      ...SKILLS.map((id): Loot => ({ kind: 'skill', skill: { id, upgraded: false } })), ...ITEMS.map((item): Loot => ({ kind: 'item', item })), ...TROPHIES.map((trophy): Loot => ({ kind: 'trophy', trophy })),
      ...CHARMS.map((id): Loot => ({ kind: 'charm', charm: { id, worn: false, wins: 0, mastered: false, better: false, ...(id === 'wardingSigil' && { element: 'fire' }) } })),
      { kind: 'weapon', weapon: { style: 'bow', element: 'dark', rank: 2, trait: 'heavy' } }, { kind: 'shard', element: 'ice' },
    ];
    for (const loot of all) { const once = give(FIXTURES.newRun(), cfg, loot); if (once) good(once); else expect(loot).toEqual({ kind: 'skill', skill: FIXTURES.newRun().gear.skills[0] }); }
    const trophy: Loot = { kind: 'trophy', trophy: 'redPact' };
    expect(give(good(give(FIXTURES.newRun(), cfg, trophy)), cfg, trophy)).toBeNull();
    for (const id of CURSES) expect(good(curse(FIXTURES.newRun(), cfg, id)).curses).toEqual([id]);
  });

  it('keeps resources inside their limits, and calls the boss at 0 energy', () => {
    expect(good(setResource(FIXTURES.explored(), cfg, 'hp', -5)).hp).toBe(1);
    expect(good(setResource(FIXTURES.explored(), cfg, 'mp', 99)).mp).toBe(cfg.run.mp.max);
    expect(good(setResource(FIXTURES.explored(), cfg, 'gold', 500)).gold).toBe(500);
    expect(good(setResource({ ...FIXTURES.stuck(), energy: 5 }, cfg, 'energy', 0)).fight!.reason).toBe('stuck');
  });

  it('uses other numbers at once and in the next runs, saved apart from the real game', () => {
    const storage = memory();
    const real = createStore({ storage });
    real.send({ type: 'startRun', seed: 'real', hero: 'duelist', difficulty: 'normal', defence: 'normal', learned: [] });
    const saved = storage.getItem(KEYS.run);

    const own = apart(storage, 'playtest');
    const store = playtestStore(own);
    expect(store.get().state).toBeNull();
    store.setChanges({ 'run.energy.start': 7, 'run.nothing': 3 });
    store.send({ type: 'startRun', seed: 'test', hero: 'weaver', difficulty: 'hard', defence: 'normal', learned: [] });
    expect(store.get().state!.energy).toBe(7);
    store.setChanges({ 'run.energy.enter': 2 });
    expect(store.get().cfg.run.energy.enter).toBe(2);
    expect(store.get().cfg.run.energy.start).toBe(cfgs.hard.run.energy.start);

    expect(storage.getItem(KEYS.run)).toBe(saved);
    expect(createStore({ storage }).get().changes).toEqual({});
    own.setItem(KEYS.changes, JSON.stringify({ 'run.energy.enter': 3 }));
    expect(playtestStore(own).get().cfg.run.energy.enter).toBe(3);
  });

  it('reads only paths with numbers', () => {
    expect(readChanges({ a: 1, b: '2', c: null, d: Infinity })).toEqual({ a: 1 });
    expect(readChanges(['x'])).toEqual({});
    expect(readChanges(null)).toEqual({});
  });
});
