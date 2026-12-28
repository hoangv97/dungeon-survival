import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { TEXTS } from '../../../config/text/index.ts';
import { linesOf } from '../../../src/ui/combat/feed.ts';

it('has words for every special rule the engine shows', () => {
  const folder = 'src/engine/combat/rules/';
  const source = readdirSync(folder).map((file) => readFileSync(folder + file, 'utf8')).join('\n');
  const rules = [...source.matchAll(/(?:rule: |show\(\w+, \w+, )'(\w+)'/g)].map(([, rule]) => rule!);
  expect(new Set(rules).size).toBeGreaterThan(15);
  for (const t of Object.values(TEXTS)) {
    for (const rule of rules) expect(linesOf([{ type: 'ruleShown', enemy: 0, rule, value: 3 }], t, () => 'X').join(), rule).toMatch(/\p{L}{2}/u);
  }
});
