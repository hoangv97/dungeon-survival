/** Plays a part of the runs in a thread of its own. */
import { parentPort, workerData } from 'node:worker_threads';
import { configFor } from '../config/index.ts';
import type { Overrides } from '../config/overrides.ts';
import { playRun } from './play.ts';
import type { RunRecord, Wish } from './play.ts';

const { wishes, set } = workerData as { wishes: Wish[]; set: Overrides };
const cfgs = new Map<string, ReturnType<typeof configFor>>();
const records = wishes.map((wish): RunRecord => {
  let cfg = cfgs.get(wish.difficulty);
  if (!cfg) cfgs.set(wish.difficulty, cfg = configFor(wish.difficulty, set));
  return playRun(wish, cfg);
});
parentPort!.postMessage(records);
