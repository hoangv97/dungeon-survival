import { describe, expect, it } from 'vitest';
import { problemsInConfig } from '../../config/check.ts';
import { configFor } from '../../config/index.ts';
import { CURSES, DIFFICULTIES, EVENTS, ROOMS } from '../../src/engine/ids.ts';
import { counterOf, currentBoss, patternKey } from '../../src/engine/lookup.ts';
import { canGainEnergyHere } from '../../src/engine/rooms/canGainEnergyHere.ts';
import { priceNow } from '../../src/engine/rooms/shop.ts';
import type { Action, Config, Element, GameState, Loot, RoomContent, RoomId, Stock } from '../../src/engine/types.ts';
import { charm, real } from '../gear/tools.ts';
import { at, row, TestRun, typesOf } from '../run/tools.ts';

type Use = Extract<Action, { type: 'useRoom' }>;
/** Enters a room of this kind, with a small bag. */
function inRoom(room: RoomId, before: (state: GameState) => void = () => {}, seed = 'row', cfg: Config = real): TestRun {
  const run = row([room], cfg);
  run.state.seed = seed;
  Object.assign(run.state, { hp: 30, maxHp: 60, mp: 1, energy: 10, gold: 100, countdown: 10 });
  before(run.state);
  run.enter(at(1));
  return run;
}
const use = (run: TestRun, more: Partial<Use> = {}) => run.act({ type: 'useRoom', ...more });
const content = <Kind extends RoomContent['kind']>(run: TestRun, kind: Kind) => {
  const found = run.room.content;
  if (found?.kind !== kind) throw new Error(`no ${kind} here`);
  return found as Extract<RoomContent, { kind: Kind }>;
};
const seeds = (count: number) => Array.from({ length: count }, (_, i) => `seed ${i}`);
const elementsOf = (loot: Loot[]): Element[] => loot.flatMap((one) => (one.kind === 'skill' ? [real.skills[one.skill.id]!.element] : one.kind === 'weapon' ? [one.weapon.element] : []));

describe('rooms that act at once', () => {
  it.each<[RoomId, Partial<GameState>]>([
    ['nave', { energy: 9, countdown: 9 }], ['brokenStair', { energy: 11 }], ['manaSpring', { mp: 7 }], ['hourglassRoom', { countdown: 11 }], ['quietChapel', { hp: 38 }],
  ])('%s', (room, expected) => {
    const run = inRoom(room);
    expect(run.state).toMatchObject({ phase: 'map', ...expected });
    expect(run.room.used).toBe(true);
    expect(typesOf(run.events)).toContain('roomUsed');
    // Only once.
    run.enter(at(2));
    const before = [run.state.energy - 1, run.state.mp, run.state.hp, run.state.countdown];
    run.enter(at(1));
    expect([run.state.energy, run.state.mp, run.state.hp, run.state.countdown]).toEqual(before);
    expect(run.refused({ type: 'useRoom' })).toBe('used');
  });

  it("Watcher's Eye teaches a new attack of this act's boss, until all are known", () => {
    const learned = new Set(seeds(40).map((seed) => inRoom('watchersEye', undefined, seed).state.learned.join()));
    const run = inRoom('watchersEye');
    const boss = currentBoss(run.state);
    const all = Object.keys(real.bosses[boss]!.patterns).map((name) => patternKey(boss, name));
    expect([...learned].sort()).toEqual([...all].sort());
    expect(run.events).toContainEqual({ type: 'patternLearned', pattern: run.state.learned[0] });
    const last = inRoom('watchersEye', (state) => { state.learned = all.slice(1); });
    expect([...last.state.learned].sort()).toEqual([...all].sort());
    expect(inRoom('watchersEye', (state) => { state.learned = all; }).state.learned).toHaveLength(5);
  });

  it('Bone Oracle shows the nests within 5 steps', () => {
    const run = inRoom('boneOracle', ({ map }) => {
      // The Oracle is at 1.
      map.nests = [[at(7)], [at(6), at(7)], [at(4)]].map((cells, i) => ({ kind: 'monsters', cells, cleared: i === 2, revealed: false }));
    });
    expect(run.state.map.nests.map(({ revealed }) => revealed)).toEqual([false, true, false]);
    expect(run.events).toContainEqual({ type: 'nestRevealed', nest: 1 });
  });
});

