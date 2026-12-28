import { bossDef, enemyDef, isBoss } from '../lookup.ts';
import { startHeroTurn } from './flow.ts';
import { callRules, inFight } from './hooks.ts';
import type { Config, Fighter, FightReason, GameState, Ground, Spawn, Turn } from '../types.ts';

/** Bosses are stronger on Blood Ground, and when they come for a stuck player. */
const bossTimes = (ground: Ground | null, reason: FightReason, cfg: Config): number =>
  (ground?.kind === 'blood' ? 1 + cfg.grounds.blood.bossStronger : 1) * (reason === 'stuck' ? 1 + cfg.run.stuckBossStronger : 1);

function toFighter(spawn: Spawn, key: number, state: GameState, cfg: Config, bossStronger: number): Fighter {
  const { combat } = cfg;
  const higher = spawn.rank - 1;
  const numbers = isBoss(spawn.id)
    ? { hp: bossDef(cfg, spawn.id).hp[state.act - 1]! * bossStronger, damage: bossDef(cfg, spawn.id).damage[state.act - 1]! * bossStronger, speed: bossDef(cfg, spawn.id).speed, shields: 0, tier: 'boss' as const }
    : {
        hp: enemyDef(cfg, spawn.id).hp * (1 + higher * combat.rank.hp),
        damage: enemyDef(cfg, spawn.id).damage * (1 + higher * combat.rank.damage),
        speed: enemyDef(cfg, spawn.id).speed, shields: enemyDef(cfg, spawn.id).shields ?? 0, tier: enemyDef(cfg, spawn.id).tier,
      };
  const maxHp = Math.max(1, Math.round(numbers.hp * spawn.hpTimes * combat.enemyHp));
  return {
    key, id: spawn.id, element: spawn.element, rank: spawn.rank, hp: spawn.hp ?? maxHp, maxHp,
    speed: numbers.speed, damage: numbers.damage * combat.enemyDamage, shields: numbers.shields,
    stagger: 0, staggerMax: combat.staggerMax[numbers.tier], staggered: false, mark: null, omens: 0, weakPointOpen: false,
    secondHalf: false, step: 0, nextTurn: 1 / numbers.speed, weakened: null, fewerHits: 0, data: {},
  };
}

/**
 * Begins a fight in the current room and sets the phase. The hero always acts first, so fleeing at once is possible.
 * cfg must be that of the run, with its difficulty.
 */
export function startFight(turn: Turn, spawns: Spawn[], ground: Ground | null, reason: FightReason): void {
  const { state, events, cfg } = turn;
  const enemies = spawns.map((spawn, key) => toFighter(spawn, key, state, cfg, bossTimes(ground, reason, cfg)));
  state.mp = Math.max(state.mp, cfg.run.mp.atFightStart);
  state.phase = 'fight';
  state.fight = {
    reason, ground, defence: state.defence, enemies, round: 1, clock: 0, combo: null,
    hero: {
      nextTurn: 0, tempo: 0, motes: [], itemUsed: false, weaponSwapped: false, shard: null, shardBroken: false,
      lastSkill: null, guarded: [], bonusDamage: 0, data: {},
    },
    order: [],
  };
  events.push({ type: 'fightStarted', reason, enemies: enemies.map(({ id }) => id) });
  const fighting = inFight(turn);
  callRules(fighting, (rule, owner) => rule.fightStart?.(fighting, owner));
  startHeroTurn(fighting);
}
