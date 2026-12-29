/** Effects of elements on the hero (RULE.md section 10). Milder than on enemies, and only from strong ones. */
import { change, loseHpButLive } from '../effects.ts';
import { enemyDef, isBoss } from '../lookup.ts';
import type { Combo, Element, Fighter, FightTurn } from '../types.ts';
import { round } from './damage.ts';
import { SKILL_BLOCKED } from './heroActs.ts';
import { fightRng } from './hooks.ts';

const has = ({ fight }: FightTurn, element: Element) => fight.hero.status?.element === element;
/** MP that skills cost more now. */
export const dearerSkills = (turn: FightTurn): number => (has(turn, 'arcane') ? turn.cfg.elements.onHero.arcane.dearer : 0);
/** Factor on the damage of the hero's hits. */
export const blindTimes = (turn: FightTurn): number => (has(turn, 'light') ? 1 - turn.cfg.elements.onHero.light.lessDamage : 1);

export function clearStatus({ fight, events }: FightTurn, how: 'over' | 'parried'): void {
  const { status, data } = fight.hero;
  if (!status) return;
  if (status.skill !== undefined) delete data[SKILL_BLOCKED + status.skill];
  fight.hero.status = null;
  events.push({ type: 'heroFreed', element: status.element, how });
}

/** The first hit of an attack that lands without any answer leaves the element of the enemy. */
export function afflict(turn: FightTurn, enemy: Fighter, combo: Combo): void {
  const { state, fight, events, cfg } = turn;
  const { onHero } = cfg.elements;
  if (state.hp <= 0 || onHero.notFrom.includes(enemy.id) || (!isBoss(enemy.id) && enemyDef(cfg, enemy.id).tier === 'monster')) return;
  const landed = combo.answers.filter(({ answer, damage }) => answer !== 'guard' && damage > 0);
  if (landed.length !== 1 || combo.answers.at(-1) !== landed[0]) return;
  const { element, rank } = enemy;
  clearStatus(turn, 'over');
  const times = 1 + (rank - 1) * cfg.elements.marks.perRank;
  const hp = element === 'fire' || element === 'poison' || element === 'dark' ? round(onHero[element].hp * times) : 0;
  const free = state.gear.skills.map((_, i) => i).filter((i) => !fight.hero.data[SKILL_BLOCKED + i]);
  const skill = element === 'ice' && free.length > 0 ? fightRng(turn, 'status', enemy.key).pick(free) : undefined;
  if (skill !== undefined) fight.hero.data[SKILL_BLOCKED + skill] = true;
  fight.hero.status = { element, turns: element === 'lightning' ? 1 : element === 'poison' ? onHero.poison.turns : onHero.turns, hp, ...(skill !== undefined && { skill }) };
  events.push({ type: 'heroAfflicted', element, by: enemy.key });
}

/** Never takes the last HP. */
function hurts(turn: FightTurn, element: Element, hp: number): void {
  const damage = -loseHpButLive(turn, hp);
  if (damage > 0) turn.events.push({ type: 'statusHurt', element, damage });
}

/** At the start of the hero's turn. */
export function statusHurts(turn: FightTurn): void {
  const { status } = turn.fight.hero;
  if (status?.element === 'fire' || status?.element === 'poison') hurts(turn, status.element, status.hp);
  if (status?.element === 'lightning') change(turn, 'mp', -turn.cfg.elements.onHero.lightning.mp);
}

/** At the end of the hero's turn. */
export function statusTurnEnds(turn: FightTurn): void {
  const { status } = turn.fight.hero;
  if (!status || --status.turns > 0) return;
  clearStatus(turn, 'over');
  if (status.element === 'dark') hurts(turn, 'dark', status.hp);
}
