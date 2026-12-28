import { afterEach, describe, expect, it } from 'vitest';
import { SKILL_BLOCKED, SKILL_COST } from '../../src/engine/combat/heroActs.ts';
import { bossesRules } from '../../src/engine/combat/rules/bosses.ts';
import { enemiesRules } from '../../src/engine/combat/rules/enemies.ts';
import { gearRules } from '../../src/engine/combat/rules/gear.ts';
import type { ActorKey, CombatRule } from '../../src/engine/types.ts';
import { damages, testConfig, TestFight } from './tools.ts';

afterEach(() => {
  for (const all of [enemiesRules, bossesRules, gearRules]) delete all.test;
});

/** Writes down every call. */
function spy(): { calls: string[]; rule: CombatRule } {
  const calls: string[] = [];
  const add = (name: string, ...more: (ActorKey | boolean | string)[]) => void calls.push([name, ...more].join(' '));
  return {
    calls,
    rule: {
      fightStart: (_, owner) => add('fightStart', owner),
      turnStart: (_, owner, actor) => add('turnStart', owner, actor),
      comboStart: (_, owner, combo) => add('comboStart', owner, combo.pattern),
      beforeDamage: (_, owner, step) => add('beforeDamage', owner, step.source),
      afterHit: (_, owner, step, dealt) => add('afterHit', owner, step.source, String(dealt)),
      afterDefence: (_, owner, combo, hit) => add('afterDefence', owner, combo.answers[hit]!.answer),
      turnEnd: (_, owner, actor) => add('turnEnd', owner, actor),
      fightEnd: (_, owner, won) => add('fightEnd', owner, won),
    },
  };
}

describe('special rules', () => {
  it('are called at every moment, in order', () => {
    const { calls, rule } = spy();
    enemiesRules.test = rule;
    const fight = new TestFight();
    fight.attack();
    fight.answer('dodge');
    fight.answer('none', 'miss');
    fight.enemy().hp = 1;
    fight.attack();
    expect(calls).toEqual([
      'fightStart 0', 'turnStart 0 hero', 'beforeDamage 0 attack', 'afterHit 0 attack 8', 'turnEnd 0 hero',
      'turnStart 0 0', 'comboStart 0 slowHusk.a', 'afterDefence 0 dodge',
      'beforeDamage 0 enemyHit', 'afterHit 0 enemyHit 5', 'afterDefence 0 none', 'turnEnd 0 0',
      'turnStart 0 hero', 'beforeDamage 0 attack', 'afterHit 0 attack 1', 'fightEnd 0 true',
    ]);
  });

  it('of defeated enemies stop, but hear about the end', () => {
    const { calls, rule } = spy();
    enemiesRules.test = rule;
    const fight = new TestFight({ enemies: [{ id: 'slowHusk' }, { id: 'nightHound' }] });
    fight.enemy().hp = 1;
    fight.attack();
    calls.length = 0;
    fight.defendAll();
    fight.act({ type: 'flee', pay: 'gold' });
    expect(calls).toEqual(['fightEnd 0 false']);
  });

  it('can change damage, stop it, and save the hero', () => {
    gearRules.test = { beforeDamage: (_, __, step) => { if (step.source === 'attack') step.times *= 2; if (step.source === 'shoot') step.stopped = true; } };
    const cfg = testConfig();
    cfg.heroes.duelist.rule = 'test';
    const fight = new TestFight({ cfg });
    fight.act({ type: 'shoot', target: 0 });
    expect(fight.enemy().hp).toBe(100);
    expect(damages(fight.attack())).toEqual([16]);
    gearRules.test = { afterHit: ({ state }) => { if (state.hp === 0) state.hp = 1; } };
    fight.state.hp = 2;
    fight.answer('none', 'miss');
    expect(fight.state).toMatchObject({ phase: 'fight', hp: 1 });
  });

  it('can change an attack and hide hits', () => {
    enemiesRules.test = { comboStart: (_, __, combo) => { combo.hits.push({ kind: 'heavy', at: 1500, damage: 1 }); combo.hidden.push(2); } };
    const fight = new TestFight({ before: (state) => { state.defence = 'noTiming'; } });
    fight.attack();
    expect(fight.fight.combo!.hits).toHaveLength(3);
    // The rule hides one, and 1 of the others is hidden because the pattern is new.
    expect(fight.fight.combo!.hidden).toHaveLength(2);
    expect(fight.fight.combo!.hidden).toContain(2);
  });

  it('can hurt the hero at the start of a turn, also deadly', () => {
    bossesRules.test = { turnStart: ({ state }, _, actor) => { if (actor === 'hero') state.hp = 0; } };
    expect(new TestFight({ enemies: [{ id: 'frostMatriarch', element: 'ice' }] }).state).toMatchObject({ phase: 'lost', stats: { defeatedBy: 'frostMatriarch' } });
  });

  it('can block skills and change what they cost', () => {
    const fight = new TestFight({ skills: ['kindle', 'frostNail'] });
    fight.fight.hero.data[SKILL_BLOCKED + 0] = true;
    fight.fight.hero.data[SKILL_COST + 1] = 5;
    expect(fight.refused({ type: 'skill', skill: 0, target: 0 })).toBe('requirement');
    fight.skill(1);
    expect(fight.state.mp).toBe(5);
  });

  it('of skills and items work from their use until the fight ends', () => {
    const { calls, rule } = spy();
    gearRules.test = rule;
    const cfg = testConfig();
    cfg.skills.halo = { element: 'light', mp: 1, effects: [{ do: 'rule', rule: 'test' }] };
    const fight = new TestFight({ cfg, skills: ['halo'] });
    expect(calls).toEqual([]);
    fight.skill();
    expect(calls.slice(0, 2)).toEqual(['fightStart hero', 'turnEnd hero hero']);
  });

  it('that are simple bonuses need no code: charms, traits and trophies', () => {
    const cfg = testConfig();
    cfg.charms.crackedBell = { values: { moreStagger: 0.5 } };
    cfg.trophies.openWound = { values: { cheaperSkills: 1 } };
    const fight = new TestFight({
      cfg, skills: ['frostNail'],
      before: (state) => {
        state.gear.charms = [{ id: 'crackedBell', worn: false, wins: 4, mastered: true, better: true }];
        state.gear.trophies = ['openWound'];
      },
    });
    fight.skill();
    expect(fight.state.mp).toBe(9);
    expect(fight.enemy().stagger).toBe(26); // 20 × 0.75 for weak × 1.75
  });
});
