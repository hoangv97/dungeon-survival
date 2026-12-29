import type { Check } from './tools.ts';
import { entries, reporter } from './tools.ts';

export const checkMap: Check = ({ map }) => {
  const r = reporter('config/map.ts');
  r.whole('map.cards', map.cards, 1);
  if (map.redraw.length === 0) r.add('map.redraw', 'needs at least one price');
  map.redraw.forEach((price, i) => r.whole(`map.redraw.${i}`, price));
  if (map.zones.middleMax <= map.zones.nearMax) r.add('map.zones.middleMax', `must be above map.zones.nearMax (${map.zones.nearMax}), but is ${map.zones.middleMax}`);
  for (const [type, factors] of entries(map.zones.factor)) factors.forEach((n, i) => r.notNegative(`map.zones.factor.${type}.${i}`, n));
  r.positive('map.repeat.usual', map.repeat.usual);
  for (const [room, n] of entries(map.repeat.room)) r.positive(`map.repeat.room.${room}`, n!);
  r.sumsToOne('map.shapes.nave', map.shapes.nave);
  r.sumsToOne('map.shapes.twoDoors', map.shapes.twoDoors);
  const { tiles, nests } = map;
  if (tiles.farthest < tiles.nearest) r.add('map.tiles.farthest', `must not be below map.tiles.nearest (${tiles.nearest}), but is ${tiles.farthest}`);
  for (const [tile, n] of entries(tiles.perAct)) r.whole(`map.tiles.perAct.${tile}`, n);
  for (const [tile, n] of entries(tiles.gives)) r.whole(`map.tiles.gives.${tile}`, n, 1);
  if (tiles.energyNear.count > tiles.perAct.energy) r.add('map.tiles.perAct.energy', `must be at least map.tiles.energyNear.count (${tiles.energyNear.count}), but is ${tiles.perAct.energy}`);
  const { count, within } = tiles.energyNear;
  r.whole('map.tiles.energyNear.count', count);
  if (within < tiles.nearest || within > tiles.farthest) r.add('map.tiles.energyNear.within', `must be from map.tiles.nearest (${tiles.nearest}) to map.tiles.farthest (${tiles.farthest}), but is ${within}`);
  r.whole('map.fewDoors', map.fewDoors);
  r.whole('map.miniboss.perAct', map.miniboss.perAct);
  r.whole('map.miniboss.beyond', map.miniboss.beyond);
  // Beside the Threshold there is always normal ground.
  r.whole('map.tiles.nearest', tiles.nearest, 3);
  r.whole('map.nests.nearest', nests.nearest, 4);
  // Nests need space for 3 rooms, no farther away than the last tiles.
  if (nests.nearest >= tiles.farthest) r.add('map.nests.nearest', `must be below map.tiles.farthest (${tiles.farthest}), but is ${nests.nearest}`);
  r.share('map.nests.allDoors', nests.allDoors);
  r.whole('map.nests.reward.monsters.gold', nests.reward.monsters.gold);
  r.whole('map.nests.reward.monsters.energy', nests.reward.monsters.energy);
  r.whole('map.nests.reward.elites.charmChoices', nests.reward.elites.charmChoices, 1);
  r.whole('map.nests.reward.miniboss.gold', nests.reward.miniboss.gold);
  r.whole('map.nests.reward.miniboss.charmRankBonus', nests.reward.miniboss.charmRankBonus);
  return r.problems;
};
