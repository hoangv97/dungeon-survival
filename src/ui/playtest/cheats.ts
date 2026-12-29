/** What the playtest panel does to a run. Each takes a state and returns a new one, or null if it is not possible now. */
import { change, gainCurse, gainShards } from '../../engine/effects.ts';
import { giveLoot } from '../../engine/gear/offers.ts';
import { bossComes } from '../../engine/run/boss.ts';
import { nextAct } from '../../engine/run/nextAct.ts';
import { onMap, settleMap } from '../../engine/run/settle.ts';
import type { BossId, Config, CurseId, GameState, Loot, Resource, Turn } from '../../engine/types.ts';

export type Cheat = Pick<Turn, 'state' | 'events'> | null;
type Done = (turn: Turn) => boolean | void;

const cheat = (state: GameState, cfg: Config, what: Done): Cheat => {
  const turn: Turn = { state: structuredClone(state), events: [], cfg };
  return what(turn) === false ? null : turn;
};

/** The start of a later act, with everything the player has. The room where they are becomes its center. */
export const jumpToAct = (state: GameState, cfg: Config, act: number): Cheat => cheat(state, cfg, (turn) => {
  const { state: now } = turn;
  if (act <= now.act) return false;
  Object.assign(now, {
    phase: 'map', fight: null, offer: null, moreOffers: [], replacing: null,
    hp: now.maxHp, mp: cfg.run.mp.max, energy: Math.max(now.energy, cfg.run.energy.start),
  });
  Object.assign(now.map.rooms[now.map.player]!, { entered: true, safe: true, used: true, enemies: [] });
  while (now.act < act) nextAct(turn);
  now.stats.bossesBeaten = now.bosses.slice(0, act - 1);
});

/** This boss, here and now. */
export const callBoss = (state: GameState, cfg: Config, boss: BossId): Cheat => cheat(state, cfg, (turn) => {
  const { state: now } = turn;
  if (onMap(now)) return false;
  const [here, there] = [now.act - 1, now.bosses.indexOf(boss)];
  // The first three are different.
  if (there >= 0) now.bosses[there] = now.bosses[here]!;
  now.bosses[here] = boss;
  now.countdown = 0;
  bossComes(turn, false);
});

export const give = (state: GameState, cfg: Config, loot: Loot): Cheat => cheat(state, cfg, (turn) => {
  const { gear } = turn.state;
  const has = loot.kind === 'skill' ? gear.skills.some(({ id }) => id === loot.skill.id)
    : loot.kind === 'charm' ? gear.charms.some(({ id }) => id === loot.charm.id) : loot.kind === 'trophy' && gear.trophies.includes(loot.trophy);
  if (onMap(turn.state) || has) return false;
  if (loot.kind === 'shard') return gainShards(turn, loot.element, 1) > 0;
  giveLoot(turn, loot);
  settleMap(turn);
});

export const curse = (state: GameState, cfg: Config, id: CurseId): Cheat => cheat(state, cfg, (turn) => {
  if (onMap(turn.state) || turn.state.curses.includes(id)) return false;
  gainCurse(turn, id);
});

export const setResource = (state: GameState, cfg: Config, what: Resource, amount: number): Cheat => cheat(state, cfg, (turn) => {
  if (state.phase === 'won' || state.phase === 'lost') return false;
  change(turn, what, Math.max(what === 'hp' ? 1 : 0, Math.round(amount)) - state[what]);
  settleMap(turn);
});

export const weakenEnemies = (state: GameState, cfg: Config): Cheat => cheat(state, cfg, ({ state: now }) => {
  if (!now.fight) return false;
  for (const enemy of now.fight.enemies) enemy.hp = Math.min(enemy.hp, 1);
});
