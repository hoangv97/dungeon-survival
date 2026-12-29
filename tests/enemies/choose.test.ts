import { describe, expect, it } from 'vitest';
import { configFor } from '../../config/index.ts';
import { enemiesFor } from '../../src/engine/combat/choose.ts';
import type { SpawnPlace } from '../../src/engine/combat/choose.ts';
import { canAnswer } from '../../src/engine/combat/defend.ts';
import { enemiesRules } from '../../src/engine/combat/rules/enemies.ts';
import { bossesRules } from '../../src/engine/combat/rules/bosses.ts';
import { BOSSES, ELITES, ENEMIES, MINIBOSSES, MONSTERS } from '../../src/engine/ids.ts';
import { newRun } from '../../src/engine/run/newRun.ts';
import type { EnemyId, FighterId, Ground, Hit } from '../../src/engine/types.ts';
import { comboJudge } from '../../src/shared/comboJudge.ts';
import { timingFor } from '../../src/shared/timing.ts';

const cfg = configFor('normal');
const state = newRun({ seed: 'choose', hero: 'duelist', difficulty: 'normal', defence: 'normal', learned: [] }, cfg);
const groups = (place: SpawnPlace, act = 1, ground: Ground | null = null, count = 600) =>
  Array.from({ length: count }, (_, i) => enemiesFor({ ...state, act }, { place, cell: `${i},0`, ground }, cfg));
const kinds = (all: ReturnType<typeof groups>) => new Set(all.flat().map(({ id }) => id));

describe('everyone', () => {
  it('is in the config, and every rule it names exists', () => {
    expect(Object.keys(cfg.enemies).sort()).toEqual([...ENEMIES].sort());
    expect(Object.keys(cfg.bosses).sort()).toEqual([...BOSSES].sort());
    for (const { rule } of Object.values(cfg.enemies)) if (rule) expect(enemiesRules).toHaveProperty(rule);
    for (const { rule } of Object.values(cfg.bosses)) expect(bossesRules).toHaveProperty(rule);
  });

  it('has a flee price inside the range of the rules, and minibosses have none', () => {
    for (const id of MONSTERS) {
      const { gold, energy } = cfg.enemies[id]!.flee!;
      expect(gold >= 2 && gold <= 10 && energy >= 1 && energy <= 2, id).toBe(true);
    }
    for (const id of ELITES) {
      const { gold, energy } = cfg.enemies[id]!.flee!;
      expect(gold >= 8 && gold <= 20 && energy >= 2 && energy <= 4, id).toBe(true);
    }
    for (const id of MINIBOSSES) expect(cfg.enemies[id]!.flee).toBeUndefined();
  });

  it('has as many patterns as the rules say, and bosses have 3 to 5 hits and a weak point', () => {
    for (const id of MINIBOSSES) expect(Object.keys(cfg.enemies[id]!.patterns)).toHaveLength(2);
    for (const [id, { patterns, order, secondHalf }] of Object.entries(cfg.bosses)) {
      expect([new Set(order).size, new Set(secondHalf).size], id).toEqual([3, 5]);
      for (const { hits } of Object.values(patterns)) expect(hits.length >= 3 && hits.length <= 5, id).toBe(true);
      expect(order.some((name) => patterns[name]!.opensWeakPoint), id).toBe(true);
    }
  });

  it('can be survived without damage in Normal and Wide mode', () => {
    const all: [FighterId, string, Hit[]][] = [...Object.entries(cfg.enemies), ...Object.entries(cfg.bosses)]
      .flatMap(([id, { patterns }]) => Object.entries(patterns).map(([name, { hits }]): [FighterId, string, Hit[]] => [id as FighterId, `${id}.${name}`, hits]));
    for (const mode of ['normal', 'wide'] as const) for (const [id, name, written] of all) {
      const timing = timingFor(cfg, id);
      const hits = written.map((hit) => ({ ...hit, at: hit.at * timing.slower }));
      const judge = comboJudge(hits, 0, 0, mode, timing);
      const answers = hits.flatMap(({ kind, at }) => judge.press(canAnswer(kind, 'dodge') ? 'dodge' : 'parry', at));
      expect(answers.map(({ result }) => result), `${name} ${mode}`).toEqual(hits.map(() => 'perfect'));
      expect(hits.every(({ kind }) => canAnswer(kind, 'dodge') || canAnswer(kind, 'parry'))).toBe(true);
    }
  });
});

describe('groups', () => {
  it('fit their room', () => {
    for (const act of [1, 2, 3]) {
      for (const group of groups('monsterRoom', act)) expect([1, 2]).toContain(group.length);
      expect(kinds(groups('monsterRoom', act))).toEqual(new Set(MONSTERS));
      expect(kinds(groups('eliteRoom', act))).toEqual(new Set(ELITES));
      expect(kinds(groups('minibossSanctum', act))).toEqual(new Set(MINIBOSSES));
      for (const group of groups('event', act)) expect(group).toHaveLength(2);
      for (const group of groups('minibossSanctum', act)) expect(group).toHaveLength(group[0]!.id === 'ashenTwins' ? 2 : 1);
    }
    expect(enemiesFor(state, { place: 'event', cell: '1,1', ground: null }, cfg)).toEqual(enemiesFor(state, { place: 'event', cell: '1,1', ground: null }, cfg));
  });

  it('of a swarm are 3 weak monsters, at least 2 of them Chapel Rats, which are never alone', () => {
    for (const group of groups('swarmRoom')) {
      expect(group).toHaveLength(3);
      expect(group.filter(({ id }) => id === 'chapelRat').length).toBeGreaterThanOrEqual(2);
      for (const { id } of group) expect(cfg.enemies[id as EnemyId]!.hp).toBeLessThanOrEqual(22);
    }
    for (const place of ['monsterRoom', 'event'] as const) for (const group of groups(place)) if (group.length === 1) expect(group[0]!.id).not.toBe('chapelRat');
  });

  it('are one rank stronger on Blood Ground, and half share the element of the boss', () => {
    expect(groups('eliteRoom', 2, { kind: 'blood' }).flat().every(({ rank }) => rank === 3)).toBe(true);
    const all = groups('eliteRoom', 1, null, 4000).flat();
    const share = all.filter(({ element }) => element === cfg.bosses[state.bosses[0]!]!.element).length / all.length;
    // Half, and 1 of 7 of the others by chance.
    expect(share).toBeGreaterThan(0.5 + 0.5 / 7 - 0.03);
    expect(share).toBeLessThan(0.5 + 0.5 / 7 + 0.03);
  });
});
