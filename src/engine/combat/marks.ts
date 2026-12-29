/** Element effects and reactions (RULE.md section 10). An enemy has the stacks of one element at a time: its "mark". */
import { change } from '../effects.ts';
import { REACTIONS } from '../ids.ts';
import { enemyDef, isBoss } from '../lookup.ts';
import type { Config, Element, Fighter, FightTurn, Mark, ReactionId } from '../types.ts';
import { living, waitOf } from './clock.ts';
import { addStagger, hurtEnemy, powerOf, round } from './damage.ts';
import { bonus } from './hooks.ts';

/** The reaction of two elements in any order, or null. */
export function reactionOf(cfg: Config, a: Element, b: Element): ReactionId | null {
  if (a === b) return null;
  if (a === 'arcane' || b === 'arcane') return 'echo';
  const { echo: _, ...pairs } = cfg.elements.reactions;
  return REACTIONS.find((id) => id !== 'echo' && pairs[id].pair.includes(a) && pairs[id].pair.includes(b)) ?? null;
}

const turnsOf = ({ state, cfg }: FightTurn, element: Element): number =>
  (element === 'poison' ? cfg.elements.marks.poison.turns : cfg.elements.markTurns) + bonus(state, cfg, 'longerMarks');

/** Minibosses and bosses only lose part of a turn. */
export const isStrong = (enemy: Fighter, cfg: Config): boolean => isBoss(enemy.id) || enemyDef(cfg, enemy.id).tier === 'miniboss';

/** Everything that Doom has stored bursts out. Call it whenever its mark is gone. */
export function burstDoom(turn: FightTurn, enemy: Fighter, mark: Mark): void {
  const damage = round(mark.stored);
  if (mark.element !== 'dark' || damage <= 0 || enemy.hp <= 0) return;
  turn.events.push({ type: 'doomBurst', enemy: enemy.key, damage });
  hurtEnemy(turn, enemy, 'effect', damage, 'dark');
}

/** Adds stacks of an element, in place of any other. The last one sets off the full effect. */
export function addStacks(turn: FightTurn, enemy: Fighter, element: Element, stacks: number): void {
  if (enemy.hp <= 0) return;
  const { maxStacks } = turn.cfg.elements;
  const same = enemy.mark?.element === element ? enemy.mark : null;
  const other = same ? null : enemy.mark;
  // While it recovers from a full effect, that one cannot fill again.
  const most = enemy.resists[element] ? maxStacks - 1 : maxStacks;
  const before = same?.stacks ?? 0;
  const mark: Mark = {
    element, stacks: Math.max(before, Math.min(most, before + stacks)),
    // The time of Doom never starts again, so it always bursts.
    turns: same && element === 'dark' ? same.turns : Math.max(turnsOf(turn, element), same?.turns ?? 0),
    echoed: same?.echoed ?? false, stored: same?.stored ?? 0, stays: same?.stays ?? false,
  };
  enemy.mark = mark;
  turn.events.push({ type: 'marked', enemy: enemy.key, element, stacks: mark.stacks });
  if (other) burstDoom(turn, enemy, other);
  if (mark.stacks >= maxStacks && before < maxStacks) fullEffect(turn, enemy, mark);
}

function fullEffect(turn: FightTurn, enemy: Fighter, mark: Mark): void {
  const { events, fight, cfg } = turn;
  const { marks } = cfg.elements;
  const { element } = mark;
  const others = () => living(fight).filter((one) => one !== enemy);
  if (enemy.hp <= 0) return;
  events.push({ type: 'effectFull', enemy: enemy.key, element });
  if (element === 'dark') return;
  if (element === 'poison') {
    mark.stays = true;
    return;
  }
  enemy.mark = null;
  switch (element) {
    case 'fire':
      hurtEnemy(turn, enemy, 'effect', powerOf(turn) * marks.fire.flare, element);
      // It spreads only where nothing else would be lost. Every flare uses up more than it gives, so this ends.
      for (const one of others()) if (!one.mark || one.mark.element === element) addStacks(turn, one, element, marks.fire.spreads);
      break;
    case 'ice':
      if (isStrong(enemy, cfg)) enemy.nextTurn += marks.ice.strongLater * waitOf(fight, enemy.key, cfg);
      else enemy.frozen = true;
      enemy.resists.ice = marks.ice.pause;
      break;
    case 'lightning':
      hurtEnemy(turn, enemy, 'effect', powerOf(turn) * marks.lightning.bolt, element);
      addStagger(turn, enemy, marks.lightning.boltStagger);
      for (const one of others()) hurtEnemy(turn, one, 'effect', powerOf(turn) * marks.lightning.jump, element);
      break;
    case 'arcane':
      change(turn, 'mp', marks.arcane.mp);
      enemy.resists.arcane = marks.arcane.pause;
      break;
    case 'light':
      enemy.blinded = true;
      enemy.resists.light = marks.light.pause;
      break;
  }
}

