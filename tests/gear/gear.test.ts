import { describe, expect, it } from 'vitest';
import { applyAction } from '../../src/engine/reducer.ts';
import { fleePrice } from '../../src/engine/combat/flee.ts';
import { gearActs, gearRules } from '../../src/engine/combat/rules/gear.ts';
import { CHARMS, HEROES, ITEMS, TRAITS, TROPHIES } from '../../src/engine/ids.ts';
import { newRun } from '../../src/engine/run/newRun.ts';
import type { CharmId, GameState, HeroId, TraitId, TrophyId } from '../../src/engine/types.ts';
import { damages } from '../combat/tools.ts';
import type { TestFight } from '../combat/tools.ts';
import { at, row } from '../run/tools.ts';
import { charm, fight, real, withCharm } from './tools.ts';

const withTrait = (trait: TraitId, more = {}) => fight({ weapon: { trait }, ...more });
const withTrophy = (id: TrophyId, more: (state: GameState) => void = () => {}) => (state: GameState) => { state.gear.trophies = [id]; more(state); };
const as = (hero: HeroId, more: (state: GameState) => void = () => {}) => (state: GameState) => { state.hero = hero; more(state); };
/** Wins with one hit. */
const win = (one: TestFight) => { one.enemy().hp = 1; one.attack(); };
const hurt = (state: GameState) => { state.hp = 30; };

it('everything of the rules exists', () => {
  const ids = (table: object) => Object.keys(table).sort();
  expect(ids(real.charms)).toEqual([...CHARMS].sort());
  expect(ids(real.weapons.traits)).toEqual([...TRAITS].sort());
  expect(ids(real.items)).toEqual([...ITEMS].sort());
  expect(ids(real.trophies)).toEqual([...TROPHIES].sort());
  for (const { rule } of [...Object.values(real.charms), ...Object.values(real.trophies), ...Object.values(real.heroes)]) if (rule) expect(gearRules).toHaveProperty(rule);
  const effects = [...Object.values(real.skills), ...Object.values(real.items)].flatMap((one) => one.effects);
  // These two are handled by the hero's action and by the map.
  for (const effect of effects) if (effect.do === 'rule' && !['repeatLast', 'goBack'].includes(effect.rule)) expect({ ...gearRules, ...gearActs }).toHaveProperty(effect.rule);
});

describe('heroes', () => {
  it('start with their own weapon, skills and items', () => {
    for (const hero of HEROES) {
      const state = newRun({ seed: 'a', hero, difficulty: 'normal', defence: 'normal', learned: [] }, real);
      expect([state.gear.weapons[0]!.style, state.gear.items, state.hp]).toEqual([{ duelist: 'blade', weaver: 'staff', reaper: 'scythe', archer: 'bow' }[hero], ['redVial'], real.heroes[hero].hp]);
    }
  });

  it('Duelist: the first parry of each fight gives 2 extra MP', () => {
    const one = fight({ before: (state) => { state.mp = 0; } });
    one.cfg.heroes.duelist = real.heroes.duelist;
    one.state.mp = 0;
    one.attack();
    one.answer('dodge');
    expect(one.state.mp).toBe(1);
    one.answer('parry');
    expect(one.state.mp).toBe(4);
    one.attack();
    one.answer('parry');
    expect(one.state.mp).toBe(6);
  });

  it('Weaver: reactions are 30% stronger', () => {
    const blast = (hero: HeroId) => {
      const one = fight({ skills: ['venomKiss'], enemies: [{ id: 'slowHusk', element: 'poison' }], before: as(hero) });
      one.enemy().mark = { element: 'fire', turns: 2, strength: 1, echoed: false };
      return damages(one.skill())[1];
    };
    // 8 × 0.8, and × 1.3.
    expect([blast('archer'), blast('weaver')]).toEqual([6, 8]);
  });

  it('Reaper: pays 5 HP for 1 MP, and heals 6 HP after each won fight', () => {
    const one = fight({ skills: ['hexBolt'], before: as('reaper', hurt) });
    one.state.mp = 0;
    one.act({ type: 'skill', skill: 0, target: 0, payHp: true });
    expect(one.state.hp).toBe(20);
    one.defendAll();
    win(one);
    expect(one.state.hp).toBe(26);
  });

  it('Archer: the first 2 shots are free', () => {
    const one = fight({ before: as('archer') });
    for (let i = 0; i < 3; i++) one.act({ type: 'shoot', target: 0 });
    expect(one.state.mp).toBe(9);
  });
});

