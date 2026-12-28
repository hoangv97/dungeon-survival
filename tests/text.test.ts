import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { config } from '../config/index.ts';
import { en } from '../config/text/en/index.ts';
import { say, TEXTS } from '../config/text/index.ts';
import type { Text, Texts } from '../config/text/index.ts';
import { vi } from '../config/text/vi/index.ts';
import { languageOf } from '../src/ui/game.tsx';
import { DEFAULT_SETTINGS } from '../src/store/types.ts';

function texts(value: unknown, path = ''): [path: string, text: string | null][] {
  if (typeof value === 'string') return [[path, value]];
  if (typeof value === 'function') return [[path, null]];
  return Object.entries(value as object).flatMap(([key, child]) => texts(child, path ? `${path}.${key}` : key));
}

// The build fails if these two stop being mistakes: that is how a missing text is found.
const { nave: _, ...withoutNave } = vi.rooms.room;
// @ts-expect-error A room without a text.
const missing: Texts['rooms']['room'] = withoutNave;
// @ts-expect-error A word without a text.
const missingWord: Texts['common']['element'] = { fire: 'Lửa' };
void [missing, missingWord];

describe('languages', () => {
  it('have the same entries, and none is empty', () => {
    expect(texts(vi).map(([path]) => path)).toEqual(texts(en).map(([path]) => path));
    for (const [path, text] of [...texts(en), ...texts(vi)]) if (text !== null) expect(text.trim(), path).not.toBe('');
  });

  it.each(Object.entries(TEXTS))('have a text for everything in the config: %s', (_, t) => {
    const named: [string, object, Record<string, { name: string; effect?: Text; passive?: Text }>][] = [
      ['rooms', config.rooms, t.rooms.room], ['enemies', config.enemies, t.enemies.enemy], ['bosses', config.bosses, t.bosses.boss],
      ['heroes', config.heroes, t.gear.hero], ['traits', config.weapons.traits, t.gear.trait], ['skills', config.skills, t.gear.skill],
      ['charms', config.charms, t.gear.charm], ['items', config.items, t.gear.item], ['trophies', config.trophies, t.gear.trophy], ['curses', config.curses, t.gear.curse],
    ];
    for (const [what, table, words] of named) {
      for (const id of Object.keys(table)) {
        expect(words[id]?.name, `${what}.${id}`).toBeTruthy();
        const effect = say((words[id]!.effect ?? words[id]!.passive)!, config);
        expect(effect, `${what}.${id}`).toBeTruthy();
        expect(effect, `${what}.${id}`).not.toMatch(/undefined|NaN/);
      }
    }
    for (const [id, event] of Object.entries(config.events)) {
      const { choices } = (t.events.event as Record<string, { choices: Text[] }>)[id]!;
      expect(choices, id).toHaveLength(event.choices.length);
      for (const choice of choices) expect(say(choice, config), id).not.toMatch(/undefined|NaN/);
    }
  });

  it('take numbers from the config', () => {
    const changed = structuredClone(config);
    changed.heroes.duelist.values.firstParryMp = 7;
    for (const t of Object.values(TEXTS)) expect(say(t.gear.hero.duelist.passive, changed)).toContain('7');
  });

  it('do not give away amounts on room cards', () => {
    for (const t of Object.values(TEXTS)) for (const { effect } of Object.values(t.rooms.room)) expect(effect).not.toMatch(/\d/);
  });

  it('follow the device until one is chosen', () => {
    expect(languageOf(DEFAULT_SETTINGS, ['fr-FR', 'vi-VN'])).toBe('vi');
    expect(languageOf(DEFAULT_SETTINGS, ['fr'])).toBe('en');
    expect(languageOf({ ...DEFAULT_SETTINGS, language: 'en' }, ['vi'])).toBe('en');
  });
});

describe('fonts', () => {
  const css = readFileSync('src/ui/fonts.css', 'utf8');
  /** Every letter of the Vietnamese alphabet with every tone. */
  const vietnamese = 'aăâeêioôơuưy'.split('').flatMap((letter) => ['', '\u0300', '\u0301', '\u0303', '\u0309', '\u0323'].map((tone) => (letter + tone).normalize('NFC'))).concat('đ');

  it.each(['Grenze', 'Alegreya Sans'])('%s has every Vietnamese letter', (family) => {
    const faces = css.split('\n').filter((line) => line.startsWith('@font-face') && line.includes(family));
    const ranges = faces.flatMap((line) => line.match(/unicode-range: ([^;]+)/)![1]!.split(','))
      .map((range) => range.trim().slice(2).split('-').map((hex) => parseInt(hex, 16)));
    const has = (letter: string) => ranges.some(([from, to]) => letter.codePointAt(0)! >= from! && letter.codePointAt(0)! <= (to ?? from!));
    expect(vietnamese.flatMap((letter) => [letter, letter.toUpperCase()]).filter((letter) => !has(letter))).toEqual([]);
  });
});
