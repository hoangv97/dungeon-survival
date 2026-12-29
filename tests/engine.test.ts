import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { configFor } from '../config/index.ts';
import { FIXTURES } from '../fixtures/index.ts';
import { change, gainCurse, gainShards, loseHpButLive, removeCurse } from '../src/engine/effects.ts';
import { doorStatus } from '../src/engine/grid.ts';
import { DIFFICULTIES, HEROES } from '../src/engine/ids.ts';
import { seenState } from '../src/engine/map/seenState.ts';
import { waysOn } from '../src/engine/map/waysOn.ts';
import { applyAction } from '../src/engine/reducer.ts';
import { canGainEnergyHere } from '../src/engine/rooms/canGainEnergyHere.ts';
import { newRun } from '../src/engine/run/newRun.ts';
import type { Action, Turn } from '../src/engine/types.ts';
import { problemsInState } from '../src/engine/validate.ts';

const cfg = configFor('normal');
const samples = Object.entries(FIXTURES);

describe('sample states', () => {
  it.each(samples)('%s is valid, and the same after saving as JSON', (_, make) => {
    const state = make();
    expect(problemsInState(state, cfg)).toEqual([]);
    expect(JSON.parse(JSON.stringify(state))).toEqual(state);
  });

  it.each(samples)('%s is a fresh copy each time', (_, make) => {
    const first = make();
    const before = JSON.stringify(first);
    first.map.rooms = {};
    first.gear.weapons[0]!.rank = 99;
    first.stats.roomsEntered = 99;
    expect(JSON.stringify(make())).toBe(before);
  });

  it('show what their names say', () => {
    expect(FIXTURES.stuck().energy).toBe(0);
    expect(canGainEnergyHere(FIXTURES.stuck(), cfg)).toBe(false);
    expect(canGainEnergyHere(FIXTURES.explored(), cfg)).toBe(true);
    expect(FIXTURES.fightCombo().fight!.combo!.next).toBe(1);
    expect([FIXTURES.newRun(), FIXTURES.act2(), FIXTURES.act3()].map(({ act, countdown }) => [act, countdown])).toEqual([[1, 14], [2, 15], [3, 16]]);
  });

  it('can be told from broken ones', () => {
    expect(problemsInState({ ...FIXTURES.newRun(), energy: -1, mp: 99 }, cfg)).toEqual(['energy is -1', 'mp 99 is above the limit']);
    expect(problemsInState({ ...FIXTURES.newRun(), phase: 'fight' }, cfg)).toEqual(['phase is fight without a fight']);
  });
});

describe('a new run', () => {
  it.each(HEROES.flatMap((hero) => DIFFICULTIES.map((difficulty) => [hero, difficulty] as const)))('is valid: %s, %s', (hero, difficulty) => {
    const own = configFor(difficulty);
    const start = { seed: 'x', hero, difficulty, defence: 'wide' as const, learned: [] };
    expect(problemsInState(newRun(start, own), own)).toEqual([]);
    expect(newRun(start, own)).toEqual(newRun(start, own));
  });

  it('starts with 4 doors to open', () => {
    const state = FIXTURES.newRun();
    expect(waysOn(state)).toHaveLength(4);
    expect(state.map.rooms['0,0']!.doors.map((dir) => doorStatus(state.map, '0,0', dir))).toEqual(['unopened', 'unopened', 'unopened', 'unopened']);
  });

  it('does not tell the screen about later bosses', () => {
    expect(seenState(FIXTURES.newRun(), cfg).bosses).toHaveLength(1);
    expect(seenState(FIXTURES.act2(), cfg).bosses).toHaveLength(2);
  });
});

