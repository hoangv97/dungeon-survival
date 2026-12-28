import { describe, expect, it } from 'vitest';
import { applyAction } from '../../src/engine/reducer.ts';
import type { Action } from '../../src/engine/types.ts';
import { problemsInState } from '../../src/engine/validate.ts';
import { damages, pattern, testConfig, TestFight, typesOf } from './tools.ts';

describe('turn order', () => {
  it('starts with the hero, and gives fast enemies more turns', () => {
    const fight = new TestFight({ enemies: [{ id: 'nightHound' }, { id: 'bellGolem' }] });
    // Speeds 10, 20 and 5. Enemies win ties.
    expect(fight.fight.order).toEqual(['hero', 0, 0, 'hero', 0, 0]);
    expect(new TestFight().fight.order).toEqual(['hero', 0, 'hero', 0, 'hero', 0]);
  });

  it('comes true', () => {
    const fight = new TestFight({ enemies: [{ id: 'nightHound' }, { id: 'bellGolem' }] });
    const promised = fight.fight.order;
    fight.events.length = 0;
    while (fight.events.filter(({ type }) => type === 'turnStarted').length < promised.length - 1) {
      if (fight.fight.combo) fight.answer('dodge');
      else fight.attack();
    }
    expect(fight.events.flatMap((event) => (event.type === 'turnStarted' ? [event.actor] : [])).slice(0, promised.length - 1)).toEqual(promised.slice(1));
  });

  it('can be shifted: half a turn sooner', () => {
    const fight = new TestFight({ skills: ['stormStep'], enemies: [{ id: 'slowHusk', element: 'dark' }] });
    fight.enemy().nextTurn = 0.06;
    fight.skill();
    expect(fight.fight.combo).toBeNull();
    expect(fight.fight.clock).toBeCloseTo(0.05);
  });
});

describe('damage', () => {
  it('is all factors together, rounded once', () => {
    // 11 power × 1.3 × strong 1.5 × ground 1.25 × staggered 1.5 × whetstone 1.4 = 56.3
    const fight = new TestFight({
      weapon: { rank: 2 }, skills: ['frostNail'], enemies: [{ id: 'slowHusk', element: 'lightning' }],
      ground: { kind: 'element', element: 'ice' }, before: (state) => { state.gear.items = ['whetstone']; },
    });
    fight.enemy().staggered = true;
    fight.act({ type: 'useItem', item: 0 });
    expect(damages(fight.skill())[0]).toBe(56);
  });

  it('rounds halves up, also when the computer is a tiny bit below', () => {
    const cfg = testConfig();
    cfg.weapons.power[0] = 10;
    cfg.combat.attack.power = 1.15;
    expect(damages(new TestFight({ cfg }).attack())).toEqual([12]);
  });

  it('is at least 1', () => {
    const cfg = testConfig();
    cfg.combat.attack.power = 0.01;
    expect(damages(new TestFight({ cfg }).attack())).toEqual([1]);
  });

  it('of enemies grows with rank and Element Ground', () => {
    const fight = new TestFight({ enemies: [{ id: 'slowHusk', rank: 3 }], ground: { kind: 'element', element: 'fire' } });
    expect(fight.enemy().maxHp).toBe(190);
    fight.attack();
    fight.answer('none', 'miss');
    expect(fight.state.hp).toBe(50); // 5 × 1.6 × 1.25
  });

  it('of a boss grows on Blood Ground and for a stuck player', () => {
    const boss = (options: object) => new TestFight({ enemies: [{ id: 'frostMatriarch', element: 'ice' }], reason: 'boss', ...options }).enemy();
    expect(boss({})).toMatchObject({ maxHp: 160, damage: 8 });
    expect(boss({ ground: { kind: 'blood' } })).toMatchObject({ maxHp: 200, damage: 10 });
    expect(boss({ reason: 'stuck' })).toMatchObject({ maxHp: 192, damage: 9.6 });
  });

  it('is blocked by shields, one for each hit', () => {
    const fight = new TestFight({ weapon: { element: 'poison' } });
    Object.assign(fight.enemy(), { shields: 1, mark: { element: 'fire', turns: 9, strength: 1, echoed: false } });
    fight.act({ type: 'shoot', target: 0 });
    expect(fight.enemy()).toMatchObject({ shields: 0, hp: 100, stagger: 0, mark: { element: 'fire' } });
    fight.act({ type: 'shoot', target: 0 });
    expect(fight.enemy().hp).toBeLessThan(100);
  });
});

