import { expect } from 'vitest';
import { canPress, openPage, withoutReason } from './page.ts';
import type { Page } from './page.ts';
import { configFor } from '../../config/index.ts';
import { newRun } from '../../src/engine/run/newRun.ts';
import { rngFor } from '../../src/engine/rng.ts';
import { HEROES } from '../../src/engine/ids.ts';

/**
 * Plays by pressing whatever the screens offer, like a child with a phone. It knows no rules.
 * So it finds screens that break, and places from where nothing leads on.
 */
export async function playByPressing(seed: string, presses: number): Promise<{ phases: Set<string>; rooms: number }> {
  const random = rngFor(seed, 'presses').next;
  const hero = HEROES[Math.floor(random() * HEROES.length)]!;
  const state = newRun({ seed, hero, difficulty: 'easy', defence: 'noTiming', learned: [] }, configFor('easy'));
  // Enough for a long way, so more screens are seen.
  Object.assign(state, { hp: 400, maxHp: 400 });
  const page: Page = await openPage({ start: state, settings: { defence: 'noTiming', lessMotion: true } });
  const phases = new Set<string>();
  let same = 0;
  try {
    for (let i = 0; i < presses; i++) {
      const run = page.store.get().state;
      if (!run) break;
      phases.add(run.phase);
      if (run.phase === 'won' || run.phase === 'lost') break;
      // The last look at a fight passes by itself.
      const over = page.elements().some((one) => one.matches('.over'));
      const usable = over ? [] : page.buttons().filter((button) => canPress(button) && !/^(Menu|Bag|Closer|Farther|To your hero|Back to start)/.test(button.getAttribute('aria-label') ?? button.textContent));
      const ways = usable.filter((button) => button.matches('.way'));
      // A panel that opened is looked at first: cards, and the buttons to build and enter.
      const beside = usable.filter((button) => page.elements().find((one) => one.matches('.side'))?.all().includes(button));
      // The highlighted button leads on.
      const main = beside.filter((button) => button.matches('.main'));
      const luck = random();
      const choices = luck < 0.35 && main.length > 0 ? main : luck < 0.6 && beside.length > 0 ? beside : luck < 0.9 && ways.length > 0 ? ways : usable;
      if (choices.length === 0) { await page.wait(1500); same += 1; expect(same, `${seed}: nothing can be pressed`).toBeLessThan(5); continue; }
      same = 0;
      const built = Object.keys(run.map.rooms).length;
      await page.press(choices[Math.floor(random() * choices.length)]!);
      // Just after building, the map takes no presses for a moment.
      if (Object.keys(page.store.get().state?.map.rooms ?? {}).length !== built) await page.wait(400);
      expect(withoutReason(page), `${seed} ${i}`).toEqual([]);
      expect(page.words(), `${seed} ${i}`).not.toMatch(/undefined|NaN|\[object/);
    }
    return { phases, rooms: page.store.get().state?.stats.roomsEntered ?? 0 };
  } finally {
    await page.close();
  }
}
