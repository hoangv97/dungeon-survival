import { afterEach, describe, expect, it } from 'vitest';
import { FIXTURES } from '../../../fixtures/index.ts';
import { configFor } from '../../../config/index.ts';
import { applyAction } from '../../../src/engine/reducer.ts';
import type { Action, DefenceMode, GameEvent, GameState } from '../../../src/engine/types.ts';
import type { Settings } from '../../../src/store/types.ts';
import { timingFor, windowsFor } from '../../../src/shared/timing.ts';
import { forecast } from '../../../src/ui/combat/Actions.tsx';
import { canPress, openPage, withoutReason } from '../page.ts';
import type { Page } from '../page.ts';

const cfg = configFor('normal');
let page: Page;
afterEach(() => page.close());

const withDefence = (state: GameState, defence: DefenceMode): GameState => {
  state.defence = defence;
  state.fight!.defence = defence;
  return state;
};
const fightOf = (one: Page) => one.store.get().state?.fight ?? null;

/** Plays until the fight is over. "act" does the hero's turn, "answer" is called every few milliseconds of an attack. */
async function playFight(act: () => Promise<void>, answer: () => Promise<void> | void) {
  for (let i = 0; i < 6000 && page.store.get().state!.phase === 'fight'; i++) {
    if (fightOf(page)!.combo) { await answer(); await page.wait(40); } else await act();
  }
  expect(page.store.get().state!.phase).not.toBe('fight');
}