describe('actions', () => {
  it('basic attack: 100%, 8 stagger, 1 MP, and the turn ends', () => {
    const fight = new TestFight({ before: (state) => { state.mp = 4; } });
    expect(damages(fight.attack())).toEqual([8]);
    expect(fight.state.mp).toBe(5);
    expect(fight.enemy().stagger).toBe(8);
    expect(fight.refused({ type: 'attack', target: 0 })).toBe('notYourTurn');
  });

  it('shots: 1 MP each, as many as you like, and 3 times the damage at a weak point', () => {
    const fight = new TestFight();
    expect(damages(fight.act({ type: 'shoot', target: 0 }))).toEqual([3]);
    expect(fight.refused({ type: 'shoot', target: 0, weakPoint: true })).toBe('requirement');
    fight.enemy().weakPointOpen = true;
    fight.enemy().mark = null;
    expect(damages(fight.act({ type: 'shoot', target: 0, weakPoint: true }))).toEqual([8]); // 8 × 0.35 × 3 = 8.4
    expect(fight.enemy().stagger).toBe(16);
    expect(fight.state.mp).toBe(8);
    fight.state.mp = 0;
    expect(fight.refused({ type: 'shoot', target: 0 })).toBe('noMp');
  });

  it('skills cost MP, stagger 12 unless they say otherwise, and add 12 to the gauge', () => {
    const fight = new TestFight({ skills: ['frostNail', 'chainBolt', 'nullStar'], enemies: [{ id: 'slowHusk', element: 'light' }] });
    expect(damages(fight.skill(0))).toEqual([10]);
    expect(fight.state).toMatchObject({ mp: 8, gauge: 12 });
    expect(fight.enemy().stagger).toBe(20);
    fight.defendAll();
    fight.enemy().stagger = 0;
    fight.enemy().mark = null;
    expect(damages(fight.skill(1))).toHaveLength(3);
    expect(fight.enemy().stagger).toBeGreaterThanOrEqual(12); // The first hit leaves a Lightning mark.
    fight.defendAll();
    fight.state.mp = 5;
    expect(fight.refused({ type: 'skill', skill: 2, target: 0 })).toBe('noMp');
  });

  it('special skills: all enemies, never weak, more when staggered, no shields, healing', () => {
    const all = new TestFight({ skills: ['wildfire'], enemies: [{ id: 'slowHusk', element: 'light' }, { id: 'slowHusk', element: 'light' }] });
    expect(damages(all.skill()).slice(0, 2)).toEqual([10, 10]);

    const star = new TestFight({ skills: ['nullStar', 'unravel'], enemies: [{ id: 'slowHusk', element: 'poison' }] });
    expect(damages(star.skill())[0]).toBe(27);

    const judgement = new TestFight({ skills: ['judgement'] });
    judgement.enemy().staggered = true;
    expect(damages(judgement.skill())[0]).toBe(54); // 8 × 3 × 1.5 × 1.5

    const unravel = new TestFight({ skills: ['unravel'], enemies: [{ id: 'slowHusk', element: 'light' }] });
    unravel.enemy().shields = 3;
    expect(damages(unravel.skill())[0]).toBe(8);

    const tithe = new TestFight({ skills: ['nightTithe'], before: (state) => { state.hp = 20; } });
    tithe.skill();
    expect(tithe.state.hp).toBe(22);
  });

  it('an upgraded skill has 30% bigger numbers, or costs 1 MP less', () => {
    const fight = new TestFight({ skills: ['frostNail', 'glacierWall'], enemies: [{ id: 'slowHusk', element: 'light' }] });
    for (const skill of fight.state.gear.skills) skill.upgraded = true;
    expect(damages(fight.skill(0))).toEqual([14]); // 8 × 1.69 = 13.52
    fight.defendAll();
    const before = fight.state.mp;
    fight.skill(1);
    expect(fight.state.mp).toBe(before - 2);
  });

  it('the Reaper may pay 5 HP for 1 MP, but never the last HP', () => {
    const fight = new TestFight({ skills: ['frostNail'], before: (state) => { state.hero = 'reaper'; } });
    fight.act({ type: 'skill', skill: 0, target: 0, payHp: true });
    expect(fight.state).toMatchObject({ mp: 9, hp: 55 });
    fight.defendAll();
    Object.assign(fight.state, { mp: 0, hp: 10 });
    expect(fight.refused({ type: 'skill', skill: 0, target: 0, payHp: true })).toBe('noHp');
    fight.state.hp = 11;
    fight.act({ type: 'skill', skill: 0, target: 0, payHp: true });
    expect(fight.state).toMatchObject({ mp: 0, hp: 1 });
    expect(new TestFight({ skills: ['frostNail'] }).refused({ type: 'skill', skill: 0, target: 0, payHp: true })).toBe('requirement');
  });

  it('the first 2 shots of the Archer in a fight are free, also without MP', () => {
    const fight = new TestFight({ enemies: [{ id: 'bellGolem' }], before: (state) => { state.hero = 'archer'; } });
    fight.state.mp = 0;
    fight.act({ type: 'shoot', target: 0 });
    fight.act({ type: 'shoot', target: 0 });
    expect(fight.refused({ type: 'shoot', target: 0 })).toBe('noMp');
    fight.state.mp = 3;
    fight.act({ type: 'shoot', target: 0 });
    expect(fight.state.mp).toBe(2);
  });

  it('finale: only with a full gauge, 400% and 40 stagger', () => {
    const fight = new TestFight({ enemies: [{ id: 'bellGolem' }] });
    expect(fight.refused({ type: 'finale', target: 0 })).toBe('gaugeNotFull');
    fight.state.gauge = 100;
    expect(damages(fight.act({ type: 'finale', target: 0 }))[0]).toBe(32);
    expect(fight.state.gauge).toBe(0);
    expect(fight.enemy().stagger).toBe(40);
  });

  it('items, swaps and shards work once per turn', () => {
    const fight = new TestFight({
      before: (state) => {
        state.gear.items = ['redVial', 'bellShard', 'blackBread'];
        state.gear.weapons.push({ style: 'bow', element: 'ice', rank: 1, trait: 'patient' });
        state.shards = ['dark', 'dark'];
        state.hp = 10;
      },
    });
    expect(fight.refused({ type: 'useItem', item: 2 })).toBe('onlyOnMap');
    fight.act({ type: 'useItem', item: 0 });
    expect(fight.state.hp).toBe(28);
    expect(fight.refused({ type: 'useItem', item: 0 })).toBe('oncePerTurn');
    fight.act({ type: 'swapWeapon', weapon: 1 });
    expect(fight.refused({ type: 'swapWeapon', weapon: 0 })).toBe('oncePerTurn');
    fight.act({ type: 'breakShard', shard: 0 });
    expect(fight.refused({ type: 'breakShard', shard: 0 })).toBe('oncePerTurn');
    // Only the next hit has the element of the shard.
    fight.act({ type: 'shoot', target: 0 });
    expect(fight.enemy().mark!.element).toBe('dark');
    fight.act({ type: 'shoot', target: 0 });
    expect(fight.enemy().mark!.element).toBe('ice');
    fight.attack();
    fight.defendAll();
    fight.act({ type: 'useItem', item: 0 });
    expect(fight.enemy().stagger).toBeGreaterThanOrEqual(25);
  });

  it('are only possible in a fight, against someone who is there', () => {
    const fight = new TestFight({ enemies: [{ id: 'slowHusk' }, { id: 'slowHusk' }] });
    fight.enemy(1).hp = 0;
    for (const target of [1, 7]) expect(fight.refused({ type: 'attack', target })).toBe('noSuchThing');
    expect(fight.refused({ type: 'defend', hit: 0, answer: 'dodge', result: 'good' })).toBe('wrongHit');
    fight.act({ type: 'flee', pay: 'gold' });
    expect(fight.refused({ type: 'attack', target: 0 })).toBe('onlyInFight');
  });
});