describe('curses', () => {
  it('Quiet Chapel removes the only one at once, and lets the player choose between several', () => {
    const one = inRoom('quietChapel', (state) => { state.curses = ['numbHands']; });
    expect(one.state).toMatchObject({ curses: [], hp: 30, phase: 'map' });
    const two = inRoom('quietChapel', (state) => { state.curses = ['numbHands', 'crackedRibs']; state.maxHp = 50; });
    expect(two.state).toMatchObject({ phase: 'room', curses: ['numbHands', 'crackedRibs'] });
    expect([two.refused({ type: 'useRoom' }), two.refused({ type: 'useRoom', index: 2 })]).toEqual(['noCurse', 'noCurse']);
    use(two, { index: 1 });
    expect(two.state).toMatchObject({ curses: ['numbHands'], maxHp: 60, phase: 'map' });
  });

  it('Cracked Ribs, Numb Hands, Heavy Legs and Hungry Shadow all work', () => {
    const ribs = inRoom('cursedThrone', (state) => { state.curses = ['numbHands', 'heavyLegs', 'hungryShadow']; state.hp = 58; });
    use(ribs);
    expect(ribs.state).toMatchObject({ curses: ['numbHands', 'heavyLegs', 'hungryShadow', 'crackedRibs'], maxHp: 50, hp: 50 });
    // 1 gold for entering a new room.
    expect(ribs.state.gold).toBe(99);
    const fight = row(['monsterRoom']);
    Object.assign(fight.state, { curses: ['numbHands', 'heavyLegs'], energy: 10, mp: 5 });
    fight.enter(at(1));
    while (!fight.state.fight!.combo) fight.act({ type: 'attack', target: 0 });
    fight.state.mp = 5;
    fight.state.fight!.combo!.hits[0]!.kind = 'quick';
    fight.act({ type: 'defend', hit: 0, answer: 'parry', result: 'good' });
    // 2 for the first parry of the Duelist, but none for the parry itself.
    expect(fight.state.mp).toBe(5 + 2);
    while (fight.state.fight!.combo) fight.act({ type: 'defend', hit: fight.state.fight!.combo.next, answer: 'none', result: 'miss' });
    const { energy } = fight.state;
    fight.act({ type: 'flee', pay: 'energy' });
    expect(energy - fight.state.energy).toBe(2 * real.enemies.slowHusk!.flee!.energy);
  });
});