describe('traits', () => {
  it('Keen and Heavy give more damage and stagger', () => {
    expect(damages(withTrait('keen').attack())).toEqual([9]);
    const heavy = withTrait('heavy');
    heavy.attack();
    expect(heavy.enemy().stagger).toBe(10);
  });
  it('Thirsty heals for each defeated enemy', () => {
    const one = withTrait('thirsty', { before: hurt });
    win(one);
    expect(one.state.hp).toBe(32);
  });
  it('Flowing gives 2 MP for weaker basic attacks', () => {
    const one = withTrait('flowing');
    one.state.mp = 3;
    expect(damages(one.attack())).toEqual([6]);
    expect(one.state.mp).toBe(5);
  });
  it('Patient strengthens the first main action, not shots before it', () => {
    const one = withTrait('patient');
    expect(damages(one.act({ type: 'shoot', target: 0 }))).toEqual([3]);
    expect(damages(one.attack())).toEqual([12]);
    one.defendAll();
    expect(damages(one.attack())).toEqual([8]);
  });
  it('Resonant marks last 1 turn longer', () => {
    const turns = (trait: TraitId) => {
      const one = withTrait(trait, { enemies: [{ id: 'bellGolem' }] });
      one.act({ type: 'shoot', target: 0 });
      return one.enemy().mark!.turns;
    };
    expect([turns('keen'), turns('resonant')]).toEqual([2, 3]);
  });
  it('Vengeful doubles counterattacks', () => {
    const one = withTrait('vengeful');
    one.attack();
    one.answer('parry');
    expect(damages(one.answer('parry'))).toEqual([19]);
  });
  it('Gilded gives gold for won fights', () => {
    const [with3, without] = [withTrait('gilded'), withTrait('keen')];
    win(with3);
    win(without);
    expect(with3.state.gold - without.state.gold).toBe(3);
  });
});

