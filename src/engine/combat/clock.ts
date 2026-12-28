/** Whose turn it is. Every fighter waits 1 / speed on the clock of the fight between its turns. */
import type { ActorKey, Config, Fight, Fighter } from '../types.ts';

export const living = (fight: Fight): Fighter[] => fight.enemies.filter((enemy) => enemy.hp > 0);
export const enemyByKey = (fight: Fight, key: number): Fighter | undefined => fight.enemies.find((enemy) => enemy.key === key);

/** How long an actor waits from one turn to the next. */
export function waitOf(fight: Fight, actor: ActorKey, cfg: Config): number {
  if (actor === 'hero') return 1 / cfg.combat.heroSpeed;
  const { speed, mark } = enemyByKey(fight, actor)!;
  return 1 / (speed * (mark?.element === 'ice' ? 1 - cfg.elements.marks.ice.slower * mark.strength : 1));
}

/** The earliest. Enemies win ties, so nobody of the same speed as the hero is passed twice. */
function earliest(times: Map<ActorKey, number>): ActorKey {
  let found: ActorKey = 'hero';
  for (const [actor, time] of times) {
    if (time < times.get(found)! || (time === times.get(found)! && found === 'hero')) found = actor;
  }
  return found;
}

const timesOf = (fight: Fight): Map<ActorKey, number> =>
  new Map<ActorKey, number>([...living(fight).map((enemy) => [enemy.key, enemy.nextTurn] as const), ['hero', fight.hero.nextTurn]]);

export const nextActor = (fight: Fight): ActorKey => earliest(timesOf(fight));

/** The next turns if nothing changes. The first is now: the attacking enemy, or the hero. */
export function orderOf(fight: Fight, cfg: Config): ActorKey[] {
  const times = timesOf(fight);
  const order: ActorKey[] = [fight.combo ? fight.combo.by : 'hero'];
  while (order.length < cfg.combat.ordersShown) {
    const last = order.at(-1)!;
    times.set(last, times.get(last)! + waitOf(fight, last, cfg));
    order.push(earliest(times));
  }
  return order;
}
