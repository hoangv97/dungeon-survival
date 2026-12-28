/** Turns many runs into lines to read. The goals are those of BUILD_PLAN.md, step 15. */
import type { Defender } from './defenders.ts';
import { DEFENDER_NAMES } from './defenders.ts';
import type { RunRecord, Wish } from './play.ts';

export type Played = Wish & RunRecord;

const percent = (share: number) => `${(share * 100).toFixed(1)}%`;
const mean = (all: number[]) => (all.length === 0 ? NaN : all.reduce((sum, one) => sum + one, 0) / all.length);
const share = <T>(all: T[], fits: (one: T) => boolean) => (all.length === 0 ? NaN : all.filter(fits).length / all.length);
const wins = (runs: Played[]) => share(runs, ({ won }) => won);
const ids = <T>(all: T[]) => [...new Set(all)];
const spread = (all: number[]) => Math.max(...all) - Math.min(...all);

const WIN_GOAL: Record<Defender, number> = { weak: 0.1, average: 0.25, strong: 0.45 };
const near = (goal: number) => 0.04 + goal * 0.05;

interface Goal { name: string; now: string; wanted: string; met: boolean }

/** Only for runs on Normal with the plan player. */
export function goalsOf(runs: Played[]): Goal[] {
  const goals: Goal[] = [];
  const add = (name: string, now: string, wanted: string, met: boolean) => goals.push({ name, now, wanted, met });
  for (const who of DEFENDER_NAMES) {
    const own = runs.filter((run) => run.who === who);
    if (own.length === 0) continue;
    const goal = WIN_GOAL[who];
    add(`Runs won, ${who}`, percent(wins(own)), percent(goal), Math.abs(wins(own) - goal) <= near(goal));
    const heroes = ids(own.map(({ hero }) => hero));
    if (heroes.length > 1) {
      const each = heroes.map((hero) => wins(own.filter((run) => run.hero === hero)));
      add(`Heroes, ${who}`, `${heroes.map((hero, i) => `${hero} ${percent(each[i]!)}`).join(', ')}`, 'within 5 points', spread(each) <= 0.05);
    }
  }
  const bosses = runs.flatMap((run) => run.bosses.map((fight) => ({ ...fight, who: run.who })));
  const stuck = share(bosses, (fight) => fight.stuck);
  add('Acts that end by being stuck', percent(stuck), '5% to 15%', stuck >= 0.05 && stuck <= 0.15);
  const fights = mean(bosses.map((fight) => fight.fights));
  add('Won fights before a boss', fights.toFixed(1), '5 to 7', fights >= 5 && fights <= 7);
  const rounds = mean(bosses.filter(({ won }) => won).map((fight) => fight.rounds));
  add('Rounds of a won boss fight', rounds.toFixed(1), '8 to 14', rounds >= 8 && rounds <= 14);
  const names = ids(bosses.map(({ boss }) => boss));
  const each = names.map((boss) => share(bosses.filter((fight) => fight.boss === boss), ({ won }) => won));
  add('Fights won against each boss', names.map((boss, i) => `${boss} ${percent(each[i]!)}`).join(', '), 'within 10 points', spread(each) <= 0.1);
  const rare = [...offered(runs)].filter(([name, [seen, taken]]) => seen >= 100 && taken / seen < 0.1 && !name.startsWith('choice'));
  add('Things taken less than 10% of the time', rare.map(([name, [seen, taken]]) => `${name} ${percent(taken / seen)}`).join(', ') || 'none', 'none', rare.length === 0);
  return goals;
}

function offered(runs: Played[]): Map<string, [number, number]> {
  const all = new Map<string, [number, number]>();
  for (const { offers } of runs) for (const [name, [seen, taken]] of Object.entries(offers)) {
    const sum = all.get(name) ?? [0, 0];
    all.set(name, [sum[0] + seen, sum[1] + taken]);
  }
  return new Map([...all].sort(([a], [b]) => a.localeCompare(b)));
}