describe('actions', () => {
  // One of each. The build fails if a type is missing.
  const one: { [Type in Action['type']]: Extract<Action, { type: Type }> } = {
    openDoor: { type: 'openDoor', dir: 0 }, redraw: { type: 'redraw', dir: 0 }, placeRoom: { type: 'placeRoom', dir: 0, card: 0 },
    startRun: { type: 'startRun', seed: 'a', hero: 'duelist', difficulty: 'normal', defence: 'normal', learned: [] },
    enterRoom: { type: 'enterRoom', cell: '0,-1' }, faceBoss: { type: 'faceBoss' }, keepExploring: { type: 'keepExploring' },
    setDefence: { type: 'setDefence', defence: 'wide' },
    attack: { type: 'attack', target: 0 }, skill: { type: 'skill', skill: 0, target: 0 }, finale: { type: 'finale', target: 0 },
    technique: { type: 'technique', target: 0 }, reap: { type: 'reap', target: 0 }, shoot: { type: 'shoot', target: 0 }, swapWeapon: { type: 'swapWeapon', weapon: 0 },
    breakShard: { type: 'breakShard', shard: 0 }, useItem: { type: 'useItem', item: 0 },
    defend: { type: 'defend', hit: 0, answer: 'dodge', result: 'good' }, flee: { type: 'flee', pay: 'gold' },
    chooseOffer: { type: 'chooseOffer', choice: 0 }, refuseOffer: { type: 'refuseOffer' }, replaceGear: { type: 'replaceGear' },
    wearCharm: { type: 'wearCharm', charm: 0, worn: true }, useItemOnMap: { type: 'useItemOnMap', item: 0 },
    useRoom: { type: 'useRoom' }, chooseEvent: { type: 'chooseEvent', choice: 0 }, buy: { type: 'buy', stock: 0 },
    sell: { type: 'sell', kind: 'weapon', index: 0 }, bet: { type: 'bet', gold: 5 },
  };

  it('need a run', () => expect(applyAction(null, one.attack, cfg)).toEqual({ state: null, events: [], refusal: 'noRun' }));

  it.each(samples)('never change the given state, and a refusal returns the same one: %s', (_, make) => {
    const state = make();
    const before = JSON.stringify(state);
    for (const action of Object.values(one)) {
      const result = applyAction(state, action, cfg);
      if (result.refusal) expect(result.state).toBe(state);
      expect(JSON.stringify(state), action.type).toBe(before);
    }
  });
});

describe('resources', () => {
  const turn = (): Turn => ({ state: FIXTURES.explored(), events: [], cfg });

  it('stay between 0 and their limit, and events say what really changed', () => {
    const t = turn();
    expect(change(t, 'energy', 100)).toBe(7);
    expect(change(t, 'energy', -100)).toBe(-20);
    expect(change(t, 'energy', -1)).toBe(0);
    expect(change(t, 'gold', 1000)).toBe(1000);
    expect(t.events).toEqual([
      { type: 'changed', what: 'energy', amount: 7 }, { type: 'changed', what: 'energy', amount: -20 }, { type: 'changed', what: 'gold', amount: 1000 },
    ]);
  });

  it('never pay with the last HP', () => {
    const t = turn();
    loseHpButLive(t, 1000);
    expect(t.state.hp).toBe(1);
  });

  it('leave no space for a sixth shard', () => {
    const t = turn();
    expect(gainShards(t, 'ice', 9)).toBe(4);
    expect(t.state.shards).toHaveLength(5);
  });

  it('lose maximum HP with a curse, and get it back', () => {
    const t = turn();
    const { maxHp } = t.state;
    t.state.hp = maxHp;
    gainCurse(t, 'crackedRibs');
    gainCurse(t, 'crackedRibs');
    expect([t.state.hp, t.state.maxHp, t.state.curses]).toEqual([maxHp - 10, maxHp - 10, ['crackedRibs']]);
    removeCurse(t, 'crackedRibs');
    expect([t.state.hp, t.state.maxHp, t.state.curses]).toEqual([maxHp - 10, maxHp, []]);
  });
});

describe('the engine', () => {
  const files = readdirSync('src/engine', { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.ts'));
  /** Without comments and texts. */
  const code = (file: string) => readFileSync(`src/engine/${file}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');

  it('holds no balance numbers', () => {
    // rng.ts holds algorithm constants, and grid.ts the four directions.
    const checked = files.filter((file) => !['rng.ts', 'grid.ts'].includes(file));
    expect(checked.length).toBeGreaterThan(15);
    for (const file of checked) {
      const numbers = code(file).replace(/'[^']*'/g, '').replace(/STATE_VERSION = \d+/, '').match(/(?<![\w.])\d+(\.\d+)?/g) ?? [];
      expect(numbers.filter((n) => !['0', '1', '2'].includes(n)), file).toEqual([]);
    }
  });

  it('knows nothing about the browser, the screen or real chance', () => {
    for (const file of files) {
      expect(code(file), file).not.toMatch(/\b(document|window|localStorage|navigator|performance)\.|Math\.random|Date\.now|\/(ui|store|audio)\//);
    }
  });
});
