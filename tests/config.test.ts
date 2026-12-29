import { describe, expect, it } from 'vitest';
import { checkConfig, problemsInConfig } from '../config/check.ts';
import { checkDifficulty } from '../config/checks/difficulty.ts';
import { toText } from '../config/checks/tools.ts';
import { config, configFor } from '../config/index.ts';
import { counterOf } from '../src/engine/lookup.ts';
import { ELEMENTS } from '../src/engine/ids.ts';
import type { Config } from '../src/engine/types.ts';

/** Problems after changing a copy of the config. */
function problemsAfter(change: (cfg: Config) => void): string[] {
  const cfg = structuredClone(config);
  change(cfg);
  return checkConfig(cfg).map(toText);
}

describe('config', () => {
  it('has no problems on any difficulty', () => expect(problemsInConfig()).toEqual([]));

  it.each<[string, (cfg: Config) => void, string]>([
    ['a negative number', (c) => { c.run.countdown[0] = -1; }, 'config/run.ts: run.countdown.0 must be a whole number of 1 or more, but is -1'],
    ['a broken number', (c) => { c.run.energy.start = NaN; }, 'config/run.ts: run.energy.start must be a number, but is NaN'],
    ['chances that do not add up', (c) => { c.map.shapes.twoDoors.bend = 0.6; }, 'config/map.ts: map.shapes.twoDoors must add up to 1, but adds up to 1.1'],
    ['an element without a counter', (c) => { c.elements.beats.fire = 'poison'; }, 'config/elements.ts: elements.beats must have exactly one element that beats ice, but has none'],
    ['skills that pay for themselves', (c) => { c.elements.marks.arcane.mp = 4; }, 'config/elements.ts: elements.marks.arcane.mp must not be above elements.maxStacks (3), or skills would pay for themselves, but is 4'],
    ['a fire without end', (c) => { c.elements.marks.fire.spreads = 2; }, 'config/elements.ts: elements.marks.fire.spreads must be below half of elements.maxStacks (3), or a fire would never end, but is 2'],
    ['too many stacks at once', (c) => { c.weapons.techniques.daggers!.effects = [{ do: 'damage', power: 1, stacks: 4 }]; }, 'config/weapons.ts: weapons.techniques.daggers.effects gives more stacks than elements.maxStacks (3)'],
    ['too few bosses', (c) => { for (const id of ['furnaceKing', 'stormCantor', 'motherBlight', 'unwritten', 'hollowSun'] as const) c.enabled.bosses[id] = false; }, 'config/bosses.ts: enabled.bosses must leave at least 3 bosses on, one for each act, but leaves 2'],
    ['hits too close together', (c) => { c.enemies.nightHound!.patterns.bites!.hits[1]!.at = 800; }, 'config/enemies.ts: enemies.nightHound.patterns.bites.hits.1.at must be at least 250 after the hit before it (timing.betweenHits), but is 100 after it'],
    ['an enemy that is too fast', (c) => { c.enemies.nightHound!.slower = 0.5; }, 'config/enemies.ts: enemies.nightHound.slower must be at least 0.90, or its hits come too fast (timing.least), but is 0.5'],
    ['a pattern that does not exist', (c) => { c.enemies.slowHusk!.order = ['slma']; }, 'config/enemies.ts: enemies.slowHusk.order names the pattern "slma", which does not exist'],
    ['a price that makes gold', (c) => { c.shop.sellFor = 35; }, 'config/shop.ts: shop.sellFor must be below the cheapest weapon or charm (35), or buying and selling makes gold'],
    ['a hero with an unknown skill', (c) => { delete c.skills.kindle; }, 'config/heroes.ts: heroes.weaver.skills names "kindle", which is not in config/skills.ts'],
    ['Naves switched off', (c) => { c.enabled.rooms.nave = false; }, 'config/rooms.ts: enabled.rooms.nave must be true, because Naves keep the way open'],
    ['an event without a way out', (c) => { c.events.burningLibrary!.choices = [{ needs: { gold: 5 }, effects: [] }]; }, 'config/events.ts: events.burningLibrary.choices needs at least one choice without "needs", so the player is never stuck'],
  ])('explains %s', (_, change, message) => expect(problemsAfter(change)).toContain(message));

  it('explains a wrong path in difficulty.ts', () => {
    expect(checkDifficulty(config, { easy: { 'run.enrgy.start': 1 }, normal: {}, hard: {} }).map(toText))
      .toEqual(['config/difficulty.ts: easy "run.enrgy.start" is not the path of a number in the config']);
  });

  it('changes any number by its path, and leaves the original alone', () => {
    const changed = configFor('normal', { 'run.countdown.0': 12, 'enemies.slowHusk.hp': 40, 'does.not.exist': 1 });
    expect(changed.run.countdown).toEqual([12, 15, 16]);
    expect(changed.enemies.slowHusk!.hp).toBe(40);
    expect(config.run.countdown[0]).toBe(14);
    expect(changed).not.toHaveProperty('does');
  });

  it('puts playtest changes on top of the difficulty', () => {
    expect(configFor('hard').run.energy.start).toBeLessThan(configFor('normal').run.energy.start);
    expect(configFor('hard', { 'run.energy.start': 9 }).run.energy.start).toBe(9);
  });

  it('gives each element the counter of the rules', () => {
    expect(ELEMENTS.map((element) => counterOf(config, element))).toEqual(['arcane', 'fire', 'ice', 'lightning', 'poison', 'dark', 'light']);
  });
});