describe('rooms to use once', () => {
  it('Ember Rest heals or upgrades one skill', () => {
    const run = inRoom('emberRest', (state) => { state.gear.skills = [{ id: 'kindle', upgraded: true }, { id: 'pyre', upgraded: false }]; });
    expect(run.state.phase).toBe('room');
    const { state } = run;
    use(run, { choice: 'heal' });
    expect(run.state).toMatchObject({ hp: 55, phase: 'map' });
    expect(run.refused({ type: 'useRoom', choice: 'heal' })).toBe('used');
    run.state = state;
    for (const [action, refusal] of [[{}, 'noSuchThing'], [{ choice: 'upgrade' }, 'noSuchThing'], [{ choice: 'upgrade', index: 0 }, 'used']] as const) expect(run.refused({ type: 'useRoom', ...action })).toBe(refusal);
    use(run, { choice: 'upgrade', index: 1 });
    expect(run.state.gear.skills[1]).toEqual({ id: 'pyre', upgraded: true });
    expect(run.state.hp).toBe(30);
  });

  it.each<[RoomId, Loot['kind'], number]>([['armory', 'weapon', 3], ['skillShrine', 'skill', 3], ['charmReliquary', 'charm', 2]])('%s offers a choice', (room, kind, count) => {
    const run = inRoom(room);
    use(run);
    expect(run.state.phase).toBe('loot');
    expect(run.state.offer!.choices.map((loot) => loot.kind)).toEqual(Array(count).fill(kind));
    expect(run.state.offer!.refuseGold).toBe(0);
    run.act({ type: 'chooseOffer', choice: 0 });
    expect(run.state.phase).toBe('map');
  });

  it('the first Armory, Skill Shrine or Night Peddler of an act has the counter element', () => {
    for (const seed of seeds(60)) {
      for (const room of ['armory', 'skillShrine', 'nightPeddler'] as const) {
        const run = inRoom(room, undefined, seed);
        const wanted = counterOf(real, real.bosses[currentBoss(run.state)]!.element);
        if (room !== 'nightPeddler') use(run);
        const loot = room === 'nightPeddler' ? content(run, 'shop').stock.map((one) => one.loot as Loot) : run.state.offer!.choices;
        expect(elementsOf(loot), `${room} ${seed}`).toContain(wanted);
        expect(run.state.thisAct.counterOffered).toBe(true);
      }
    }
    const later = seeds(60).filter((seed) => {
      const run = inRoom('armory', (state) => { state.thisAct.counterOffered = true; }, seed);
      use(run);
      return elementsOf(run.state.offer!.choices).includes(counterOf(real, real.bosses[currentBoss(run.state)]!.element));
    });
    expect(later.length).toBeLessThan(40);
  });

  it('Element Forge gives a weapon the element of a shard', () => {
    const run = inRoom('elementForge', (state) => { state.shards = ['ice', 'lightning']; });
    for (const [action, refusal] of [[{ shard: 0 }, 'noSuchThing'], [{ index: 0 }, 'noShard'], [{ index: 0, shard: 5 }, 'noShard'], [{ index: 0, shard: 1 }, 'requirement']] as const) {
      expect(run.refused({ type: 'useRoom', ...action })).toBe(refusal);
    }
    use(run, { index: 0, shard: 0 });
    expect(run.state.gear.weapons[0]!.element).toBe('ice');
    expect(run.state.shards).toEqual(['lightning']);
  });

  it('Altar of Haste gives a better charm for a shorter countdown, never below 0', () => {
    const run = inRoom('altarOfHaste');
    use(run);
    expect(run.state.countdown).toBe(9 - 3);
    expect(run.state.gear.charms).toMatchObject([{ better: true, worn: true }]);
    const late = inRoom('altarOfHaste', (state) => { state.countdown = 2; });
    use(late);
    expect(late.state.countdown).toBe(0);
  });

  it('Cursed Throne gives a weapon one rank better and a new curse', () => {
    const run = inRoom('cursedThrone', (state) => { state.curses = ['numbHands']; });
    use(run);
    expect(run.state.gear.weapons[1]!.rank).toBe(2);
    expect(run.state.curses).toHaveLength(2);
    const all = inRoom('cursedThrone', (state) => { state.curses = [...CURSES]; state.maxHp = 50; });
    use(all);
    expect(all.state.curses).toHaveLength(4);
  });

  it('waits when the player leaves and comes back', () => {
    const run = inRoom('emberRest');
    run.enter(at(2));
    expect(run.state.phase).toBe('map');
    run.enter(at(1));
    expect(run.state.phase).toBe('room');
    use(run, { choice: 'heal' });
  });

  it('other rooms have nothing to use', () => {
    expect(inRoom('gambler').refused({ type: 'useRoom' })).toBe('notHere');
    expect(inRoom('emberRest').refused({ type: 'chooseEvent', choice: 0 })).toBe('notHere');
    expect(inRoom('emberRest').refused({ type: 'buy', stock: 0 })).toBe('notHere');
    expect(inRoom('emberRest').refused({ type: 'sell', kind: 'weapon', index: 0 })).toBe('notHere');
    expect(inRoom('emberRest').refused({ type: 'bet', gold: 5 })).toBe('notHere');
  });
});

describe('Gambler', () => {
  it('takes 3 bets, and doubles the gold 45% of the time', () => {
    const run = inRoom('gambler', (state) => { state.gold = 12; });
    for (const [gold, refusal] of [[7, 'noSuchThing'], [15, 'noGold']] as const) expect(run.refused({ type: 'bet', gold })).toBe(refusal);
    for (let i = 0; i < 3; i++) {
      run.state.gold = 20;
      run.act({ type: 'bet', gold: 10 });
      expect(run.state.gold).toBe(content(run, 'gambler').lastWon ? 30 : 10);
    }
    expect(run.refused({ type: 'bet', gold: 5 })).toBe('used');
    expect(run.state.phase).toBe('map');
    const won = seeds(2_000).filter((seed) => {
      const one = inRoom('gambler', undefined, seed);
      one.act({ type: 'bet', gold: 5 });
      return content(one, 'gambler').lastWon;
    });
    expect(won.length / 2_000).toBeGreaterThan(0.41);
    expect(won.length / 2_000).toBeLessThan(0.49);
  });
});

