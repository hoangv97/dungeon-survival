import { afterEach, describe, expect, it } from 'vitest';
import { FIXTURES } from '../../../fixtures/index.ts';
import type { FixtureName } from '../../../fixtures/index.ts';
import { configFor } from '../../../config/index.ts';
import { seenState } from '../../../src/engine/map/seenState.ts';
import { typeOf } from '../../../src/engine/map/roomType.ts';
import { ROOMS } from '../../../src/engine/ids.ts';
import { newRun } from '../../../src/engine/run/newRun.ts';
import type { GameState } from '../../../src/engine/types.ts';
import { FakeEvent, openPage, withoutReason } from '../page.ts';
import type { Page } from '../page.ts';

const cfg = configFor('normal');
const MAPS: FixtureName[] = ['newRun', 'realMap', 'explored', 'countdownZero', 'stuck', 'cards', 'loot', 'shop', 'event', 'act2', 'act3'];
let page: Page;
afterEach(() => page.close());

const cellsOf = (one: Page) => one.elements().map((element) => element.getAttribute('data-cell')).filter((cell) => cell !== null);

describe('the map screen', () => {
  it.each(MAPS)('says why a button cannot be used, at every place: %s', async (name) => {
    page = await openPage({ start: FIXTURES[name]() });
    expect(cellsOf(page).length).toBeGreaterThan(5);
    expect(withoutReason(page)).toEqual([]);
    for (const cell of cellsOf(page)) {
      await page.press(page.cell(cell));
      expect(withoutReason(page), cell).toEqual([]);
      expect(page.words(), cell).not.toMatch(/undefined|NaN|\[object/);
    }
  });

  /** The same run, with other things in the places the player cannot look into. */
  function withOtherSecrets(state: GameState): { other: GameState; changed: number } {
    const other = structuredClone(state);
    const seen = seenState(state, cfg);
    let changed = 0;
    for (const [cell, room] of Object.entries(other.map.rooms)) {
      const shown = seen.map.rooms[cell as keyof typeof seen.map.rooms]!;
      if (!shown.entered && shown.enemies.length === 0 && room.enemies.length > 0) {
        room.enemies = [...room.enemies, ...room.enemies].slice(0, 3).map((enemy) => ({ ...enemy, id: enemy.id === 'slowHusk' ? 'nightHound' : 'slowHusk', element: enemy.element === 'fire' ? 'ice' : 'fire' }));
        changed += 1;
      }
    }
    for (const [door, draw] of Object.entries(other.map.draws)) {
      seen.map.draws[door as keyof typeof seen.map.draws]!.cards.forEach((card, i) => {
        if (card.room !== null) return;
        const real = draw.cards[i]!;
        real.room = ROOMS.find((id) => id !== real.room && typeOf(id, cfg) === typeOf(real.room, cfg)) ?? real.room;
        changed += 1;
      });
    }
    return { other, changed };
  }
  async function everything(state: GameState): Promise<string[]> {
    page = await openPage({ start: state });
    const all = [page.html()];
    for (const cell of cellsOf(page)) {
      // Only looking: the second press on the same place would go there.
      await page.press(page.cell(cell));
      all.push(page.html());
    }
    return all;
  }

  it('looks the same whatever waits in a room the player built', async () => {
    const state = FIXTURES.explored();
    const secret = withOtherSecrets(state);
    // The nest, and the Monster Room beside the hero.
    expect(secret.changed).toBe(3);
    const before = await everything(state);
    expect(before.some((html) => html.includes('Enter and fight'))).toBe(true);
    await page.close();
    expect(await everything(secret.other)).toEqual(before);
  });

  it('looks the same whatever waits in nests', async () => {
    let changed = 0;
    for (const seed of ['a', 'b', 'c']) {
      const state = newRun({ seed, hero: 'duelist', difficulty: 'normal', defence: 'normal', learned: [] }, cfg);
      const secret = withOtherSecrets(state);
      changed += secret.changed;
      const before = await everything(state);
      await page.close();
      expect(await everything(secret.other)).toEqual(before);
      if (seed !== 'c') await page.close();
    }
    expect(changed).toBeGreaterThan(0);
  });

  it('looks the same whatever the cards and rooms in Fog are', async () => {
    const state = FIXTURES.cards();
    state.map.ground['0,-4'] = { kind: 'fog' };
    const secret = withOtherSecrets(state);
    expect(secret.changed).toBeGreaterThan(0);
    const before = await everything(state);
    await page.close();
    expect(await everything(secret.other)).toEqual(before);
  });

  it('can be used by keyboard alone: open, choose, build, enter', async () => {
    page = await openPage({ start: FIXTURES.cards() });
    const { store } = page;
    await page.key('ArrowLeft');
    await page.key('Enter');
    expect(Object.keys(store.get().state!.map.draws)).toHaveLength(2);
    await page.key('Escape');
    await page.key('ArrowUp');
    await page.tabTo(/^Skill Shrine/);
    await page.key('Enter');
    await page.tabTo('Build this room');
    await page.key('Enter');
    expect(store.get().state!.map.rooms['0,-4']?.room).toBe('skillShrine');
    const { energy } = store.get().state!;
    // Going in is a decision of its own.
    expect(store.get().state!.map.player).toBe('0,-3');
    expect(page.words()).toContain('Room built');
    await page.wait(400);
    await page.key('ArrowUp');
    await page.tabTo('Enter');
    await page.key('Enter');
    expect(store.get().state!.map.player).toBe('0,-4');
    expect(store.get().state!.energy).toBe(energy - cfg.run.energy.enter);
  });

  it('follows keys that are faster than the picture', async () => {
    page = await openPage({ start: FIXTURES.cards() });
    void page.key('ArrowUp');
    void page.key('Escape');
    await page.key('ArrowLeft');
    expect(page.cell('-1,-3').getAttribute('aria-pressed')).toBe('true');
  });

  it('opens a door when the drawn door is pressed, like the place behind it', async () => {
    page = await openPage({ start: FIXTURES.cards() });
    const doors = () => page.elements().filter((element) => element.matches('.map-door-spot'));
    // The room of the hero has closed doors to the north and west.
    expect(doors().map((door) => door.getAttribute('data-door'))).toEqual(['0', '3']);
    await page.press(doors()[1]!);
    expect(page.store.get().state!.map.draws['0,-3,3']?.cards).toHaveLength(3);
    expect(page.cell('-1,-3').getAttribute('aria-pressed')).toBe('true');
    expect(cards()).toHaveLength(3);
  });

  it('goes there with a second press, not with the first', async () => {
    page = await openPage({ start: FIXTURES.cards() });
    await page.press(page.cell('1,-3'));
    expect(page.store.get().state!.map.player).toBe('0,-3');
    await page.press(page.cell('1,-3'));
    expect(page.store.get().state!.map.player).toBe('1,-3');
  });

  it('never goes in by itself after building, also not with a double press', async () => {
    page = await openPage({ start: FIXTURES.cards() });
    await page.press(page.cell('0,-4'));
    await page.press(page.elements().find((element) => element.matches('.card'))!);
    for (let i = 0; i < 4; i++) await page.press(page.cell('0,-4'));
    const { map } = page.store.get().state!;
    expect(map.rooms['0,-4']?.entered).toBe(false);
    expect(map.player).toBe('0,-3');
    await page.wait(400);
    await page.press(page.cell('0,-4'));
    expect(page.store.get().state!.map.player).toBe('0,-3');
    await page.press('Enter');
    expect(page.store.get().state!.map.player).toBe('0,-4');
  });

  it('warns before the boss and without energy, and offers to face it', async () => {
    page = await openPage({ start: FIXTURES.countdownZero() });
    expect(page.words()).toContain('The next room is the boss');
    await page.close();
    page = await openPage({ start: FIXTURES.stuck() });
    await page.press('Face it');
    expect(page.store.get().state!.phase).toBe('fight');
  });

  const cards = () => page.elements().filter((element) => element.matches('.card'));
  const described = () => page.elements().find((element) => element.matches('.about-room'))!.textContent;

  it('describes a card before it is chosen, and builds only what was chosen', async () => {
    page = await openPage({ start: FIXTURES.cards() });
    await page.press(page.cell('0,-4'));
    expect(cards().map((card) => card.getAttribute('aria-label'))).toEqual([
      'Nave Path. Doors: north, south, west', 'Elite Room Threat. Doors: east, south', 'Skill Shrine Arsenal. Doors: north, south',
    ]);
    expect(described()).toContain('Building is free');
    expect(page.words()).toContain('Pick a room above');
    await page.press(/^About Elite Room/);
    expect(described()).toContain('better loot');
    await page.press('Pick a room above');
    expect(page.store.get().state!.map.rooms['0,-4']).toBeUndefined();
    await page.press(cards()[2]!);
    await page.press('Build this room');
    expect(page.store.get().state!.map.rooms['0,-4']?.room).toBe('skillShrine');
  });

  it('gives nothing away about cards in Fog', async () => {
    const state = FIXTURES.cards();
    state.map.ground['0,-4'] = { kind: 'fog' };
    page = await openPage({ start: state });
    await page.press(page.cell('0,-4'));
    expect(cards().map((card) => card.textContent)).toEqual(['?Path', '?Threat', '?Arsenal']);
    await page.press(cards()[1]!);
    expect(described()).toContain('Fog hides');
  });

  it.each([false, true])('offers only the boss room when the boss is due, also in Fog: %s', async (fog) => {
    const state = FIXTURES.cards();
    state.countdown = 0;
    if (fog) state.map.ground['0,-4'] = { kind: 'fog' };
    page = await openPage({ start: state });
    await page.press(page.cell('0,-4'));
    expect(cards()).toHaveLength(1);
    expect(cards()[0]!.textContent).toContain('The Frost Matriarch');
    expect(page.words()).not.toContain('New cards');
    await page.press('Build the boss room');
    expect(page.store.get().state!.map.rooms['0,-4']).toMatchObject({ room: 'bossRoom', doors: [0, 1, 2, 3], entered: false });
    expect(page.store.get().state!.phase).toBe('map');
    await page.wait(400);
    await page.press(page.cell('0,-4'));
    await page.press('Enter and fight');
    expect(page.store.get().state!.fight?.reason).toBe('boss');
  });

  it.each([false, true])('takes the next press while things still move. Less motion: %s', async (lessMotion) => {
    page = await openPage({ start: FIXTURES.cards(), settings: { lessMotion } });
    await page.press(page.cell('1,-3'));
    await page.press('Go back');
    await page.press(page.cell('0,-3'));
    await page.press('Go back');
    expect(page.store.get().state!.map.player).toBe('0,-3');
    expect(page.store.get().state!.energy).toBe(FIXTURES.cards().energy - 2 * cfg.run.energy.enter);
  });

  it('lets the player choose loot, buy, and decide in events', async () => {
    page = await openPage({ start: FIXTURES.loot() });
    const before = page.store.get().state!.gear.skills.length;
    await page.press('Take');
    expect(page.store.get().state!.phase).toBe('loot');
    await page.press(page.elements().find((element) => element.matches('.card'))!);
    await page.press('Take');
    expect(page.store.get().state!.gear.skills.length + (page.store.get().state!.replacing ? 1 : 0)).toBe(before + 1);
    await page.close();
    page = await openPage({ start: FIXTURES.shop() });
    const { gold } = page.store.get().state!;
    await page.press('12 Gold');
    expect(page.store.get().state!.gold).toBe(gold - 12);
    await page.close();
    page = await openPage({ start: FIXTURES.event() });
    await page.press('Attack');
    expect(page.store.get().state!.phase).toBe('fight');
  });

  it('shows the bag and the boss', async () => {
    page = await openPage({ start: FIXTURES.explored() });
    await page.press('Bag');
    for (const word of ['The Duelist', 'The first parry', '41 / 62', 'Weapon power', 'Fights won', 'Lightning Blade', 'Hex Bolt', 'Red Vial']) expect(page.words()).toContain(word);
    expect(withoutReason(page)).toEqual([]);
    await page.key('Escape');
    expect(page.elements().some(({ localName }) => localName === 'dialog')).toBe(false);
    await page.press(/Frost Matriarch/);
    expect(page.words()).toContain('Attacks you know: 0 of 5');
  });

  const drawn = (name: string) => page.elements().filter((element) => element.matches(name));

  it('shows the doors of a chosen card on the map, with nothing around them', async () => {
    page = await openPage({ start: FIXTURES.cards() });
    await page.press(page.cell('0,-4'));
    expect(drawn('.map-corners')).toHaveLength(1);
    expect(drawn('.map-preview')).toHaveLength(0);
    await page.press(cards()[0]!);
    expect(drawn('.map-corners')).toHaveLength(0);
    expect(drawn('.map-preview')).toHaveLength(1);
    // The Nave has doors to the north, south and west. The southern one leads to the hero.
    const doors = drawn('.map-door').length;
    await page.press(cards()[0]!);
    expect(doors - drawn('.map-door').length + drawn('.map-blocked').length).toBeGreaterThan(0);
    expect(drawn('.map-corners')).toHaveLength(1);
  });

  it('walks to a far room, says the price, and shows the way', async () => {
    const start = FIXTURES.explored();
    const { player } = start.map;
    start.energy = 15;
    page = await openPage({ start });
    const far = '0,0';
    expect(player).not.toBe(far);
    expect(drawn('.map-way')).toHaveLength(0);
    await page.press(page.cell(far));
    expect(drawn('.map-way')).toHaveLength(1);
    const button = page.button(/^Go here/);
    const price = Number(button.textContent.match(/(\d+) Energy/)![1]);
    expect(price).toBeGreaterThan(1);
    await page.press(button);
    expect(page.store.get().state!).toMatchObject({ energy: 15 - price, map: { player: far } });
  });

  it('says why a far room is too far', async () => {
    const start = FIXTURES.explored();
    start.energy = 1;
    page = await openPage({ start });
    await page.press(page.cell('0,0'));
    expect(page.button(/^Go here/).getAttribute('aria-disabled')).toBe('true');
    await page.press(page.cell('0,0'));
    expect(page.store.get().state!.map.player).toBe(start.map.player);
  });

  it('shows news for a moment in the middle, and keeps the warning on top', async () => {
    const start = FIXTURES.cards();
    start.energy = 3;
    page = await openPage({ start });
    const news = () => drawn('.news').map(({ textContent }) => textContent);
    expect(news()).toHaveLength(1);
    await page.wait(2700);
    expect(news()).toEqual([]);
    expect(page.words()).toMatch(/only 3 energy/i);
    await page.press(page.cell('0,-4'));
    await page.press(cards()[0]!);
    await page.press('Build this room');
    expect(news()).toEqual([expect.stringContaining('Room built')]);
    await page.wait(2700);
    expect(news()).toEqual([]);
  });

  it('has the boss, then the numbers, the bag and the menu in its bar', async () => {
    page = await openPage({ start: FIXTURES.explored() });
    const bar = drawn('.top-bar')[0]!;
    const names = (of: typeof bar) => of.children.map((child) => (child as typeof bar).getAttribute('class')?.split(' ').at(-1));
    expect(names(bar)).toEqual(['boss-button', 'top-right']);
    expect(names(drawn('.top-right')[0]!)).toEqual(['stats', 'top-acts']);
  });

  it('moves with the mouse, and the end of that is no press', async () => {
    page = await openPage({ start: FIXTURES.cards() });
    const [frame, moved] = [drawn('.map-window')[0]!, drawn('.map-moved')[0]!];
    const at = () => moved.style.transform;
    const send = (type: string, x: number, on = frame) => on.dispatchEvent(new FakeEvent(type, { pointerId: 1, pointerType: 'mouse', button: 0, clientX: x, clientY: 0 }));
    const before = at();
    send('pointerdown', 0);
    send('pointermove', 3);
    expect(at()).toBe(before);
    send('pointermove', 60);
    expect(at()).not.toBe(before);
    send('pointerup', 60);
  });
});