describe('weapon styles', () => {
  it('Blade: tempo grows with main actions and counterattacks, and falls when hit', () => {
    const fight = new TestFight({ weapon: { style: 'blade' } });
    fight.attack();
    expect(fight.fight.hero.tempo).toBe(1);
    fight.answer('parry');
    expect(damages(fight.answer('parry'))).toEqual([10]); // 8 × 1.2 × 1.08 = 10.4
    expect(fight.fight.hero.tempo).toBe(2);
    fight.enemy().stagger = 0;
    expect(damages(fight.attack())).toEqual([9]); // 8 × 1.16
    fight.answer('none', 'miss');
    expect(fight.fight.hero.tempo).toBe(1);
    fight.fight.hero.tempo = 4;
    fight.defendAll();
    fight.enemy().stagger = 0;
    fight.attack();
    expect(fight.fight.hero.tempo).toBe(4);
  });

  it('Staff: a skill uses up motes of other elements for 15% each', () => {
    const fight = new TestFight({ weapon: { style: 'staff' }, skills: ['frostNail', 'glacierWall'], enemies: [{ id: 'slowHusk', element: 'light' }] });
    fight.fight.hero.motes = ['fire', 'dark', 'ice'];
    expect(damages(fight.skill(0))[0]).toBe(14); // 10.4 × 1.3 = 13.52
    expect(fight.fight.hero.motes).toEqual(['ice', 'ice']);
    fight.defendAll();
    // A skill without damage has nothing to add to, so it only leaves its own.
    fight.fight.hero.motes = ['fire'];
    fight.skill(1);
    expect(fight.fight.hero.motes).toEqual(['fire', 'ice']);
  });

  it('Scythe: attacks and skills leave omens, and Reap takes them for 35% each', () => {
    const fight = new TestFight({ skills: ['wildfire'], enemies: [{ id: 'slowHusk' }, { id: 'slowHusk' }] });
    expect(fight.refused({ type: 'reap', target: 0 })).toBe('requirement');
    fight.skill();
    expect(fight.fight.enemies.map(({ omens }) => omens)).toEqual([1, 1]);
    fight.defendAll();
    fight.enemy().omens = 10;
    expect(damages(fight.act({ type: 'reap', target: 0 }))[0]).toBe(28);
    expect(fight.fight.enemies.map(({ omens }) => omens)).toEqual([0, 1]);
  });

  it('Bow: stronger shots, weaker attacks', () => {
    const fight = new TestFight({ weapon: { style: 'bow' } });
    expect(damages(fight.act({ type: 'shoot', target: 0 }))).toEqual([5]);
    fight.enemy().mark = null;
    expect(damages(fight.attack())).toEqual([6]);
  });
});

