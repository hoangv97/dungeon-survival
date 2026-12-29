/** What an action did, in short words, from its events. */
import type { Texts } from '../../../config/text/index.ts';
import { isBoss } from '../../engine/lookup.ts';
import type { BossId, Config, FighterId, GameEvent } from '../../engine/types.ts';
import { describeLoot, fighterName } from '../describe.ts';

function lineOf(event: GameEvent, t: Texts, cfg: Config, boss: BossId): string | null {
  const { news } = t.map;
  switch (event.type) {
    case 'changed':
      if (event.what === 'countdown') return event.amount > 0 ? news.countdownLater(event.amount) : null;
      return event.what === 'gauge' ? null : news.change(event.amount, t.common.resource[event.what]);
    case 'shardsChanged': return news.change(event.amount, `${t.common.tile.shard}: ${t.common.element[event.element]}`);
    case 'roomPlaced': return t.map.built;
    case 'wallBroke': return news.wallBroke;
    case 'fightWon': return news.won;
    case 'fled': return news.fled;
    case 'nestCleared': return news.nestCleared;
    case 'nestRevealed': return news.nestRevealed;
    case 'patternLearned': return news.pattern(fighterName(t, event.pattern.split('.')[0] as FighterId));
    case 'curseGained': return news.curse(t.gear.curse[event.curse].name);
    case 'curseRemoved': return news.curseGone(t.gear.curse[event.curse].name);
    case 'gained': return news.gained(describeLoot(t, cfg, event.loot).name);
    case 'charmMastered': return news.mastered(t.gear.charm[event.charm].name);
    case 'skillUpgraded': return news.upgraded(t.gear.skill[event.skill].name);
    case 'betEnded': return event.won ? news.betWon : news.betLost;
    case 'actStarted': return news.act(event.act, fighterName(t, boss));
    default: return null;
  }
}

/** "boss" is the one that comes next. The cost of entering a room is left out: the button said it. After a fight only what came of it counts. */
export function newsOf(events: GameEvent[], t: Texts, cfg: Config, boss: BossId): string[] {
  const won = events.findIndex(({ type }) => type === 'fightWon');
  const moved = events.findIndex(({ type }) => type === 'moved');
  const lines = events.slice(Math.max(won, moved + 1, 0))
    // Attacks of common enemies are learned all the time.
    .filter((event) => event.type !== 'patternLearned' || isBoss(event.pattern.split('.')[0] as FighterId))
    .map((event) => lineOf(event, t, cfg, boss)).filter((line) => line !== null);
  return [...new Set(lines)];
}
