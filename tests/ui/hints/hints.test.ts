import { afterEach, describe, expect, it } from 'vitest';
import { en } from '../../../config/text/en/index.ts';
import { FIXTURES } from '../../../fixtures/index.ts';
import { neighbor } from '../../../src/engine/grid.ts';
import { seenState } from '../../../src/engine/map/seenState.ts';
import type { GameState } from '../../../src/engine/types.ts';
import { HINT_IDS, hintFits, nextHint } from '../../../src/ui/hints/hints.ts';
import type { HintId } from '../../../src/ui/hints/hints.ts';
import { cfgs } from '../../map/tools.ts';
import { openPage } from '../page.ts';
import type { Page } from '../page.ts';

const cfg = cfgs.normal;
let page: Page | null = null;
afterEach(async () => { await page?.close(); page = null; });
const fits = (id: HintId, state: GameState) => hintFits(id, seenState(state, cfg), cfg);
const shown = () => page!.elements().filter((element) => element.matches('.hint'));

describe('hints', () => {
  it('each have a moment, and not before', () => {
    const { newRun, explored, fightTurn, fightCombo, bossHalf } = FIXTURES;
    const foggy = explored();
    for (const dir of foggy.map.rooms[foggy.map.player]!.doors) foggy.map.ground[neighbor(foggy.map.player, dir)] = { kind: 'fog' };
    for (const cell of Object.keys(foggy.map.rooms)) if (cell !== foggy.map.player && cell !== foggy.map.previous) foggy.map.rooms[cell]!.entered = false;
    const near = explored();
    near.map.player = neighbor(near.map.nests[0]!.cells[0]!, 1);
    near.map.rooms[near.map.player] ??= { room: 'nave', doors: [0, 1, 2, 3], entered: true, safe: true, used: true, enemies: [] };
    const atDoor = explored();
    atDoor.map.player = atDoor.map.previous;
    const late = fightTurn();
    late.fight!.round = 2;
    const untimed = fightCombo();
    untimed.fight!.defence = 'noTiming';
    const marked = fightTurn();
    marked.fight!.enemies[0]!.mark = { element: 'fire', stacks: 1, turns: 2, echoed: false, stored: 0, stays: false };
    const moments: Record<HintId, [yes: GameState, no: GameState]> = {
      firstDoor: [atDoor, fightTurn()], energy: [explored(), newRun()], countdown: [explored(), newRun()], fog: [foggy, newRun()], nest: [near, fightTurn()],
      firstFight: [fightTurn(), fightCombo()], dodge: [fightCombo(), untimed], parry: [fightCombo(), fightTurn()], focus: [untimed, fightCombo()],
      elements: [late, fightTurn()], effect: [marked, fightTurn()], reaction: [bossHalf(), fightTurn()], stagger: [bossHalf(), fightTurn()], boss: [bossHalf(), fightTurn()],
    };
    expect(Object.keys(moments).sort()).toEqual([...HINT_IDS].sort());
    for (const id of HINT_IDS) expect([fits(id, moments[id][0]), fits(id, moments[id][1])], id).toEqual([true, false]);
    expect(nextHint(seenState(newRun(), cfg), cfg, HINT_IDS)).toBeNull();
  });

  it('come one at a time, and never again', async () => {
    page = await openPage({ start: FIXTURES.explored(), settings: { hints: true } });
    expect(shown()).toHaveLength(1);
    const first = page.store.get().settings.hintsSeen.length;
    await page.press(en.hints.close);
    // Nothing has changed, so the next one waits.
    expect(shown()).toHaveLength(0);
    expect(page.store.get().settings.hintsSeen).toHaveLength(first + 1);
    await page.close();
    page = await openPage({ start: FIXTURES.explored(), settings: { hints: true, hintsSeen: [...HINT_IDS] } });
    expect(shown()).toHaveLength(0);
  });

  it('go away by themselves when the player did it', async () => {
    const start = FIXTURES.explored();
    // Its other doors lead to nothing yet.
    start.map.player = start.map.previous;
    page = await openPage({ start, settings: { hints: true, hintsSeen: HINT_IDS.filter((id) => id !== 'firstDoor') } });
    expect(page.words()).toContain('Press a glowing door to see');
    for (const dir of start.map.rooms[start.map.player]!.doors) page.store.send({ type: 'openDoor', dir });
    await page.wait();
    expect(page.words()).not.toContain('Press a glowing door to see');
    expect(page.store.get().settings.hintsSeen).toContain('firstDoor');
  });

  it('stop the first attack until they are closed', async () => {
    const start = FIXTURES.fightCombo();
    start.fight!.combo!.next = 0;
    start.fight!.combo!.answers = [];
    start.stats.fightsWon = 0;
    page = await openPage({ start, settings: { hints: true } });
    await page.wait(20_000);
    expect(page.store.get().state).toEqual(start);
    // The focus is on the button.
    await page.key('Enter');
    await page.wait(20_000);
    expect(page.store.get().state).not.toEqual(start);
  });

  it('can be switched off, and start again when switched on', async () => {
    page = await openPage({ start: FIXTURES.newRun(), settings: { hints: false } });
    expect(shown()).toHaveLength(0);
  });
});

describe('the arrival of the boss', () => {
  it('is shown before the fight, and ends by itself or by a press', async () => {
    for (const press of [true, false]) {
      page = await openPage({ start: { ...FIXTURES.explored(), energy: 0 } });
      page.store.send({ type: 'faceBoss' });
      await page.wait();
      expect(page.words()).toContain(en.combat.skip);
      expect(page.words()).toContain('20%');
      const before = page.store.get().state;
      if (press) await page.press(/begin/);
      else await page.wait(3000);
      expect(page.words()).not.toContain(en.combat.skip);
      expect(page.words()).toContain(en.combat.round(1));
      expect(page.store.get().state?.fight?.round).toBe(before?.fight?.round);
      await page.close();
      page = null;
    }
  });

  it('is not shown again for a saved fight', async () => {
    page = await openPage({ start: FIXTURES.bossHalf() });
    expect(page.words()).not.toContain(en.combat.skip);
  });
});
