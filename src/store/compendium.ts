/** What the player has found in all runs together. It only ever grows. */
import { isBoss } from '../engine/lookup.ts';
import type { GameEvent, GameState, PatternKey } from '../engine/types.ts';
import { isObject, KEYS, read, texts } from './storage.ts';
import type { SaveStorage } from './storage.ts';
import { COMPENDIUM_GROUPS } from './types.ts';
import type { Compendium, CompendiumGroup } from './types.ts';

export const EMPTY: Compendium = { found: {}, patterns: [] };

/** Starts empty if nothing can be read. */
export function loadCompendium(storage: SaveStorage): Compendium {
  const saved = read(storage, KEYS.compendium);
  if (!isObject(saved)) return EMPTY;
  const { found } = saved;
  const groups = isObject(found) ? COMPENDIUM_GROUPS.map((group) => [group, texts(found[group])] as const).filter(([, ids]) => ids.length > 0) : [];
  return {
    found: Object.fromEntries(groups), patterns: texts(saved.patterns),
    ...(typeof saved.before === 'number' && Number.isInteger(saved.before) && saved.before >= 0 && { before: saved.before }),
  };
}

const entriesIn = ({ found, patterns }: Compendium): number => patterns.length + Object.values(found).reduce((sum, ids) => sum + ids.length, 0);
/** Called when a run begins. */
export const beginCount = (known: Compendium): Compendium => ({ ...known, before: entriesIn(known) });
/** What the current run has added, things and attacks together. */
export const newEntries = (known: Compendium): number => Math.max(0, entriesIn(known) - (known.before ?? 0));

type Finds = [CompendiumGroup, string][];

/** Things the player has, and where they are. */
function inState({ gear, curses, map }: GameState): Finds {
  const ground = map.ground[map.player];
  return [
    ...gear.weapons.flatMap(({ style, trait, element }): Finds => [['weapons', style], ['traits', trait], ['elements', element]]),
    ...gear.skills.map(({ id }) => ['skills', id] as Finds[number]),
    ...gear.charms.map(({ id }) => ['charms', id] as Finds[number]),
    ...gear.items.map((id) => ['items', id] as Finds[number]),
    ...gear.trophies.map((id) => ['trophies', id] as Finds[number]),
    ...curses.map((id) => ['curses', id] as Finds[number]),
    ...(ground ? [['grounds', ground.kind] as Finds[number]] : []),
  ];
}

function inEvent(event: GameEvent): Finds {
  switch (event.type) {
    case 'roomEntered': return [['rooms', event.room]];
    case 'reaction': return [['reactions', event.reaction]];
    case 'marked': return [['elements', event.element]];
    case 'fightStarted': return event.enemies.map((id) => [isBoss(id) ? 'bosses' : 'enemies', id]);
    // For things that are gone again at once.
    case 'itemUsed': return [['items', event.item]];
    default: return [];
  }
}

/** Attacks count as soon as they are seen, also when they end the run. */
const patternsIn = (state: GameState, events: GameEvent[]): PatternKey[] =>
  [...state.learned, ...events.flatMap((event) => (event.type === 'comboStarted' ? [event.pattern] : []))];

/** Returns the same object if there is nothing new. */
export function addFound(known: Compendium, state: GameState, events: GameEvent[]): Compendium {
  const news = [...inState(state), ...events.flatMap(inEvent)].filter(([group, id]) => !known.found[group]?.includes(id));
  const patterns = patternsIn(state, events).filter((key) => !known.patterns.includes(key));
  if (news.length === 0 && patterns.length === 0) return known;
  const found = { ...known.found };
  for (const [group, id] of news) if (!found[group]?.includes(id)) found[group] = [...(found[group] ?? []), id];
  return { ...known, found, patterns: [...new Set([...known.patterns, ...patterns])] };
}
