import { describe, expect, it, vi } from 'vitest';
import { configFor } from '../../config/index.ts';
import { FIXTURES } from '../../fixtures/index.ts';
import type { FixtureName } from '../../fixtures/index.ts';
import { seenState } from '../../src/engine/map/seenState.ts';
import { applyAction } from '../../src/engine/reducer.ts';
import { STATE_VERSION } from '../../src/engine/run/newRun.ts';
import type { Action, GameState } from '../../src/engine/types.ts';
import { loadRun, saveRun, upgrade } from '../../src/store/save.ts';
import { toSettings } from '../../src/store/settings.ts';
import { KEYS } from '../../src/store/storage.ts';
import type { SaveStorage } from '../../src/store/storage.ts';
import { createStore } from '../../src/store/store.ts';
import { DEFAULT_SETTINGS } from '../../src/store/types.ts';
import { TEXTS } from '../../config/text/index.ts';

class Memory implements SaveStorage {
  data = new Map<string, string>();
  full = false;
  getItem = (key: string) => this.data.get(key) ?? null;
  setItem = (key: string, value: string) => {
    if (this.full) throw new Error('full');
    this.data.set(key, value);
  };
  removeItem = (key: string) => void this.data.delete(key);
}
const start: Action = { type: 'startRun', seed: 's', hero: 'duelist', difficulty: 'normal', defence: 'normal', learned: [] };
const names = Object.keys(FIXTURES) as FixtureName[];
/** A store that goes on from a saved sample state. */
const storeWith = (state: GameState, storage = new Memory()) => {
  saveRun(storage, state);
  return { store: createStore({ storage }), storage };
};
/** The next attack ends the run. */
const dying = () => {
  const state = FIXTURES.fightCombo();
  state.hp = 1;
  state.fight!.enemies.forEach((enemy) => { enemy.damage = 1000; });
  return state;
};
const miss = (store: ReturnType<typeof createStore>) => store.send({ type: 'defend', hit: store.get().state!.fight!.combo!.next, answer: 'none', result: 'miss' });

describe('saving the run', () => {
  it.each(names)('%s is the same after saving and loading', (name) => {
    const state = FIXTURES[name]();
    const storage = new Memory();
    expect(saveRun(storage, state)).toBe(true);
    expect(loadRun(storage)).toEqual(state.phase === 'lost' ? { kind: 'none' } : { kind: 'ok', state });
  });

  it('happens after every action, and the run goes on after a reload', () => {
    const storage = new Memory();
    const store = createStore({ storage });
    expect(store.get().state).toBeNull();
    expect(store.send(start)).toBeNull();
    expect(createStore({ storage }).get().state).toEqual(store.get().state);
    expect(store.send({ type: 'openDoor', dir: 0 })).toBeNull();
    expect(store.send({ type: 'placeRoom', dir: 0, card: 0 })).toBeNull();
    const cell = Object.keys(store.get().state!.map.rooms).find((one) => store.send({ type: 'enterRoom', cell: one }) === null)!;
    expect(store.get().state!.map.player).toBe(cell);
    expect(createStore({ storage }).get().state).toEqual(store.get().state);
  });

  it('keeps each answered hit of a combo', () => {
    const { store, storage } = storeWith(FIXTURES.fightCombo());
    const { next } = store.get().state!.fight!.combo!;
    store.send({ type: 'defend', hit: next, answer: 'dodge', result: 'good' });
    const { state } = createStore({ storage }).get();
    expect(state!.fight).toEqual(store.get().state!.fight);
  });

  it('gives the same result when an action is repeated after a reload', () => {
    const state = FIXTURES.explored();
    const run = () => {
      const { store } = storeWith(structuredClone(state));
      for (const dir of [0, 1, 2, 3] as const) store.send({ type: 'openDoor', dir });
      return store.get().state!.map.draws;
    };
    expect(run()).toEqual(run());
  });

  it('uses the numbers of the difficulty of the run', () => {
    const { store, storage } = storeWith({ ...FIXTURES.newRun(), difficulty: 'hard' });
    expect(store.get().cfg).toEqual(configFor('hard'));
    expect(createStore({ storage }).get().cfg.run.energy.start).toBe(configFor('hard').run.energy.start);
  });

  it('changes nothing after a refused action', () => {
    const { store, storage } = storeWith(FIXTURES.newRun());
    const before = [store.get(), storage.getItem(KEYS.run)];
    const listener = vi.fn();
    store.subscribe(listener);
    expect(store.send({ type: 'attack', target: 0 })).toBe('onlyInFight');
    expect([store.get(), storage.getItem(KEYS.run)]).toEqual(before);
    expect(listener).not.toHaveBeenCalled();
  });

  it('removes a finished run, but still shows its end. The Compendium stays', () => {
    const { store, storage } = storeWith(dying());
    miss(store);
    expect(store.get().state!.phase).toBe('lost');
    expect(storage.getItem(KEYS.run)).toBeNull();
    const again = createStore({ storage }).get();
    expect(again.state).toBeNull();
    expect(again.compendium).toEqual(store.get().compendium);
    expect(again.compendium.found.skills!.length).toBeGreaterThan(0);
  });

  it('deletes a run only when asked, and nothing else with it', () => {
    const { store, storage } = storeWith(FIXTURES.explored());
    store.changeSettings({ largeText: true });
    store.deleteRun();
    expect(store.get()).toMatchObject({ state: null, settings: { largeText: true } });
    expect([...storage.data.keys()]).toEqual([KEYS.settings]);
  });

  it('is never touched by a sample state', () => {
    const sample = createStore({ start: FIXTURES.explored() });
    sample.changeSettings({ language: 'vi' });
    expect(sample.get()).toMatchObject({ cannotSave: false, settings: { language: 'vi' } });
  });
});

