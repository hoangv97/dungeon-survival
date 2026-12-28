import type { Check } from './tools.ts';
import { EVENT_RULES } from '../../src/engine/rooms/effects.ts';
import { checkEffects, entries, reporter } from './tools.ts';

export const checkEvents: Check = ({ events, roomEffects }) => {
  const r = reporter('config/events.ts');
  for (const [id, event] of entries(events)) {
    if (!event.choices.some((choice) => !choice.needs)) r.add(`events.${id}.choices`, 'needs at least one choice without "needs", so the player is never stuck');
    event.choices.forEach((choice, i) => {
      checkEffects(r, `events.${id}.choices.${i}.effects`, choice.effects);
      for (const { do: what, ...effect } of [...choice.effects, ...(choice.otherwise?.effects ?? [])]) {
        if (what === 'rule' && 'rule' in effect && !EVENT_RULES.includes(effect.rule)) r.add(`events.${id}.choices.${i}.effects`, `names the rule "${effect.rule}", but events only know ${EVENT_RULES.join(', ')}`);
      }
      const pays = { gold: 0, hp: 0 };
      for (const effect of choice.effects) if ((effect.do === 'gold' || effect.do === 'hp') && effect.amount < 0) pays[effect.do] -= effect.amount;
      if (pays.gold > (choice.needs?.gold ?? 0)) r.add(`events.${id}.choices.${i}.needs.gold`, `must be at least what the choice costs (${pays.gold})`);
      if (choice.otherwise) {
        r.share(`events.${id}.choices.${i}.otherwise.chance`, choice.otherwise.chance);
        checkEffects(r, `events.${id}.choices.${i}.otherwise.effects`, choice.otherwise.effects);
      }
    });
  }
  r.share('roomEffects.gambler.chance', roomEffects.gambler.chance);
  roomEffects.gambler.bets.forEach((bet, i) => r.whole(`roomEffects.gambler.bets.${i}`, bet, 1));
  if (roomEffects.gambler.chance * roomEffects.gambler.times > 1) r.add('roomEffects.gambler.chance', 'times roomEffects.gambler.times is above 1, so betting would make gold on average');
  for (const room of ['armory', 'skillShrine', 'charmReliquary', 'altarOfHaste', 'cursedThrone'] as const) r.whole(`roomEffects.${room}.choices`, roomEffects[room].choices, 1);
  return r.problems;
};
