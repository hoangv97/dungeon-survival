/**
 * The simulator: plays many runs without a screen and reports what happened.
 *
 *   npm run sim -- --runs 1000 --hero duelist --difficulty normal --defender average --set run.countdown.0=12
 *
 * Each of these can be a list with commas, or "all". --runs is for each combination.
 * --player stretch makes weak fights last. --details adds how often each thing is taken. --seed starts other runs.
 */
import { availableParallelism } from 'node:os';
import { parseArgs } from 'node:util';
import { Worker } from 'node:worker_threads';
import { problemsInConfig } from '../config/check.ts';
import { config, configFor } from '../config/index.ts';
import { listNumbers } from '../config/overrides.ts';
import type { Overrides } from '../config/overrides.ts';
import { DIFFICULTIES, HEROES } from '../src/engine/ids.ts';
import { DEFENDER_NAMES, PLAYERS } from './defenders.ts';
import type { RunRecord, Wish } from './play.ts';
import { reportOf } from './report.ts';

function stop(message: string): never {
  console.error(message);
  process.exit(1);
}

const { values } = parseArgs({
  options: {
    runs: { type: 'string', default: '100' }, hero: { type: 'string', default: 'all' }, difficulty: { type: 'string', default: 'normal' },
    defender: { type: 'string', default: 'all' }, player: { type: 'string', default: 'plan' }, set: { type: 'string', multiple: true, default: [] },
    seed: { type: 'string', default: 'sim' }, details: { type: 'boolean', default: false }, threads: { type: 'string' },
  },
});

function listOf<T extends string>(name: string, given: string, all: readonly T[]): T[] {
  if (given === 'all') return [...all];
  const wanted = given.split(',');
  const wrong = wanted.find((one) => !(all as readonly string[]).includes(one));
  if (wrong !== undefined) stop(`--${name}: "${wrong}" does not exist. Use ${all.join(', ')} or all.`);
  return wanted as T[];
}

function numberOf(name: string, text: string | undefined, least: number): number {
  const number = Number(text);
  if (!Number.isInteger(number) || number < least) stop(`--${name} must be a whole number from ${least}, not "${text}".`);
  return number;
}

const paths = new Set(listNumbers(config).map(([path]) => path));
const set: Overrides = {};
for (const one of values.set) {
  const [path = '', text = ''] = one.split('=');
  if (!paths.has(path)) stop(`--set: "${path}" is not a number in the config. Example: --set run.countdown.0=12`);
  if (text.trim() === '' || Number.isNaN(Number(text))) stop(`--set: "${one}" needs a number after "=".`);
  set[path] = Number(text);
}

const runs = numberOf('runs', values.runs, 1);
const difficulties = listOf('difficulty', values.difficulty, DIFFICULTIES);
const problems = problemsInConfig(configFor(difficulties[0]!, set));
if (problems.length > 0) stop(`The config has mistakes:\n${problems.join('\n')}`);

// The same seeds for every combination, so they can be compared.
const wishes: Wish[] = Array.from({ length: runs }, (_, i) => `${values.seed}-${i}`).flatMap((seed) =>
  difficulties.flatMap((difficulty) => listOf('player', values.player, PLAYERS).flatMap((player) =>
    listOf('defender', values.defender, DEFENDER_NAMES).flatMap((who) => listOf('hero', values.hero, HEROES).map((hero) => ({ seed, hero, difficulty, who, player }))))));

// One core stays free for everything else on the computer.
const threads = Math.min(values.threads ? numberOf('threads', values.threads, 1) : Math.max(1, availableParallelism() - 1), wishes.length);
const parts = Array.from({ length: threads }, (_, part) => wishes.filter((_, i) => i % threads === part));
const played = await Promise.all(parts.map(async (part) => {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { workerData: { wishes: part, set } });
  const records = await new Promise<RunRecord[]>((done, failed) => {
    worker.once('message', done);
    worker.once('error', failed);
  });
  return part.map((wish, i) => ({ ...wish, ...records[i]! }));
}));

const all = played.flat();
if (Object.keys(set).length > 0) console.log(`Changed: ${Object.entries(set).map(([path, value]) => `${path} = ${value}`).join(', ')}`);
console.log(reportOf(all, values.details));
if (all.some(({ fault }) => fault)) process.exitCode = 1;