describe('charms', () => {
  const both = (id: CharmId, measure: (one: TestFight) => number | undefined, more: (state: GameState) => void = () => {}) =>
    [undefined, {}, { better: true }].map((how) => measure(fight({ before: (state) => { more(state); if (how) withCharm(id, how)(state); } })));
  const parryAll = (one: TestFight, result: 'good' | 'perfect' = 'good') => { one.attack(); one.answer('parry', result); one.answer('parry', result); };

  it('Iron Rosary gives maximum HP while it works, and does not heal', () => {
    const run = row();
    run.state.gear.charms = [charm('ironRosary', { worn: false })];
    Object.assign(run.state, { hp: 60, maxHp: 60 });
    run.act({ type: 'wearCharm', charm: 0, worn: true });
    expect([run.state.hp, run.state.maxHp]).toEqual([60, 70]);
    run.state.hp = 68;
    run.act({ type: 'wearCharm', charm: 0, worn: false });
    expect([run.state.hp, run.state.maxHp]).toEqual([60, 60]);
  });
  it('Wax Heart heals after won fights', () => {
    expect(both('waxHeart', (one) => { win(one); return one.state.hp; }, hurt)).toEqual([30, 33, 35]);
  });
  it('Last Candle saves the hero once per act', () => {
    const one = fight({ before: withCharm('lastCandle') });
    one.enemy().damage = 1000;
    one.attack();
    one.answer('none');
    expect(one.state.hp).toBe(1);
    one.answer('none');
    expect(one.state.phase).toBe('lost');
  });
  it("Pilgrim's Shoes make every fifth room free", () => {
    const run = row();
    run.state.gear.charms = [charm('pilgrimsShoes')];
    run.state.energy = 15;
    const energy = Array.from({ length: 6 }, (_, i) => { run.state.ambushMarks = 0; run.enter(at(i + 1)); return run.state.energy; });
    expect(energy).toEqual([14, 13, 12, 11, 11, 10]);
  });
  it("Beggar's Bowl gives more gold from fights", () => {
    const gold = both('beggarsBowl', (one) => { win(one); return one.state.gold - 10; }) as number[];
    expect(gold.slice(1)).toEqual([Math.round(gold[0]! * 1.25), Math.round(gold[0]! * 1.375)]);
  });
  it("Smuggler's Knot halves the price of fleeing, rounded up", () => {
    const [without, worn, better] = both('smugglersKnot', () => 0) && [undefined, {}, { better: true }].map((how) => {
      const { state, cfg } = fight({ before: how && withCharm('smugglersKnot', how) });
      return fleePrice(state, [{ id: 'nightHound' }], cfg);
    });
    expect([without, worn, better]).toEqual([{ gold: 9, energy: 2 }, { gold: 5, energy: 1 }, { gold: 3, energy: 1 }]);
  });
  it("Fencer's Ring and Feather Pin give MP for perfect defence only", () => {
    const mp = (id: CharmId, answer: 'dodge' | 'parry', result: 'good' | 'perfect') => {
      const one = fight({ before: withCharm(id) });
      one.state.mp = 0;
      one.attack();
      one.answer(answer, result);
      return one.state.mp - 1;
    };
    expect([mp('fencersRing', 'parry', 'good'), mp('fencersRing', 'parry', 'perfect'), mp('fencersRing', 'dodge', 'perfect')]).toEqual([1, 2, 0]);
    expect([mp('featherPin', 'dodge', 'good'), mp('featherPin', 'dodge', 'perfect'), mp('featherPin', 'parry', 'perfect')]).toEqual([0, 1, 1]);
  });
  it('Cracked Bell lets counterattacks stagger', () => {
    expect(both('crackedBell', (one) => { one.enemy().staggerMax = 1000; parryAll(one); return one.enemy().stagger; })).toEqual([28, 43, 51]);
  });
  it("Hunter's Eye strengthens shots only", () => {
    expect(both('huntersEye', (one) => { one.state.gear.weapons[0]!.rank = 4; return damages(one.act({ type: 'shoot', target: 0 }))[0]; })).toEqual([7, 10, 11]);
    expect(both('huntersEye', (one) => damages(one.attack())[0])).toEqual([8, 8, 8]);
  });
  it("Glutton's Tooth strengthens consumables, in fights and on the map", () => {
    expect(both('gluttonsTooth', (one) => { one.state.gear.items = ['redVial']; one.act({ type: 'useItem', item: 0 }); return one.state.hp; }, (state) => { state.hp = 10; })).toEqual([28, 37, 42]);
    const run = row();
    Object.assign(run.state.gear, { charms: [charm('gluttonsTooth')], items: ['blackBread'] });
    run.state.energy = 5;
    run.act({ type: 'useItemOnMap', item: 0 });
    expect(run.state.energy).toBe(11);
  });
  it('Ember Thread strengthens damage over time', () => {
    expect(both('emberThread', (one) => { one.enemy().mark = { element: 'poison', turns: 2, strength: 1, echoed: false }; one.act({ type: 'shoot', target: 0 });
      one.enemy().mark = { element: 'poison', turns: 2, strength: 1, echoed: false }; one.enemy().staggered = false; one.enemy().hp = 100; one.state.gear.weapons[0]!.element = 'poison';
      one.act({ type: 'attack', target: 0 }); return damages(one.events).at(-1); })).toEqual([4, 6, 7]);
  });
  it('Prism strengthens the damage and healing of reactions', () => {
    const react = (one: TestFight) => { one.enemy().mark = { element: 'fire', turns: 2, strength: 1, echoed: false }; one.attack(); return one.state.hp; };
    expect(both('prism', react, hurt)).toEqual([38, 41, 43]);
  });
  it('Twin Knot gives MP for the first swap', () => {
    expect(both('twinKnot', (one) => {
      one.state.mp = 0;
      one.state.gear.weapons.push({ ...one.state.gear.weapons[0]! });
      one.act({ type: 'swapWeapon', weapon: 1 });
      return one.state.mp;
    })).toEqual([0, 2, 3]);
  });
  it('Ash Mask works below 30% HP', () => {
    expect(both('ashMask', (one) => damages(one.attack())[0], (state) => { state.hp = 17; })).toEqual([8, 10, 12]);
    expect(both('ashMask', (one) => damages(one.attack())[0], (state) => { state.hp = 18; })).toEqual([8, 8, 8]);
  });
  it('Glass Crown raises damage both ways', () => {
    expect(both('glassCrown', (one) => damages(one.attack())[0])).toEqual([8, 10, 11]);
    expect(both('glassCrown', (one) => { one.enemy().damage = 20; one.attack(); one.answer('none'); return 60 - one.state.hp; })).toEqual([20, 25, 28]);
  });
  it('Warding Sigil protects from its own element only', () => {
    const taken = (element: 'fire' | 'ice', better = false) => {
      const one = fight({ before: withCharm('wardingSigil', { element, better }) });
      one.enemy().damage = 20;
      one.attack();
      one.answer('none');
      return 60 - one.state.hp;
    };
    expect([taken('fire'), taken('fire', true), taken('ice')]).toEqual([14, 11, 20]);
  });
  it('Slow Clock shortens the first combo, but never to nothing', () => {
    const one = fight({ before: withCharm('slowClock') });
    one.attack();
    expect(one.fight.combo!.hits).toHaveLength(1);
    one.defendAll();
    one.attack();
    expect(one.fight.combo!.hits).toHaveLength(2);
    const short = fight({ enemies: [{ id: 'nightHound' }], before: withCharm('slowClock') });
    short.attack();
    expect(short.fight.combo!.hits).toHaveLength(1);
  });

  it('are mastered after 4 won fights, and then need no slot', () => {
    const one = fight({ before: withCharm('waxHeart', { wins: 3 }) });
    one.state.gear.charms.push(charm('glassCrown', { worn: false, wins: 3 }));
    win(one);
    expect(one.state.gear.charms).toMatchObject([{ mastered: true, worn: false, wins: 4 }, { mastered: false, wins: 3 }]);
    expect(one.events).toContainEqual({ type: 'charmMastered', charm: 'waxHeart' });
    const later = fight({ before: (state) => { hurt(state); state.gear.charms = one.state.gear.charms; } });
    win(later);
    expect(later.state.hp).toBe(33);
  });

  it('that are not worn do nothing, and at most 3 can be worn', () => {
    const idle = fight({ before: withCharm('glassCrown', { worn: false }) });
    expect(damages(idle.attack())).toEqual([8]);
    const run = row();
    run.state.gear.charms = [charm('waxHeart'), charm('prism'), charm('ashMask'), charm('twinKnot', { worn: false }), charm('glassCrown', { mastered: true, worn: false })];
    expect(run.refused({ type: 'wearCharm', charm: 3, worn: true })).toBe('slotsFull');
    expect(run.refused({ type: 'wearCharm', charm: 4, worn: true })).toBe('used');
    expect(run.refused({ type: 'wearCharm', charm: 9, worn: true })).toBe('noSuchThing');
    run.act({ type: 'wearCharm', charm: 0, worn: false });
    run.act({ type: 'wearCharm', charm: 3, worn: true });
    expect(idle.refused({ type: 'wearCharm', charm: 0, worn: true })).toBe('onlyOnMap');
  });
});