describe('damaged data', () => {
  const bad = ['', 'no json', 'null', '[]', '{}', '7', '{"version":1}', JSON.stringify({ ...FIXTURES.newRun(), version: STATE_VERSION + 1 }), JSON.stringify(FIXTURES.newRun()).slice(0, -20)];
  it.each(bad)('is kept as a backup, and a new run can start: %.30s', (text) => {
    const storage = new Memory();
    storage.data.set(KEYS.run, text);
    const store = createStore({ storage });
    expect(store.get()).toMatchObject({ state: null, unreadable: true });
    expect([storage.getItem(KEYS.unreadable), storage.getItem(KEYS.run)]).toEqual([text, null]);
    store.send(start);
    expect(store.get().unreadable).toBe(false);
    expect(createStore({ storage }).get().state!.seed).toBe('s');
    expect(storage.getItem(KEYS.unreadable)).toBe(text);
  });

  it('never crashes the game: every field of every sample state, broken in several ways', () => {
    const actions: Action[] = [
      { type: 'openDoor', dir: 1 }, { type: 'enterRoom', cell: '0,-1' }, { type: 'attack', target: 0 }, { type: 'chooseOffer', choice: 0 }, { type: 'buy', stock: 0 }, { type: 'chooseEvent', choice: 3 },
    ];
    let readable = 0;
    let unreadable = 0;
    for (const name of ['explored', 'fightCombo', 'bossHalf', 'loot', 'shop', 'event'] as const) {
      const text = JSON.stringify(FIXTURES[name]());
      const paths: string[][] = [];
      const walk = (value: unknown, path: string[]) => {
        if (path.length > 0) paths.push(path);
        if (typeof value === 'object' && value !== null && path.length < 3) for (const key of Object.keys(value).slice(0, 12)) walk((value as Record<string, unknown>)[key], [...path, key]);
      };
      walk(JSON.parse(text), []);
      for (const path of paths) for (const broken of [undefined, null, 'x', -1, {}, []]) {
        const state = JSON.parse(text);
        const last = path.at(-1)!;
        const parent = path.slice(0, -1).reduce((at, key) => at[key], state);
        if (broken === undefined) delete parent[last];
        else parent[last] = broken;
        const storage = new Memory();
        storage.data.set(KEYS.run, JSON.stringify(state));
        const loaded = loadRun(storage);
        if (loaded.kind !== 'ok') {
          unreadable += 1;
          continue;
        }
        readable += 1;
        const cfg = configFor(loaded.state.difficulty);
        const where = `${name}: ${path.join('.')} = ${JSON.stringify(broken)}`;
        expect(() => { seenState(loaded.state, cfg); for (const action of actions) applyAction(loaded.state, action, cfg); }, where).not.toThrow();
      }
    }
    expect(unreadable).toBeGreaterThan(readable);
  });

  it('keeps a run that is above a limit which was lowered later', () => {
    const { store } = storeWith({ ...FIXTURES.newRun(), energy: 99 });
    expect(store.get().state!.energy).toBe(99);
  });

  it('settings and the Compendium take only what fits', () => {
    expect(toSettings({ language: 'xx', defence: 'magic', delay: '1', sound: 'no', effectsVolume: 9, musicVolume: 0.2, largeText: true, hintsSeen: ['a', 3] }))
      .toEqual({ ...DEFAULT_SETTINGS, musicVolume: 0.2, largeText: true, hintsSeen: ['a'] });
    for (const wrong of ['x', '3', '[]', '{"found":7,"patterns":"x"}', '{"found":{"rooms":5,"cars":["a"]}}']) {
      const storage = new Memory();
      storage.data.set(KEYS.settings, wrong);
      storage.data.set(KEYS.compendium, wrong);
      expect(createStore({ storage }).get()).toMatchObject({ settings: DEFAULT_SETTINGS, compendium: { found: {}, patterns: [] } });
    }
  });
});

