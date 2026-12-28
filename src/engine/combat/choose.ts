import { available, currentBoss, enemyDef, bossDef } from '../lookup.ts';
import { ELEMENTS, ELITES, MINIBOSSES, MONSTERS } from '../ids.ts';
import { rngFor } from '../rng.ts';
import type { Rng } from '../rng.ts';
import type { WithoutMap } from '../map/createMap.ts';
import type { CellKey, Config, EnemyId, Ground, Spawn } from '../types.ts';

export type SpawnPlace =
  | 'monsterRoom' | 'swarmRoom' | 'eliteRoom' | 'minibossSanctum' | 'ambush'
  /** Monsters in an event: always as many as an ambush can have. */
  | 'event';

/** 3 weak monsters: 2 that live in swarms, and any from the half with the least HP. */
function swarm(rng: Rng, cfg: Config, count: number): EnemyId[] {
  const all = available(cfg, 'enemies', MONSTERS).sort((a, b) => enemyDef(cfg, a).hp - enemyDef(cfg, b).hp);
  const weak = all.slice(0, Math.ceil(all.length / 2));
  const usual = all.filter((id) => enemyDef(cfg, id).onlyIn?.includes('swarm'));
  return Array.from({ length: count }, (_, i) => rng.pick(i < 2 && usual.length > 0 ? usual : weak));
}

function monsters(rng: Rng, cfg: Config, count: number): EnemyId[] {
  const pool = available(cfg, 'enemies', MONSTERS).filter((id) => {
    const { onlyIn } = enemyDef(cfg, id);
    return !onlyIn || (count === 2 && onlyIn.includes('pair'));
  });
  return Array.from({ length: count }, () => rng.pick(pool));
}

function choose(rng: Rng, place: SpawnPlace, cfg: Config): EnemyId[] {
  const { groups } = cfg.combat;
  switch (place) {
    case 'eliteRoom': return [rng.pick(available(cfg, 'enemies', ELITES))];
    case 'minibossSanctum': return [rng.pick(available(cfg, 'enemies', MINIBOSSES))];
    case 'swarmRoom': return swarm(rng, cfg, groups.swarmRoom);
    case 'event': return monsters(rng, cfg, groups.ambush.max);
    default: return monsters(rng, cfg, rng.int(groups[place].min, groups[place].max));
  }
}

/** Who is inside. The same cell and place always give the same enemies. */
export function enemiesFor(state: WithoutMap, { place, cell, ground }: { place: SpawnPlace; cell: CellKey; ground: Ground | null }, cfg: Config): Spawn[] {
  const rng = rngFor(state.seed, state.act, 'enemies', place, cell);
  const rank = state.act + (ground?.kind === 'blood' ? cfg.grounds.blood.ranks : 0);
  return choose(rng, place, cfg).flatMap((id) => {
    const element = rng.next() < cfg.elements.bossShare ? bossDef(cfg, currentBoss(state)).element : rng.pick(ELEMENTS);
    return Array.from({ length: enemyDef(cfg, id).count ?? 1 }, (): Spawn => ({ id, element, rank, hpTimes: 1 }));
  });
}