describe('consumables', () => {
  const use = (item: (typeof ITEMS)[number], more = {}) => {
    const one = fight({ before: (state) => { state.hp = 30; state.mp = 4; state.gear.items = [item]; }, ...more });
    return { one, use: () => one.act({ type: 'useItem', item: 0 }) };
  };
  it('Red and Blue Vial give HP and MP, everywhere', () => {
    for (const [item, what, amount] of [['redVial', 'hp', 48], ['blueVial', 'mp', 9]] as const) {
      const { one, use: drink } = use(item);
      drink();
      expect(one.state[what]).toBe(amount);
      const run = row();
      Object.assign(run.state, { hp: 30, mp: 4 });
      run.state.gear.items = [item];
      run.act({ type: 'useItemOnMap', item: 0 });
      expect([run.state[what], run.state.gear.items]).toEqual([amount, []]);
    }
  });
  it('Black Bread only works outside fights, the others only inside', () => {
    const { one } = use('blackBread');
    expect(one.refused({ type: 'useItem', item: 0 })).toBe('onlyOnMap');
    const run = row();
    run.state.gear.items = ['whetstone'];
    expect(run.refused({ type: 'useItemOnMap', item: 0 })).toBe('onlyInFight');
    expect(run.refused({ type: 'useItemOnMap', item: 1 })).toBe('noItem');
  });
  it('Smoke Pot flees for free, but not from minibosses', () => {
    const run = row(['monsterRoom']);
    run.enter(at(1));
    run.state.gear.items = ['smokePot'];
    const { gold, energy } = run.state;
    run.act({ type: 'useItem', item: 0 });
    expect(run.state).toMatchObject({ phase: 'map', gold, energy, map: { player: '0,0' } });
    expect(run.events).toContainEqual({ type: 'fled', paid: 'item', amount: 0 });
    const { one } = use('smokePot', { enemies: [{ id: 'gatekeeper' }] });
    expect(one.refused({ type: 'useItem', item: 0 })).toBe('cannotFlee');
  });
  it('Whetstone, Shield Salt and Bell Shard help in a fight', () => {
    const stone = use('whetstone');
    stone.use();
    expect(damages(stone.one.attack())).toEqual([11]);
    stone.one.defendAll();
    expect(damages(stone.one.attack())).toEqual([8]);
    const salt = use('shieldSalt');
    salt.use();
    salt.one.attack();
    salt.one.answer('none');
    expect(salt.one.state.hp).toBe(30);
    salt.one.answer('none');
    expect(salt.one.state.hp).toBe(25);
    const bell = use('bellShard');
    bell.use();
    expect(bell.one.enemy().stagger).toBe(25);
  });
  it('Chalk of Return goes to any visited, safe room for 1 energy', () => {
    const run = row(['nave', 'nave', 'nave', 'monsterRoom']);
    for (const x of [1, 2, 3]) run.enter(at(x));
    run.state.gear.items = ['chalkOfReturn', 'chalkOfReturn'];
    const { energy, countdown } = run.state;
    for (const [cell, refusal] of [[undefined, 'notHere'], [at(3), 'notHere'], [at(5), 'notHere'], ['9,9', 'notHere']] as const) expect(run.refused({ type: 'useItemOnMap', item: 0, cell })).toBe(refusal);
    run.state.map.rooms[at(4)]!.entered = true;
    expect(run.refused({ type: 'useItemOnMap', item: 0, cell: at(4) })).toBe('notSafe');
    run.act({ type: 'useItemOnMap', item: 0, cell: '0,0' });
    expect(run.state).toMatchObject({ energy: energy - 1, countdown, gear: { items: ['chalkOfReturn'] }, map: { player: '0,0', previous: at(3) } });
    run.state.energy = 0;
    run.state.gear.items.push('blackBread');
    expect(run.refused({ type: 'useItemOnMap', item: 0, cell: at(1) })).toBe('noEnergy');
  });
});