/** A hit with an element: adds stacks, or sets off a reaction with what is there. */
export function touch(turn: FightTurn, enemy: Fighter, element: Element, stacks: number): void {
  const { mark } = enemy;
  const reaction = mark && !(mark.echoed && element === 'arcane') ? reactionOf(turn.cfg, mark.element, element) : null;
  // Seventh Seal: pairs without a reaction set off a weak Blast. Those with Arcane stay as they are.
  const seal = mark && !reaction && mark.element !== element && mark.element !== 'arcane' && element !== 'arcane' ? bonus(turn.state, turn.cfg, 'sealBlast') : 0;
  if (mark && reaction) react(turn, enemy, mark, reaction, { element, stacks });
  else if (mark && seal > 0) react(turn, enemy, mark, 'blast', { element, stacks }, seal);
  // Poison that has set in only leaves with a reaction.
  else if (!mark?.stays || mark.element === element) addStacks(turn, enemy, element, stacks);
}

/** Also works if the hit defeated the enemy: a Blast still reaches the others. */
function react(turn: FightTurn, enemy: Fighter, mark: Mark, reaction: ReactionId, hit: { element: Element; stacks: number }, share = 1): void {
  const { state, events, fight, cfg } = turn;
  const { reactions } = cfg.elements;
  const stronger = 1 + bonus(state, cfg, 'strongerReactions');
  const more = stronger + bonus(state, cfg, 'moreReactionDamage');
  enemy.mark = null;
  events.push({ type: 'reaction', reaction, enemy: enemy.key });
  if (reaction !== 'echo') burstDoom(turn, enemy, mark);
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
      for (const one of living(fight)) addStacks(turn, one, 'poison', reactions.contagion.stacks);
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
      const kept: Mark = mark.element === 'arcane'
        ? { element: hit.element, stacks: hit.stacks, turns: turnsOf(turn, hit.element), echoed: true, stored: 0, stays: false } : { ...mark, echoed: true };
      enemy.mark = { ...kept, stacks: Math.min(kept.stacks, cfg.elements.maxStacks), turns: kept.turns + reactions.echo.turns };
      addStacks(turn, enemy, kept.element, reactions.echo.stacks);
      break;
    }
  }
}

/** At the start of the turn of a marked enemy: Burn and Poison hurt it. */
export function markHurts(turn: FightTurn, enemy: Fighter): void {
  const { mark, rank } = enemy;
  if (mark?.element !== 'fire' && mark?.element !== 'poison') return;
  const { marks } = turn.cfg.elements;
  hurtEnemy(turn, enemy, 'mark', marks[mark.element].damage * mark.stacks * (1 + (rank - 1) * marks.perRank), mark.element);
}

/** At the end of the turn of an enemy. What bursts then can defeat it. */
export function markTurnEnds(turn: FightTurn, enemy: Fighter): void {
  for (const [element, turns] of Object.entries(enemy.resists) as [Element, number][]) {
    if (turns > 1) enemy.resists[element] = turns - 1;
    else delete enemy.resists[element];
  }
  const { mark } = enemy;
  if (!mark || mark.stays || --mark.turns > 0) return;
  enemy.mark = null;
  burstDoom(turn, enemy, mark);
}