describe('upgrades', () => {
  it('turn the Guard Rooms of version 1 into Monster Rooms, and the run goes on', () => {
    const old = structuredClone(FIXTURES.explored()) as unknown as { version: number; map: { rooms: Record<string, Record<string, unknown>>; paths: unknown } };
    old.version = 1;
    const guards = [{ id: 'nightHound', element: 'ice', rank: 1, hpTimes: 0.7 }];
    // Beside the hero, so it can be entered.
    const [x, y] = (old.map as unknown as GameState['map']).player.split(',').map(Number);
    const cell = `${x! + 1},${y}`;
    old.map.rooms[cell] = { room: 'guardRoom', doors: [1, 3], entered: false, safe: false, used: false, path: 0, enemies: guards };
    old.map.paths = [{ cells: [cell, cell], bonus: 'gold', done: false }];
    const storage = new Memory();
    storage.setItem(KEYS.run, JSON.stringify(old));
    const store = createStore({ storage });
    expect(store.get().state!.map.rooms[cell]).toEqual({ room: 'monsterRoom', doors: [1, 3], entered: false, safe: false, used: false, enemies: guards, act: 1 });
    expect(store.get().state!.map).not.toHaveProperty('paths');
    expect(store.send({ type: 'enterRoom', cell })).toBeNull();
    expect(store.get().state!.phase).toBe('fight');
  });

  /** As version 2 saved it: with marks for ambushes, and without the center or the act of rooms. */
  const version2 = (state: GameState, more: object = {}) => {
    const { center: _, ...map } = structuredClone(state.map);
    const rooms = Object.fromEntries(Object.entries(map.rooms).map(([cell, { act: __, ...room }]) => [cell, room]));
    const storage = new Memory();
    storage.setItem(KEYS.run, JSON.stringify({ ...state, version: 2, ambushMarks: 2, map: { ...map, rooms }, ...more }));
    return createStore({ storage }).get().state!;
  };

  it('take the ambushes out of version 2, and count its rooms for the act it was in', () => {
    const state = version2(FIXTURES.act2());
    expect(state).toMatchObject({ version: STATE_VERSION, act: 2, map: { center: '0,0' } });
    expect(state).not.toHaveProperty('ambushMarks');
    for (const { nest, act } of Object.values(state.map.rooms)) expect(act).toBe(nest === undefined ? 2 : undefined);
    const fight = FIXTURES.fightTurn();
    expect(version2(fight, { fight: { ...fight.fight, reason: 'ambush' } })).toMatchObject({ phase: 'fight', fight: { reason: 'room' } });
  });

  it('begin the next act for a run that was saved between two', () => {
    const state = FIXTURES.explored();
    state.stats.bossesBeaten = [state.bosses[0]!];
    expect(version2(state)).toMatchObject({ act: 2, phase: 'map', map: { center: state.map.player } });
  });

  it('round the marks of version 3 to whole stacks, in the middle of a fight', () => {
    const state = structuredClone(FIXTURES.fightTurn());
    const { charge: _, status: __, ...hero } = state.fight!.hero;
    const enemies = state.fight!.enemies.map(({ frozen: ___, blinded: ____, resists: _____, ...enemy }) => ({ ...enemy, mark: { element: 'fire', turns: 2, strength: 1.5, echoed: false } }));
    const storage = new Memory();
    storage.setItem(KEYS.run, JSON.stringify({ ...state, version: 3, fight: { ...state.fight, hero, enemies } }));
    const store = createStore({ storage });
    const { fight, phase } = store.get().state!;
    expect(phase).toBe('fight');
    expect(fight!.hero).toMatchObject({ charge: 0, status: null });
    expect(fight!.enemies[0]).toMatchObject({ mark: { element: 'fire', stacks: 2, turns: 2, stored: 0, stays: false }, frozen: false, blinded: false, resists: {} });
    expect(store.send({ type: 'attack', target: fight!.enemies[0]!.key })).toBeNull();

    storage.setItem(KEYS.run, JSON.stringify({ ...FIXTURES.explored(), version: 3 }));
    expect(createStore({ storage }).get().state).toMatchObject({ version: STATE_VERSION, phase: 'map' });
  });

  it('go from version to version', () => {
    const steps = { 1: (old: Record<string, unknown>) => ({ ...old, a: 1 }), 2: (old: Record<string, unknown>) => ({ ...old, b: Number(old.a) + 1 }) };
    expect(upgrade({ version: 1, seed: 's' }, steps, 3)).toEqual({ version: 3, seed: 's', a: 1, b: 2 });
    expect(upgrade({ version: 3 }, steps, 3)).toEqual({ version: 3 });
    // Without a way it stays old, and is then unreadable.
    expect(upgrade({ version: 0 }, steps, 3)).toEqual({ version: 0 });
    expect(upgrade('x', steps, 3)).toBe('x');
  });
});