describe('trophies', () => {
  it('Open Wound makes skills cheaper, at least 1 MP, for 2 HP', () => {
    const one = fight({ skills: ['kindle', 'hexBolt'], before: withTrophy('openWound') });
    one.skill(1);
    expect([one.state.mp, one.state.hp]).toEqual([9, 58]);
    one.defendAll();
    one.state.hp = 2;
    one.skill(0);
    expect([one.state.mp, one.state.hp]).toEqual([8, 1]);
  });
  it('Patient Blade counters a single hit', () => {
    const counters = (before?: (state: GameState) => void) => {
      const one = fight({ enemies: [{ id: 'nightHound' }], before });
      one.attack();
      return damages(one.answer('parry')).length;
    };
    expect([counters(), counters(withTrophy('patientBlade'))]).toEqual([0, 1]);
  });
  it('Seventh Seal sets off a weak Blast for pairs without a reaction, not with Arcane', () => {
    const hit = (element: 'ice' | 'arcane', before?: (state: GameState) => void) => {
      const one = fight({ enemies: [{ id: 'slowHusk' }, { id: 'slowHusk' }], before });
      one.enemy().mark = { element, turns: 2, strength: 1, echoed: element === 'arcane' };
      return one.act({ type: 'shoot', target: 0 }).filter((event) => event.type === 'reaction' && event.reaction === 'blast').length + damages(one.events).length * 2;
    };
    expect([hit('ice'), hit('ice', withTrophy('seventhSeal'))]).toEqual([2, 7]);
    const one = fight({ before: withTrophy('seventhSeal') });
    one.enemy().mark = { element: 'ice', turns: 2, strength: 1, echoed: false };
    expect(damages(one.act({ type: 'shoot', target: 0 }))).toEqual([3, 3]);
    expect(hit('arcane', withTrophy('seventhSeal'))).toBe(2);
  });
  it('Standing Ovation fills the gauge to 40', () => {
    expect(fight({ before: withTrophy('standingOvation') }).state.gauge).toBe(40);
    expect(fight({ before: withTrophy('standingOvation', (state) => { state.gauge = 70; }) }).state.gauge).toBe(70);
  });
  it('Mirror Soul uses the first skill twice, and what it costs once', () => {
    const one = fight({ enemies: [{ id: 'slowHusk', element: 'dark' }], skills: ['blackNoon', 'nightTithe'], before: withTrophy('mirrorSoul') });
    expect(damages(one.skill())).toEqual([34, 34]);
    // The Dark mark of the first one heals 3.
    expect([one.state.mp, one.state.hp]).toEqual([4, 60 - 8 + 3]);
    one.defendAll();
    expect(damages(one.skill(1))).toHaveLength(1);
  });
  it('Second Shadow and Endless Thread give one more slot', () => {
    for (const [trophy, loot] of [['secondShadow', 'weapon'], ['endlessThread', 'skill']] as const) {
      const run = row();
      run.state.gear.weapons = Array.from({ length: 2 }, () => ({ ...run.state.gear.weapons[0]! }));
      run.state.gear.skills = (['kindle', 'pyre', 'halo', 'mercy'] as const).map((id) => ({ id, upgraded: false }));
      run.state.gear.trophies = [trophy];
      Object.assign(run.state, {
        phase: 'loot', offer: { choices: [loot === 'weapon' ? { kind: 'weapon', weapon: run.state.gear.weapons[0] } : { kind: 'skill', skill: { id: 'miasma', upgraded: false } }], refuseGold: 5 },
      });
      run.act({ type: 'chooseOffer', choice: 0 });
      expect([run.state.gear.weapons.length, run.state.gear.skills.length, run.state.replacing]).toEqual(loot === 'weapon' ? [3, 4, null] : [2, 5, null]);
    }
  });
  it('Red Pact pays rooms with HP, and Pilgrim\'s Shoes never help at 0 energy', () => {
    const run = row();
    run.state.gear.trophies = ['redPact'];
    run.state.gear.charms = [charm('pilgrimsShoes')];
    Object.assign(run.state, { energy: 0, hp: 60 });
    run.state.stats.roomsEntered = 4;
    run.enter(at(1));
    expect(run.state.hp).toBe(52);
  });
  it('Broken Hourglass, Quiet Step and Hollow Lantern are read by the map and the run', () => {
    // Their effects are tested in tests/run and tests/map. Here: the numbers they look for exist.
    expect([real.trophies.brokenHourglass!.values!.countdown, real.trophies.quietStep!.values!.ambushAfter]).toEqual([3, 5]);
  });
});

it('an action never changes the old state', () => {
  const run = row();
  run.state.gear.items = ['redVial'];
  const before = JSON.stringify(run.state);
  applyAction(run.state, { type: 'useItemOnMap', item: 0 }, run.cfg);
  expect(JSON.stringify(run.state)).toBe(before);
});
