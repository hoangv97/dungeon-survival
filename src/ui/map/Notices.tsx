import { useEffect, useRef, useState } from 'preact/hooks';
import type { GameEvent } from '../../engine/types.ts';

/** Milliseconds until a line on the map is gone. The same number is in screen.css. */
const LASTS = 2600;

interface Props {
  /** What just happened. The same lines again count as new after other events. */
  events: GameEvent[];
  lines: string[];
  warning: string | null;
  /** The lines wait for the player to do something. */
  stays: boolean;
}

/** What just happened, large in the middle of the map. It goes away by itself and never catches a press. */
export function Notices({ events, lines, warning, stays }: Props) {
  const [old, setOld] = useState<GameEvent[] | null>(null);
  const [warned, setWarned] = useState<string | null>(null);
  const count = useRef({ events, times: 0 });
  if (count.current.events !== events) count.current = { events, times: count.current.times + 1 };
  useEffect(() => {
    if (stays) return;
    const timer = setTimeout(() => setOld(events), LASTS);
    return () => clearTimeout(timer);
  }, [events, stays]);
  useEffect(() => {
    if (warning === null) return;
    const timer = setTimeout(() => setWarned(warning), LASTS);
    return () => { clearTimeout(timer); setWarned(null); };
  }, [warning]);
  const shown = stays || old !== events ? lines : [];
  return (
    <div class="notices">
      <div role="status">
        {shown.length > 0 && <p class={`news${stays ? ' stays' : ''}`} key={count.current.times}>{shown.map((line) => <span key={line}>{line}</span>)}</p>}
      </div>
      {/* The line on top of the map says the same, and stays. */}
      {warning !== null && warned !== warning && <p class="news warn" key={warning} aria-hidden="true">{warning}</p>}
    </div>
  );
}
