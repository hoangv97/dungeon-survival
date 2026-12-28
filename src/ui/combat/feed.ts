/** What happened in a fight, from its events: lines to read, and numbers that fly up from a fighter. */
import type { Texts } from '../../../config/text/index.ts';
import type { ActorKey, Element, Fighter, GameEvent } from '../../engine/types.ts';
import { fighterName } from '../describe.ts';

export type HeroAct = Extract<GameEvent, { type: 'heroActed' }>['action'];
export interface Pop {
  where: ActorKey;
  text: string;
  look: 'normal' | 'strong' | 'weak' | 'heal' | 'hurt' | 'word';
  /** For hits on an enemy: how the hero did it. Missing when it was not the hero, such as a burning mark. */
  by?: HeroAct;
  element?: Element | null;
}

/** Names by key. The same enemies get a number. */
export function namesOf(t: Texts, enemies: Fighter[]): (key: number) => string {
  return (key) => {
    const enemy = enemies.find((one) => one.key === key);
    if (!enemy) return '';
    const same = enemies.filter(({ id }) => id === enemy.id);
    return fighterName(t, enemy.id) + (same.length > 1 ? ` ${same.indexOf(enemy) + 1}` : '');
  };
}

const ruleText = (t: Texts, rule: string, value = 0): string | null =>
  (t.combat.rule as Record<string, (value: number) => string>)[rule]?.(value) ?? null;

export function linesOf(events: GameEvent[], t: Texts, nameOf: (key: number) => string): string[] {
  const { feed } = t.combat;
  // What led to the fight was told on the map.
  const start = Math.max(0, events.findIndex(({ type }) => type === 'fightStarted'));
  return events.slice(start).map((event): string | null => {
    switch (event.type) {
      case 'fightStarted': return event.reason === 'ambush' ? feed.ambush : event.reason === 'boss' || event.reason === 'stuck' ? feed.boss : null;
      case 'enemyHit':
        return [feed.hit(nameOf(event.enemy), event.damage), event.weakPoint ? feed.weakPoint : event.how === 'strong' ? feed.strong : event.how === 'weak' ? feed.weak : ''].filter(Boolean).join('. ');
      case 'shieldBroken': return feed.shield(nameOf(event.enemy));
      case 'reaction': return `${t.common.reaction[event.reaction]}!`;
      case 'staggered': return feed.staggered(nameOf(event.enemy));
      case 'secondHalf': return feed.secondHalf(nameOf(event.enemy));
      case 'enemyDied': return feed.died(nameOf(event.enemy));
      case 'hitAnswered': return event.damage > 0 ? feed.youTake(event.damage) : null;
      case 'comboParried': return t.combat.counter;
      case 'ruleShown': return ruleText(t, event.rule, event.value);
      case 'changed': return event.what === 'hp' && event.amount > 0 ? feed.heal(event.amount) : null;
      default: return null;
    }
  }).filter((line) => line !== null);
}

export function popsOf(events: GameEvent[], t: Texts): Pop[] {
  let by: HeroAct | undefined;
  return events.flatMap((event): Pop[] => {
    switch (event.type) {
      case 'heroActed': by = event.action; return [];
      case 'turnStarted': by = undefined; return [];
      case 'enemyHit': return [{ where: event.enemy, text: String(event.damage), look: event.weakPoint ? 'strong' : event.how, by, element: event.element }];
      case 'reaction': return [{ where: event.enemy, text: t.common.reaction[event.reaction], look: 'word' }];
      case 'staggered': return [{ where: event.enemy, text: t.combat.staggered, look: 'word' }];
      case 'hitAnswered': return event.damage > 0 ? [{ where: 'hero', text: `−${event.damage}`, look: 'hurt' }] : [];
      case 'changed': return event.what === 'hp' && event.amount > 0 ? [{ where: 'hero', text: `+${event.amount}`, look: 'heal' }] : [];
      default: return [];
    }
  });
}