describe('stagger', () => {
  it('costs the enemy its next turn, and it takes 50% more until then', () => {
    const fight = new TestFight();
    fight.enemy().stagger = 25;
    fight.attack();
    expect(fight.fight).toMatchObject({ combo: null, round: 2 });
    expect(fight.enemy()).toMatchObject({ staggered: false, stagger: 0, staggerMax: 30 });

    const shot = new TestFight();
    shot.enemy().stagger = 28;
    shot.act({ type: 'shoot', target: 0 });
    expect(shot.enemy().staggered).toBe(true);
    shot.enemy().mark = null;
    expect(damages(shot.attack())).toEqual([12]);
  });

  it('takes 20% longer each time for minibosses and bosses', () => {
    const fight = new TestFight({ enemies: [{ id: 'gatekeeper' }] });
    fight.enemy().stagger = 79;
    fight.attack();
    expect(fight.enemy().staggerMax).toBe(96);
  });

  it('from the last parry of its own attack still costs the next turn', () => {
    const fight = new TestFight();
    fight.enemy().stagger = 0;
    fight.attack();
    fight.enemy().stagger = 25;
    fight.defendAll('parry');
    expect(fight.enemy().staggered).toBe(true);
    fight.attack();
    expect(fight.fight.combo).toBeNull();
  });
});

describe('the end of a fight', () => {
  it('is won when nobody is left, also by a free action', () => {
    const fight = new TestFight();
    fight.enemy().hp = 1;
    expect(typesOf(fight.act({ type: 'shoot', target: 0 }))).toContain('fightWon');
    expect(fight.state).toMatchObject({ phase: 'loot', fight: null });
  });

  it('is won when a mark defeats the last one', () => {
    const fight = new TestFight({ skills: ['glacierWall'] });
    Object.assign(fight.enemy(), { hp: 2, mark: { element: 'fire', turns: 2, strength: 1, echoed: false } });
    expect(typesOf(fight.skill())).toContain('fightWon');
  });

  it('is lost at 0 HP, in the middle of an attack', () => {
    const fight = new TestFight();
    fight.attack();
    fight.state.hp = 3;
    fight.answer('none', 'miss');
    expect(fight.state).toMatchObject({ phase: 'lost', hp: 0, stats: { defeatedBy: 'slowHusk' } });
    expect(problemsInState(fight.state, fight.cfg)).toEqual([]);
  });

  it('the second half begins at half HP with its own patterns', () => {
    const cfg = testConfig();
    cfg.enemies.gatekeeper!.patterns.b = { ...pattern('sweep'), opensWeakPoint: true };
    const fight = new TestFight({ cfg, enemies: [{ id: 'gatekeeper' }] });
    fight.enemy().hp = 58;
    expect(typesOf(fight.attack())).toContain('secondHalf');
    expect(fight.fight.combo!.pattern).toBe('gatekeeper.b');
    fight.defendAll('parry');
    expect(fight.enemy().weakPointOpen).toBe(true);
    fight.attack();
    expect(fight.enemy().weakPointOpen).toBe(false);
  });
});

