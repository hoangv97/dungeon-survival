/** The same things in every style of the lab: a map with 11 rooms and all kinds of ground, and a fight. */
import { config } from '../../../config/index.ts';
import { TEXTS } from '../../../config/text/index.ts';
import { HEROES as HERO_IDS } from '../../engine/ids.ts';
import type { AnyRoomId, CellKey, Dir, Element, FighterId, EnemyId, HeroId, MapRoom } from '../../engine/types.ts';
import type { Box, PicturedMap } from '../map/MapPicture.tsx';

/** Doors: 0 is north, 1 east, 2 south, 3 west. */
const room = (id: AnyRoomId, doors: Dir[], entered = false, enemies: [EnemyId, Element][] = []): MapRoom => ({ room: id, doors, entered, safe: entered, used: false, enemies: enemies.map(([enemy, element]) => ({ id: enemy, element, rank: 1, hpTimes: 1 })) });
const ground = (kind: 'blood' | 'rift' | 'fog' | 'collapse', cells: CellKey[]) => Object.fromEntries(cells.map((cell) => [cell, { kind }]));
export const MAP: PicturedMap = {
  rooms: {
    '0,0': room('threshold', [0], true),
    '0,-1': room('nave', [0, 1, 2, 3], true),
    '1,-1': room('emberRest', [0, 1, 3], true),
    '-1,-1': room('nightPeddler', [0, 1], true),
    '0,-2': room('nave', [1, 2], true),
    '1,-2': room('monsterRoom', [0, 1, 2, 3], true),
    '-1,-2': room('crackedMirror', [2, 3], true),
    '2,-1': room('watchersEye', [0, 3], true),
    '3,-3': room('hourglassRoom', [0, 2]),
    '1,-3': room('swarmRoom', [2, 3], false, [['slowHusk', 'poison'], ['nightHound', 'fire'], ['choirShade', 'dark']]),
    '4,-1': room('eliteRoom', [0, 3], false, [['bellGolem', 'arcane']]),
    '4,0': room('armory', [0]),
  },
  draws: { '-1,-2,3': { cards: [], redraws: 0 } },
  tiles: { '3,-2': { kind: 'energy' }, '-2,-3': { kind: 'healing' }, '2,1': { kind: 'gold' } },
  ground: {
    ...ground('collapse', ['0,-4', '1,-4', '0,-3', '-3,0', '-2,0', '-2,1']),
    ...ground('blood', ['1,0', '1,1', '0,1']),
    ...ground('fog', ['4,-4', '5,-4', '5,-3']),
    ...ground('rift', ['3,0', '3,1', '4,1']),
    '-3,-3': { kind: 'element', element: 'fire' }, '-3,-2': { kind: 'element', element: 'fire' }, '-2,-2': { kind: 'element', element: 'fire' }, '2,-1': { kind: 'element', element: 'fire' },
  } as PicturedMap['ground'],
  player: '1,-2',
};
export const BOX: Box = { left: -3, top: -4, width: 9, height: 6 };

interface Shown { id: FighterId | HeroId; name: string; element: Element; note: string }
export const HEROES: Shown[] = HERO_IDS.map((id) => {
  const { hp, weapon } = config.heroes[id];
  return { id, name: TEXTS.en.gear.hero[id].name, element: weapon.element, note: `${TEXTS.en.gear.style[weapon.style]}, HP ${hp}` };
});
export const ENEMIES: Shown[] = [
  { id: 'slowHusk', name: 'Slow Husk', element: 'poison', note: 'HP 32 / 32' },
  { id: 'nightHound', name: 'Night Hound', element: 'fire', note: 'HP 12 / 22' },
  { id: 'choirShade', name: 'Choir Shade', element: 'dark', note: 'HP 24 / 24' },
  { id: 'bellGolem', name: 'Bell Golem', element: 'arcane', note: 'HP 70 / 70' },
];
