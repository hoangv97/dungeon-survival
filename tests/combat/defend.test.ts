import { describe, expect, it } from 'vitest';
import { config } from '../../config/index.ts';
import { comboJudge } from '../../src/shared/comboJudge.ts';
import type { Judged } from '../../src/shared/comboJudge.ts';
import { damages, pattern, testConfig, TestFight, typesOf } from './tools.ts';

/** On the first hit of an attack. */
function attacked(options: ConstructorParameters<typeof TestFight>[0] = {}) {
  const fight = new TestFight({ ...options, before: (state) => { state.mp = 3; state.gauge = 0; options.before?.(state); } });
  fight.attack(); // 4 MP
  return fight;
}

describe('answers', () => {
  it('no answer: full damage', () => {
    const fight = attacked();
    fight.answer('none', 'miss');
    expect(fight.state).toMatchObject({ hp: 55, mp: 4, gauge: 0 });
  });

  it('dodge: no damage, and perfect adds 4 to the gauge', () => {
    const fight = attacked();
    fight.answer('dodge');
    expect(fight.state).toMatchObject({ hp: 60, mp: 4, gauge: 0 });
    fight.answer('dodge', 'perfect');
    expect(fight.state).toMatchObject({ hp: 60, mp: 4, gauge: 4 });
  });

  it('parry: 1 MP, 8 gauge, 10 stagger, or 20 when perfect', () => {
    const fight = attacked();
    const before = fight.enemy().stagger;
    fight.answer('parry');
    expect(fight.state).toMatchObject({ hp: 60, mp: 5, gauge: 8 });
    expect(fight.enemy().stagger).toBe(before + 10);
    const perfect = attacked({ enemies: [{ id: 'bellGolem' }, { id: 'slowHusk' }] });
    perfect.answer('parry', 'perfect');
    expect(perfect.enemy(1).stagger).toBe(20);
  });

  it('a Heavy hit cannot be parried, a Sweep cannot be dodged', () => {
    const cfg = testConfig();
    cfg.enemies.slowHusk!.patterns.a = pattern('heavy', 'heavy', 'sweep', 'sweep');
    const fight = attacked({ cfg });
    const taken = (['parry', 'dodge', 'dodge', 'parry'] as const).map((answer) => {
      const before = fight.state.hp;
      fight.answer(answer, 'perfect');
      return before - fight.state.hp;
    });
    expect(taken).toEqual([5, 0, 5, 0]);
  });

  it('Numb Hands: only perfect parries give MP', () => {
    const fight = attacked({ before: (state) => { state.curses = ['numbHands']; } });
    fight.answer('parry');
    expect(fight.state.mp).toBe(4);
    fight.answer('parry', 'perfect');
    expect(fight.state.mp).toBe(5);
  });

  it('guarded hits deal less, and only hits that land use them up', () => {
    const fight = new TestFight({ skills: ['glacierWall'] });
    fight.skill();
    fight.answer('dodge');
    fight.answer('none', 'miss');
    expect(fight.state.hp).toBe(57); // 5 × 0.5 = 2.5
    expect(fight.fight.hero.guarded).toEqual([{ hits: 1, damageTimes: 0.5 }]);
  });

  it('each answer counts once', () => {
    const fight = attacked();
    fight.answer('dodge');
    expect(fight.refused({ type: 'defend', hit: 0, answer: 'dodge', result: 'good' })).toBe('wrongHit');
    expect(fight.refused({ type: 'defend', hit: 1, answer: 'guard', result: 'good' })).toBe('requirement');
  });
});

describe('speed', () => {
  it('one number makes all attacks slower', () => {
    const cfg = testConfig();
    cfg.timing.slower = 1.5;
    expect(attacked({ cfg }).fight.combo!.hits.map(({ at }) => at)).toEqual([1050, 1650]); // 700 and 1100
  });
});

describe('counterattack', () => {
  it('follows when every hit of 2 or more was parried', () => {
    const fight = attacked();
    fight.answer('parry');
    const events = fight.answer('parry');
    expect(typesOf(events)).toContain('comboParried');
    expect(damages(events)).toEqual([10]); // 8 × 1.2 = 9.6
    expect(fight.state.gauge).toBe(8 + 8 + 10);
  });

  it('does not follow after a dodge, a miss, or a single hit', () => {
    for (const other of ['dodge', 'none'] as const) {
      const fight = attacked();
      fight.answer('parry');
      expect(typesOf(fight.answer(other, other === 'none' ? 'miss' : 'good'))).not.toContain('comboParried');
    }
    expect(typesOf(attacked({ enemies: [{ id: 'gatekeeper' }] }).answer('parry'))).not.toContain('comboParried');
  });
});

