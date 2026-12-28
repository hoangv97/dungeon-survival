import type { Check } from './tools.ts';
import { entries, reporter } from './tools.ts';

export const checkRooms: Check = ({ rooms, enabled }) => {
  const r = reporter('config/rooms.ts');
  for (const [id, room] of entries(rooms)) {
    if (![0, 1, 2, 3, 4].includes(room.doors)) r.add(`rooms.${id}.doors`, `must be 0 (for 2 to 4 doors), 1, 2, 3 or 4, but is ${room.doors}`);
    r.notNegative(`rooms.${id}.ratio`, room.ratio);
  }
  // Naves always fit, so there is always a card that leads on.
  if (!(rooms.nave.ratio > 0)) r.add('rooms.nave.ratio', 'must be above 0, because Naves keep the way open');
  if (!enabled.rooms.nave) r.add('enabled.rooms.nave', 'must be true, because Naves keep the way open');
  return r.problems;
};
