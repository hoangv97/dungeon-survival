/** Marks and reactions (RULE.md section 10). */
import { change } from '../effects.ts';
import { REACTIONS } from '../ids.ts';
import type { Config, Element, Fighter, FightTurn, Mark, ReactionId } from '../types.ts';
import { living } from './clock.ts';
import { addStagger, hurtEnemy, powerOf, round } from './damage.ts';
import { bonus } from './hooks.ts';

/** The reaction of two elements in any order, or null. */
export function reactionOf(cfg: Config, a: Element, b: Element): ReactionId | null {
  if (a === b) return null;
  if (a === 'arcane' || b === 'arcane') return 'echo';
  const { echo: _, ...pairs } = cfg.elements.reactions;
  return REACTIONS.find((id) => id !== 'echo' && pairs[id].pair.includes(a) && pairs[id].pair.includes(b)) ?? null;
}

/** Puts a mark on an enemy, in place of the one it had. The same element keeps the stronger one. */
export function setMark({ state, events, cfg }: FightTurn, enemy: Fighter, element: Element, strength: number): void {
  if (enemy.hp <= 0) return;
  const same = enemy.mark?.element === element ? enemy.mark : null;
  const turns = cfg.elements.markTurns + bonus(state, cfg, 'longerMarks');
  enemy.mark = {
    element, strength: Math.max(strength, same?.strength ?? 0), turns: Math.max(turns, same?.turns ?? 0), echoed: same?.echoed ?? false,
  };
  events.push({ type: 'marked', enemy: enemy.key, element });
}

/** A hit with an element: leaves a mark, or sets off a reaction with the one that is there. */
export function touch(turn: FightTurn, enemy: Fighter, element: Element, strength: number): void {
  const { mark } = enemy;
  const reaction = mark && !(mark.echoed && element === 'arcane') ? reactionOf(turn.cfg, mark.element, element) : null;
  // Seventh Seal: pairs without a reaction set off a weak Blast. Those with Arcane stay as they are.
  const seal = mark && !reaction && mark.element !== element && mark.element !== 'arcane' && element !== 'arcane' ? bonus(turn.state, turn.cfg, 'sealBlast') : 0;
  if (mark && reaction) react(turn, enemy, mark, reaction, { element, strength });
  else if (mark && seal > 0) react(turn, enemy, mark, 'blast', { element, strength }, seal);
  else setMark(turn, enemy, element, strength);
}

/** Also works if the hit defeated the enemy: a Blast still reaches the others. */
function react(turn: FightTurn, enemy: Fighter, mark: Mark, reaction: ReactionId, hit: { element: Element; strength: number }, share = 1): void {
  const { state, events, fight, cfg } = turn;
  const { reactions, markTurns } = cfg.elements;
  const stronger = 1 + bonus(state, cfg, 'strongerReactions');
  const more = stronger + bonus(state, cfg, 'moreReactionDamage');
  enemy.mark = null;
  events.push({ type: 'reaction', reaction, enemy: enemy.key });
  switch (reaction) {
    case 'blast':
      for (const one of living(fight)) hurtEnemy(turn, one, 'reaction', powerOf(turn) * reactions.blast.power * more * share, null);
      break;
    case 'shatter':
      addStagger(turn, enemy, reactions.shatter.stagger * stronger);
      break;
    case 'steam':
      enemy.fewerHits = Math.max(enemy.fewerHits, reactions.steam.fewerHits);
      break;
    case 'contagion':
      for (const one of living(fight)) setMark(turn, one, 'poison', reactions.contagion.strength);
      break;
    case 'wither':
      enemy.weakened = { share: reactions.wither.share, turns: reactions.wither.turns };
      break;
    case 'sunfire':
      change(turn, 'hp', round(reactions.sunfire.heal * more));
      break;
    case 'eclipse':
      hurtEnemy(turn, enemy, 'reaction', powerOf(turn) * reactions.eclipse.power * more, null);
      addStagger(turn, enemy, reactions.eclipse.stagger * stronger);
      break;
    case 'echo': {
      if (enemy.hp <= 0) break;
      // Whichever of the two is not Arcane stays.
      const kept = mark.element === 'arcane'
        ? { element: hit.element, strength: hit.strength, turns: markTurns + bonus(state, cfg, 'longerMarks') } : mark;
      enemy.mark = { element: kept.element, strength: kept.strength * (1 + reactions.echo.stronger), turns: kept.turns + reactions.echo.turns, echoed: true };
      events.push({ type: 'marked', enemy: enemy.key, element: kept.element });
      break;
    }
  }
}

/** At the start of the turn of a marked enemy: Fire and Poison hurt it. */
export function markHurts(turn: FightTurn, enemy: Fighter): void {
  const { mark, rank } = enemy;
  if (mark?.element !== 'fire' && mark?.element !== 'poison') return;
  const { marks } = turn.cfg.elements;
  hurtEnemy(turn, enemy, 'mark', marks[mark.element].damage * mark.strength * (1 + (rank - 1) * marks.perRank), mark.element);
}
