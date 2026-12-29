/** Which sound belongs to what happened. */
import type { Element as MagicElement, EventType, GameEvent } from '../engine/types.ts';
import { playVoices } from './player.ts';
import { SOUNDS } from './sounds.ts';
import type { SoundName } from './sounds.ts';

type Chosen<Type extends EventType> = SoundName | null | ((event: Extract<GameEvent, { type: Type }>) => SoundName | null);
/** Silent on purpose. The reason is written beside it. */
const SILENT = null;

const FULL: Record<MagicElement, SoundName> = { fire: 'flare', ice: 'freeze', lightning: 'zap', poison: 'venom', arcane: 'overload', light: 'blinds', dark: 'omen' };

/** Every event is here: a new one without a line fails the build. */
export const SOUND_OF: { [Type in EventType]: Chosen<Type> } = {
  runStarted: SILENT, // actStarted follows
  actStarted: 'omen',
  cardsDrawn: 'door',
  roomPlaced: 'stone',
  wallBroke: 'stone',
  moved: ({ way }) => (way.length > 1 ? 'walk' : 'step'),
  roomEntered: SILENT, // moved
  roomSafe: 'safe',
  roomUsed: SILENT, // what it gives has its own sound
  eventChosen: SILENT, // what follows has its own sound
  changed: ({ what, amount }) => {
    // Every step costs energy, and every skill MP. That would never be quiet.
    if (what === 'gauge' || (amount < 0 && (what === 'energy' || what === 'mp' || what === 'countdown'))) return null;
    return amount > 0 ? 'gain' : amount < 0 ? 'lose' : null;
  },
  shardsChanged: ({ amount }) => (amount > 0 ? 'gain' : null),
  tileTaken: 'gain',
  nestCleared: 'treasure',
  nestRevealed: 'omen',
  bossComes: 'bell',
  curseGained: 'curse',
  curseRemoved: 'treasure',
  offered: SILENT, // the panel opens, and fightWon was heard
  gained: 'treasure',
  gaveUp: SILENT, // the player chose it just now
  charmMastered: 'treasure',
  skillUpgraded: 'treasure',
  itemUsed: SILENT, // what it does has its own sound
  bought: 'gain',
  betEnded: ({ won }) => (won ? 'treasure' : 'lose'),
  patternLearned: 'omen',
  fightStarted: ({ reason }) => (reason === 'boss' || reason === 'stuck' ? null : 'begin'), // bossComes was heard
  turnStarted: SILENT, // too often
  heroActed: ({ action }) => (action === 'counter' ? 'counter' : null), // else enemyHit
  enemyHit: ({ how, weakPoint }) => (how === 'strong' || weakPoint ? 'strong' : how === 'weak' ? 'dull' : 'strike'),
  shieldBroken: 'shieldBreaks',
  marked: SILENT, // enemyHit
  effectFull: ({ element }) => FULL[element],
  doomBurst: 'doom',
  heroAfflicted: ({ element }) => FULL[element],
  heroFreed: ({ how }) => (how === 'parried' ? 'safe' : null), // else it just ends
  statusHurt: SILENT, // changed
  reaction: 'reaction',
  staggered: 'staggers',
  comboStarted: SILENT, // the cues of its hits follow, and must be clear
  hitAnswered: ({ damage }) => (damage > 0 ? 'hurt' : null), // else heard at the press
  comboParried: SILENT, // the counterattack
  secondHalf: 'threat',
  ruleShown: 'rule',
  enemyDied: 'dies',
  fightWon: 'won',
  fled: 'step',
  runWon: 'victory',
  runLost: 'defeat',
};

/** Not more at once, or nothing can be heard. */
const MOST = 5;
/** Seconds between the sounds of one action, so they are heard in order. */
const APART = 0.09;

export function soundFor(event: GameEvent): SoundName | null {
  const chosen = SOUND_OF[event.type] as Chosen<EventType>;
  return typeof chosen === 'function' ? chosen(event as never) : chosen;
}

/** The sounds of one action: each only once, in the order in which things happened. */
export const soundsFor = (events: GameEvent[]): SoundName[] => [...new Set(events.map(soundFor).filter((name) => name !== null))].slice(0, MOST);

/** The sounds of what just happened. */
export function playFor(events: GameEvent[], play: (name: SoundName, after: number) => void = playNamed): void {
  soundsFor(events).forEach((name, i) => play(name, i * APART));
}

/** A soft sound for buttons and cards. Answers to hits have their own, and must not be disturbed. */
export function playForPress(event: Event): void {
  const pressed = (event.target as Element | null)?.closest?.('button, [role="button"]');
  if (!pressed || pressed.closest('.defend, .check') || pressed.getAttribute('aria-disabled') === 'true') return;
  playNamed(pressed.matches('.card') ? 'card' : 'click');
}

export function playNamed(name: SoundName, after = 0): void {
  playVoices(SOUNDS[name].map((voice) => ({ ...voice, after: ((voice as { after?: number }).after ?? 0) + after })));
}
