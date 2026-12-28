import { useEffect, useRef, useState } from 'preact/hooks';
import { comboJudge } from '../shared/comboJudge.ts';
import type { ComboJudge, Judged } from '../shared/comboJudge.ts';
import { windowsFor } from '../shared/timing.ts';
import type { Combo, Config, DefenceMode, HitKind } from '../engine/types.ts';
import { playCues } from '../audio/cues.ts';
import { useStyle } from '../ui/styles/index.tsx';

/** Milliseconds that fit on the lane to the right of the line, and where the line is. */
const SPAN = 2400;
const LINE = 18;
const WIDE = 100 - LINE;
/** Time to look at the enemy before its attack starts. */
const LEAD = 700;
const KEYS: Record<string, 'dodge' | 'parry'> = { Space: 'dodge', KeyD: 'dodge', KeyF: 'parry', KeyJ: 'parry' };
export const ANSWERS: Record<HitKind, string> = { quick: 'dodge or parry', heavy: 'dodge only', sweep: 'parry only' };

interface LaneProps {
  combo: Combo;
  mode: DefenceMode;
  timing: Config['timing'];
  onJudged: (judged: Judged) => void;
  onLanded: (judged: Judged) => void;
}

/** Plays a combo. Hits move left and land on the line. Mount it again for the next combo. */
export function ComboLane({ combo, mode, timing, onJudged, onLanded }: LaneProps) {
  const style = useStyle();
  const marks = useRef<(HTMLElement | null)[]>([]);
  const judgeNow = useRef<ComboJudge | null>(null);
  const waiting = useRef<Judged[]>([]);
  const handlers = useRef({ onJudged, onLanded });
  handlers.current = { onJudged, onLanded };
  const [paused, setPaused] = useState(false);
  // The hits never change while a combo lands. Only "next" does.
  const hits = useRef(combo.hits).current;
  const buttons = useRef<HTMLDivElement>(null);
  const next = useRef(combo.next);
  next.current = combo.next;

  const add = (judged: Judged[]) => {
    for (const one of judged) {
      waiting.current.push(one);
      handlers.current.onJudged(one);
    }
  };
  const press = (answer: 'dodge' | 'parry', time: number) => { if (judgeNow.current) add(judgeNow.current.press(answer, time)); };

  useEffect(() => {
    if (paused) return;
    buttons.current?.scrollIntoView({ block: 'nearest' });
    const first = next.current;
    // After a break the hits that are left come after a short "Ready".
    const startedAt = performance.now() + (first === 0 ? LEAD : timing.ready - hits[first - 1]!.at);
    const judging = comboJudge(hits, first, startedAt, mode, timing);
    judgeNow.current = judging;
    waiting.current = [];
    const quiet = playCues(hits, first, startedAt);
    let frame = 0;
    const draw = () => {
      const now = performance.now();
      add(judging.pass(now));
      while (waiting.current[0] && waiting.current[0].at <= now) handlers.current.onLanded(waiting.current.shift()!);
      hits.forEach((hit, i) => {
        const mark = marks.current[i];
        if (mark) mark.style.left = `${LINE + ((startedAt + hit.at - now) / SPAN) * WIDE}%`;
      });
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    const onKey = (event: KeyboardEvent) => {
      const answer = KEYS[event.code];
      if (!answer || event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      if (!event.repeat) press(answer, event.timeStamp);
    };
    const onHide = () => { if (document.hidden) setPaused(true); };
    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      cancelAnimationFrame(frame);
      quiet();
      judgeNow.current = null;
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [paused]);

  const zone = (answer: 'dodge' | 'parry') => {
    const { good } = windowsFor(answer, mode, timing);
    return { left: `${LINE - (good / SPAN) * WIDE}%`, width: `${((good * 2) / SPAN) * WIDE}%` };
  };
  if (paused) return <button type="button" class="button main" onClick={() => setPaused(false)}>Paused. Go on</button>;
  return (
    <>
      <div class="lane" aria-hidden="true">
        <span class="zone dodge" style={zone('dodge')} />
        <span class="zone parry" style={zone('parry')} />
        <span class="line" style={{ left: `${LINE}%` }} />
        {hits.map((hit, i) => {
          const { color, shape } = style.hits[hit.kind];
          const hidden = combo.hidden.includes(i);
          return (
            <span key={i} ref={(element) => { marks.current[i] = element; }} class={i < combo.next ? 'hit done' : 'hit'} style={{ left: '120%' }}>
              <i class={hidden ? 'circle' : shape} style={{ background: hidden ? 'var(--soft)' : color }} />
              <small>{hidden ? '?' : hit.kind}</small>
            </span>
          );
        })}
      </div>
      <div class="defend" ref={buttons}>
        <button type="button" class="button" onPointerDown={(event) => press('dodge', event.timeStamp)}>Dodge<small>Space or D</small></button>
        <button type="button" class="button main" onPointerDown={(event) => press('parry', event.timeStamp)}>Parry<small>F or J</small></button>
      </div>
    </>
  );
}
