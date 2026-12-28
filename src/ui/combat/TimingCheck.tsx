import { useEffect, useRef, useState } from 'preact/hooks';
import { useGame, useText } from '../game.tsx';
import { Button } from '../kit/index.tsx';
import { measureDelay } from './comboPlayer.ts';
import { playAt } from '../../audio/player.ts';
import { SOUNDS } from '../../audio/sounds.ts';

const BEATS = 10;
const BETWEEN = 900;
/** The first beats only show the speed. */
const WARM_UP = 2;
/** More than this is a mistake, not a slow screen. */
const MOST = 400;

/** Tap along with a dot. The usual difference is the delay of this device. */
export function TimingCheck() {
  const { combat: { check } } = useText();
  const { settings, store } = useGame();
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<number | 'unsure' | null>(null);
  const [count, setCount] = useState(0);
  const dot = useRef<HTMLElement>(null);
  const taps = useRef<number[]>([]);
  const running = run > 0 && result === null;
  const tap = (time: number) => { taps.current.push(time); setCount(taps.current.length); };

  useEffect(() => {
    if (!running) return;
    taps.current = [];
    setCount(0);
    const start = performance.now() + BETWEEN;
    const beats = Array.from({ length: BEATS }, (_, i) => start + i * BETWEEN);
    const quiet = beats.map((beat) => playAt(SOUNDS.tick, beat));
    let frame = 0;
    const draw = () => {
      const now = performance.now();
      if (now > beats.at(-1)! + BETWEEN) {
        const delay = measureDelay(beats.slice(WARM_UP), taps.current.filter((time) => time > beats[WARM_UP]! - BETWEEN / 2));
        setResult(delay === null || Math.abs(delay) > MOST ? 'unsure' : delay);
        return;
      }
      // Moves through the line exactly on the beat.
      const share = (((now - start) / BETWEEN) % 1 + 1) % 1;
      if (dot.current) dot.current.style.left = `${((share + 1 / 2) % 1) * 100}%`;
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== 'Space') return;
      event.preventDefault();
      if (!event.repeat) tap(event.timeStamp);
    };
    window.addEventListener('keydown', onKey);
    return () => { cancelAnimationFrame(frame); for (const stop of quiet) stop(); window.removeEventListener('keydown', onKey); };
  }, [run, running]);

  const again = () => { setResult(null); setRun(run + 1); };
  const save = (delay: number) => { store.changeSettings({ delay }); setRun(0); setResult(null); };
  return (
    <section class="timing-check">
      <h3>{check.title} <small>{check.now(settings.delay)}</small></h3>
      <p class="note">{check.note}</p>
      {running && (
        <>
          <div class="check-lane" aria-hidden="true"><span class="line" /><i ref={dot} /></div>
          <button type="button" class="button main check-tap" onPointerDown={(event) => { event.preventDefault(); tap(event.timeStamp); }}><span>{check.tap}</span><small>{check.tapped(Math.min(count, BEATS), BEATS)}</small></button>
        </>
      )}
      {result !== null && <p role="status">{result === 'unsure' ? check.unsure : check.result(result)}</p>}
      {!running && (
        <div class="row">
          {typeof result === 'number' && <Button main onClick={() => save(result)}>{check.save}</Button>}
          <Button onClick={again}>{result === null ? check.start : check.again}</Button>
          {settings.delay !== 0 && <Button onClick={() => save(0)}>{check.reset}</Button>}
        </div>
      )}
    </section>
  );
}
