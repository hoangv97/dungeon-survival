import { describe, expect, it } from 'vitest';
import { config } from '../../config/index.ts';
import { FIXTURES } from '../../fixtures/index.ts';
import { applyAction } from '../../src/engine/reducer.ts';
import * as ids from '../../src/engine/ids.ts';
import { loadRun, saveRun } from '../../src/store/save.ts';
import { cfgs } from '../map/tools.ts';
import { memory } from './fullRuns.ts';

describe('nothing is missing', () => {
  it.each<[string, readonly string[], object]>([
    ['elements', ids.ELEMENTS, config.elements.beats], ['heroes', ids.HEROES, config.heroes], ['rooms', ids.ROOMS, config.rooms], ['events', ids.EVENTS, config.events],
    ['enemies', ids.ENEMIES, config.enemies], ['bosses', ids.BOSSES, config.bosses], ['weapon styles', ids.WEAPON_STYLES, config.combat.styles], ['traits', ids.TRAITS, config.weapons.traits],
    ['skills', ids.SKILLS, config.skills], ['charms', ids.CHARMS, config.charms], ['items', ids.ITEMS, config.items], ['trophies', ids.TROPHIES, config.trophies],
    ['curses', ids.CURSES, config.curses], ['reactions', ids.REACTIONS, config.elements.reactions], ['tiles', ids.TILES, config.map.tiles.gives],
  ])('every one of the %s has its numbers', (_, all, table) => expect(all.filter((id) => !(id in table))).toEqual([]));

  it('nothing is switched off', () => {
    for (const [group, all] of Object.entries(config.enabled)) expect(Object.entries(all).filter(([, on]) => !on), group).toEqual([]);
  });
});

describe('Continue', () => {
  it.each(Object.entries(FIXTURES))('brings %s back as it was', (_, make) => {
    const state = make();
    const storage = memory();
    saveRun(storage, state);
    if (state.phase === 'won' || state.phase === 'lost') return expect(loadRun(storage).kind).toBe('none');
    const loaded = loadRun(storage);
    expect(loaded).toEqual({ kind: 'ok', state });
    // And it goes on in the same way.
    if (loaded.kind !== 'ok' || !state.fight?.combo) return;
    const action = { type: 'defend', hit: state.fight.combo.next, answer: 'none', result: 'miss' } as const;
    expect(applyAction(loaded.state, action, cfgs[state.difficulty])).toEqual(applyAction(state, action, cfgs[state.difficulty]));
  });
});
