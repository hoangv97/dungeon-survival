import { describe, expect, it } from 'vitest';
import { configFor } from '../../config/index.ts';
import type { Difficulty, FighterId, Hit } from '../../src/engine/types.ts';
import { comboJudge } from '../../src/shared/comboJudge.ts';
import { timingFor, windowsFor } from '../../src/shared/timing.ts';
import { CIRCLE, clarityAt, lungeAt, radiusAt, REACH, wayAt } from '../../src/ui/combat/approach.ts';

const hits: Hit[] = [{ kind: 'quick', at: 2000, damage: 1 }, { kind: 'heavy', at: 2900, damage: 1 }];
const look = { fades: false, late: 240 };

describe('the way of the attacker', () => {
  it('leads to the hero before the first hit, and stays there', () => {
    expect([wayAt(hits, -100), wayAt(hits, 1350), wayAt(hits, 2900)]).toEqual([0, 1, 1]);
    for (let time = 0; time < 1350; time += 50) expect(wayAt(hits, time + 50)).toBeGreaterThan(wayAt(hits, time));
  });

  it('strikes exactly when each hit lands, after pulling back', () => {
    for (const { at } of hits) {
      expect(lungeAt(hits, at)).toBe(1);
      expect(lungeAt(hits, at - 110)).toBeLessThan(-0.9);
    }
    expect([lungeAt(hits, 0), lungeAt(hits, 2400), lungeAt(hits, 4000)]).toEqual([0, 0, 0]);
  });
});

describe('the ring', () => {
  it('meets the circle when the hit lands', () => {
    expect(radiusAt(0, look)).toBe(CIRCLE);
    for (let left = REACH.usual; left > -240; left -= 40) expect(radiusAt(left - 40, look)).toBeLessThan(radiusAt(left, look));
    expect([clarityAt(REACH.usual + 1, look), clarityAt(500, look), clarityAt(0, look), clarityAt(-241, look)]).toEqual([0, 1, 1, 0]);
  });

  it('is gone before the hit when the combo fades', () => {
    const fading = { ...look, fades: true };
    expect(clarityAt(1500, fading)).toBe(1);
    for (let left = 550; left > -300; left -= 50) expect(clarityAt(left, fading)).toBe(0);
  });
});

describe('the time to answer', () => {
  it('is different for each enemy, and by difficulty', () => {
    const parry = (difficulty: Difficulty, id: FighterId) => windowsFor('parry', 'normal', timingFor(configFor(difficulty), id)).good;
    const slower = (difficulty: Difficulty, id: FighterId) => timingFor(configFor(difficulty), id).slower;
    for (const difficulty of ['easy', 'normal', 'hard'] as const) for (const value of [parry, slower]) {
      expect(value(difficulty, 'slowHusk')).toBeGreaterThan(value(difficulty, 'paleHuntsman'));
      expect(value(difficulty, 'paleHuntsman')).toBeGreaterThan(value(difficulty, 'unwritten'));
    }
    for (const value of [parry, slower]) {
      expect(value('easy', 'nightHound')).toBeGreaterThan(value('normal', 'nightHound'));
      expect(value('normal', 'nightHound')).toBeGreaterThan(value('hard', 'nightHound'));
    }
  });

  it('is never too short, for anyone on any difficulty', () => {
    for (const difficulty of ['easy', 'normal', 'hard'] as const) {
      const cfg = configFor(difficulty);
      const { first, between } = cfg.timing.least;
      for (const [id, { patterns }] of [...Object.entries(cfg.enemies), ...Object.entries(cfg.bosses)]) {
        const { slower } = timingFor(cfg, id as FighterId);
        for (const pattern of Object.values(patterns)) pattern.hits.forEach(({ at }, i) =>
          expect((at - (pattern.hits[i - 1]?.at ?? 0)) * slower, `${difficulty} ${id}`).toBeGreaterThanOrEqual((i ? between : first) - 1));
      }
    }
  });

  it('is shown exactly as it is judged', () => {
    const timing = timingFor(configFor('normal'), 'nightHound');
    for (const answer of ['dodge', 'parry'] as const) for (let time = 1500; time < 3400; time += 7) {
      const judge = comboJudge(hits, 0, 0, 'normal', timing);
      const seen = judge.peek(answer, time);
      const last = judge.press(answer, time).at(-1);
      expect(seen, `${answer} ${time}`).toBe(last && last.answer !== 'none' && last.result !== 'miss' ? last.hit : null);
    }
  });
});