describe('learning', () => {
  it('a pattern is known once it was seen to the end', () => {
    const fight = attacked();
    fight.answer('dodge');
    expect(fight.state.learned).toEqual([]);
    expect(typesOf(fight.answer('dodge'))).toContain('patternLearned');
    expect(fight.state.learned).toEqual(['slowHusk.a']);
  });
});

describe('no timing', () => {
  const noTiming = (learned: string[] = []) => attacked({
    enemies: [{ id: 'frostMatriarch', element: 'ice' }], before: (state) => Object.assign(state, { defence: 'noTiming', learned }),
  });

  it('pays with 4 Focus for each combo, and never gives perfect', () => {
    const fight = noTiming();
    fight.answer('parry', 'perfect');
    fight.answer('dodge');
    expect(fight.fight.combo).toMatchObject({ focus: 1, answers: [{ result: 'good' }, { result: 'good' }] });
    expect(fight.refused({ type: 'defend', hit: 2, answer: 'parry', result: 'good' })).toBe('noFocus');
    fight.answer('guard');
    expect(fight.state.hp).toBe(56);
    fight.answer('dodge', 'miss');
    expect(fight.state.hp).toBe(56);
  });

  it('hides half of the hits, rounded down, until the pattern is learned', () => {
    const { combo } = noTiming().fight;
    expect(combo!.hidden).toHaveLength(2);
    expect(new Set(combo!.hidden).size).toBe(2);
    expect(noTiming().fight.combo!.hidden).toEqual(combo!.hidden);
    expect(noTiming(['frostMatriarch.a']).fight.combo!.hidden).toEqual([]);
    expect(attacked().fight.combo!.hidden).toEqual([]);
  });
});

describe('judging a combo', () => {
  // Fixed, so tuning config/timing.ts does not matter here.
  const timing = { ...config.timing, dodge: { perfect: 70, good: 180 }, parry: { perfect: 45, good: 90 }, wideTimes: 1.7 };
  const combo = pattern('quick', 'quick', 'quick').hits; // at 700, 1100 and 1500
  const short = (all: Judged[]) => all.map(({ hit, answer, result }) => `${hit} ${answer} ${result}`);
  const judging = (mode: 'normal' | 'wide' = 'normal', first = 0) => comboJudge(combo, first, 10_000, mode, timing);

  it('gives each press to the next hit', () => {
    const judge = judging();
    expect(short([...judge.press('parry', 10_720), ...judge.press('dodge', 11_000), ...judge.press('parry', 11_580)])).toEqual(['0 parry perfect', '1 dodge good', '2 parry good']);
    expect(judge.press('dodge', 11_600)).toEqual([]);
  });

  it('counts a press outside the window as a miss', () => {
    expect(short(judging().press('parry', 10_550))).toEqual(['0 parry miss']);
    expect(short(judging().press('parry', 10_850))).toEqual(['0 parry miss']);
  });

  it.each([20, 60, 100, 150])('pressing again and again every %i ms gives only misses', (every) => {
    const judge = judging();
    const all: Judged[] = [];
    for (let time = 10_000; time < 12_000; time += every) all.push(...judge.press('dodge', time), ...judge.pass(time));
    expect(short(all)).toEqual(['0 dodge miss', '1 dodge miss', '2 dodge miss']);
  });

  it('pressing again and again also fails with the real windows', () => {
    const judge = comboJudge(combo.map((hit) => ({ ...hit, at: hit.at * config.timing.slower })), 0, 0, 'wide', config.timing);
    expect(short([0, 50, 100].flatMap((time) => judge.press('dodge', time)))).toEqual(['0 dodge miss', '1 dodge miss', '2 dodge miss']);
  });

  it('goes on after a hit without an answer', () => {
    const judge = judging();
    expect(judge.pass(10_880)).toEqual([]);
    expect(short(judge.pass(10_881))).toEqual(['0 none miss']);
    // Nearer to the third hit than to the second.
    expect(short(judge.press('parry', 11_480))).toEqual(['1 none miss', '2 parry perfect']);
  });

  it('gives the same answers however often the screen is drawn', () => {
    const play = (frame: number) => {
      const judge = judging('wide');
      const presses = [10_600, 11_190, 11_490];
      const all: Judged[] = [];
      for (let time = 10_000; time < 13_000; time += frame) {
        // A slow screen handles a press late, but with the time when it happened.
        while (presses[0] && presses[0] <= time) all.push(...judge.press('dodge', presses.shift()!));
        all.push(...judge.pass(time));
      }
      return all;
    };
    expect(play(200)).toEqual(play(5));
  });

  it('starts at the next hit after a break', () => {
    expect(short(judging('normal', 2).press('parry', 11_500))).toEqual(['2 parry perfect']);
  });
});
