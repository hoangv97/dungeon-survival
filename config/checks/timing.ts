import type { Check } from './tools.ts';
import { reporter } from './tools.ts';

export const checkTiming: Check = ({ timing }) => {
  const r = reporter('config/timing.ts');
  for (const answer of ['dodge', 'parry'] as const) {
    r.positive(`timing.${answer}.perfect`, timing[answer].perfect);
    if (timing[answer].good < timing[answer].perfect) r.add(`timing.${answer}.good`, `must not be below timing.${answer}.perfect (${timing[answer].perfect}), but is ${timing[answer].good}`);
  }
  if (!(timing.slower >= 1)) r.add('timing.slower', `must be at least 1, or hits come too close together, but is ${timing.slower}`);
  if (timing.wideTimes < 1) r.add('timing.wideTimes', `must be at least 1, but is ${timing.wideTimes}`);
  r.positive('timing.windowTimes', timing.windowTimes);
  r.positive('timing.firstHitAfter', timing.firstHitAfter);
  r.positive('timing.betweenHits', timing.betweenHits);
  r.notNegative('timing.ready', timing.ready);
  return r.problems;
};