describe('shops', () => {
  const has = (run: TestRun, find: (one: Stock) => boolean) => content(run, 'shop').stock.findIndex(find);
  const kinds = (run: TestRun) => content(run, 'shop').stock.map(({ loot }) => loot.kind);

  it('have what the rules say, all different', () => {
    const run = inRoom('nightPeddler');
    expect(kinds(run)).toEqual(['item', 'item', 'item', 'skill', 'charm', 'weapon', 'heal']);
    expect(content(run, 'shop').stock.slice(3).map(({ price }) => price)).toEqual([25, 35, 40, 8]);
    expect(new Set(content(run, 'shop').stock.map(({ loot }) => JSON.stringify(loot))).size).toBe(7);
    const broker = inRoom('bloodBroker');
    expect(content(broker, 'shop').stock.map(({ loot, price, pay }) => [loot.kind, price, pay])).toEqual([['charm', 12, 'hp'], ['weapon', 15, 'hp'], ['energy', 8, 'hp']]);
  });

  it('get 20% dearer with each purchase, rounded up, and cheap again in the next act', () => {
    const run = inRoom('nightPeddler', (state) => { state.gold = 200; });
    const skill = has(run, ({ loot }) => loot.kind === 'skill');
    const price = () => priceNow(run.state, content(run, 'shop'), content(run, 'shop').stock[skill]!, real);
    const prices = [price()];
    for (const stock of [6, 5, 4]) {
      run.act({ type: 'buy', stock });
      prices.push(price());
    }
    expect(prices).toEqual([25, 30, 36, 44]);
    const { gold } = run.state;
    run.act({ type: 'buy', stock: skill });
    expect(run.state.gold).toBe(gold - 44);
    expect(run.refused({ type: 'buy', stock: skill })).toBe('used');
    expect(run.refused({ type: 'buy', stock: 9 })).toBe('noSuchThing');
    expect(run.state.gear.skills).toHaveLength(2);
  });

  it('refuse who has too little, or what is held already or has no use', () => {
    const poor = inRoom('nightPeddler', (state) => { state.gold = 24; });
    expect(poor.refused({ type: 'buy', stock: 3 })).toBe('noGold');
    const run = inRoom('nightPeddler', (state) => { state.hp = 60; });
    expect(run.refused({ type: 'buy', stock: 6 })).toBe('slotsFull');
    const { loot } = content(run, 'shop').stock[4]!;
    if (loot.kind === 'charm') run.state.gear.charms = [charm(loot.charm.id)];
    expect(run.refused({ type: 'buy', stock: 4 })).toBe('slotsFull');
  });

  it('a full bag asks what to give up', () => {
    const run = inRoom('nightPeddler', (state) => { state.gear.items = ['redVial', 'redVial', 'redVial']; });
    run.act({ type: 'buy', stock: 0 });
    expect(run.state).toMatchObject({ phase: 'loot', replacing: { kind: 'item' } });
    run.act({ type: 'replaceGear', giveUp: 0 });
    expect(run.state.phase).toBe('room');
  });

  it('Blood Broker never takes the last HP, and does not raise prices', () => {
    for (const [hp, refusal] of [[8, 'noHp'], [9, undefined]] as const) {
      const run = inRoom('bloodBroker', (state) => { state.hp = hp; });
      expect(run.refused({ type: 'buy', stock: 2 })).toBe(refusal);
    }
    const run = inRoom('bloodBroker', (state) => { state.hp = 40; });
    for (const stock of [0, 1, 2]) run.act({ type: 'buy', stock });
    expect(run.state).toMatchObject({ hp: 5, energy: 13, gold: 100, thisAct: { purchases: 0 }, gear: { weapons: { length: 2 }, charms: { length: 1 } } });
    expect(inRoom('bloodBroker').refused({ type: 'sell', kind: 'weapon', index: 0 })).toBe('notHere');
  });

  it("Thief's Crown makes the first thing of each shop free", () => {
    for (const [room, stock] of [['nightPeddler', 5], ['bloodBroker', 1]] as const) {
      const run = inRoom(room, (state) => { state.gear.trophies = ['thiefsCrown']; state.gold = 0; state.hp = 2; });
      run.act({ type: 'buy', stock });
      expect(run.state).toMatchObject({ gold: 0, hp: 2, thisAct: { purchases: 0 } });
      expect(run.refused({ type: 'buy', stock: 0 })).toBe(room === 'nightPeddler' ? 'noGold' : 'noHp');
    }
  });

  it('buy weapons and charms for 10 gold, but not the last weapon', () => {
    const run = inRoom('nightPeddler', (state) => {
      state.gear.weapons.push({ style: 'bow', element: 'fire', rank: 1, trait: 'keen' });
      state.gear.inHand = 1;
      state.gear.charms = [charm('ironRosary')];
      Object.assign(state, { hp: 70, maxHp: 70 });
    });
    run.act({ type: 'sell', kind: 'weapon', index: 0 });
    expect(run.state).toMatchObject({ gold: 110, gear: { inHand: 0, weapons: [{ style: 'bow' }] } });
    expect(run.refused({ type: 'sell', kind: 'weapon', index: 0 })).toBe('requirement');
    expect(run.refused({ type: 'sell', kind: 'weapon', index: 3 })).toBe('noSuchThing');
    run.act({ type: 'sell', kind: 'charm', index: 0 });
    expect(run.state).toMatchObject({ gold: 120, hp: 60, maxHp: 60, gear: { charms: [] } });
    expect(run.refused({ type: 'sell', kind: 'charm', index: 0 })).toBe('noSuchThing');
  });

  it('never make gold by buying and selling, on any difficulty', () => {
    expect(problemsInConfig()).toEqual([]);
    for (const difficulty of DIFFICULTIES) {
      const cfg = configFor(difficulty);
      const run = inRoom('nightPeddler', undefined, 'row', cfg);
      const shop = content(run, 'shop');
      for (const one of shop.stock) if (one.loot.kind === 'weapon' || one.loot.kind === 'charm') expect(priceNow(run.state, shop, one, cfg)).toBeGreaterThan(cfg.shop.sellFor);
    }
  });
});