describe('a browser that does not save', () => {
  it('goes on with a notice, which leaves when saving works again', () => {
    const storage = new Memory();
    storage.full = true;
    const store = createStore({ storage });
    store.send(start);
    expect(store.get()).toMatchObject({ cannotSave: true, state: { seed: 's' } });
    storage.full = false;
    store.send({ type: 'setDefence', defence: 'normal' });
    expect(store.get().cannotSave).toBe(false);
    for (const t of Object.values(TEXTS)) expect([t.common.notice.cannotSave, t.common.notice.unreadable].every(Boolean)).toBe(true);
  });

  it('works when every access fails', () => {
    const fail = () => { throw new Error('blocked'); };
    const store = createStore({ storage: { getItem: fail, setItem: fail, removeItem: fail } });
    store.send(start);
    store.changeSettings({ sound: false });
    store.deleteRun();
    expect(store.get()).toMatchObject({ state: null, cannotSave: true, settings: { sound: false } });
  });

  it('leaves an unreadable run in place if there is no space for a backup', () => {
    const storage = new Memory();
    storage.data.set(KEYS.run, 'x');
    storage.full = true;
    expect(loadRun(storage)).toEqual({ kind: 'unreadable' });
    expect(storage.getItem(KEYS.run)).toBe('x');
  });
});

