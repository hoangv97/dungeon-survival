import { afterEach, describe, expect, it, vi } from 'vitest';
import { FIXTURES } from '../../../fixtures/index.ts';
import type { FixtureName } from '../../../fixtures/index.ts';
import { TEXTS } from '../../../config/text/index.ts';
import { DIFFICULTIES, HEROES } from '../../../src/engine/ids.ts';
import type { SaveStorage } from '../../../src/store/storage.ts';
import { FakeEvent, openPage, withoutReason } from '../page.ts';
import type { Page } from '../page.ts';

let page: Page;
afterEach(() => { vi.restoreAllMocks(); return page.close(); });

function memory(): SaveStorage {
  const data = new Map<string, string>();
  return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => void data.set(key, value), removeItem: (key: string) => void data.delete(key) } as SaveStorage;
}
const cardOf = (name: string) => page.elements().find((element) => element.matches('.card') && element.textContent.startsWith(name))!;

describe('the start screen', () => {
  it('starts a run by keyboard, and continues it after a reload', async () => {
    const storage = memory();
    page = await openPage({ storage });
    expect(page.words()).not.toContain('Continue');
    for (const button of ['New run', 'The Reaper', 'Hard', 'Begin']) { await page.tabTo(button); await page.key('Enter'); }
    expect(page.store.get().state).toMatchObject({ hero: 'reaper', difficulty: 'hard', phase: 'map' });
    const { seed } = page.store.get().state!;
    await page.close();
    page = await openPage({ storage });
    await page.press('Continue');
    expect(page.store.get().state!.seed).toBe(seed);
    expect(page.words()).toContain('You are here');
  });

  it('asks before it replaces a run', async () => {
    const storage = memory();
    page = await openPage({ storage });
    await page.press('New run');
    await page.press('Begin');
    const { seed } = page.store.get().state!;
    await page.press('Menu');
    await page.press('Back to start');
    await page.press('New run');
    await page.press('Begin');
    expect(page.store.get().state!.seed).toBe(seed);
    await page.press('Cancel');
    expect(page.store.get().state!.seed).toBe(seed);
    await page.press('Begin');
    await page.press(TEXTS.en.screens.replace);
    expect(page.store.get().state!.seed).not.toBe(seed);
  });

  it('shows every hero and difficulty', async () => {
    page = await openPage();
    await page.press('New run');
    for (const id of HEROES) expect(cardOf(TEXTS.en.gear.hero[id].name)).toBeTruthy();
    for (const id of DIFFICULTIES) expect(cardOf(TEXTS.en.common.difficulty[id])).toBeTruthy();
  });

  it('takes the name of the game from the texts', async () => {
    const before = TEXTS.en.common.gameName;
    (TEXTS.en.common as { gameName: string }).gameName = 'Another Name';
    page = await openPage();
    (TEXTS.en.common as { gameName: string }).gameName = before;
    expect(page.words()).toContain('Another Name');
    expect(page.words()).not.toContain(before);
    expect(page.document.title).toBe('Another Name');
  });
});

describe('languages', () => {
  /** Texts with real words. Numbers, keys and symbols are the same in both languages. */
  const wordsIn = (one: Page) => one.words().split('\n').map((line) => line.trim()).filter((line) => /\p{L}{3,}/u.test(line));
  const SAME = ['Menu', 'English', 'Tiếng Việt', TEXTS.en.common.gameName];
  const PAGES: [string, FixtureName | null, string[]][] = [
    ['start', null, []], ['new run', null, ['newRun']], ['Compendium', null, ['compendium']], ['How to play', null, ['howToPlay']], ['settings', null, ['settings']],
    ...(['cards', 'loot', 'shop', 'event', 'stuck', 'fightTurn', 'fightCombo', 'bossHalf', 'won', 'lost'] as const).map((name): [string, FixtureName, string[]] => [name, name, []]),
  ];
  it.each(PAGES)('change every text at once: %s', async (_, fixture, path) => {
    page = await openPage({ start: fixture && FIXTURES[fixture]() });
    for (const step of path) await page.press(TEXTS.en.screens[step as 'newRun']);
    const english = new Set(wordsIn(page));
    expect(english.size).toBeGreaterThan(2);
    page.store.changeSettings({ language: 'vi' });
    await page.wait();
    expect(page.document.documentElement).toMatchObject({ lang: 'vi' });
    expect(wordsIn(page).filter((line) => english.has(line) && !SAME.includes(line))).toEqual([]);
  });
});

