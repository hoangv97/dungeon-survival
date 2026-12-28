import type { Config } from '../../src/engine/types.ts';
import { en } from './en/index.ts';
import { vi } from './vi/index.ts';

export type Texts = typeof en;
export type Language = 'en' | 'vi';

/** To add a language: copy the folder en, translate it, and add it here. */
export const TEXTS: Record<Language, Texts> = { en, vi };
export const LANGUAGE_NAME: Record<Language, string> = { en: 'English', vi: 'Tiếng Việt' };

/** A text, or one that takes its numbers from the config. */
export type Text = string | ((cfg: Config) => string);
export const say = (text: Text, cfg: Config): string => (typeof text === 'string' ? text : text(cfg));

/** The text of an id, or the id itself if a build step has not written it yet. */
export function nameOf(table: Record<string, { name: string }>, id: string): string {
  return table[id]?.name ?? id;
}
