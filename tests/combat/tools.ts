/** Fights for tests. Enemies and skills are fixed here, so changes in config/ by later steps do not matter. */
import { expect } from 'vitest';
import { configFor } from '../../config/index.ts';
import { startFight } from '../../src/engine/combat/startFight.ts';
import { applyAction } from '../../src/engine/reducer.ts';
import { newRun } from '../../src/engine/run/newRun.ts';
import type { Action, Answer, Config, Element, FightReason, Fighter, GameEvent, GameState, Ground, HitKind, Mark, Pattern, SkillId, Spawn, TimingResult, Weapon } from '../../src/engine/types.ts';

export const pattern = (...kinds: HitKind[]): Pattern => ({ hits: kinds.map((kind, i) => ({ kind, at: 700 + i * 400, damage: 1 })) });

/** A config with one enemy of each tier and one skill of each kind. */
export function testConfig(): Config {
  const cfg = configFor('normal');
  // Heroes and gear are tested in tests/gear.
  cfg.heroes.duelist.values = {};
  cfg.combat.enemyHp = 1;
  cfg.enemies = {
    // As fast as the hero, so turns alternate.
    slowHusk: { tier: 'monster', hp: 100, speed: 10, slower: 1, window: 1, damage: 5, patterns: { a: pattern('quick', 'quick') }, order: ['a'], flee: { gold: 3, energy: 1 }, rule: 'test' },
    nightHound: { tier: 'monster', hp: 100, speed: 20, slower: 1, window: 1, damage: 5, patterns: { a: pattern('quick') }, order: ['a'], flee: { gold: 9, energy: 2 } },
    bellGolem: { tier: 'elite', hp: 100, speed: 5, slower: 1, window: 1, damage: 5, patterns: { a: pattern('heavy', 'sweep', 'quick') }, order: ['a'], flee: { gold: 7, energy: 4 } },
    gatekeeper: { tier: 'miniboss', hp: 100, speed: 10, slower: 1, window: 1, damage: 5, patterns: { a: pattern('quick'), b: { ...pattern('sweep'), opensWeakPoint: true } }, order: ['a'], secondHalf: ['b'] },
  };
  cfg.bosses.frostMatriarch = {
    element: 'ice', hp: [160, 270, 415], damage: [8, 11, 14], speed: 10, slower: 1, window: 1, rule: 'test', values: {},
    patterns: { a: pattern('quick', 'quick', 'heavy', 'quick', 'sweep') }, order: ['a'], secondHalf: ['a'],
  };
  cfg.skills = {
    kindle: { element: 'fire', mp: 1, effects: [{ do: 'damage', power: 0.6, stacks: 2 }] },
    wildfire: { element: 'fire', mp: 4, effects: [{ do: 'damage', power: 1.3, to: 'allEnemies' }] },
    frostNail: { element: 'ice', mp: 2, stagger: 20, effects: [{ do: 'damage', power: 1.3 }] },
    chainBolt: { element: 'lightning', mp: 3, effects: [{ do: 'damage', power: 0.7, hits: 3, to: 'randomEnemy' }] },
    stormStep: { element: 'lightning', mp: 3, effects: [{ do: 'damage', power: 1.2 }, { do: 'turnShift', who: 'hero', turns: -0.5 }] },
    glacierWall: { element: 'ice', mp: 3, effects: [{ do: 'guardHits', hits: 2, damageTimes: 0.5 }] },
    nullStar: { element: 'arcane', mp: 6, effects: [{ do: 'damage', power: 3.4, neverWeak: true }] },
    judgement: { element: 'light', mp: 5, effects: [{ do: 'damage', power: 3, more: { if: 'staggered', times: 1.5 } }] },
    unravel: { element: 'arcane', mp: 3, effects: [{ do: 'removeShields' }, { do: 'damage', power: 1 }] },
    nightTithe: { element: 'dark', mp: 2, effects: [{ do: 'damage', power: 1 }, { do: 'healFromDamage', share: 0.25 }] },
  };
  cfg.items.whetstone = { price: 8, when: 'fight', effects: [{ do: 'bonusDamage', share: 0.4 }] };
  cfg.items.bellShard = { price: 11, when: 'fight', effects: [{ do: 'stagger', amount: 25 }] };
  return cfg;
}

export interface Options {
  cfg?: Config;
  enemies?: (Partial<Spawn> & { id: Spawn['id'] })[];
  weapon?: Partial<Weapon>;
  skills?: SkillId[];
  ground?: Ground | null;
  reason?: FightReason;
  /** Changes the state before the fight starts. */
  before?: (state: GameState) => void;
}

/** A fight that goes on with every action. A plain Light weapon of rank 1 (8 power) against a Fire enemy is neither strong nor weak. */
export class TestFight {
  state: GameState;
  cfg: Config;
  events: GameEvent[] = [];

  constructor({ cfg = testConfig(), enemies = [{ id: 'slowHusk' }], weapon, skills = [], ground = null, reason = 'room', before }: Options = {}) {
    this.cfg = cfg;
    const plain = testConfig();
    plain.heroes.duelist.skills = [];
    this.state = newRun({ seed: 'test', hero: 'duelist', difficulty: 'normal', defence: 'normal', learned: [] }, plain);
    // "patient" has no entry in the sample config, so this weapon has no trait.
    if (!weapon?.trait) delete cfg.weapons.traits.patient;
    this.state.gear.weapons = [{ style: 'scythe', element: 'light', rank: 1, trait: 'patient', ...weapon }];
    this.state.gear.skills = skills.map((id) => ({ id, upgraded: false }));
    Object.assign(this.state, { hp: 60, maxHp: 60, mp: 10 });
    before?.(this.state);
    startFight({ state: this.state, events: this.events, cfg }, enemies.map((enemy) => ({ element: 'fire', rank: 1, hpTimes: 1, ...enemy })), ground, reason);
  }

  get fight() { return this.state.fight!; }
  enemy(key = 0): Fighter { return this.fight.enemies[key]!; }

  /** Must be possible. */
  act(action: Action): GameEvent[] {
    const result = applyAction(this.state, action, this.cfg);
    expect(result.refusal, action.type).toBeUndefined();
    this.state = result.state;
    this.events.push(...result.events);
    return result.events;
  }
  refused(action: Action) { return applyAction(this.state, action, this.cfg).refusal; }

  answer(answer: Answer, result: TimingResult = 'good') { return this.act({ type: 'defend', hit: this.fight.combo!.next, answer, result }); }
  /** Answers everything until the hero may act or the fight is over. */
  defendAll(answer: Answer = 'dodge', result: TimingResult = 'good') {
    while (this.state.fight?.combo) this.answer(answer, result);
  }
  attack(target = 0) { return this.act({ type: 'attack', target }); }
  skill(skill = 0, target = 0) { return this.act({ type: 'skill', skill, target }); }
}

/** The element on an enemy, as hits leave it. */
export const mark = (element: Element, stacks = 1, more: Partial<Mark> = {}): Mark => ({ element, stacks, turns: 2, echoed: false, stored: 0, stays: false, ...more });

export const damages = (events: GameEvent[]) => events.flatMap((event) => (event.type === 'enemyHit' ? [event.damage] : []));
export const typesOf = (events: GameEvent[]) => events.map(({ type }) => type);
