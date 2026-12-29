/** What the test arena can start: 4 practice enemies, and everything in the config. */
import { configFor } from '../../config/index.ts';
import { startFight } from '../engine/combat/startFight.ts';
import { ELEMENTS } from '../engine/ids.ts';
import { counterOf, isBoss } from '../engine/lookup.ts';
import { newRun } from '../engine/run/newRun.ts';
import type { BossDef, BossId, Config, DefenceMode, Element, EnemyDef, EnemyId, FighterId, GameEvent, GameState, HitKind, SkillId, WeaponStyle } from '../engine/types.ts';

const hits = (...all: [HitKind, number, number?][]) => ({ hits: all.map(([kind, at, damage = 1]) => ({ kind, at, damage })) });

/** Practice enemies borrow an id, because every fighter needs one from the contract. */
interface Practice { name: string; id: FighterId; enemy?: EnemyDef; boss?: BossDef }
export const PRACTICE: Record<string, Practice> = {
  quick: {
    name: 'Practice: quick', id: 'nightHound',
    enemy: {
      tier: 'monster', hp: 45, speed: 12, slower: 1, window: 1, damage: 3, flee: { gold: 5, energy: 1 },
      patterns: { two: hits(['quick', 700], ['quick', 1050]), three: hits(['quick', 750], ['quick', 1050], ['quick', 1550]) }, order: ['two', 'three'],
    },
  },
  heavy: {
    name: 'Practice: heavy', id: 'slowHusk',
    enemy: {
      tier: 'monster', hp: 60, speed: 6, slower: 1, window: 1, damage: 7, shields: 1, flee: { gold: 3, energy: 1 },
      patterns: { slam: { ...hits(['heavy', 1200]), opensWeakPoint: true }, double: hits(['heavy', 1100], ['heavy', 1900]) }, order: ['slam', 'double'],
    },
  },
  mixed: {
    name: 'Practice: mixed', id: 'bellGolem',
    enemy: {
      tier: 'elite', hp: 80, speed: 10, slower: 1, window: 1, damage: 4, flee: { gold: 12, energy: 3 },
      patterns: {
        feint: hits(['quick', 750], ['heavy', 1350], ['quick', 1700]),
        scythe: { ...hits(['sweep', 900], ['quick', 1250], ['sweep', 1900]), opensWeakPoint: true },
      }, order: ['feint', 'scythe'],
    },
  },
  boss: {
    name: 'Practice: boss with 5 hits', id: 'frostMatriarch',
    boss: {
      element: 'ice', hp: [160, 270, 415], damage: [8, 11, 14], speed: 10, slower: 1, window: 1, rule: 'practice', values: {},
      patterns: {
        storm: hits(['quick', 750, 0.6], ['quick', 1050, 0.6], ['heavy', 1750, 1.2], ['quick', 2200, 0.6], ['sweep', 2850]),
        tides: { ...hits(['sweep', 900], ['sweep', 1500], ['heavy', 2300, 1.2]), opensWeakPoint: true },
        rush: hits(['quick', 650, 0.5], ['quick', 900, 0.5], ['quick', 1150, 0.5], ['quick', 1400, 0.5], ['heavy', 2200, 1.4]),
      }, order: ['storm', 'tides'], secondHalf: ['rush', 'tides', 'storm'],
    },
  },
};

export interface Setup {
  /** A key of PRACTICE, or the id of an enemy or boss. */
  opponent: string;
  count: number;
  act: number;
  style: WeaponStyle;
  element: Element;
  defence: DefenceMode;
  /** timing.slower, to try other speeds. */
  slower: number;
  /** HP is full again on each of your turns. */
  cannotLose: boolean;
}

export const opponents = (cfg: Config): [key: string, name: string][] => [
  ...Object.entries(PRACTICE).map(([key, { name }]): [string, string] => [key, name]),
  ...[...Object.keys(cfg.enemies), ...Object.keys(cfg.bosses)].map((id): [string, string] => [id, id]),
];

export function startPractice(setup: Setup, seed: string): { state: GameState; events: GameEvent[]; cfg: Config } {
  const cfg = configFor('normal', { 'timing.slower': setup.slower });
  // Here you choose the speed, also one that is too fast for the game.
  cfg.timing.least = { first: 0, between: 0 };
  const practice = PRACTICE[setup.opponent];
  const id = practice?.id ?? (setup.opponent as FighterId);
  if (practice?.enemy) cfg.enemies[id as EnemyId] = practice.enemy;
  if (practice?.boss) cfg.bosses[id as BossId] = practice.boss;

  const state = newRun({ seed, hero: 'duelist', difficulty: 'normal', defence: setup.defence, learned: [] }, cfg);
  const rank = setup.act;
  Object.assign(state, { act: setup.act, hp: 60, maxHp: 60, mp: 5, gold: 30, shards: ELEMENTS.slice(0, cfg.run.maxShards) });
  state.gear.weapons = [
    { style: setup.style, element: setup.element, rank, trait: 'keen' },
    { style: setup.style === 'bow' ? 'blade' : 'bow', element: counterOf(cfg, setup.element), rank, trait: 'keen' },
  ];
  // Everything there is, to try all of it. A real run has at most 4 skills.
  state.gear.skills = (Object.keys(cfg.skills) as SkillId[]).map((skill) => ({ id: skill, upgraded: false }));
  state.gear.items = ['redVial', 'blueVial'];

  const turn = { state, events: [] as GameEvent[], cfg };
  const element = isBoss(id) ? cfg.bosses[id]!.element : 'ice';
  const each = isBoss(id) ? 1 : setup.count;
  startFight(turn, Array.from({ length: each }, () => ({ id, element, rank, hpTimes: 1 })), null, isBoss(id) ? 'boss' : 'room');
  return turn;
}
