import type { Check } from './tools.ts';
import { reporter } from './tools.ts';

export const checkRun: Check = ({ run }) => {
  const r = reporter('config/run.ts');
  run.countdown.forEach((rooms, act) => r.whole(`run.countdown.${act}`, rooms, 1));
  r.whole('run.energy.start', run.energy.start, 1);
  r.whole('run.energy.enter', run.energy.enter);
  if (run.energy.max < run.energy.start) r.add('run.energy.max', `must not be below run.energy.start (${run.energy.start}), but is ${run.energy.max}`);
  r.whole('run.mp.start', run.mp.start);
  r.whole('run.mp.atFightStart', run.mp.atFightStart);
  r.whole('run.mp.max', run.mp.max, Math.max(run.mp.start, run.mp.atFightStart));
  r.whole('run.gold.start', run.gold.start);
  r.whole('run.maxShards', run.maxShards);
  r.notNegative('run.stuckBossStronger', run.stuckBossStronger);
  r.notNegative('run.endless.bossHp', run.endless.bossHp);
  r.notNegative('run.endless.bossDamage', run.endless.bossDamage);
  r.share('run.fledHeal', run.fledHeal);
  return r.problems;
};
