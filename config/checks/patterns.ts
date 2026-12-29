import type { Config, Pattern, AttackTiming } from '../../src/engine/types.ts';
import { HIT_KINDS } from '../../src/engine/ids.ts';
import type { Reporter } from './tools.ts';

/** Its attacks are never too fast to react to, and there is time to press. */
export function checkAttackTiming(r: Reporter, path: string, { slower, window }: AttackTiming, timing: Config['timing']): void {
  r.positive(`${path}.slower`, slower);
  r.positive(`${path}.window`, window);
  const { firstHitAfter, betweenHits, least } = timing;
  const needed = Math.max(least.first / firstHitAfter, least.between / betweenHits) / timing.slower;
  // Rounded, because 1.8 × 1.05 is not exactly that for a computer.
  if (slower < needed - 1e-9) r.add(`${path}.slower`, `must be at least ${needed.toFixed(2)}, or its hits come too fast (timing.least), but is ${slower}`);
}

/** Every pattern can be answered in time, and every list names patterns that exist. */
export function checkPatterns(
  r: Reporter, path: string, patterns: Record<string, Pattern>, lists: Record<string, string[] | undefined>, timing: Config['timing'],
): void {
  for (const [name, { hits }] of Object.entries(patterns)) {
    const at = `${path}.patterns.${name}.hits`;
    if (hits.length === 0) r.add(at, 'needs at least one hit');
    hits.forEach((hit, i) => {
      if (!HIT_KINDS.includes(hit.kind)) r.add(`${at}.${i}.kind`, `must be quick, heavy or sweep, but is ${hit.kind}`);
      r.positive(`${at}.${i}.damage`, hit.damage);
      if (i === 0 && !(hit.at >= timing.firstHitAfter)) r.add(`${at}.0.at`, `must be at least ${timing.firstHitAfter} (timing.firstHitAfter), but is ${hit.at}`);
      if (i > 0 && !(hit.at - hits[i - 1]!.at >= timing.betweenHits)) {
        r.add(`${at}.${i}.at`, `must be at least ${timing.betweenHits} after the hit before it (timing.betweenHits), but is ${hit.at - hits[i - 1]!.at} after it`);
      }
    });
  }
  for (const [list, names] of Object.entries(lists)) {
    if (!names) continue;
    if (names.length === 0) r.add(`${path}.${list}`, 'needs at least one pattern');
    for (const name of names) if (!patterns[name]) r.add(`${path}.${list}`, `names the pattern "${name}", which does not exist`);
  }
}