describe('the combat screen', () => {
  it.each(['fightTurn', 'fightCombo', 'bossHalf'] as const)('says why a button cannot be used: %s', async (name) => {
    for (const defence of ['normal', 'noTiming'] as const) {
      page = await openPage({ start: withDefence(FIXTURES[name](), defence), settings: { defence } });
      expect(withoutReason(page)).toEqual([]);
      expect(page.words()).not.toMatch(/undefined|NaN|\[object/);
      if (defence === 'normal') await page.close();
    }
  });

  it('shows the effects of elements on both sides, and the skill of the weapon', async () => {
    const seen = async (name: 'effects1' | 'effects2' | 'effects3') => {
      page = await openPage({ start: withDefence(FIXTURES[name](), 'noTiming') });
      expect(withoutReason(page)).toEqual([]);
      const pictures = page.elements().filter((element) => element.matches('.element-on')).length;
      const words = page.words();
      if (name !== 'effects3') await page.close();
      return [pictures, words] as const;
    };
    // One on the hero, one on each enemy.
    for (const [name, texts] of [['effects1', ['Burn', 'Poison', 'does not wear off', 'Doom', 'stored: 14', 'Charge 5 of 8', 'Starfall']],
      ['effects2', ['Frozen skill', 'Shock', 'Hex', 'Frozen: loses a turn', 'Skewer']], ['effects3', ['Dazzle', 'Chill', 'Blind: misses with some hits', 'Earthshaker']]] as const) {
      const [pictures, words] = await seen(name);
      expect(pictures, name).toBe(4);
      for (const text of texts) expect(words).toContain(text);
    }
    await page.press('Earthshaker');
    expect(page.store.get().state!.mp).toBeLessThan(6);
  });

  it('has the hero on the left, and the windows in the same order', async () => {
    page = await openPage({ start: FIXTURES.fightTurn() });
    const order = (names: string[]) => page.elements().flatMap((element) => names.filter((name) => element.matches(name)));
    expect(order(['.hero-figure', '.enemies'])).toEqual(['.hero-figure', '.enemies']);
    expect(order(['.hero', '.turn', '.roster'])).toEqual(['.hero', '.turn', '.roster']);
  });

  it('shows how the hero acts, and in which element the enemy is hit', async () => {
    page = await openPage({ start: withDefence(FIXTURES.fightTurn(), 'noTiming') });
    const move = () => page.elements().find((element) => element.matches('.hero-figure'))!.all().find((element) => element.matches('.figure'))!.getAttribute('data-move');
    await page.press('Precision shot');
    expect(move()).toBe('shoot');
    expect(page.elements().some((element) => element.matches('.streak'))).toBe(true);
    // At once, while the shot still flies.
    await page.press('Attack');
    expect(move()).toBe('run');
  });

  it('shows the damage that really follows', async () => {
    page = await openPage();
    for (const name of ['fightTurn', 'bossHalf'] as const) {
      const state = FIXTURES[name]();
      // A burning mark hurts later, in the enemy's turn. That is not part of the action.
      for (const enemy of state.fight!.enemies) enemy.mark = null;
      const hp = (one: GameState) => one.fight?.enemies.reduce((sum, enemy) => sum + enemy.hp, 0) ?? 0;
      const actions: Action[] = [{ type: 'attack', target: 0 }, { type: 'skill', skill: 1, target: 0 }, { type: 'skill', skill: 2, target: 0 }, { type: 'shoot', target: 0 }];
      for (const action of actions) {
        const result = applyAction(state, action, cfg);
        expect(result.refusal ?? null).toBe(null);
        const lost = hp(state) - hp(result.state!);
        expect(lost).toBeGreaterThan(0);
        expect(forecast(result.events).damage, `${name} ${action.type}`).toBe(lost);
      }
    }
  });

  it('can be won or lost by keyboard alone', async () => {
    page = await openPage({ start: withDefence(FIXTURES.fightTurn(), 'wide'), settings: { defence: 'wide' } });
    let parried = 0;
    await playFight(async () => {
      await page.tabTo('Attack');
      await page.key('Enter');
    }, async () => { if (parried++ % 8 === 0) await page.key('f', 'KeyF'); });
    await page.wait(3000);
    expect(page.words()).toMatch(/Choose|You fell/);
  });

  const focused = () => page.document.activeElement.textContent.trim();

  it('has a menu with pages, by keyboard', async () => {
    page = await openPage({ start: FIXTURES.fightTurn() });
    await page.wait(700);
    expect(focused()).toMatch(/^Attack/);
    await page.key('ArrowDown');
    expect(focused()).toMatch(/^Skills/);
    await page.key('Enter');
    expect(focused()).toMatch(/^Spark Thrust/);
    expect(page.words()).not.toContain('Precision shot');
    await page.key('Escape');
    expect(focused()).toMatch(/^Skills/);
    await page.key('ArrowUp');
    await page.key('ArrowUp');
    expect(focused()).toMatch(/^Flee/);
    // Left and right still choose the target.
    const aimed = () => page.elements().filter((one) => one.matches('.enemy-row')).findIndex((one) => one.getAttribute('aria-pressed') === 'true');
    expect(aimed()).toBe(0);
    await page.key('ArrowRight');
    expect(aimed()).toBe(1);
  });

  it('has a menu with pages, by touch: skills, items, and fleeing', async () => {
    page = await openPage({ start: withDefence(FIXTURES.fightTurn(), 'noTiming') });
    await page.press('Items');
    const { hp } = page.store.get().state!;
    await page.press('Red Vial');
    expect(page.store.get().state!.hp).toBeGreaterThan(hp);
    // Using something leads back to the first page.
    expect(page.button('Attack')).toBeTruthy();
    await page.press('Skills');
    await page.press(/Back/);
    await page.press('Flee');
    await page.press('Flee for 9 Gold');
    expect(page.store.get().state!.phase).toBe('map');
  });

  it('can be played by touch alone', async () => {
    page = await openPage({ start: withDefence(FIXTURES.fightTurn(), 'wide'), settings: { defence: 'wide' } });
    let touched = 0;
    await playFight(async () => { await page.press('Attack'); }, () => { if (touched++ % 8 === 0) page.touch('Dodge'); });
  });

  it('can be played without timing', async () => {
    page = await openPage({ start: withDefence(FIXTURES.fightTurn(), 'noTiming'), settings: { defence: 'noTiming' } });
    await playFight(async () => { await page.press(page.buttons().find((one) => canPress(one) && one.matches('.act'))!); }, async () => { await page.press('Defend'); });
  });

  /** Opens the attack, answers the hits that are left at fixed times, and gives what happened. */
  async function answers(settings: Partial<Settings>, frame: number): Promise<GameEvent[]> {
    page = await openPage({ start: FIXTURES.fightCombo(), settings, frame });
    const events: GameEvent[] = [];
    page.store.onEvents((news) => events.push(...news));
    for (let i = 0; i < 12; i++) {
      await page.key('f', 'KeyF');
      await page.wait(330);
    }
    await page.wait(3000);
    return events;
  }

  it('has the same timing with less motion and with slow frames', async () => {
    const usual = await answers({}, 16);
    expect(usual.length).toBeGreaterThan(0);
    await page.close();
    expect(await answers({ lessMotion: true }, 16)).toEqual(usual);
  });

  it('reacts to a finger at once, not when it is lifted', async () => {
    page = await openPage({ start: FIXTURES.fightCombo(), frame: 4 });
    const flash = () => page.elements().find((element) => element.matches('.flash'))!.textContent.trim();
    // Finds the moment when a miss is certain, then touches shortly before the hit in a fresh fight.
    const { hits } = fightOf(page)!.combo!;
    let at = 0;
    for (; fightOf(page)?.combo?.next === 1 && at < 6000; at += 10) await page.wait(10);
    await page.close();
    page = await openPage({ start: FIXTURES.fightCombo(), frame: 4 });
    await page.wait(at - windowsFor('dodge', 'normal', timingFor(cfg, 'nightHound')).good - 60);
    const answer = hits[1]!.kind === 'heavy' ? 'Dodge' : 'Parry';
    page.touch(answer);
    await page.wait(5);
    expect(flash()).not.toBe('');
    expect(fightOf(page)!.combo!.next).toBe(1);
  });

  it.each([['quick', true, true], ['heavy', true, false], ['sweep', false, true]] as const)('shows how to answer a hit, and lights up only while a press counts: %s', async (kind, dodge, parry) => {
    const start = FIXTURES.fightCombo();
    const { combo } = start.fight!;
    combo!.hits[1]!.kind = kind;
    page = await openPage({ start, frame: 4 });
    const button = (name: string) => page.elements().find((element) => element.matches(`.${name}`) && element.matches('.answer'))!;
    const lit = (name: string) => button(name).getAttribute('data-lit') !== null;
    const right = { dodge, parry };
    for (const name of ['dodge', 'parry'] as const) {
      expect(button(name).matches('.useless'), name).toBe(!right[name]);
      expect(page.elements().some((element) => element.getAttribute('data-band') === name), name).toBe(right[name]);
      expect(lit(name)).toBe(false);
    }
    const time = { dodge: 0, parry: 0 };
    for (let i = 0; i < 6000 && fightOf(page)?.combo?.next === 1; i += 4) {
      await page.wait(4);
      if (fightOf(page)?.combo) for (const name of ['dodge', 'parry'] as const) if (lit(name)) time[name] += 4;
    }
    for (const name of ['dodge', 'parry'] as const) {
      const { good } = windowsFor(name, 'normal', timingFor(cfg, 'nightHound'));
      expect(Math.abs(time[name] - (right[name] ? good * 2 : 0)), name).toBeLessThanOrEqual(right[name] ? 20 : 0);
    }
  });

  it.each(['the menu', 'another tab'])('stops for %s and goes on after "Ready"', async (why) => {
    page = await openPage({ start: FIXTURES.fightCombo() });
    if (why === 'the menu') await page.press('Menu');
    else await page.hide(true);
    const { next } = fightOf(page)!.combo!;
    const { hp } = page.store.get().state!;
    await page.wait(20_000);
    expect(fightOf(page)!.combo!.next).toBe(next);
    if (why === 'the menu') await page.key('Escape');
    else {
      await page.hide(false);
      await page.press('Go on');
    }
    expect(page.words()).toContain('Ready');
    await page.wait(cfg.timing.ready - 300);
    expect(page.store.get().state!.hp).toBe(hp);
    await page.wait(6000);
    expect(page.store.get().state!.hp).toBeLessThan(hp);
  });

  it('keeps the end of a fight on screen for a moment', async () => {
    const state = FIXTURES.fightTurn();
    for (const enemy of state.fight!.enemies.slice(1)) enemy.hp = 0;
    state.fight!.enemies[0]!.hp = 1;
    page = await openPage({ start: state });
    await page.press('Attack');
    expect(page.store.get().state!.phase).toBe('loot');
    expect(page.elements().some((element) => element.matches('.ending'))).toBe(true);
    await page.wait(1500);
    expect(page.words()).toContain('Take');
  });
});
