/**
 * Where the attacker is and how large the ring is, for a time on the clock of the attack. Knows no screen.
 * Both reach the hero exactly when the hit lands, so what is seen is what is judged.
 */
import type { Hit } from '../../engine/types.ts';

/** The attacker starts to run this long before the time 0 of the attack, and has arrived this long before its first hit. */
export const RUN = { before: 100, arrives: 650 };
/** How long before and after its hit the attacker pulls back, strikes and stands up again. */
const LUNGE = { begins: 300, strikes: 110, over: 260 };

const smooth = (share: number) => { const x = Math.min(1, Math.max(0, share)); return x * x * (3 - 2 * x); };

/** 0 is the attacker's own place, 1 is beside the hero. "time" is 0 when the attack begins. */
export const wayAt = (hits: Hit[], time: number): number => smooth((time + RUN.before) / (hits[0]!.at - RUN.arrives + RUN.before));

/** -1 is pulled back, 1 is the moment of the hit, 0 is standing. */
export function lungeAt(hits: Hit[], time: number): number {
  let sum = 0;
  for (const { at } of hits) {
    const left = at - time;
    if (left >= LUNGE.begins || left <= -LUNGE.over) continue;
    if (left > LUNGE.strikes) sum -= smooth((LUNGE.begins - left) / (LUNGE.begins - LUNGE.strikes));
    else if (left > 0) sum += 2 * (1 - left / LUNGE.strikes) ** 2 - 1;
    else sum += 1 - smooth(-left / LUNGE.over);
  }
  return Math.min(1, Math.max(-1, sum));
}

/** Units of the picture of the ring, which is 300 wide. The ring meets the circle when the hit lands. */
export const CIRCLE = 46;
const OUTSIDE = 100;
const INSIDE = 15;
/** How long before a hit its ring appears. A combo that fades shows earlier, because it is gone before it lands. */
export const REACH = { usual: 1200, fading: 2400 };
/** A combo that fades is gone this long before it lands. */
const FADE = { gone: 550, starts: 1100 };

export interface RingLook {
  fades: boolean;
  /** The longest time a press still counts after a hit. Late times are drawn closer together, so the words stay free. */
  late: number;
}

/** "left" is the time until the hit, negative after it. */
export const radiusAt = (left: number, { fades, late }: RingLook): number =>
  (left >= 0 ? CIRCLE + (left / (fades ? REACH.fading : REACH.usual)) * OUTSIDE : CIRCLE + (Math.max(left, -late) / late) * INSIDE);

/** How clearly a ring can be seen, from 0 to 1. */
export function clarityAt(left: number, { fades, late }: RingLook): number {
  const reach = fades ? REACH.fading : REACH.usual;
  if (left > reach || left < -late) return 0;
  const comes = Math.min(1, (reach - left) / 200);
  return fades ? comes * Math.min(1, Math.max(0, (left - FADE.gone) / (FADE.starts - FADE.gone))) : comes;
}