describe('settings', () => {
  it('are kept apart from the run', () => {
    const { store, storage } = storeWith(FIXTURES.explored());
    store.changeSettings({ musicVolume: 0.1, hintsSeen: ['cards'] });
    store.deleteRun();
    expect(createStore({ storage }).get().settings).toEqual({ ...DEFAULT_SETTINGS, musicVolume: 0.1, hintsSeen: ['cards'] });
  });

  it('change the defence at once, or after the current fight', () => {
    const { store } = storeWith(FIXTURES.explored());
    store.changeSettings({ defence: 'wide' });
    expect(store.get().state!.defence).toBe('wide');

    const { store: fighting, storage } = storeWith(FIXTURES.fightTurn());
    fighting.changeSettings({ defence: 'noTiming' });
    expect(fighting.get().state).toMatchObject({ defence: 'normal', fight: { defence: 'normal' } });
    // Also when the page was closed in between.
    const later = createStore({ storage });
    expect(later.send({ type: 'flee', pay: 'energy' })).toBeNull();
    expect(later.get().state!.defence).toBe('noTiming');
  });

  it('take over the defence that a new run was started with', () => {
    const store = createStore({ storage: new Memory() });
    store.send({ ...start, defence: 'wide' });
    expect(store.get()).toMatchObject({ settings: { defence: 'wide' }, state: { defence: 'wide' } });
  });
});

describe('the Compendium', () => {
  it('fills from what the player has, enters and meets', () => {
    const { store } = storeWith(FIXTURES.explored());
    const cell = Object.entries(store.get().state!.map.rooms).find(([, room]) => room.nest === undefined && room.enemies.length > 0)!;
    store.send({ type: 'enterRoom', cell: cell[0] });
    const { found } = store.get().compendium;
    const { gear } = store.get().state!;
    expect(found).toMatchObject({
      rooms: ['monsterRoom'], enemies: [...new Set(cell[1].enemies.map(({ id }) => id))], weapons: [gear.weapons[0]!.style], traits: [gear.weapons[0]!.trait],
      skills: gear.skills.map(({ id }) => id), items: gear.items,
    });
    expect(found.bosses).toBeUndefined();
  });

  it('remembers an attack that ends the run, and the next run knows it', () => {
    const state = FIXTURES.fightTurn();
    state.hp = 1;
    state.fight!.enemies.forEach((enemy) => { enemy.damage = 1000; });
    const { store } = storeWith(state);
    while (store.get().state!.phase === 'fight') {
      if (store.get().state!.fight!.combo) miss(store);
      else store.send({ type: 'attack', target: store.get().state!.fight!.enemies.find(({ hp }) => hp > 0)!.key });
    }
    const { patterns } = store.get().compendium;
    expect(store.get().state!.phase).toBe('lost');
    expect(patterns.length).toBeGreaterThan(0);
    store.send({ ...start, learned: ['slowHusk.other'] });
    expect(store.get().state!.learned).toEqual(expect.arrayContaining([...patterns, 'slowHusk.other']));
  });

  it('stays the same object when nothing is new', () => {
    const { store } = storeWith(FIXTURES.explored());
    store.send({ type: 'setDefence', defence: 'normal' });
    const { compendium } = store.get();
    store.send({ type: 'setDefence', defence: 'normal' });
    expect(store.get().compendium).toBe(compendium);
  });
});

it('tells the screens what happened, after the new state is there', () => {
  const { store } = storeWith(FIXTURES.newRun());
  const seen: string[] = [];
  store.subscribe(() => seen.push('state'));
  const stop = store.onEvents((events) => seen.push(...events.map(({ type }) => type)));
  store.send(start);
  expect(seen).toEqual(['state', 'runStarted', 'actStarted']);
  stop();
  store.send(start);
  expect(seen).toHaveLength(4);
});

it('storage names never contain the name of the game', () => {
  for (const key of Object.values(KEYS)) for (const t of Object.values(TEXTS)) expect(key.toLowerCase()).not.toContain(t.common.gameName.toLowerCase());
});
