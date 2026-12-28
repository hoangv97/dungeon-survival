import type { Config, Pattern } from '../../src/engine/types.ts';
import { HIT_KINDS } from '../../src/engine/ids.ts';
import type { Reporter } from './tools.ts';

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