describe('the menus', () => {
  it('show only a "?" for what was not found', async () => {
    page = await openPage();
    await page.press('Compendium');
    const names = [...Object.values(TEXTS.en.bosses.boss), ...Object.values(TEXTS.en.enemies.enemy), ...Object.values(TEXTS.en.gear.skill), ...Object.values(TEXTS.en.rooms.room)].map(({ name }) => name);
    for (const tab of page.buttons().filter((one) => one.getAttribute('role') === 'tab' && !/^Heroes/.test(one.textContent))) {
      await page.press(tab);
      const { childNodes } = page.elements().find((one) => one.getAttribute('role') === 'tabpanel')!;
      const text = childNodes.map(({ textContent }) => textContent).join(' ');
      expect(names.filter((name) => text.includes(name))).toEqual([]);
      expect(text).toContain('?');
    }
  });

  it('show every hero in the Compendium from the start', async () => {
    page = await openPage();
    await page.press('Compendium');
    for (const { name } of Object.values(TEXTS.en.gear.hero)) expect(page.words()).toContain(name);
    expect(page.words()).toContain('Starts with');
  });

  it('show what was found, and the attacks that were seen', async () => {
    const storage = memory();
    page = await openPage({ storage });
    await page.press('New run');
    await page.press('Begin');
    await page.press('Menu');
    await page.press('Compendium');
    await page.press(/^Rooms/);
    expect(page.words()).toContain('Threshold');
    await page.tabTo(/^Rooms/);
    await page.key('ArrowRight');
    expect(page.button(/^Ground/).getAttribute('aria-selected')).toBe('true');
  });

  it('explain the game in 6 short tabs, by touch and by keyboard', async () => {
    page = await openPage();
    await page.press('How to play');
    const tabs = () => page.buttons().filter((one) => one.getAttribute('role') === 'tab');
    const text = () => page.elements().find((one) => one.getAttribute('role') === 'tabpanel')!.textContent;
    expect(tabs()).toHaveLength(6);
    const seen = new Set<string>();
    for (const tab of tabs()) { await page.press(tab); seen.add(text()); }
    expect(seen.size).toBe(6);
    await page.tabTo(tabs()[5]!);
    await page.key('ArrowRight');
    expect(tabs()[0]!.getAttribute('aria-selected')).toBe('true');
    for (const { help } of [TEXTS.en.screens, TEXTS.vi.screens]) for (const { lines } of Object.values(help)) expect(lines).toHaveLength(3);
  });

  it('change the settings at once, also during a run', async () => {
    page = await openPage({ start: FIXTURES.explored() });
    await page.press('Menu');
    await page.press('Settings');
    const inputs = () => page.elements().filter(({ localName }) => localName === 'input');
    const largeText = page.elements().find((one) => one.localName === 'label' && one.textContent.includes(TEXTS.en.screens.largeText))!.querySelector('input')!;
    largeText.checked = true;
    largeText.dispatchEvent(new FakeEvent('change'));
    await page.wait();
    expect(page.store.get().settings.largeText).toBe(true);
    expect(page.document.documentElement.style.fontSize).toBe('120%');
    expect(inputs().length).toBeGreaterThan(8);
    expect(withoutReason(page)).toEqual([]);
  });

  it('delete a run only after a question', async () => {
    page = await openPage({ start: FIXTURES.explored() });
    await page.press('Menu');
    await page.press('Settings');
    await page.press(TEXTS.en.screens.deleteSave);
    expect(page.store.get().state).not.toBe(null);
    await page.press(TEXTS.en.screens.delete);
    expect(page.store.get().state).toBe(null);
    expect(page.button('New run')).toBeTruthy();
  });

  it('close with Escape, one window at a time', async () => {
    page = await openPage({ start: FIXTURES.explored() });
    const open = () => page.elements().filter(({ localName }) => localName === 'dialog').length;
    await page.press('Menu');
    await page.press('How to play');
    expect(open()).toBe(2);
    await page.key('Escape');
    expect(open()).toBe(1);
    await page.key('Escape');
    expect(open()).toBe(0);
  });
});

describe('the end of a run', () => {
  it.each(['won', 'lost'] as const)('tells how it went, and leads to the next one: %s', async (name) => {
    page = await openPage({ start: FIXTURES[name]() });
    expect(page.words()).toContain(TEXTS.en.screens[name]);
    if (name === 'lost') expect(page.words()).toContain('The Frost Matriarch');
    await page.press('New run');
    expect(page.store.get().state).toBe(null);
    expect(page.words()).toContain('Choose a hero');
  });

  it('lets the player go on after winning, also later from the start screen', async () => {
    page = await openPage({ start: FIXTURES.won() });
    await page.press('Back to start');
    expect(page.store.get().state?.phase).toBe('won');
    await page.press('Continue');
    await page.press('Keep exploring');
    expect(page.store.get().state?.phase).toBe('loot');
    expect(page.words()).toContain('Bag');
  });

  it('says so if the run was won before', async () => {
    const start = FIXTURES.lost();
    start.stats.bossesBeaten = ['furnaceKing', 'frostMatriarch', 'furnaceKing'];
    page = await openPage({ start });
    expect(page.words()).toContain(TEXTS.en.screens.lostAfterWin(3));
  });
});