describe('fleeing', () => {
  const two = { enemies: [{ id: 'nightHound' as const }, { id: 'bellGolem' as const }] };

  it('costs as much as the most expensive enemy that is left', () => {
    const fight = new TestFight(two);
    fight.act({ type: 'flee', pay: 'gold' });
    expect(fight.state).toMatchObject({ gold: 1, phase: 'map', fight: null });
    const energy = new TestFight(two);
    const before = energy.state.energy;
    energy.enemy(1).hp = 0;
    energy.act({ type: 'flee', pay: 'energy' });
    expect(energy.state.energy).toBe(before - 2);
  });

  it('costs half with a charm for it, rounded up, and double with Heavy Legs', () => {
    const cfg = testConfig();
    cfg.charms.smugglersKnot = { values: { cheaperFlee: 0.5 } };
    const knot = (worn: boolean) => (state: TestFight['state']) => { state.gear.charms = [{ id: 'smugglersKnot', worn, wins: 0, mastered: false, better: false }]; };
    const price = (options: object) => {
      const fight = new TestFight({ ...two, ...options });
      fight.state.gold = 50;
      fight.act({ type: 'flee', pay: 'gold' });
      return 50 - fight.state.gold;
    };
    expect(price({ cfg, before: knot(true) })).toBe(5);
    expect(price({ cfg, before: knot(false) })).toBe(9);
    expect(price({ before: (state: TestFight['state']) => { state.curses = ['heavyLegs']; } })).toBe(18);
  });

  it('is refused without the price, during an attack, and from minibosses and bosses', () => {
    const poor = new TestFight({ ...two, before: (state) => Object.assign(state, { gold: 8, energy: 3 }) });
    expect(poor.refused({ type: 'flee', pay: 'gold' })).toBe('noGold');
    expect(poor.refused({ type: 'flee', pay: 'energy' })).toBe('noEnergy');
    const attacked = new TestFight();
    attacked.attack();
    expect(attacked.refused({ type: 'flee', pay: 'gold' })).toBe('notYourTurn');
    for (const id of ['gatekeeper', 'frostMatriarch'] as const) {
      expect(new TestFight({ enemies: [{ id }, { id: 'slowHusk' }] }).refused({ type: 'flee', pay: 'gold' })).toBe('cannotFlee');
    }
  });
});

describe('repeating a fight', () => {
  const script: Action[] = [
    { type: 'skill', skill: 0, target: 0 }, ...[0, 1].map((hit): Action => ({ type: 'defend', hit, answer: 'parry', result: 'perfect' })),
    { type: 'shoot', target: 0 }, { type: 'attack', target: 0 },
  ];
  const start = () => new TestFight({ skills: ['chainBolt'], enemies: [{ id: 'slowHusk' }, { id: 'bellGolem' }] });

  it('gives the same result, also when it is saved and loaded after every action', () => {
    const plain = start();
    const saved = start();
    for (const action of script) {
      plain.act(action);
      saved.state = JSON.parse(JSON.stringify(saved.state));
      saved.act(action);
    }
    expect(saved.state).toEqual(plain.state);
  });

  it('goes on from the next hit after loading', () => {
    const fight = new TestFight();
    fight.attack();
    fight.answer('dodge');
    const loaded = JSON.parse(JSON.stringify(fight.state));
    expect(loaded.fight.combo.next).toBe(1);
    expect(applyAction(loaded, { type: 'defend', hit: 0, answer: 'dodge', result: 'good' }, fight.cfg).refusal).toBe('wrongHit');
    expect(applyAction(loaded, { type: 'defend', hit: 1, answer: 'dodge', result: 'good' }, fight.cfg).state!.fight!.combo).toBeNull();
  });
});
