import { expect, it } from 'vitest';
import { playByPressing } from './player.ts';

it('leads on, whatever is pressed (part 1)', async () => {
  const runs = [];
  for (const seed of ['1-a', '1-b', '1-c']) runs.push(await playByPressing(seed, 220));
  const phases = new Set(runs.flatMap((run) => [...run.phases]));
  for (const phase of ['map', 'fight', 'loot']) expect(phases).toContain(phase);
  for (const { rooms } of runs) expect(rooms).toBeGreaterThan(3);
});