describe('canGainEnergyHere', () => {
  const can = (run: TestRun) => canGainEnergyHere(run.state, real);
  const shop = (more: (state: GameState) => void, stock: Stock[], room: RoomId = 'nightPeddler') => {
    const run = inRoom(room, more);
    run.state.map.rooms[at(1)]!.content = { kind: 'shop', stock };
    return run;
  };
  const bread: Stock = { loot: { kind: 'item', item: 'blackBread' }, price: 10, pay: 'gold', sold: false };
  const energy: Stock = { loot: { kind: 'energy' }, price: 8, pay: 'hp', sold: false };

  it('is false in every room without energy, and true with Black Bread in the bag', () => {
    for (const room of ROOMS.filter((id) => real.rooms[id].type !== 'threat' && !(EVENTS as readonly string[]).includes(id) && id !== 'nightPeddler' && id !== 'bloodBroker')) {
      const run = inRoom(room);
      expect(can(run), room).toBe(false);
      run.state.gear.items = ['blackBread'];
      expect(can(run), room).toBe(true);
    }
  });

  it('looks at the price of bread, also after selling', () => {
    const only = (gold: number, more: (state: GameState) => void = () => {}) => (state: GameState) => { state.gold = gold; more(state); };
    expect(can(shop(only(10), [bread]))).toBe(true);
    expect(can(shop(only(9), [bread]))).toBe(false);
    expect(can(shop(only(10, (state) => { state.thisAct.purchases = 1; }), [bread]))).toBe(false);
    expect(can(shop(only(100), [{ ...bread, sold: true }]))).toBe(false);
    expect(can(shop(only(0, (state) => { state.gear.charms = [charm('prism')]; }), [bread]))).toBe(true);
    expect(can(shop(only(0, (state) => { state.gear.trophies = ['thiefsCrown']; }), [bread]))).toBe(true);
  });

  it('looks at the HP for the Blood Broker', () => {
    const hp = (n: number) => (state: GameState) => { state.hp = n; };
    expect([8, 9].map((n) => can(shop(hp(n), [energy], 'bloodBroker')))).toEqual([false, true]);
    // Nothing can be sold there.
    expect(can(shop((state) => { state.gold = 0; state.gear.charms = [charm('prism')]; }, [bread], 'bloodBroker'))).toBe(false);
  });

  it('looks at events that wait for a choice', () => {
    const event = (room: RoomId, more: (state: GameState) => void = () => {}) => can(inRoom(room, more));
    expect(event('burningLibrary')).toBe(true);
    expect([10, 9].map((gold) => event('strangerAtTheDoor', (state) => { state.gold = gold; }))).toEqual([true, false]);
    expect(event('woundedKnight')).toBe(true);
    expect(event('woundedKnight', (state) => { state.gear.items = ['blueVial']; })).toBe(false);
    expect([event('crackedMirror'), event('sealedCoffin')]).toEqual([false, false]);
    const done = inRoom('burningLibrary');
    done.act({ type: 'chooseEvent', choice: 0 });
    expect(can(done)).toBe(false);
  });

  it('keeps the boss away at 0 energy, until the last chance is gone', () => {
    const run = inRoom('burningLibrary', (state) => { state.energy = 1; });
    expect(run.state).toMatchObject({ energy: 0, phase: 'room' });
    run.act({ type: 'chooseEvent', choice: 0 });
    expect(run.state.fight).toMatchObject({ reason: 'stuck' });
  });
});
