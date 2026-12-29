import { doorKey, neighbor, opposite } from './grid.ts';
import { lastAct } from './lookup.ts';
import { slotsFor } from './gear/slots.ts';
import { STATE_VERSION } from './run/newRun.ts';
import type { Config, Dir, GameState } from './types.ts';

/** What is wrong with a state. Empty for every state the game can reach. For tests, loading, and sample states. */
export function problemsInState(state: GameState, cfg: Config): string[] {
  const problems: string[] = [];
  const must = (fine: boolean, text: string) => { if (!fine) problems.push(text); };
  const { map, gear, fight } = state;

  must(state.version === STATE_VERSION, `version is ${state.version}`);
  must(state.act >= 1 && state.act <= state.bosses.length, `act is ${state.act}`);
  must(state.bosses.length >= lastAct(cfg) && state.bosses.every((boss, i) => boss !== state.bosses[i - 1]), 'needs another boss for each act');

  for (const what of ['hp', 'maxHp', 'mp', 'energy', 'gold', 'countdown', 'gauge'] as const) {
    must(Number.isInteger(state[what]) && state[what] >= 0, `${what} is ${state[what]}`);
  }
  must(state.hp <= state.maxHp, `hp ${state.hp} is above maxHp ${state.maxHp}`);
  must(state.mp <= cfg.run.mp.max, `mp ${state.mp} is above the limit`);
  must(state.energy <= cfg.run.energy.max, `energy ${state.energy} is above the limit`);
  must(state.gauge <= cfg.combat.finale.full, `gauge ${state.gauge} is above the limit`);
  must(state.shards.length <= cfg.run.maxShards, 'too many shards');
  must((state.hp === 0) === (state.phase === 'lost'), `hp is ${state.hp} in phase ${state.phase}`);

  must(!!gear.weapons[gear.inHand], 'no weapon in hand');
  must(gear.weapons.length <= slotsFor(state, cfg, 'weapons'), 'too many weapons');
  must(gear.skills.length <= slotsFor(state, cfg, 'skills'), 'too many skills');
  must(gear.items.length <= cfg.slots.items, 'too many consumables');
  must(gear.charms.filter((charm) => charm.worn && !charm.mastered).length <= cfg.slots.charms, 'too many worn charms');
  must(new Set(gear.charms.map(({ id }) => id)).size === gear.charms.length, 'the same charm twice');

  must((state.phase === 'fight') === !!fight || state.phase === 'lost', `phase is ${state.phase} ${fight ? 'with' : 'without'} a fight`);
  must((state.phase === 'loot') === (!!state.offer || !!state.replacing), `phase is ${state.phase} ${state.offer || state.replacing ? 'with' : 'without'} an offer`);
  must(!state.offer || state.offer.choices.length > 0, 'an offer without choices');

  must(!!map.rooms[map.player], `the player is at ${map.player}, where no room is`);
  must(!!map.rooms[map.center], `the act began at ${map.center}, where no room is`);
  must(!!map.rooms[map.previous], `the previous room ${map.previous} does not exist`);
  for (const [cell, room] of Object.entries(map.rooms)) {
    must(room.doors.length > 0, `${cell} has no doors`);
    must(map.ground[cell]?.kind !== 'collapse', `${cell} is a room on Collapse`);
    must(!room.safe || room.enemies.length === 0, `${cell} is safe but has enemies`);
    must(!room.used || room.safe, `${cell} was used but is not safe`);
  }
  must(map.nests.every((nest) => nest.cells.every((cell) => map.rooms[cell])), 'a nest cell without a room');
  for (const [key, { cards }] of Object.entries(map.draws)) {
    const at = key.split(',');
    const dir = Number(at.pop()) as Dir;
    const cell = at.join(',');
    must(doorKey(cell, dir) === key && !!map.rooms[cell]?.doors.includes(dir), `cards at ${key}, where no door is`);
    must(!map.rooms[neighbor(cell, dir)], `cards at ${key}, where a room already is`);
    must(new Set(cards.map(({ room }) => room)).size === cards.length, `the same card twice at ${key}`);
    must(cards.every(({ doors }) => doors.includes(opposite(dir))), `a card at ${key} does not fit its door`);
  }

  if (fight) {
    must(fight.enemies.length > 0, 'a fight without enemies');
    must(fight.order.length > 0, 'a fight without turn order');
    for (const enemy of fight.enemies) {
      must(enemy.hp >= 0 && enemy.hp <= enemy.maxHp, `${enemy.id} has ${enemy.hp} of ${enemy.maxHp} HP`);
      must(enemy.shields >= 0 && enemy.stagger >= 0, `${enemy.id} has negative shields or stagger`);
    }
    const { combo } = fight;
    if (combo) {
      must(fight.enemies.some(({ key }) => key === combo.by), 'a combo of nobody');
      must(combo.next === combo.answers.length && combo.next < combo.hits.length, 'a combo with a wrong next hit');
      must(combo.focus >= 0, 'negative focus');
    }
  }
  return problems;
}