export function reportOf(runs: Played[], details: boolean): string {
  const lines: string[] = [];
  const title = (text: string) => lines.push('', text, '-'.repeat(text.length));
  const faults = runs.filter(({ fault }) => fault);
  lines.push(`${runs.length} runs, ${percent(wins(runs))} won, ${mean(runs.map(({ actions }) => actions)).toFixed(0)} actions on average`);
  if (faults.length > 0) lines.push(`FAULTS: ${faults.length}. The first: ${faults[0]!.fault}`);

  title('Runs won');
  const heroes = ids(runs.map(({ hero }) => hero));
  lines.push(['difficulty', 'player', 'defender', ...heroes, 'all'].map((one) => one.padEnd(11)).join(''));
  for (const difficulty of ids(runs.map((run) => run.difficulty))) for (const player of ids(runs.map((run) => run.player))) for (const who of ids(runs.map((run) => run.who))) {
    const own = runs.filter((run) => run.difficulty === difficulty && run.player === player && run.who === who);
    if (own.length > 0) lines.push([difficulty, player, who, ...heroes.map((hero) => percent(wins(own.filter((run) => run.hero === hero)))), percent(wins(own))].map((one) => one.padEnd(11)).join(''));
  }

  const usual = runs.filter(({ difficulty, player }) => difficulty === 'normal' && player === 'plan');
  if (usual.length > 0) {
    title('Goals on Normal');
    for (const { name, now, wanted, met } of goalsOf(usual)) lines.push(`${met ? 'ok ' : 'NOT'} ${name}: ${now} (wanted: ${wanted})`);
  }

  title('Each boss fight');
  lines.push('act  reached  won     stuck   HP     energy  MP    gold  fights  mastered charms  rounds');
  const bosses = runs.flatMap((run) => run.bosses);
  for (const act of [1, 2, 3]) {
    const own = bosses.filter((fight) => fight.act === act);
    if (own.length === 0) continue;
    const of = (value: (fight: (typeof own)[number]) => number) => mean(own.map(value)).toFixed(1);
    lines.push(`${act}    ${percent(own.length / runs.length).padEnd(8)} ${percent(share(own, ({ won }) => won)).padEnd(7)} ${percent(share(own, ({ stuck }) => stuck)).padEnd(7)} ${percent(mean(own.map(({ hp }) => hp))).padEnd(6)} ${of((f) => f.energy).padEnd(7)} ${of((f) => f.mp).padEnd(5)} ${of((f) => f.gold).padEnd(5)} ${of((f) => f.fights).padEnd(7)} ${of((f) => f.masteredCharms).padEnd(16)} ${of((f) => f.rounds)}`);
  }

  title('Where runs end');
  const lost = runs.filter(({ won, fault }) => !won && !fault);
  for (const act of [1, 2, 3]) {
    const own = lost.filter((run) => run.act === act);
    const causes = new Map<string, number>();
    for (const { diedTo, diedIn } of own) {
      const cause = `${diedTo}${diedIn === 'boss' ? '' : ` (${diedIn})`}`;
      causes.set(cause, (causes.get(cause) ?? 0) + 1);
    }
    const inFights = own.filter(({ diedIn }) => diedIn !== 'boss' && diedIn !== 'stuck').length;
    lines.push(`Act ${act}: ${percent(own.length / runs.length)} of all runs, ${percent(own.length ? inFights / own.length : 0)} of them before the boss`);
    lines.push(`  ${[...causes].sort((a, b) => b[1] - a[1]).slice(0, details ? 40 : 8).map(([cause, times]) => `${cause} ${times}`).join(', ')}`);
  }
  lines.push(`The longest fight against monsters: ${mean(runs.map(({ longest }) => longest)).toFixed(1)} rounds on average, ${percent(share(runs, ({ longest }) => longest > 12))} of runs have one of more than 12`);

  if (details) {
    title('Offered and taken');
    for (const [name, [seen, taken]] of offered(runs)) lines.push(`${name.padEnd(34)} ${String(seen).padStart(7)} ${seen > 0 ? percent(taken / seen).padStart(7) : String(taken).padStart(7)}`);
  }
  return lines.join('\n');
}
