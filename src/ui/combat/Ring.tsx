import type { RefObject } from 'preact';
import { canAnswer } from '../../engine/combat/defend.ts';
import type { Hit, HitKind, TimingResult } from '../../engine/types.ts';
import type { Windows } from '../../shared/timing.ts';
import { useText } from '../game.tsx';
import { HitShape } from '../kit/Things.tsx';
import { useStyle } from '../styles/index.tsx';
import { CIRCLE, radiusAt } from './approach.ts';
import type { RingLook } from './approach.ts';

export const ANSWERS = ['dodge', 'parry'] as const;
/** Where the ring is, in pixels from the corner of the fight screen. */
export interface RingPlace { x: number; y: number; size: number }
const placed = ({ x, y, size }: RingPlace) => ({ left: `${x}px`, top: `${y}px`, '--size': `${size}px` });

/** Half in the color of each answer that works. A quarter turn puts the seam at the top. */
function Colors({ kind, width }: { kind: HitKind; width: number }) {
  const both = kind === 'quick';
  return (
    <>
      <circle class="edge" stroke-width={width + 4} />
      <circle class={canAnswer(kind, 'parry') ? 'parry' : 'dodge'} stroke-width={width} />
      {both && <circle class="dodge" stroke-width={width} pathLength={100} stroke-dasharray="50 50" transform="rotate(90)" />}
    </>
  );
}

interface Props {
  hits: Hit[];
  /** The hit to answer now. */
  current: number;
  windows: Record<(typeof ANSWERS)[number], Windows>;
  look: RingLook;
  ready: boolean;
  /** Set for every frame by Defence.tsx: size and clarity of the two rings, and which bands are lit. */
  host: RefObject<HTMLDivElement | null>;
}

/** The circle beside the hero. A ring closes on it, and the bands around it are the time to press. */
export function Ring({ hits, current, windows, look, ready, host }: Props) {
  const { combat } = useText();
  const [now, then] = [hits[current], hits[current + 1]];
  return (
    <div class="closing-ring" ref={host} aria-hidden="true">
      <div class="ring-part" data-part="circle">
        <svg viewBox="-150 -150 300 300">
          <circle class="ground" r={CIRCLE} />
          {now && ANSWERS.filter((answer) => canAnswer(now.kind, answer)).map((answer) => {
            const { good } = windows[answer];
            const [inside, outside] = [radiusAt(-good, look), radiusAt(good, look)];
            return <circle key={answer} class={`band ${answer}`} data-band={answer} r={(inside + outside) / 2} stroke-width={outside - inside} />;
          })}
          <circle class="aim" r={CIRCLE} />
          {then && <g class="closing next" key={current + 1} data-ring="1"><Colors kind={then.kind} width={3} /></g>}
          {now && <g class="closing" key={current} data-ring="0"><Colors kind={now.kind} width={7} /></g>}
        </svg>
        {now && !ready && (
          <span class="ring-word">
            <HitShape kind={now.kind} />
            {ANSWERS.filter((answer) => canAnswer(now.kind, answer)).map((answer) => <strong key={answer} class={answer}>{combat[answer]}</strong>)}
          </span>
        )}
      </div>
      {ready && <strong class="ready">{combat.ready}</strong>}
    </div>
  );
}

export interface Shown { id: number; place: RingPlace; kind: HitKind; result: TimingResult; /** This kind of hit does not allow the answer. */ cannot: boolean }

/** What the answer was worth. It stays for a moment, also when the attack is over. */
export function Verdict({ shown }: { shown: Shown }) {
  const { combat } = useText();
  const { HitEffect } = useStyle();
  const { place, kind, result, cannot } = shown;
  return (
    <div class="verdict" style={placed(place)}>
      <span class="burst-at" aria-hidden="true"><HitEffect kind={kind} result={result} /></span>
      <p class={`flash ${result}`} role="status">{cannot ? combat.cannot[kind as 'heavy' | 'sweep'] : combat.result[result]}</p>
    </div>
  );
}

/** Measures where the ring belongs and how far the attacker has to go. Null without a layout. */
export function measure(field: HTMLElement | null): { ring: RingPlace; way: [x: number, y: number]; reach: number } | null {
  const [hero, attacker, screen] = [field?.querySelector('.hero-figure'), field?.querySelector('.attacks')?.querySelector('.place'), field?.parentElement];
  if (!field?.getBoundingClientRect || !hero || !attacker || !screen) return null;
  const [stage, you, it, corner] = [field, hero, attacker, screen].map((one) => one.getBoundingClientRect()) as [DOMRect, DOMRect, DOMRect, DOMRect];
  const size = Math.min(320, stage.height * 0.98, stage.width * 0.62);
  const inside = (at: number, from: number, to: number) => Math.min(to - size / 2, Math.max(from + size / 2, at));
  const x = inside(you.right + size * 0.16, stage.left, stage.right);
  const y = inside(you.top + you.height * 0.45, stage.top, stage.bottom);
  // Beside the circle, never farther away than it stands already.
  const to = Math.min(0, x + size * 0.2 - it.left);
  return { ring: { x: x - corner.left, y: y - corner.top, size }, way: [to, Math.min(stage.bottom - 8, you.bottom) - it.bottom], reach: size * 0.16 };
}
